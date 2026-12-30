// Drives the real pages in headless Chrome over CDP: node prueba.mjs [screenshot-dir]
import { spawn } from "node:child_process"; import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import assert from "node:assert";
const prof = mkdtempSync(join(tmpdir(), "demo-")), shots = process.argv[2];
const c = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
try {
  const pf = join(prof, "DevToolsActivePort"); for (let i = 0; i < 100 && !existsSync(pf); i++) await new Promise(r => setTimeout(r, 100));
  const port = readFileSync(pf, "utf8").split("\n")[0];
  const [tab] = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter(t => t.type === "page");
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
  let id = 0; const wait = new Map(), errors = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m); else if (["Runtime.exceptionThrown", "Log.entryAdded"].includes(m.method)) errors.push(JSON.stringify(m.params).slice(0, 300)); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails)); return r.result.result.value; };
  await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
  const shot = async n => shots && writeFileSync(join(shots, n), Buffer.from((await send("Page.captureScreenshot")).result.data, "base64"));
  const view = (width, height, scheme) => Promise.all([send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 }), send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }] })]);
  for (const f of ["index", "en"]) {
    await view(1200, 900, "light"); await send("Page.navigate", { url: new URL(`${f}.html`, import.meta.url).href });
    for (let i = 0; i < 50 && !(await js("!!window.verdict")); i++) await new Promise(r => setTimeout(r, 100));
    const v = () => js("({valid:verdict.valid,level:verdict.reason?.level,s:estado.textContent})");
    assert.equal((await v()).valid, true); await shot(`${f}-ok.png`);
    await js("cambiar.click()"); assert.deepEqual([(await v()).valid, (await v()).level], [false, "delivery"]); await shot(`${f}-texto.png`);
    await js("restaurar.click()"); assert.equal((await v()).valid, true);
    await js("falsificar.click()"); assert.equal((await v()).level, "authentic"); await shot(`${f}-recibo.png`);
    await js("restaurar.click()"); assert.equal((await v()).valid, true);
    await js("texto.value+=' ';texto.dispatchEvent(new Event('input'))"); assert.equal((await v()).level, "delivery"); // one space
    await js("restaurar.click()");
    await view(375, 812, "dark"); assert.equal(await js("document.documentElement.scrollWidth<=innerWidth"), true); await shot(`${f}-movil.png`);
  }
  assert.deepEqual(errors, []); console.log("demo: 2 idiomas, 5 estados cada uno, sin errores de consola");
} finally { c.kill(); }
