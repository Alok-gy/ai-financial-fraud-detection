"""Train supervised fraud classifier and unsupervised anomaly detector on Sparkov dataset."""

from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from imblearn.under_sampling import RandomUnderSampler
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import (
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.preprocessing import OneHotEncoder, StandardScaler

NUMERIC_FEATURES = [
    "amt",
    "hour",
    "day_of_week",
    "age",
    "distance_km",
    "city_pop",
    "mins_since_last_tx",
    "amt_vs_avg_ratio",
]
CATEGORICAL_FEATURES = ["category", "gender"]


def haversine_km(lat1, lon1, lat2, lon2):
    r = 6371.0
    lat1, lon1, lat2, lon2 = map(np.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = np.sin(dlat / 2.0) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon / 2.0) ** 2
    return 2.0 * r * np.arcsin(np.sqrt(a))


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    tx_dt = pd.to_datetime(df["trans_date_trans_time"])
    dob_dt = pd.to_datetime(df["dob"])
    df["_tx_dt"] = tx_dt

    # Sort by cardholder and time to compute velocity/behavioral features
    if "cc_num" in df.columns:
        df = df.sort_values(["cc_num", "_tx_dt"])
        mins_since = (
            df.groupby("cc_num")["_tx_dt"].diff().dt.total_seconds().div(60.0).fillna(1440.0)
        )
        expanding_avg = (
            df.groupby("cc_num")["amt"]
            .expanding()
            .mean()
            .reset_index(level=0, drop=True)
            .clip(lower=1.0)
        )
        amt_ratio = (df["amt"].astype(float) / expanding_avg).clip(0.01, 50.0)
    else:
        mins_since = pd.Series(1440.0, index=df.index)
        amt_ratio = pd.Series(1.0, index=df.index)

    feat = pd.DataFrame(
        {
            "amt": df["amt"].astype(float),
            "hour": df["_tx_dt"].dt.hour,
            "day_of_week": df["_tx_dt"].dt.dayofweek,
            "age": (df["_tx_dt"].dt.year - dob_dt.dt.year).clip(18, 100),
            "distance_km": haversine_km(
                df["lat"], df["long"], df["merch_lat"], df["merch_long"]
            ),
            "city_pop": df["city_pop"].astype(float),
            "mins_since_last_tx": mins_since.clip(0.0, 10080.0),
            "amt_vs_avg_ratio": amt_ratio,
            "category": df["category"].astype(str),
            "gender": df["gender"].astype(str),
        },
        index=df.index,
    )
    return feat.sort_index()


def main() -> None:
    print("Loading fraudTrain.csv and fraudTest.csv...")
    train_df = pd.read_csv("fraudTrain.csv")
    test_df = pd.read_csv("fraudTest.csv")

    X_train_raw = engineer_features(train_df)
    y_train = train_df["is_fraud"].astype(int)

    X_test_raw = engineer_features(test_df)
    y_test = test_df["is_fraud"].astype(int)

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), CATEGORICAL_FEATURES),
        ]
    )

    X_train = preprocessor.fit_transform(X_train_raw)
    X_test = preprocessor.transform(X_test_raw)

    # 1. Supervised Fraud Classifier (Random Forest with 10:1 undersampling)
    rus = RandomUnderSampler(random_state=42, sampling_strategy=0.1)
    X_train_res, y_train_res = rus.fit_resample(X_train, y_train)

    rf_model = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
    rf_model.fit(X_train_res, y_train_res)

    y_pred = rf_model.predict(X_test)
    y_prob = rf_model.predict_proba(X_test)[:, 1]

    fpr, tpr, _ = roc_curve(y_test, y_prob)
    prec_c, rec_c, _ = precision_recall_curve(y_test, y_prob)
    step_roc = max(1, len(fpr) // 60)
    step_pr = max(1, len(prec_c) // 60)

    metrics = {
        "precision": float(precision_score(y_test, y_pred)),
        "recall": float(recall_score(y_test, y_pred)),
        "f1": float(f1_score(y_test, y_pred)),
        "roc_auc": float(roc_auc_score(y_test, y_prob)),
        "pr_auc": float(average_precision_score(y_test, y_prob)),
        "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
        "report": classification_report(y_test, y_pred),
        "test_size": int(len(y_test)),
        "fraud_count": int(y_test.sum()),
        "roc_curve": {"fpr": fpr[::step_roc].tolist(), "tpr": tpr[::step_roc].tolist()},
        "pr_curve": {"recall": rec_c[::step_pr].tolist(), "precision": prec_c[::step_pr].tolist()},
    }

    # Feature importances
    feature_names = preprocessor.get_feature_names_out().tolist()
    importances = sorted(
        zip(feature_names, rf_model.feature_importances_.tolist()),
        key=lambda x: x[1],
        reverse=True,
    )[:15]

    # Precompute analytics summaries for the dashboard
    analytics_df = X_train_raw[["category", "hour"]].copy()
    analytics_df["is_fraud"] = y_train.values
    category_fraud_rate = (
        analytics_df.groupby("category")["is_fraud"].mean().sort_values(ascending=False).to_dict()
    )
    hourly_fraud_rate = analytics_df.groupby("hour")["is_fraud"].mean().to_dict()

    # 2. Unsupervised Anomaly Detector (Isolation Forest on normal transactions)
    normal_train = X_train[y_train.values == 0]
    if len(normal_train) > 100000:
        rng = np.random.default_rng(42)
        idx = rng.choice(len(normal_train), size=100000, replace=False)
        normal_train = normal_train[idx]

    iso_model = IsolationForest(
        n_estimators=100, contamination=0.005, random_state=42, n_jobs=-1
    )
    iso_model.fit(normal_train)

    Path("models").mkdir(exist_ok=True)
    bundle = {
        "preprocessor": preprocessor,
        "rf_model": rf_model,
        "iso_model": iso_model,
        "categories": sorted(X_train_raw["category"].unique().tolist()),
        "metrics": metrics,
        "feature_importances": importances,
        "category_fraud_rate": category_fraud_rate,
        "hourly_fraud_rate": hourly_fraud_rate,
        "sample_normal": X_train_raw[y_train.values == 0].iloc[0].to_dict(),
        "sample_fraud": X_train_raw[y_train.values == 1].iloc[0].to_dict(),
    }
    joblib.dump(bundle, "models/fraud_bundle.joblib")

    print("Saved models/fraud_bundle.joblib")
    print(f"Precision: {metrics['precision']:.4f} | Recall: {metrics['recall']:.4f} | F1: {metrics['f1']:.4f}")
    print(f"ROC-AUC  : {metrics['roc_auc']:.4f} | PR-AUC: {metrics['pr_auc']:.4f}")


if __name__ == "__main__":
    main()
