from pathlib import Path
from typing import NamedTuple

import psutil

CPU_THRESHOLD = 85
CPU_SAMPLE_COUNT = 5
CPU_WINDOW_SECONDS = 30
MEMORY_THRESHOLD = 90
DISK_THRESHOLD = 90
MIN_FREE_BYTES = 5 * 1024**3


class Sample(NamedTuple):
    timestamp: int
    cpu: float
    memory: float
    disk: float
    available_memory: int
    free_disk: int


def sample(now: int) -> Sample:
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage(Path.home())
    return Sample(
        now,
        psutil.cpu_percent(interval=0.2),
        memory.percent,
        round(100 * disk.used / disk.total, 1),
        memory.available,
        disk.free,
    )


def sustained_cpu(samples: list[Sample]) -> bool:
    recent = samples[-CPU_SAMPLE_COUNT:]
    if len(recent) < CPU_SAMPLE_COUNT:
        return False
    if recent[-1].timestamp - recent[0].timestamp > CPU_WINDOW_SECONDS:
        return False
    return all(row.cpu >= CPU_THRESHOLD for row in recent)


def alerts(samples: list[Sample]) -> list[str]:
    if not samples:
        return []
    latest = samples[-1]
    warnings = []
    if sustained_cpu(samples):
        warnings.append(
            "CPU em 85% ou mais em cinco leituras. Consulte o monitor de processos para identificar a tarefa mais ativa."
        )
    if latest.memory >= MEMORY_THRESHOLD:
        warnings.append(
            "Pouca memória disponível. Salve seu trabalho e feche aplicações que não estiver usando."
        )
    if latest.disk >= DISK_THRESHOLD or latest.free_disk < MIN_FREE_BYTES:
        warnings.append(
            "Pouco espaço livre no volume pessoal. Revise arquivos grandes e confira seus backups."
        )
    return warnings
