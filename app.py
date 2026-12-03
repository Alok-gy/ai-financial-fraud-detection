"""Streamlit Dashboard for AI Financial Fraud & Anomaly Detection (Sparkov Dataset)."""

import time
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
import streamlit as st

from db import get_recent_logs, log_transaction, update_analyst_label

st.set_page_config(
    page_title="AI Financial Fraud & Anomaly Detection",
    page_icon="🛡️",
    layout="wide",
)

BUNDLE_PATH = Path("models/fraud_bundle.joblib")
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


@st.cache_resource
def load_bundle():
    if not BUNDLE_PATH.exists():
        return None
    return joblib.load(BUNDLE_PATH)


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


def score_features(df_feat: pd.DataFrame, bundle: dict, threshold: float) -> pd.DataFrame:
    X = bundle["preprocessor"].transform(df_feat)
    fraud_prob = bundle["rf_model"].predict_proba(X)[:, 1]
    anomaly_flag = bundle["iso_model"].predict(X)
    anomaly_score = -bundle["iso_model"].decision_function(X)

    decisions = []
    for p, a in zip(fraud_prob, anomaly_flag):
        if p >= threshold:
            decisions.append("BLOCK")
        elif p >= threshold * 0.6 or a == -1:
            decisions.append("2FA / REVIEW")
        else:
            decisions.append("APPROVE")

    out = df_feat.copy()
    out["Fraud_Probability"] = fraud_prob.round(4)
    out["Anomaly_Score"] = anomaly_score.round(4)
    out["Is_Anomaly"] = anomaly_flag == -1
    out["Decision"] = decisions
    return out


def explain_transaction(row: pd.Series) -> list[str]:
    reasons = []
    if row["amt"] >= 300:
        reasons.append(f"High transaction amount (${row['amt']:,.2f})")
    if row["amt_vs_avg_ratio"] >= 3.0:
        reasons.append(f"Amount is {row['amt_vs_avg_ratio']:.1f}x higher than cardholder average")
    if row["hour"] in (22, 23, 0, 1, 2, 3, 4):
        reasons.append(f"Late-night transaction ({int(row['hour']):02d}:00)")
    if row["distance_km"] >= 80:
        reasons.append(f"Large distance from home to merchant ({row['distance_km']:.1f} km)")
    if row["mins_since_last_tx"] <= 15:
        reasons.append(f"Rapid repeat transaction ({row['mins_since_last_tx']:.1f} mins since last)")
    if row["Is_Anomaly"]:
        reasons.append("Flagged as statistical outlier by Isolation Forest")
    if not reasons:
        reasons.append("Transaction patterns align with normal cardholder behavior")
    return reasons


st.title("🛡️ AI Financial Fraud & Anomaly Detection")
st.caption("Supervised Random Forest + Unsupervised Isolation Forest + Velocity & Explainability")

bundle = load_bundle()
if bundle is None:
    st.error("Model bundle not found at `models/fraud_bundle.joblib`.")
    st.info("Run `python train_models.py` first to train and save the models.")
    st.stop()

threshold = st.sidebar.slider(
    "Fraud Block Threshold", min_value=0.10, max_value=0.95, value=0.50, step=0.05
)
st.sidebar.markdown("---")
st.sidebar.subheader("Model Performance (fraudTest.csv)")
m = bundle["metrics"]
st.sidebar.metric("ROC-AUC", f"{m['roc_auc']:.4f}")
st.sidebar.metric("PR-AUC", f"{m['pr_auc']:.4f}")
st.sidebar.metric("Precision (Fraud)", f"{m['precision']:.2%}")
st.sidebar.metric("Recall (Fraud)", f"{m['recall']:.2%}")
st.sidebar.metric("F1 Score", f"{m['f1']:.4f}")

tab1, tab2, tab3, tab4, tab5, tab6 = st.tabs(
    [
        "Single Transaction",
        "Batch CSV Scoring",
        "Visual Analytics",
        "Model Metrics",
        "Analyst Review",
        "Live Stream",
    ]
)

