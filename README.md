# Pulse

Monitor local de CPU, memória e armazenamento. O painel exibe leituras reais, permite pausar o gráfico e exportar o intervalo visível em CSV. Funciona sem conta e sem serviços de telemetria.

[Abrir no navegador](https://castromdev.github.io/pulse/) para explorar dados simulados ou analisar um CSV real exportado pelo aplicativo. A leitura do arquivo ocorre no próprio navegador. Para gerar os arquivos do site em `docs/`, execute `python build_static.py`.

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
```

Os testes usam séries de leituras artificiais para verificar os limites de alerta e um banco temporário para testar o histórico.
