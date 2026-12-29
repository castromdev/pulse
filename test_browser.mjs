import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
import test from "node:test";

const elements = new Map();
function element(id) {
  if (!elements.has(id))
    elements.set(id, {
      style: {},
      querySelector: element,
      getContext: () => new Proxy({}, { get: () => () => {} }),
      setAttribute() {},
      replaceChildren() {},
      click() {},
    });
  return elements.get(id);
}
let csv;
element("select").value = "60";
const browser = vm.createContext({
  document: {
    querySelector: element,
    querySelectorAll: () => [],
    createElement: element,
    addEventListener() {},
  },
  window: { addEventListener() {} },
  devicePixelRatio: 1,
  Blob,
  URL: {
    createObjectURL: (blob) => {
      csv = blob;
    },
  },
  setInterval() {},
  setTimeout() {},
});
for (const file of ["browser.js", "pulse/static/pulse.js"]) {
  vm.runInContext(readFileSync(file, "utf8"), browser);
}
test("sample data is labelled and stays in range", () => {
  const data = browser.getMetrics(1200);
  assert.equal(data.label, "Dados simulados");
  assert.equal(data.samples.length, 1200);
  assert.ok(
    data.samples.every((row) =>
      row.slice(1, 4).every((n) => n >= 0 && n <= 100),
    ),
  );
});
test("exported CSV can be reopened without a server", async () => {
  const data = browser.getMetrics(60);
  browser.renderMetrics(data, 60);
  element("#exportCsv").onclick();
  const text = await csv.text();
  assert.deepEqual(browser.parseCsv(text), data.samples);
  assert.throws(() => browser.parseCsv(text + "\ninvalid"));
});