with tab1:
    st.subheader("Score a Single Transaction")
    preset = st.radio("Load Preset", ["Normal Transaction", "Known Fraud Sample"], horizontal=True)
    base = bundle["sample_normal"] if preset == "Normal Transaction" else bundle["sample_fraud"]
    categories = bundle["categories"]

    col1, col2 = st.columns(2)
    with col1:
        amt = st.number_input(
            "Transaction Amount ($)",
            min_value=0.0,
            value=float(base["amt"]),
            step=10.0,
            help="Dollar amount of the purchase.",
        )
        cat_idx = categories.index(base["category"]) if base["category"] in categories else 0
        category = st.selectbox(
            "Merchant Category",
            categories,
            index=cat_idx,
            help="Type of store or online merchant.",
        )
        distance_km = st.number_input(
            "Distance from Home (km)",
            min_value=0.0,
            value=float(round(base["distance_km"], 2)),
            step=5.0,
            help="Distance between cardholder's home and the merchant.",
        )
    with col2:
        hour = st.slider(
            "Hour of Day (0 = Midnight, 12 = Noon)",
            0,
            23,
            int(base["hour"]),
        )
        day_name = st.selectbox("Day of Week", DAYS, index=int(base["day_of_week"]))
        age = st.slider("Cardholder Age", 18, 100, int(base["age"]))

    with st.expander("Advanced Behavioral & Velocity Settings"):
        adv1, adv2, adv3 = st.columns(3)
        with adv1:
            mins_since = st.number_input(
                "Minutes Since Last Transaction",
                min_value=0.0,
                value=float(round(base["mins_since_last_tx"], 1)),
                step=5.0,
                help="Lower values (e.g. < 15 mins) indicate rapid repeat spending.",
            )
        with adv2:
            amt_ratio = st.number_input(
                "Amount vs. Cardholder Average (x)",
                min_value=0.01,
                value=float(round(base["amt_vs_avg_ratio"], 2)),
                step=0.5,
                help="e.g., 5.0 means 5x larger than the customer's usual spend.",
            )
        with adv3:
            gender = st.selectbox(
                "Cardholder Gender",
                ["F", "M"],
                index=0 if base["gender"] == "F" else 1,
            )
        city_pop = float(base["city_pop"])

    tx_df = pd.DataFrame(
        [
            {
                "amt": amt,
                "hour": hour,
                "day_of_week": DAYS.index(day_name),
                "age": age,
                "distance_km": distance_km,
                "city_pop": city_pop,
                "mins_since_last_tx": mins_since,
                "amt_vs_avg_ratio": amt_ratio,
                "category": category,
                "gender": gender,
            }
        ]
    )
    scored = score_features(tx_df, bundle, threshold).iloc[0]

    c1, c2, c3 = st.columns(3)
    c1.metric("Fraud Probability", f"{scored['Fraud_Probability']:.2%}")
    c2.metric("Anomaly Detected", "Yes ⚠️" if scored["Is_Anomaly"] else "No ✅")
    c3.metric("Recommended Action", scored["Decision"])

    if scored["Decision"] == "BLOCK":
        st.error("🚨 **BLOCK TRANSACTION** — High fraud risk detected. Decline payment and alert cardholder.")
    elif scored["Decision"] == "2FA / REVIEW":
        st.warning("⚠️ **2FA / REVIEW** — Moderate risk or unusual anomaly. Request OTP / SMS verification.")
    else:
        st.success("✅ **APPROVE TRANSACTION** — Low risk. Safe to process payment.")

    st.markdown("**Risk Explanation:**")
    for reason in explain_transaction(scored):
        st.write(f"- {reason}")

    if st.button("Save Transaction to Audit Log"):
        tx_id = log_transaction(
            amt=float(amt),
            category=category,
            hour=int(hour),
            distance_km=float(distance_km),
            fraud_probability=float(scored["Fraud_Probability"]),
            is_anomaly=bool(scored["Is_Anomaly"]),
            decision=str(scored["Decision"]),
        )
        st.success(f"Logged transaction #{tx_id} to `fraud_logs.db`.")

