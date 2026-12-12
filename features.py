"""Shared geospatial and behavioral feature engineering for training and inference."""

import numpy as np
import pandas as pd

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
    """Compute great-circle distance in kilometers between two lat/lon pairs."""
    earth_radius_km = 6371.0
    lat1, lon1, lat2, lon2 = map(np.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = np.sin(dlat / 2.0) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon / 2.0) ** 2
    return 2.0 * earth_radius_km * np.arcsin(np.sqrt(a))


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Transform raw Sparkov transaction rows into model-ready feature columns."""
    df = df.copy()
    tx_dt = pd.to_datetime(df["trans_date_trans_time"])
    dob_dt = pd.to_datetime(df["dob"])
    df["_tx_dt"] = tx_dt

    # Sort by cardholder and timestamp to compute velocity and spend-ratio features.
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
