import platform
import time
from pathlib import Path

import psutil
from fastapi import FastAPI, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .history import recent_samples
from .metrics import alerts

ROOT = Path(__file__).resolve().parent
app = FastAPI(title="Pulse")
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")


@app.get("/")
def index():
    return FileResponse(ROOT / "index.html")


@app.get("/metrics")
def metrics(limit: int = Query(60, ge=1, le=1200)):
    samples = recent_samples(limit)
    return {
        "samples": samples[-limit:],
        "alerts": alerts(samples),
        "system": platform.system().replace("Darwin", "macOS"),
        "architecture": platform.machine(),
        "threads": psutil.cpu_count(),
        "memory": psutil.virtual_memory().total,
        "volume": psutil.disk_usage(Path.home()).total,
        "uptime": max(0, int(time.time() - psutil.boot_time())),
    }
