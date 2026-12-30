import { run } from "kit";
const { run: R, article, T } = window.DEMO, $ = id => document.getElementById(id);
const text = $("texto"), clone = x => JSON.parse(JSON.stringify(x));
let forged = false;
const CHECKS = [["authentic", "trusted"], ["settlement"], ["delivery"]];
function check() {
  const i = clone(R.inputs);
  const receipt = JSON.parse(i.receiptDocument);
  if (forged) receipt.payload.amount = "1";
  i.now = Math.floor(Date.now() / 1000); i.responseBody = text.value;
  const v = run({ ...R, inputs: { ...i, reference: undefined, receiptDocument: undefined, receipt } });
  $("estado").textContent = v.valid ? T.ok : v.reason.level === "delivery" ? T.badText : T.badReceipt;
  document.body.dataset.valid = v.valid;
  CHECKS.forEach((l, n) => { const s = l.some(x => v.levels[x] === "fail") ? "fail" : l.every(x => v.levels[x] === "pass") ? "pass" : "none"; const e = $("c" + n); e.dataset.s = s; e.querySelector("i").textContent = T[s]; });
  $("importe").textContent = (Number(receipt.payload.amount) / 1e6).toString() + " USDC";
  $("falsificar").disabled = forged; $("restaurar").disabled = !forged && text.value === article;
  window.verdict = v;
}
text.value = article; text.addEventListener("input", check);
$("cambiar").onclick = () => { text.value = text.value.replace(T.word[0], T.word[1]); check(); };
$("falsificar").onclick = () => { forged = true; check(); };
$("restaurar").onclick = () => { forged = false; text.value = article; check(); };
$("descargar").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(R)], { type: "application/json" })); a.download = "run.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
check();
