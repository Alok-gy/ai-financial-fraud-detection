"""Train supervised fraud classifiers and unsupervised anomaly detector on Sparkov dataset."""

from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from imblearn.under_sampling import RandomUnderSampler
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    HistGradientBoostingClassifier,
    IsolationForest,
    RandomForestClassifier,
)
from sklearn.inspection import permutation_importance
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

from features import CATEGORICAL_FEATURES, NUMERIC_FEATURES, engineer_features


def _evaluate_classifier(model, X_test: np.ndarray, y_test: pd.Series) -> dict:
    """Compute evaluation metrics and subsampled ROC/PR curves on test data."""
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]

    fpr, tpr, _ = roc_curve(y_test, y_prob)
    prec_c, rec_c, _ = precision_recall_curve(y_test, y_prob)
    step_roc = max(1, len(fpr) // 60)
    step_pr = max(1, len(prec_c) // 60)

    return {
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
    feature_names = preprocessor.get_feature_names_out().tolist()

    # Undersample normal transactions (10:1) for supervised training
    rus = RandomUnderSampler(random_state=42, sampling_strategy=0.1)
    X_train_res, y_train_res = rus.fit_resample(X_train, y_train)

    # 1. Supervised Random Forest Classifier
    print("Training RandomForestClassifier...")
    rf_model = RandomForestClassifier(n_estimators=100, random_state=42, n_jobs=-1)
    rf_model.fit(X_train_res, y_train_res)
    metrics = _evaluate_classifier(rf_model, X_test, y_test)
    importances = sorted(
        zip(feature_names, rf_model.feature_importances_.tolist()),
        key=lambda x: x[1],
        reverse=True,
    )[:15]

    # 2. Supervised HistGradientBoosting Classifier
    print("Training HistGradientBoostingClassifier...")
    hgb_model = HistGradientBoostingClassifier(
        max_iter=150, learning_rate=0.08, max_depth=6, random_state=42
    )
    hgb_model.fit(X_train_res, y_train_res)
    hgb_metrics = _evaluate_classifier(hgb_model, X_test, y_test)

    rng = np.random.default_rng(42)
    perm_idx = rng.choice(len(X_test), size=min(12000, len(X_test)), replace=False)
    perm = permutation_importance(
        hgb_model,
        X_test[perm_idx],
        y_test.iloc[perm_idx],
        n_repeats=3,
        random_state=42,
        scoring="average_precision",
        n_jobs=-1,
    )
    perm_means = np.clip(perm.importances_mean, 0.0, None)
    perm_sum = float(perm_means.sum()) or 1.0
    hgb_importances = sorted(
        zip(feature_names, (perm_means / perm_sum).tolist()),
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

    # 3. Unsupervised Anomaly Detector (Isolation Forest on normal transactions)
    normal_train = X_train[y_train.values == 0]
    if len(normal_train) > 100000:
        idx = rng.choice(len(normal_train), size=100000, replace=False)
        normal_train = normal_train[idx]

    iso_model = IsolationForest(
        n_estimators=100, contamination=0.005, random_state=42, n_jobs=-1
    )
    iso_model.fit(normal_train)

    Path("models").mkdir(exist_ok=True)
    bundle = {
        "preprocessor": preprocessor,
        "feature_names": feature_names,
        "rf_model": rf_model,
        "hgb_model": hgb_model,
        "iso_model": iso_model,
        "categories": sorted(X_train_raw["category"].unique().tolist()),
        "metrics": metrics,
        "hgb_metrics": hgb_metrics,
        "feature_importances": importances,
        "hgb_feature_importances": hgb_importances,
        "category_fraud_rate": category_fraud_rate,
        "hourly_fraud_rate": hourly_fraud_rate,
        "sample_normal": X_train_raw[y_train.values == 0].iloc[0].to_dict(),
        "sample_fraud": X_train_raw[y_train.values == 1].iloc[0].to_dict(),
    }
    joblib.dump(bundle, "models/fraud_bundle.joblib")

    print("Saved models/fraud_bundle.joblib")
    print(
        f"[RandomForest] Precision: {metrics['precision']:.4f} | Recall: {metrics['recall']:.4f} | "
        f"ROC-AUC: {metrics['roc_auc']:.4f} | PR-AUC: {metrics['pr_auc']:.4f}"
    )
    print(
        f"[HistGradientBoosting] Precision: {hgb_metrics['precision']:.4f} | Recall: {hgb_metrics['recall']:.4f} | "
        f"ROC-AUC: {hgb_metrics['roc_auc']:.4f} | PR-AUC: {hgb_metrics['pr_auc']:.4f}"
    )


if __name__ == "__main__":
    main()
