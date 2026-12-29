from fastapi.testclient import TestClient

from pulse import history
from pulse.app import app
from pulse.metrics import Sample, alerts


def reading(timestamp, cpu=85, memory=15, disk=20, free=15 * 1024**3):
    return Sample(timestamp, cpu, memory, disk, 200, free)


def test_cpu_requires_five_consecutive_recent_samples():
    samples = [reading(t) for t in range(0, 15, 3)]
    assert not alerts(samples[:-1])
    assert "CPU" in alerts(samples)[0]
    assert not alerts([reading(-100), *samples[1:]])
    assert not alerts([reading(0, 84), *samples[1:]])


def test_memory_and_disk_alerts():
    assert len(alerts([reading(0, memory=93, free=1000)])) == 2
    assert len(alerts([reading(0, disk=90)])) == 1
    assert not alerts([])


def test_metrics_limit(monkeypatch, tmp_path):
    monkeypatch.setattr(history, "DATABASE", tmp_path / "test.sqlite")
    client = TestClient(app)
    samples = client.get("/metrics?limit=1").json()["samples"]
    assert len(samples) == 1 and len(samples[0]) == 6
    assert client.get("/metrics?limit=1201").status_code == 422


def test_sampling_interval_and_retention(tmp_path, monkeypatch):
    monkeypatch.setattr(history, "DATABASE", tmp_path / "test.sqlite")
    monkeypatch.setattr(history, "sample", reading)
    for now, count in [(100000, 1), (100002, 1), (100003, 2), (186404, 1)]:
        monkeypatch.setattr(history.time, "time", lambda now=now: now)
        assert len(history.recent_samples(60)) == count
