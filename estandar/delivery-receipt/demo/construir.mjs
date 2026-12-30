// Builds the demo: npm ci && node construir.mjs (Node.js 24 or later). Issues one receipt per language with the public kit and writes two self-contained pages.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), kit = [join(here, ".."), join(here, "../kit")].find(d => existsSync(join(d, "first-receipt.mjs")));
const modules = join(here, "node_modules");
const esbuild = createRequire(join(modules, "x.js"))("esbuild");
mkdirSync(join(here, "obra"), { recursive: true });
// The public verifier, unchanged except for where crypto comes from, the Node version check and stdin/stdout.
let src = readFileSync(join(kit, "adapters/node-crypto.mjs"), "utf8");
const swap = (a, b) => { const s = src.replace(a, b); if (s === src) throw new Error(`the kit changed: ${a}`); src = s; };
swap('from "node:crypto"', 'from "./cripto.mjs"'); swap('import { readFileSync } from "node:fs";', 'import { Buffer } from "./cripto.mjs";');
swap(/try \{\s*createPublicKey[\s\S]*?process\.exit\(2\);\s*\}/, ""); swap(/process\.stdout\.write\(.*\);\s*$/, "export { run };\n");
const T = {
  es: { other: ["en.html", "English"], title: "¿Es este el artículo que se entregó?", lead: "Un agente de IA compró este texto. El vendedor firmó un recibo con la huella de lo que envió. Cambie una palabra y compruébelo usted.",
    note: "Ejemplo: la empresa, la compra y el pago son inventados. Las firmas y la comprobación son reales y ocurren en su navegador.",
    text: "Texto recibido", edit: "Puede editarlo", change: "Cambiar una cifra", forge: "Falsificar el importe del recibo", restore: "Volver al original", receipt: "Recibo",
    rows: ["Vendedor", "Importe", "Huella del texto", "Firmas"], checks: ["Lo firmó el vendedor", "Coincide con el pago del ejemplo", "El texto es el entregado"],
    get: "Descargar para comprobarlo con el programa público", how: "Con Node 24 o posterior:", limits: "Qué no prueba", lim: "Que el artículo sea cierto o de buena calidad. El recibo es la palabra firmada del vendedor. El formato es una propuesta abierta en x402, todavía no adoptada.",
    js: { ok: "Sí. Es exactamente el texto entregado.", badText: "No. Este texto no es el que se entregó.", badReceipt: "El recibo fue alterado. No es válido.", pass: "Correcto", fail: "Falla", none: "No se comprueba", word: ["120", "210"] },
    article: "Los puertos del norte movieron 120 000 contenedores en noviembre\n\nEl tráfico creció un 4 % frente al mismo mes del año anterior, según el informe mensual de la asociación portuaria. El aumento se concentró en las rutas de alimentos refrigerados.\n\nLa asociación mantiene su previsión para el próximo trimestre.\n" },
  en: { other: ["index.html", "Español"], title: "Is this the article that was delivered?", lead: "An AI agent bought this text. The seller signed a receipt with the hash of what it sent. Change a word and check for yourself.",
    note: "Example: the company, the purchase and the payment are made up. The signatures and the check are real and run in your browser.",
    text: "Text received", edit: "You can edit it", change: "Change a figure", forge: "Forge the amount on the receipt", restore: "Back to the original", receipt: "Receipt",
    rows: ["Seller", "Amount", "Hash of the text", "Signatures"], checks: ["Signed by the seller", "Matches the example payment", "The text is what was delivered"],
    get: "Download to check it with the public program", how: "With Node 24 or later:", limits: "What it does not prove", lim: "That the article is true or good. A receipt is the seller's signed word. The format is an open x402 proposal, not adopted yet.",
    js: { ok: "Yes. This is exactly the text delivered.", badText: "No. This is not the text that was delivered.", badReceipt: "The receipt was altered. It is not valid.", pass: "Passes", fail: "Fails", none: "Not checked", word: ["120", "210"] },
    article: "Northern ports handled 120,000 containers in November\n\nTraffic rose 4% compared with the same month last year, according to the port association's monthly report. The increase came mainly from refrigerated food routes.\n\nThe association kept its forecast for the next quarter.\n" } };
