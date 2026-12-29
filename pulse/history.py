import sqlite3
import time
from contextlib import closing
from pathlib import Path

from .metrics import CPU_SAMPLE_COUNT, Sample, sample

DATABASE = Path(__file__).with_name("pulse.sqlite")
INTERVAL_SECONDS = 3
RETENTION_SECONDS = 24 * 60 * 60


def record_if_due(db: sqlite3.Connection, now: int):
    latest = db.execute("SELECT MAX(timestamp) FROM samples").fetchone()[0]
    if latest is not None and now - latest < INTERVAL_SECONDS:
        return
    db.execute("INSERT INTO samples VALUES (?, ?, ?, ?, ?, ?)", sample(now))
    db.execute("DELETE FROM samples WHERE timestamp < ?", (now - RETENTION_SECONDS,))


def recent_samples(limit: int) -> list[Sample]:
    with closing(sqlite3.connect(DATABASE)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS samples (
            timestamp INTEGER PRIMARY KEY, cpu REAL, memory REAL, disk REAL,
            available_memory INTEGER, free_disk INTEGER
        )""")
        db.execute("BEGIN IMMEDIATE")
        record_if_due(db, int(time.time()))
        rows = db.execute(
            "SELECT * FROM samples ORDER BY timestamp DESC LIMIT ?",
            (max(limit, CPU_SAMPLE_COUNT),),
        ).fetchall()
    return [Sample(*row) for row in reversed(rows)]
