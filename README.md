<kbd><a href="https://castromdev.github.io/pulse/"><img src="screenshots/cover.png" alt="Pulse in a desktop browser" width="100%"></a></kbd>

<br>
<br>

<p align="center">
  <a href="https://castromdev.github.io/pulse/"><b>Open website</b></a> •
  <a href="https://github.com/castromdev/pulse/tree/main"><b>Source code</b></a> •
  <a href="#executar"><b>Run locally (PT)</b></a>
</p>

---

## Pulse

**Python · FastAPI · SQLite · Canvas**

Pulse charts CPU, memory and disk usage over time. Open the website to explore simulated readings, or load a CSV from the local monitor. Your file stays in the browser.

## How it looks

- Switch between three minutes, fifteen minutes and one hour of readings.
- Pause the chart to inspect a spike and export the visible interval as CSV.
- Run the Python server locally to collect real readings from your computer.

<div align="center">
  <kbd><img src="screenshots/home.png" width="31%" alt="CPU activity"></kbd>
  <kbd><img src="screenshots/review.png" width="31%" alt="Memory usage"></kbd>
  <kbd><img src="screenshots/detail.png" width="31%" alt="Disk usage"></kbd>
</div>

<br>

<details>
<summary>See full screenshots</summary>

  <kbd><img src="screenshots/home.png" width="100%" alt="CPU activity"></kbd>
  <kbd><img src="screenshots/review.png" width="100%" alt="Memory usage"></kbd>
  <kbd><img src="screenshots/detail.png" width="100%" alt="Disk usage"></kbd>

</details>

## Contributing

[Open an issue](https://github.com/castromdev/pulse/issues/new) with the steps to reproduce the problem, your browser and what you expected to see. Remove personal data from screenshots before sharing.

## Executar

Use Python 3.12. Na pasta do repositório, execute em um terminal macOS ou Linux.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python run.py
```

Abra [Pulse](http://127.0.0.1:8097/) e deixe a aba visível por 20 segundos. Alterne entre os três gráficos e compare a última leitura com o CSV. Para encerrar o servidor, use Control + C.

## Como funciona

O [painel em JavaScript](pulse/static/pulse.js) consulta `GET /metrics` a cada três segundos enquanto ativo. A [API FastAPI](pulse/app.py) usa psutil para medir a máquina que executa o servidor. O gráfico em Canvas marca os períodos sem amostras com lacunas. Pausar uma aba não interrompe outra que esteja coletando dados.

| Sinal | Quando aparece o aviso |
| --- | --- |
| CPU | Pelo menos 85% em cinco amostras consecutivas em até 30 segundos |
| Memória | Uso a partir de 90% |
| Disco | Uso a partir de 90% ou menos de 5 GiB disponíveis |

Os avisos indicam o que investigar. O programa não identifica nem encerra processos. As leituras agregadas ficam em `pulse/pulse.sqlite`. A cada nova coleta o sistema descarta leituras com mais de 24 horas. O arquivo está fora do controle de versão. Mantenha o servidor local, pois qualquer cliente com acesso ao painel consegue ler as métricas da máquina.

## Testar

```sh
python -m pip install -r requirements-test.txt
python -m pytest -q
node --test test_browser.mjs
```

O último comando requer Node.js e verifica a simulação e a leitura do CSV exportado. Os testes em Python usam séries de leituras artificiais para verificar os limites de alerta e um banco temporário para testar o histórico.

## Versão estática

Execute `python build_static.py` para gerar o site em `docs/`.