const js = esbuild.buildSync({ entryPoints: [join(here, "pagina.mjs")], bundle: true, minify: true, format: "iife", write: false, nodePaths: [modules], alias: { kit: "./obra/kit.mjs" }, absWorkingDir: (writeFileSync(join(here, "obra/kit.mjs"), src.replaceAll('"./cripto.mjs"', '"../cripto.mjs"')), here) }).outputFiles[0].text.replaceAll("</script", "<\\/script");
const css = `:root{color-scheme:light dark;--b:#fbfafc;--p:#fff;--t:#1b1a22;--m:#625e6e;--l:#d9d5e1;--a:#5b2a9d;--ok:#11683f;--no:#b3261e}
@media(prefers-color-scheme:dark){:root{--b:#131218;--p:#1c1a23;--t:#eeecf3;--m:#aba6b8;--l:#3a3645;--a:#bd9bf0;--ok:#62cf98;--no:#ff8f85}}
*{box-sizing:border-box;margin:0}body{background:var(--b);color:var(--t);font:16px/1.5 system-ui,sans-serif}main{max-width:1080px;margin:auto;padding:28px 24px 48px}
nav{display:flex;justify-content:space-between;margin-bottom:28px}nav b{color:var(--a)}a{color:var(--a)}h1{font-size:clamp(28px,4.4vw,44px);line-height:1.1;letter-spacing:-.025em;text-wrap:balance;max-width:18em}
.lead{max-width:62ch;margin:12px 0 8px;font-size:18px}.note{color:var(--m);max-width:75ch;font-size:14px}.g{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:32px;margin-top:28px;align-items:start}
#estado{font-size:22px;font-weight:650;line-height:1.25;min-height:2.5em;color:var(--ok)}[data-valid=false] #estado{color:var(--no)}
label{font-weight:600}label span{font-weight:400;color:var(--m)}textarea{display:block;width:100%;height:330px;margin:8px 0 12px;padding:20px;border:1px solid var(--l);border-radius:8px;background:var(--p);color:inherit;font:18px/1.6 Georgia,serif;resize:vertical}
[data-valid=false] textarea{border-color:var(--no)}.b{display:flex;flex-wrap:wrap;gap:8px}button{font:inherit;font-size:15px;padding:9px 14px;border-radius:7px;border:1px solid var(--l);background:var(--p);color:inherit;cursor:pointer}button:hover{border-color:var(--a)}button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:2px solid var(--a);outline-offset:2px}#cambiar{background:var(--a);color:var(--b);border-color:var(--a)}h2{font-size:17px;margin:0 0 6px}ul{list-style:none;padding:0;margin:14px 0 22px}li{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid var(--l)}
li i{font-style:normal;font-weight:600;white-space:nowrap;color:var(--m)}li[data-s=pass] i{color:var(--ok)}li[data-s=fail] i{color:var(--no)}dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 18px;font-size:15px}dt{color:var(--m)}dd{overflow-wrap:anywhere}
code{font:13px/1.5 ui-monospace,monospace}.f{border-top:1px solid var(--l);margin-top:32px;padding-top:22px;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:32px}.f p{max-width:62ch;margin-top:6px}.f code{display:block;margin-top:4px;overflow-wrap:anywhere}
@media(max-width:760px){main{padding:20px 16px 40px}.g,.f{grid-template-columns:minmax(0,1fr);gap:24px}textarea{height:360px;font-size:17px;padding:16px}.r{order:-1}}`;
for (const [lang, t] of Object.entries(T)) {
  const out = join(here, "obra", lang), pay = join(here, "obra", `${lang}.json`);
  mkdirSync(out, { recursive: true });
  writeFileSync(pay, JSON.stringify({ resourceUrl: `https://news.example/${lang}/ports-november`, method: "GET", contentType: "text/plain; charset=utf-8", body: t.article, logIndex: null,
    requirements: { scheme: "exact", network: "eip155:8453", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", payTo: "0x" + "11".repeat(20), amount: "20000", maxTimeoutSeconds: 60, extra: {} },
    settle: { success: true, transaction: "0x" + "00".repeat(32), network: "eip155:8453", payer: "0x" + "22".repeat(20) } }));
  execFileSync(process.execPath, [join(kit, "first-receipt.mjs"), out, pay]);
  const run = JSON.parse(readFileSync(join(out, "run.json"), "utf8")), p = JSON.parse(run.inputs.receiptDocument).payload;
  const script = `window.DEMO=${JSON.stringify({ run, article: t.article, T: t.js }).replaceAll("<", "\\u003c")};${js}`;
  const h = s => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
  const val = [new URL(p.issuer).host, '<span id="importe"></span>', `<code>${p.delivery.sha256}</code>`, "Ed25519 + ML-DSA-65"];
  writeFileSync(join(here, lang === "es" ? "index.html" : "en.html"), `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src ${h(script)};style-src ${h(css)};base-uri 'none';form-action 'none'"><title>${t.title}</title><style>${css}</style></head><body><main>
<nav><b>FractalAI</b><a href="${t.other[0]}">${t.other[1]}</a></nav><h1>${t.title}</h1><p class="lead">${t.lead}</p><p class="note">${t.note}</p>
<div class="g"><div><label for="texto">${t.text} <span>· ${t.edit}</span></label><textarea id="texto" spellcheck="false"></textarea><div class="b"><button id="cambiar">${t.change}</button><button id="falsificar">${t.forge}</button><button id="restaurar">${t.restore}</button></div></div>
<section class="r"><p id="estado" role="status"></p><ul>${t.checks.map((c, n) => `<li id="c${n}">${c}<i></i></li>`).join("")}</ul><h2>${t.receipt}</h2><dl>${t.rows.map((r, n) => `<dt>${r}</dt><dd>${val[n]}</dd>`).join("")}</dl></section></div>
<div class="f"><div><h2>${t.limits}</h2><p>${t.lim}</p></div><div><button id="descargar">${t.get}</button><p class="note">${t.how}<code>node adapters/node-crypto.mjs &lt; run.json</code><a href="https://github.com/johnInarti/fractalai-lab/tree/main/estandar/delivery-receipt">github.com/johnInarti/fractalai-lab</a></p></div></div></main><script>${script}</script></body></html>`);
}
