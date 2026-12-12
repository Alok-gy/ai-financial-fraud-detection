"""Unit and HTTP API tests for AI Financial Fraud & Anomaly Detection."""

from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient

import api
import db
from features import CATEGORICAL_FEATURES, NUMERIC_FEATURES, engineer_features, haversine_km

client = TestClient(api.app)


def test_haversine_same_point():
    assert haversine_km(40.7128, -74.0060, 40.7128, -74.0060) == 0.0


def test_haversine_nyc_to_la():
    dist = haversine_km(40.7128, -74.0060, 34.0522, -118.2437)
    assert 3900 < dist < 4000


def test_engineer_features_columns_and_velocity():
    df = pd.DataFrame(
        [
            {
                "cc_num": 1111,
                "trans_date_trans_time": "2020-01-01 01:00:00",
                "dob": "1990-05-10",
                "amt": 50.0,
                "lat": 40.7128,
                "long": -74.0060,
                "merch_lat": 40.7128,
                "merch_long": -74.0060,
                "city_pop": 50000,
                "category": "grocery_pos",
                "gender": "F",
            },
            {
                "cc_num": 1111,
                "trans_date_trans_time": "2020-01-01 01:10:00",
                "dob": "1990-05-10",
                "amt": 250.0,
                "lat": 40.7128,
                "long": -74.0060,
                "merch_lat": 40.8000,
                "merch_long": -74.0060,
                "city_pop": 50000,
                "category": "shopping_net",
                "gender": "F",
            },
        ]
    )
    feat = engineer_features(df)
    assert list(feat.columns) == NUMERIC_FEATURES + CATEGORICAL_FEATURES
    assert feat.loc[0, "mins_since_last_tx"] == 1440.0
    assert feat.loc[1, "mins_since_last_tx"] == 10.0
    assert feat.loc[1, "amt_vs_avg_ratio"] > 1.0
    assert feat.loc[0, "age"] == 30


def test_db_logging_and_update(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "test_logs.db")
    tx_id = db.log_transaction(
        amt=250.0,
        category="shopping_net",
        hour=2,
        distance_km=50.0,
        fraud_probability=0.82,
        is_anomaly=True,
        decision="BLOCK",
    )
    logs = db.get_recent_logs(10)
    assert len(logs) == 1
    assert logs[0]["id"] == tx_id
    assert logs[0]["analyst_label"] == "Pending"

    db.update_analyst_label(tx_id, "Confirmed Fraud")
    updated = db.get_recent_logs(10)
    assert updated[0]["analyst_label"] == "Confirmed Fraud"


def test_api_root_and_health():
    r_root = client.get("/")
    assert r_root.status_code == 200
    assert "docs" in r_root.json()

    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "ok"


def test_api_score_http(monkeypatch):
    monkeypatch.setattr(api, "log_transaction", lambda **kwargs: 1)
    payload = {
        "amt": 1250.0,
        "hour": 2,
        "day_of_week": 5,
        "age": 34,
        "distance_km": 140.0,
        "city_pop": 50000,
        "mins_since_last_tx": 5.0,
        "amt_vs_avg_ratio": 8.5,
        "category": "shopping_net",
        "gender": "F",
        "threshold": 0.5,
    }
    resp = client.post("/score", json=payload)
    if Path("models/fraud_bundle.joblib").exists():
        assert resp.status_code == 200
        data = resp.json()
        assert "fraud_probability" in data
        assert data["decision"] in ("APPROVE", "2FA / REVIEW", "BLOCK")
        assert data["transaction_id"] == 1
    else:
        assert resp.status_code == 503


def test_api_score_validation_error():
    resp = client.post(
        "/score",
        json={
            "amt": -10.0,
            "hour": 25,
            "day_of_week": 5,
            "age": 34,
            "distance_km": 10.0,
            "category": "shopping_net",
        },
    )
    assert resp.status_code == 422


def test_api_score_missing_bundle_returns_503(monkeypatch):
    monkeypatch.setattr(api, "bundle", None)
    resp = client.post(
        "/score",
        json={
            "amt": 100.0,
            "hour": 12,
            "day_of_week": 1,
            "age": 30,
            "distance_km": 5.0,
            "category": "grocery_pos",
        },
    )
    assert resp.status_code == 503


def test_tx_override_persistence(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "override_test.db")
    resp = client.post("/api/transactions/tx_abc123/override", json={"status": "Approved"})
    assert resp.status_code == 200
    assert resp.json() == {"txHash": "tx_abc123", "status": "Approved", "persisted": True}
    assert db.get_tx_overrides() == {"tx_abc123": "Approved"}


def test_api_dashboard_and_stream(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "dash_test.db")
    resp = client.get("/api/dashboard?model=rf-ensemble-v1&threshold=0.75&range=7D&limit=15")
    if Path("models/fraud_bundle.joblib").exists() and Path("data/sample_stream.csv").exists():
        assert resp.status_code == 200
        data = resp.json()
        assert "kpis" in data
        assert len(data["transactions"]) > 0
        assert len(data["shapSignals"]) > 0
        assert len(data["rulesSummary"]) == 4
        assert len(data["entityCluster"]["nodes"]) > 0
        assert len(data["modelComparison"]) == 2

        hgb_resp = client.get("/api/dashboard?model=hgb-gradient-v1&threshold=0.75&range=7D&limit=15")
        assert hgb_resp.status_code == 200
        assert hgb_resp.json()["model"] == "hgb-gradient-v1"

        stream_resp = client.get("/api/stream/next?seq=0&model=rf-ensemble-v1&threshold=0.75")
        assert stream_resp.status_code == 200
        assert "transaction" in stream_resp.json()
    else:
        assert resp.status_code in (404, 503)
