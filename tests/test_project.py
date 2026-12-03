"""Unit and API tests for AI Financial Fraud & Anomaly Detection."""

from pathlib import Path
from fastapi import HTTPException

import api
import db
from train_models import haversine_km


def test_haversine_same_point():
    assert haversine_km(40.7128, -74.0060, 40.7128, -74.0060) == 0.0


def test_haversine_nyc_to_la():
    dist = haversine_km(40.7128, -74.0060, 34.0522, -118.2437)
    assert 3900 < dist < 4000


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
    r_root = api.root()
    assert "docs" in r_root

    r_health = api.health()
    assert r_health["status"] == "ok"


def test_api_score(tmp_path, monkeypatch):
    monkeypatch.setattr(api, "log_transaction", lambda **kwargs: 1)
    req = api.TransactionRequest(
        amt=1250.0,
        hour=2,
        day_of_week=5,
        age=34,
        distance_km=140.0,
        city_pop=50000,
        mins_since_last_tx=5.0,
        amt_vs_avg_ratio=8.5,
        category="shopping_net",
        gender="F",
        threshold=0.5,
    )
    if Path("models/fraud_bundle.joblib").exists():
        data = api.score_transaction(req)
        assert "fraud_probability" in data
        assert data["decision"] in ("APPROVE", "2FA / REVIEW", "BLOCK")
        assert data["transaction_id"] == 1
    else:
        try:
            api.score_transaction(req)
            assert False, "Expected HTTPException when bundle missing"
        except HTTPException as exc:
            assert exc.status_code == 503