with tab2:
    st.subheader("Batch Transaction Scoring (CSV)")
    st.write("Upload a Sparkov-format CSV (`trans_date_trans_time`, `category`, `amt`, `gender`, `city_pop`, `dob`, `lat`, `long`, `merch_lat`, `merch_long`).")
    uploaded = st.file_uploader("Choose a CSV file", type=["csv"])
    if uploaded is not None:
        df_up = pd.read_csv(uploaded)
        required = [
            "trans_date_trans_time", "category", "amt", "gender",
            "city_pop", "dob", "lat", "long", "merch_lat", "merch_long",
        ]
        missing = [c for c in required if c not in df_up.columns]
        if missing:
            st.error(f"Missing required columns: {missing}")
        else:
            feat_df = engineer_features(df_up)
            scored_df = score_features(feat_df, bundle, threshold)
            st.success(f"Scored {len(scored_df)} transactions.")
            st.dataframe(scored_df.head(100))
            st.download_button(
                "Download Scored CSV",
                scored_df.to_csv(index=False).encode("utf-8"),
                file_name="scored_transactions.csv",
                mime="text/csv",
            )

with tab3:
    st.subheader("Fraud Patterns & Feature Importance")
    col_a, col_b = st.columns(2)
    with col_a:
        st.markdown("**Fraud Rate by Merchant Category**")
        cat_df = pd.DataFrame(
            list(bundle["category_fraud_rate"].items()), columns=["Category", "Fraud_Rate"]
        ).set_index("Category")
        st.bar_chart(cat_df)
    with col_b:
        st.markdown("**Fraud Rate by Hour of Day**")
        hr_df = pd.DataFrame(
            sorted(bundle["hourly_fraud_rate"].items()), columns=["Hour", "Fraud_Rate"]
        ).set_index("Hour")
        st.line_chart(hr_df)

    st.markdown("**Top 15 Feature Importances (Random Forest)**")
    imp_df = pd.DataFrame(bundle["feature_importances"], columns=["Feature", "Importance"]).set_index("Feature")
    st.bar_chart(imp_df)

with tab4:
    st.subheader("Test Set Evaluation (fraudTest.csv)")
    col_r, col_p = st.columns(2)
    with col_r:
        st.markdown("**ROC Curve**")
        roc_df = pd.DataFrame(m["roc_curve"]).set_index("fpr")
        st.line_chart(roc_df)
    with col_p:
        st.markdown("**Precision-Recall Curve**")
        pr_df = pd.DataFrame(m["pr_curve"]).set_index("recall")
        st.line_chart(pr_df)

    st.text(m["report"])
    st.write("Confusion Matrix `[[TN, FP], [FN, TP]]`:")
    st.write(m["confusion_matrix"])

with tab5:
    st.subheader("Analyst Review & Feedback Loop")
    st.write("Review transactions logged from the Dashboard or FastAPI (`fraud_logs.db`) and label them for retraining.")
    logs = get_recent_logs(100)
    if not logs:
        st.info("No transactions logged yet. Score a transaction in Tab 1 and click 'Save Transaction to Audit Log', or call `POST /score`.")
    else:
        logs_df = pd.DataFrame(logs)
        s1, s2, s3, s4 = st.columns(4)
        s1.metric("Total Logged", len(logs_df))
        s2.metric("Pending Review", int((logs_df["analyst_label"] == "Pending").sum()))
        s3.metric("Confirmed Fraud", int((logs_df["analyst_label"] == "Confirmed Fraud").sum()))
        s4.metric("False Positives", int((logs_df["analyst_label"] == "False Positive").sum()))
        st.dataframe(logs_df, use_container_width=True)
        col_id, col_lbl, col_btn = st.columns([1, 2, 1])
        with col_id:
            selected_id = st.number_input("Transaction ID", min_value=1, value=int(logs[0]["id"]), step=1)
        with col_lbl:
            new_label = st.selectbox("Analyst Label", ["Confirmed Fraud", "False Positive", "Pending"])
        with col_btn:
            st.write("")
            st.write("")
            if st.button("Update Label"):
                update_analyst_label(int(selected_id), new_label)
                st.success(f"Updated transaction #{int(selected_id)} → {new_label}")
                st.rerun()

