"""SQLite transaction logging and analyst feedback storage."""

import sqlite3
from pathlib import Path

DB_PATH = Path("fraud_logs.db")


def _get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            amt REAL NOT NULL,
            category TEXT NOT NULL,
            hour INTEGER NOT NULL,
            distance_km REAL NOT NULL,
            fraud_probability REAL NOT NULL,
            is_anomaly INTEGER NOT NULL,
            decision TEXT NOT NULL,
            analyst_label TEXT DEFAULT 'Pending',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tx_overrides (
            tx_hash TEXT PRIMARY KEY,
            status TEXT NOT NULL,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.commit()
    return conn


def log_transaction(
    amt: float,
    category: str,
    hour: int,
    distance_km: float,
    fraud_probability: float,
    is_anomaly: bool,
    decision: str,
) -> int:
    with _get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO transactions
                (amt, category, hour, distance_km, fraud_probability, is_anomaly, decision)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (amt, category, hour, distance_km, fraud_probability, int(is_anomaly), decision),
        )
        conn.commit()
        return int(cur.lastrowid)


def get_recent_logs(limit: int = 100) -> list[dict]:
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM transactions ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(r) for r in rows]


def update_analyst_label(tx_id: int, label: str) -> None:
    with _get_conn() as conn:
        conn.execute(
            "UPDATE transactions SET analyst_label = ? WHERE id = ?", (label, tx_id)
        )
        conn.commit()


def save_tx_override(tx_hash: str, status: str) -> None:
    with _get_conn() as conn:
        conn.execute(
            """
            INSERT INTO tx_overrides (tx_hash, status, updated_at)
            VALUES (?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(tx_hash) DO UPDATE SET
                status = excluded.status,
                updated_at = CURRENT_TIMESTAMP
            """,
            (tx_hash, status),
        )
        conn.commit()


def get_tx_overrides() -> dict[str, str]:
    with _get_conn() as conn:
        rows = conn.execute("SELECT tx_hash, status FROM tx_overrides").fetchall()
        return {str(r["tx_hash"]): str(r["status"]) for r in rows}
