"""FastAPI REST service for real-time AI Financial Fraud & Anomaly Detection."""

from pathlib import Path
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from db import log_transaction

BUNDLE_PATH = Path("models/fraud_bundle.joblib")

app = FastAPI(
    title="AI Financial Fraud & Anomaly Detection API",
    version="1.0.0",
)

bundle = joblib.load(BUNDLE_PATH) if BUNDLE_PATH.exists() else None


class TransactionRequest(BaseModel):
    amt: float = Field(..., ge=0)
    hour: int = Field(..., ge=0, le=23)
    day_of_week: int = Field(..., ge=0, le=6)
    age: int = Field(..., ge=18, le=100)
    distance_km: float = Field(..., ge=0)
    city_pop: float = Field(default=50000.0, ge=0)
    mins_since_last_tx: float = Field(default=1440.0, ge=0)
    amt_vs_avg_ratio: float = Field(default=1.0, gt=0)
    category: str
    gender: str = Field(default="F", pattern="^(M|F)$")
    threshold: float = Field(default=0.50, ge=0.05, le=0.99)


@app.get("/")
def root():
    return {
        "message": "AI Financial Fraud & Anomaly Detection API",
        "docs": "/docs",
        "health": "/health",
        "score_endpoint": "POST /score",
    }


@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": bundle is not None}


@app.post("/score")
def score_transaction(tx: TransactionRequest):
    if bundle is None:
        raise HTTPException(
            status_code=503,
            detail="Model bundle not found. Run `python train_models.py` first.",
        )

    row = pd.DataFrame(
        [
            {
                "amt": tx.amt,
                "hour": tx.hour,
                "day_of_week": tx.day_of_week,
                "age": tx.age,
                "distance_km": tx.distance_km,
                "city_pop": tx.city_pop,
                "mins_since_last_tx": tx.mins_since_last_tx,
                "amt_vs_avg_ratio": tx.amt_vs_avg_ratio,
                "category": tx.category,
                "gender": tx.gender,
            }
        ]
    )

    X = bundle["preprocessor"].transform(row)
    fraud_prob = float(bundle["rf_model"].predict_proba(X)[0, 1])
    anomaly_flag = int(bundle["iso_model"].predict(X)[0])
    anomaly_score = float(-bundle["iso_model"].decision_function(X)[0])

    if fraud_prob >= tx.threshold:
        decision = "BLOCK"
    elif fraud_prob >= tx.threshold * 0.6 or anomaly_flag == -1:
        decision = "2FA / REVIEW"
    else:
        decision = "APPROVE"

    tx_id = log_transaction(
        amt=tx.amt,
        category=tx.category,
        hour=tx.hour,
        distance_km=tx.distance_km,
        fraud_probability=round(fraud_prob, 4),
        is_anomaly=(anomaly_flag == -1),
        decision=decision,
    )

    return {
        "transaction_id": tx_id,
        "fraud_probability": round(fraud_prob, 4),
        "is_anomaly": anomaly_flag == -1,
        "anomaly_score": round(anomaly_score, 4),
        "decision": decision,
    }