with tab6:
    st.subheader("Live Transaction Stream Simulator")
    st.write("Simulates real-time incoming transactions from `fraudTest.csv` (including real fraud attacks) and scores them live.")
    c_mode, c_cnt, c_del = st.columns(3)
    with c_mode:
        stream_mode = st.selectbox(
            "Stream Scenario",
            [
                "Mixed Stream (Includes Fraud Attacks)",
                "Heavy Fraud Attack (60% Fraud)",
                "Natural Random Sample",
            ],
        )
    with c_cnt:
        stream_count = st.slider("Transactions to stream", 10, 50, 20, step=5)
    with c_del:
        delay_sec = st.slider("Delay (seconds)", 0.1, 1.0, 0.2, step=0.1)

    if st.button("Start Live Stream"):
        test_path = Path("fraudTest.csv")
        sample_path = Path("data/sample_stream.csv")
        data_source = test_path if test_path.exists() else sample_path

        if not data_source.exists():
            st.error("Neither `fraudTest.csv` nor `data/sample_stream.csv` was found.")
        else:
            raw_slice = pd.read_csv(data_source, nrows=25000)
            feat_slice = engineer_features(raw_slice)
            feat_slice["Actual_Label"] = raw_slice["is_fraud"].astype(int).values

            fraud_pool = feat_slice[feat_slice["Actual_Label"] == 1]
            normal_pool = feat_slice[feat_slice["Actual_Label"] == 0]

            if stream_mode == "Mixed Stream (Includes Fraud Attacks)":
                n_fraud = min(len(fraud_pool), max(2, stream_count // 4))
                n_normal = stream_count - n_fraud
                sample_feat = pd.concat(
                    [
                        fraud_pool.sample(n=n_fraud, random_state=42),
                        normal_pool.sample(n=n_normal, random_state=42),
                    ]
                ).sample(frac=1, random_state=42)
            elif stream_mode == "Heavy Fraud Attack (60% Fraud)":
                n_fraud = min(len(fraud_pool), int(stream_count * 0.6))
                n_normal = stream_count - n_fraud
                sample_feat = pd.concat(
                    [
                        fraud_pool.sample(n=n_fraud, random_state=42),
                        normal_pool.sample(n=n_normal, random_state=42),
                    ]
                ).sample(frac=1, random_state=42)
            else:
                sample_feat = feat_slice.sample(n=stream_count, random_state=42)

            actual_labels = sample_feat["Actual_Label"].tolist()
            scored_stream = score_features(sample_feat.drop(columns=["Actual_Label"]), bundle, threshold)
            scored_stream["Actual"] = ["Fraud" if a == 1 else "Normal" for a in actual_labels]

            metrics_ph = st.empty()
            alert_ph = st.empty()
            table_ph = st.empty()
            alerts_log_ph = st.empty()

            rows_seen = []
            blocked_alerts = []
            approved = review = blocked = 0
            for _, row in scored_stream.iterrows():
                rows_seen.append(
                    {
                        "Amount ($)": round(float(row["amt"]), 2),
                        "Category": row["category"],
                        "Hour": int(row["hour"]),
                        "Distance (km)": round(float(row["distance_km"]), 1),
                        "Fraud Prob": f"{row['Fraud_Probability']:.2%}",
                        "Anomaly": "Yes" if row["Is_Anomaly"] else "No",
                        "Decision": row["Decision"],
                        "Actual": row["Actual"],
                    }
                )
                if row["Decision"] == "BLOCK":
                    blocked += 1
                    msg = f"🚨 BLOCKED: ${row['amt']:.2f} at {row['category']} (Prob: {row['Fraud_Probability']:.2%} | Actual: {row['Actual']})"
                    alert_ph.error(msg)
                    blocked_alerts.append(msg)
                elif row["Decision"] == "2FA / REVIEW":
                    review += 1
                    alert_ph.warning(f"⚠️ 2FA / REVIEW: ${row['amt']:.2f} at {row['category']} (Prob: {row['Fraud_Probability']:.2%})")
                else:
                    approved += 1
                    alert_ph.info(f"✅ APPROVED: ${row['amt']:.2f} at {row['category']} (Prob: {row['Fraud_Probability']:.2%})")

                with metrics_ph.container():
                    m1, m2, m3, m4 = st.columns(4)
                    m1.metric("Processed", len(rows_seen))
                    m2.metric("Approved", approved)
                    m3.metric("2FA / Review", review)
                    m4.metric("Blocked", blocked)

                table_ph.dataframe(pd.DataFrame(rows_seen[::-1]), use_container_width=True)
                if blocked_alerts:
                    alerts_log_ph.markdown("**Blocked Alerts Log:**\n" + "\n".join(f"- {a}" for a in blocked_alerts[::-1]))
                time.sleep(delay_sec)
