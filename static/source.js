const importButton = document.querySelector("#importCsv");
const fileInput = document.querySelector("#csv");
const message = document.querySelector("#message");
let imported = null;

function exampleSample(t) {
  const step = t / 3;
  const peak = step % 83;
  const cpu = Math.min(
    99,
    24 +
      7 * Math.sin(step / 7) +
      5 * Math.sin(step * 2.3) +
      3 * Math.cos(step * 0.82) +
      68 * Math.exp(-((peak - 43) ** 2) / 13),
  );
  const memory = 58 + 6 * Math.sin(step / 40) + 0.5 * Math.sin(step);
  const disk = 71 + 0.6 * Math.cos(step / 80);
  return [
    t,
    ...[cpu, memory, disk].map((n) => Number(n.toFixed(1))),
    Math.round((1 - memory / 100) * 16 * 2 ** 30),
    Math.round((1 - disk / 100) * 512 * 2 ** 30),
  ];
}

function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const previousHeader =
    "hora_utc,cpu_pct,ram_pct,disco_pct,ram_livre_bytes,disco_livre_bytes";
  if (![CSV_HEADER, previousHeader].includes(header) || !lines.length)
    throw new Error(
      "Escolha um CSV exportado pelo Pulse com pelo menos uma leitura.",
    );
  return lines
    .map((line, i) => {
      const [date, ...fields] = line.split(",");
      const timestamp = Date.parse(date) / 1000;
      const values = fields.map(Number);
      if (
        !Number.isFinite(timestamp) ||
        fields.length !== 5 ||
        fields.some((v) => !v.trim()) ||
        values.some(
          (n, j) => !Number.isFinite(n) || n < 0 || (j < 3 && n > 100),
        )
      )
        throw new Error("Leitura inválida na linha " + (i + 2) + ".");
      return [timestamp, ...values];
    })
    .sort((a, b) => a[0] - b[0]);
}

function warnings(samples) {
  const latest = samples.at(-1);
  const alerts = [];
  if (
    samples.length >= 5 &&
    latest[0] - samples.at(-5)[0] <= 30 &&
    samples.slice(-5).every((r) => r[1] >= 85)
  )
    alerts.push("CPU em 85% ou mais nas últimas cinco leituras.");
  if (latest[2] >= 90) alerts.push("Uso de memória em 90% ou mais.");
  if (latest[3] >= 90 || latest[5] < 5 * 2 ** 30)
    alerts.push("Pouco espaço em disco.");
  return alerts;
}

function getMetrics(limit) {
  const end = Math.floor(Date.now() / 3000) * 3;
  const samples = imported
    ? imported.slice(-limit)
    : Array.from({ length: limit }, (_, i) =>
        exampleSample(end - (limit - i - 1) * 3),
      );
  return {
    samples,
    alerts: warnings(samples),
    label: imported ? "CSV local" : "Dados simulados",
    description: imported
      ? "CSV · processado neste navegador"
      : "Exemplo · 16 GiB RAM · 512 GiB disco",
  };
}

function setSource(rows) {
  imported = rows;
  message.textContent = rows
    ? "Arquivo aberto neste navegador. Nenhum dado foi enviado."
    : "Abra um CSV do Pulse para analisar suas próprias leituras.";
  document.querySelector("#pause").hidden = Boolean(rows);
  document.querySelector("#reset").hidden = !rows;
  paused = false;
  document.querySelector("#pause").textContent = "Ⅱ Pausar";
  document.querySelector("select").disabled = false;
  update();
}

importButton.hidden = false;
importButton.onclick = () => fileInput.click();
document.querySelector("#reset").onclick = () => setSource(null);
fileInput.onchange = async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = "";
  try {
    if (file.size > 2 * 1024 * 1024)
      throw new Error("Escolha um arquivo de até 2 MiB.");
    setSource(parseCsv(await file.text()));
  } catch (error) {
    message.textContent = error.message;
  }
};
document.title = "Pulse · Análise de desempenho";
document.querySelectorAll("[data-local]").forEach((el) => el.remove());
document
  .querySelectorAll("[data-browser]")
  .forEach((el) => (el.hidden = false));
