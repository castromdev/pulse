const CSV_HEADER =
  "time_utc,cpu_pct,ram_pct,disk_pct,available_memory_bytes,free_disk_bytes";
const SAMPLE_SECONDS = 3;
const $ = (s) => document.querySelector(s);
const buttons = [...document.querySelectorAll(".channels button")];
const colors = ["#c4ff57", "#78dce8", "#ffaf68"];
const clock = (t) => new Date(1000 * t).toLocaleTimeString("pt-BR");
const gb = (n) => (n / 2 ** 30).toFixed(1).replace(".", ",") + " GiB";
let channel = 0,
  paused = false,
  records = [],
  last,
  version = 0;
const canvas = $("canvas");
function plot() {
  if (!records.length) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = devicePixelRatio;
  canvas.width = w * d;
  canvas.height = h * d;
  const ctx = canvas.getContext("2d");
  ctx.scale(d, d);
  ctx.strokeStyle = "#353c36";
  for (let i = 0; i <= 24; i++) {
    ctx.beginPath();
    ctx.moveTo((i * w) / 24, 0);
    ctx.lineTo((i * w) / 24, h);
    ctx.stroke();
  }
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (i * h) / 4);
    ctx.lineTo(w, (i * h) / 4);
    ctx.stroke();
  }
  const end = records.at(-1)[0],
    range = Number($("select").value) * SAMPLE_SECONDS;
  const values = records.map((row) => row[channel + 1]);
  let previous = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = ctx.fillStyle = colors[channel];
  ctx.beginPath();
  records.forEach(([t], i) => {
    const x = 4 + (w - 8) * (1 - (end - t) / range),
      y = 4 + (h - 8) * (1 - values[i] / 100);
    if (t - previous > 7) {
      ctx.moveTo(x, y);
      ctx.fillRect(x - 1, y - 1, 3, 3);
    } else ctx.lineTo(x, y);
    if (i === records.length - 1) {
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    previous = t;
  });
  $("#stats").textContent =
    records.length +
    " leituras · média " +
    (values.reduce((a, b) => a + b) / values.length).toFixed(1) +
    "% · pico " +
    Math.max(...values) +
    "%";
  canvas.setAttribute(
    "aria-label",
    $("#title").textContent + " — " + $("#stats").textContent,
  );
}
buttons.forEach(
  (btn, i) =>
    (btn.onclick = () => {
      channel = i;
      document.documentElement.style.setProperty("--signal", colors[i]);
      buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn));
      $("#title").textContent = [
        "Uso de CPU",
        "Memória em uso",
        "Disco em uso",
      ][i];
      plot();
    }),
);
function renderMetrics(data, limit) {
  last = data.samples.at(-1);
  records = data.samples.filter(
    (r) => last[0] - r[0] <= limit * SAMPLE_SECONDS,
  );
  const desc = [
    data.threads ? data.threads + " threads" : "Processador",
    gb(last[4]) + " livres",
    gb(last[5]) + " livres",
  ];
  buttons.forEach((b, i) => {
    b.querySelector("strong").textContent =
      last[i + 1].toFixed(1).replace(".", ",") + "%";
    b.querySelector("small").textContent = desc[i];
  });
  $("#status").textContent = data.label || "Ao vivo";
  $("time").textContent = clock(last[0]);
  $("#system").textContent =
    data.description ||
    data.system +
      " / " +
      data.architecture +
      " · " +
      gb(data.memory) +
      " RAM · " +
      gb(data.volume) +
      " disco";
  const alerts = data.alerts.length
    ? data.alerts
    : ["Nenhum limite de alerta atingido nas leituras disponíveis."];
  if ($("#alerts").textContent !== alerts.join(""))
    $("#alerts").replaceChildren(
      ...alerts.map((text) => {
        const p = document.createElement("p");
        p.textContent = text;
        return p;
      }),
    );
  $("#exportCsv").disabled = false;
  plot();
}

async function update() {
  if (paused || document.hidden) return;
  const id = ++version,
    n = Number($("select").value);
  try {
    const data = await getMetrics(n);
    if (id !== version) return;
    renderMetrics(data, n);
  } catch {
    if (id === version) $("#status").textContent = "Sem conexão";
  }
}
$("#pause").onclick = () => {
  paused = !paused;
  version++;
  $("select").disabled = paused;
  $("#pause").textContent = paused ? "▶ Retomar" : "Ⅱ Pausar";
  $("#status").textContent = paused ? "Pausado" : "Conectando";
  update();
};
$("#exportCsv").onclick = () => {
  const csv = [
    CSV_HEADER,
    ...records.map(([t, ...r]) =>
      [new Date(t * 1000).toISOString(), ...r].join(","),
    ),
  ].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "pulse-" + last[0] + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("select").onchange = update;
window.addEventListener("resize", plot);
document.addEventListener("visibilitychange", update);
update();
setInterval(update, SAMPLE_SECONDS * 1000);
