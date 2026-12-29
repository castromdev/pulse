"""Apenas métricas agregadas da máquina que executa este processo."""

import platform
import sqlite3
import time
from pathlib import Path
from threading import Lock

import psutil
from fastapi import FastAPI, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
DB = ROOT / "pulse.sqlite"
app = FastAPI(title="Pulse")
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
lock = Lock()


def medir():
    memoria = psutil.virtual_memory()
    disco = psutil.disk_usage(Path.home())
    return (
        int(time.time()),
        psutil.cpu_percent(interval=0.2),
        memoria.percent,
        round(100 * disco.used / disco.total, 1),
        memoria.available,
        disco.free,
    )


def diagnostico(rows):
    alertas = []
    if (
        len(rows) >= 5
        and rows[-1][0] - rows[-5][0] <= 30
        and all(r[1] >= 85 for r in rows[-5:])
    ):
        alertas.append(
            "CPU acima de 85% em cinco leituras. Consulte o monitor de processos para identificar a tarefa mais ativa."
        )
    if rows[-1][2] >= 90:
        alertas.append(
            "Pouca memória disponível. Salve seu trabalho e feche aplicações que não estiver usando."
        )
    if rows[-1][3] >= 90 or rows[-1][5] < 5 * 1024**3:
        alertas.append(
            "Pouco espaço livre no volume pessoal. Revise arquivos grandes e confira seus backups."
        )
    return alertas


@app.get("/")
def inicio():
    return FileResponse(ROOT / "index.html")


@app.get("/medidas")
def medidas(limite: int = Query(60, ge=1, le=1200)):
    with lock, sqlite3.connect(DB) as db:
        db.execute(
            "CREATE TABLE IF NOT EXISTS leitura (instante INTEGER PRIMARY KEY, cpu REAL, ram REAL, disco REAL, livre_ram INTEGER, livre_disco INTEGER)"
        )
        ultimo = db.execute("SELECT max(instante) FROM leitura").fetchone()[0]
        if not ultimo or time.time() - ultimo >= 3:
            db.execute("INSERT OR REPLACE INTO leitura VALUES (?,?,?,?,?,?)", medir())
            db.execute("DELETE FROM leitura WHERE instante < ?", (time.time() - 86400,))
        rows = db.execute(
            "SELECT * FROM leitura ORDER BY instante DESC LIMIT ?", (max(limite, 5),)
        ).fetchall()[::-1]
    return {
        "dados": rows[-limite:],
        "alertas": diagnostico(rows),
        "sistema": platform.system().replace("Darwin", "macOS"),
        "arquitetura": platform.machine(),
        "nucleos": psutil.cpu_count(),
        "memoria": psutil.virtual_memory().total,
        "volume": psutil.disk_usage(Path.home()).total,
        "ativo": max(0, int(time.time() - psutil.boot_time())),
    }
