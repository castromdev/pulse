from fastapi.testclient import TestClient
from pulse import app as pulse


def test_cpu():
    r = [(t, 87, 15, 20, 200, 15 * 1024**3) for t in range(0, 15, 3)]
    assert not pulse.diagnostico(r[:-1])
    assert "CPU" in pulse.diagnostico(r)[0]
    assert not pulse.diagnostico([(-100, *r[0][1:]), *r[1:]])


def test_ram_disco():
    assert len(pulse.diagnostico([(0, 1, 93, 50, 300, 1000)])) == 2


def test_historico(monkeypatch, tmp_path):
    monkeypatch.setattr(pulse, "DB", tmp_path / "teste.sqlite")
    cli = TestClient(pulse.app)
    r = cli.get("/medidas?limite=1").json()
    assert len(r["dados"]) == 1 and len(r["dados"][0]) == 6
    assert cli.get("/medidas?limite=1201").status_code == 422


def test_coleta_e_retencao(tmp_path, monkeypatch):
    monkeypatch.setattr(pulse, "DB", tmp_path / "tempo.sqlite")
    relogio = [100000]
    monkeypatch.setattr(pulse, "time", type("Clock", (), {"time": lambda: relogio[0]}))
    monkeypatch.setattr(pulse, "medir", lambda: (relogio[0], 5, 20, 10, 10**10, 10**11))
    assert len(pulse.medidas(60)["dados"]) == 1
    relogio[0] += 2
    assert len(pulse.medidas(60)["dados"]) == 1
    relogio[0] += 1
    assert len(pulse.medidas(60)["dados"]) == 2
    relogio[0] += 86401
    assert len(pulse.medidas(60)["dados"]) == 1
