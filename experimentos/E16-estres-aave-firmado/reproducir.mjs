#!/usr/bin/env node
// E16 — comprueba la prueba de estrés diaria y firmada de Aave V3 desde fuera, sin confiar en FractalAI.
// Checks FractalAI's daily signed Aave V3 stress test from the outside, without trusting FractalAI.
//
//  T  Testigo: anclas/anclas.txt (copia en este repo, con historial git) no puede estar vacío, y cada una de sus líneas
//     debe seguir EXACTAMENTE igual, y en el mismo orden, al principio del anclas.txt del servidor.
//  A  Formato y cadena de las líneas del servidor (parser estricto, sin recortar espacios): seq 1 sin prev, seq +1,
//     prev = receipt_id de la línea anterior, fechas crecientes. Un día sin informe (hueco) es un FALLO aparte.
//  F  Frescura: la última línea es de hoy o de ayer (UTC). --hoy AAAA-MM-DD (hoy o
//     un día pasado; nunca futuro) evalúa solo las anclas hasta ese día. Un ancla con fecha posterior al reloj es FALLO.
//  R  Por cada línea: el RESUMEN FIRMADO (?view=summary, leído con el parser estricto) verifica con verificar.mjs
//     (ML-DSA-65, clave de producción anclada en el código), y lo FIRMADO coincide con la línea: report_date, seq,
//     prev_receipt_id y receipt_id del informe (= sha256 del canónico firmado). Si el operador, que tiene la clave,
//     firma un prev y ancla otro, falla.
//  D  Día: la fecha UTC de generated_at, firmada en el canónico del informe, es la del informe. Un informe hecho otro día
//     (relleno tardío) es FALLO y no cuenta para C1. generated_at lo declara el operador (ver ACLARACION-MEDICION.md).
//  C  --completo: descarga el informe completo de TODOS los días anclados y lo verifica entero; su sha256 debe ser el
//     que firma el resumen y su receipt_id el de la línea.
//  P  --prerregistro: evalúa C1–C4 de PREREGISTRO.md (periodo 2026-12-27 → 2027-01-09). C4 descarga los informes
//     completos de los días 1, 7 y 14 del periodo (todos los días con --completo).
//     Ningún criterio da CUMPLE hasta que el periodo haya acabado según --hoy, que nunca pasa del reloj de este equipo. Un
//     incumplimiento definitivo sí sale antes. C3 solo CUMPLE si anclas/anclas.txt contiene TODAS las líneas del periodo
//     ya ancladas; si faltan, SIN MEDIR. No comprueba cuándo se copiaron (eso se ve en las fechas de los commits).
//  Un error de red (404, 429 repetidos, sin conexión, una página ajena en vez de anclas.txt) nunca se confunde con un veredicto: la salida es
//     «E16 NO REPRODUCIDO: no se pudo comprobar» con código 4.
// Uso: node reproducir.mjs [--completo] [--prerregistro] [--hoy AAAA-MM-DD] [--base https://fractalai.net.co]
// Salida: 0 todo bien · 1 algún FALLO (con --prerregistro: o algún NO CUMPLE / NO-GO) · 2 comprobaciones base bien, pero
//         el prerregistro tiene algo pendiente o sin medir (no dice «REPRODUCIDO») · 3 opción mal escrita · 4 no se pudo
//         comprobar (error de red).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parsearEstricto, parsearAnclas } from './frontend/lib/midas-stress/canonical.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const VERIF = path.join(AQUI, 'ops', 'midas-estres', 'verificar.mjs');
const arg = process.argv.slice(2);
// Opciones estrictas: una errata (--prerregisto) o un valor ausente no se ignoran, porque cambiarían lo que se comprueba.
const mal = (m) => { console.error(`uso: ${m}\nnode reproducir.mjs [--completo] [--prerregistro] [--hoy AAAA-MM-DD] [--base URL]`); process.exit(3); };
for (let i = 0, vistas = new Set(); i < arg.length; i++) {
  const a = arg[i];
  if (!['--completo', '--prerregistro', '--hoy', '--base'].includes(a)) mal(`opción desconocida «${a}»`);
  if (vistas.has(a)) mal(`opción repetida «${a}»`);
  vistas.add(a);
  if (a === '--hoy' || a === '--base') { i++; if (!arg[i] || arg[i].startsWith('--')) mal(`falta el valor de ${a}`); }
}
const opt = (k) => (arg.includes(`--${k}`) ? arg[arg.indexOf(`--${k}`) + 1] : undefined);
const BASE = (opt('base') ?? 'https://fractalai.net.co').replace(/\/$/, '');
const COMPLETO = arg.includes('--completo');
const PRERREGISTRO = arg.includes('--prerregistro');
const RELOJ = new Date().toISOString().slice(0, 10); // hoy según el reloj de este equipo (UTC)
const HOY = opt('hoy') ?? RELOJ;
const PAUSA_COMPLETO_MS = Number(process.env.E16_PAUSA_MS ?? 13000); // máx. 5 descargas completas por minuto y por IP
const dias = (f) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 86400000;
const fechaDe = (d) => new Date(d * 86400000).toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(HOY) || fechaDe(dias(HOY)) !== HOY) mal('--hoy AAAA-MM-DD');
if (HOY > RELOJ) mal(`--hoy ${HOY} es futuro (hoy es ${RELOJ} UTC): no se da ningún veredicto por adelantado`);
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'e16-'));
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

let fallos = 0;
const erroresRed = [];
const fechasRed = new Set(); // días cuyo resumen no se pudo descargar
const noSePudo = (msg) => { erroresRed.push(msg); console.log(`FALLO ${msg} (no se pudo comprobar)`); fallos++; };
function terminarSinComprobar(e) {
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* nada */ }
  console.log(`\nE16 NO REPRODUCIDO: no se pudo comprobar (${e?.message ?? e})`);
  process.exit(4);
}
process.on('uncaughtException', terminarSinComprobar);
process.on('unhandledRejection', terminarSinComprobar);
// Cada comprobación imprime OK o FALLO con un texto propio para cada caso: una línea de FALLO nunca dice «VERIFICADO».
const comprobar = (c, siOk, siFallo) => { console.log(c ? `OK    ${siOk}` : `FALLO ${siFallo}`); if (!c) fallos++; return c; };

async function bajar(url, intentos = 6) {
  for (let i = 0; i < intentos; i++) {
    const r = await fetch(url, { headers: { 'accept-encoding': 'br, gzip' } });
    if (r.status === 429) { await esperar(15000); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  }
  throw new Error('demasiados 429');
}
// Devuelve los BYTES tal como se sirvieron del valor de `clave` en el objeto JSON de primer nivel (sin re-serializar),
// para que el parser estricto de verificar.mjs vea exactamente lo servido. Antes, todo el texto pasa por parsearEstricto.
function valorCrudo(texto, clave) {
  let i = 0; const n = texto.length;
  const ws = () => { while (i < n && ' \t\r\n'.includes(texto[i])) i++; };
  const cadena = () => { const a = i; i++; while (i < n && texto[i] !== '"') i += texto[i] === '\\' ? 2 : 1; i++; return texto.slice(a, i); };
  const saltar = () => { ws(); if (texto[i] === '"') return cadena(); const a = i; let prof = 0;
    while (i < n) { const c = texto[i]; if (c === '"') { cadena(); continue; } if (c === '{' || c === '[') prof++; else if (c === '}' || c === ']') { if (prof === 0) break; prof--; if (prof === 0) { i++; break; } } else if (prof === 0 && c === ',') break; i++; }
    return texto.slice(a, i); };
  ws(); if (texto[i] !== '{') return null; i++;
  while (i < n) { ws(); if (texto[i] === '}') return null; const k = JSON.parse(cadena()); ws(); i++; ws(); const a = i; saltar(); const v = texto.slice(a, i).trim();
    if (k === clave) return v; ws(); if (texto[i] === ',') i++; }
  return null;
}
// Ejecuta verificar.mjs. Si no se pudo ni lanzar (sin memoria, sin procesos), no es un veredicto: se aborta con código 4.
function verificador(args) {
  const r = spawnSync(process.execPath, [VERIF, ...args], { encoding: 'utf8' });
  if (r.error && r.status === null && r.error.code !== 'ENOBUFS') throw Object.assign(new Error(`no se pudo ejecutar verificar.mjs: ${r.error.message}`), { local: true });
  return { ok: r.status === 0, stdout: r.stdout ?? '' };
}
const canon = (texto) => Object.fromEntries(String(texto ?? '').split('\n').slice(1).filter((l) => l.includes('='))
  .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));

// ── T: testigo ──────────────────────────────────────────────────────────────────────────────────────────────────
let textoServidor = '';
try { textoServidor = (await bajar(`${BASE}/api/midas/stress/anchors`)).toString('utf8'); }
catch (e) { terminarSinComprobar(new Error(`anclas.txt del servidor no se pudo leer: ${e.message}`)); }
// Una página ajena con código 200 (portal cautivo, mantenimiento) no es un anclas.txt reescrito. Un fichero vacío o con
// anclas mal formadas sí es un FALLO: lo miran T y A.
if (textoServidor.trim() !== '' && !/\d{4}-\d{2}-\d{2}\s+\d+\s+[0-9a-f]{64}/i.test(textoServidor)) terminarSinComprobar(new Error('la respuesta a anclas.txt no contiene ninguna línea de ancla: parece otra página'));
const textoTestigo = fs.readFileSync(path.join(AQUI, 'anclas', 'anclas.txt'), 'utf8');
const testigo = parsearAnclas(textoTestigo);
comprobar(testigo.ok, `testigo del repo bien formado (${testigo.lineas.length} líneas)`,
  `testigo del repo vacío o mal formado: ${testigo.errores.slice(0, 3).join('; ')}`);
const filasTestigo = textoTestigo.split('\n').filter((l) => l !== '');
const filasServidor = textoServidor.split('\n'); if (filasServidor.at(-1) === '') filasServidor.pop();
const testigoIntacto = filasTestigo.length > 0 && filasTestigo.every((l, i) => filasServidor[i] === l);
comprobar(testigoIntacto, `las ${filasTestigo.length} líneas del testigo siguen idénticas y en orden en el servidor (${filasServidor.length} allí)`,
  'el servidor ya no tiene, en el mismo orden y byte a byte, todas las líneas del testigo: un informe anclado se reescribió o se quitó');

// ── A: formato y cadena del servidor ────────────────────────────────────────────────────────────────────────────
const ancla = parsearAnclas(textoServidor);
comprobar(ancla.ok, `anclas.txt del servidor: formato estricto y cadena continua (seq 1..${ancla.lineas.length}, cada prev = receipt_id anterior)`,
  `anclas.txt del servidor rota: ${ancla.errores.slice(0, 3).join('; ')}`);
const todas = ancla.lineas;
const futuras = todas.filter((f) => f.fecha > RELOJ);
comprobar(futuras.length === 0, `ninguna ancla con fecha futura (hoy es ${RELOJ} UTC)`, `anclas con fecha futura (hoy es ${RELOJ} UTC): ${futuras.slice(0, 3).map((f) => f.fecha).join(', ')}`);
const filas = todas.filter((f) => f.fecha <= HOY);
const posteriores = todas.length - filas.length - futuras.length;
if (posteriores > 0) console.log(`      (${posteriores} anclas posteriores a --hoy ${HOY}: no se evalúan)`);
const huecos = [];
for (let i = 1; i < filas.length; i++) if (dias(filas[i].fecha) - dias(filas[i - 1].fecha) > 1) huecos.push(`${filas[i - 1].fecha} → ${filas[i].fecha}`);
comprobar(huecos.length === 0, 'sin huecos: un informe por día', `huecos (días sin informe): ${huecos.join(', ')}`);

// ── F: frescura ─────────────────────────────────────────────────────────────────────────────────────────────────
const ultima = filas.at(-1)?.fecha;
const edad = ultima ? dias(HOY) - dias(ultima) : Infinity;
comprobar(edad >= 0 && edad <= 1, `al día: el último informe anclado es del ${ultima} (hoy = ${HOY})`,
  `atrasado: el último informe anclado es del ${ultima ?? '—'} y hoy es ${HOY}`);

// ¿Ha pasado ya el día d? HOY nunca es posterior al reloj de este equipo, y lo que diga el servidor no cuenta.
const pasado = (d) => HOY > d;

// ── R: resumen firmado de cada día, y lo firmado = la línea ─────────────────────────────────────────────────────
const verificados = new Map();
const tardios = new Set(); // informes válidos que no se generaron el día que dicen
const prevRoto = new Set(); // el informe anclado firma un prev que no es el de la línea anterior
async function dia(f) {
  let crudo;
  try { crudo = (await bajar(`${BASE}/api/midas/stress/${f.fecha}?view=summary`)).toString('utf8'); }
  catch (e) { fechasRed.add(f.fecha); noSePudo(`${f.fecha}: resumen no servido: ${e.message}`); return; }
  let s = null; let bytesResumen = null;
  try { s = parsearEstricto(crudo)?.summary ?? null; bytesResumen = valorCrudo(crudo, 'summary'); }
  catch (e) { comprobar(false, '', `${f.fecha}: el resumen servido no pasa el parser estricto (${e.message})`); return; }
  if (!s || !bytesResumen) { comprobar(false, '', `${f.fecha}: el sobre servido no trae un resumen`); return; }
  const fich = path.join(TMP, `${f.fecha}.summary.json`);
  fs.writeFileSync(fich, bytesResumen); // los bytes tal como se sirvieron, sin re-serializar
  const r = verificador(['--resumen', fich]);
  const detalle = (r.stdout.split('\n').find((l) => l.startsWith('FALLA')) ?? 'sin detalle').slice(0, 140);
  const firmaOk = comprobar(r.ok, `${f.fecha}: resumen firmado VERIFICADO con la clave de producción anclada`,
    `${f.fecha}: el resumen no supera la verificación de firma y clave (${detalle})`);
  const b = s?.body ?? {}; const c = canon(b.report_canonical);
  const seqFirmado = c.seq === undefined ? 1 : Number(c.seq);
  const prevFirmado = c.prev_receipt_id ?? (c.seq === undefined ? 'none' : '(ausente)');
  const esElAnclado = typeof b.report_canonical === 'string' && sha256(b.report_canonical) === f.receipt_id;
  if (firmaOk && esElAnclado && prevFirmado !== (f.prev ?? 'none')) prevRoto.add(f.fecha);
  const claves = esElAnclado ? b.report_canonical.split('\n').slice(1).map((l) => l.split('=')[0]) : [];
  const coincide = esElAnclado && new Set(claves).size === claves.length && b.report_receipt_id === f.receipt_id
    && b.report_date === f.fecha && c.report_date === f.fecha && seqFirmado === f.seq && prevFirmado === (f.prev ?? 'none');
  const enlaza = comprobar(coincide, `${f.fecha}: lo firmado coincide con la línea (fecha, seq ${f.seq}, prev y receipt_id del informe)`,
    `${f.fecha}: lo firmado no coincide con la línea de ancla (firmado: seq ${seqFirmado}, prev ${String(prevFirmado).slice(0, 12)}…, informe ${String(b.report_receipt_id).slice(0, 12)}…; línea: seq ${f.seq}, prev ${String(f.prev ?? 'none').slice(0, 12)}…, informe ${f.receipt_id.slice(0, 12)}…)`);
  if (!firmaOk || !enlaza) return;
  verificados.set(f.fecha, s);
  const gen = /^\d{1,11}$/.test(c.generated_at ?? '') ? new Date(Number(c.generated_at) * 1000).toISOString() : 'ilegible';
  if (!comprobar(gen.slice(0, 10) === f.fecha, `${f.fecha}: generado ese mismo día (UTC), según lo firmado: ${gen}`,
    `${f.fecha}: el informe no se generó ese día (UTC), según lo firmado: ${gen}`)) tardios.add(f.fecha);
  if (b.resumen?.generated_at !== Number(c.generated_at)) comprobar(false, '', `${f.fecha}: la hora del resumen no es la que firma el informe`);
}
for (const f of filas) {
  // Una excepción causada por lo servido es un FALLO de ese día, no un error de red: si no, un resumen malicioso podría
  // convertir un NO-GO en «no se pudo comprobar». Los errores del propio equipo (disco, procesos) sí abortan con código 4.
  try { await dia(f); } catch (e) { if (e?.local || e?.syscall) throw e; comprobar(false, '', `${f.fecha}: el resumen servido no se pudo interpretar (${String(e?.message).slice(0, 100)})`); }
  await esperar(Number(process.env.E16_PAUSA_RESUMEN_MS ?? 1200));
}

// ── C / P: informes completos ───────────────────────────────────────────────────────────────────────────────────
const P0 = dias('2026-12-27'); const PERIODO = Array.from({ length: 14 }, (_, k) => fechaDe(P0 + k));
const completosOk = new Map();
async function completo(fecha) {
  const f = filas.find((x) => x.fecha === fecha); const s = verificados.get(fecha);
  if (!f) { completosOk.set(fecha, 'falta'); return comprobar(false, '', `${fecha}: no hay informe anclado ese día (hueco): informe completo sin comprobar`); }
  if (!s && fechasRed.has(fecha)) { completosOk.set(fecha, 'red'); return noSePudo(`${fecha}: informe completo sin comprobar (su resumen no se pudo descargar)`); }
  if (!s) { completosOk.set(fecha, false); return comprobar(false, '', `${fecha}: informe completo sin comprobar (su resumen no es válido)`); }
  let bytes;
  try {
    const crudo = await bajar(`${BASE}/api/midas/stress/${fecha}`);
    try { bytes = zlib.brotliDecompressSync(crudo); } catch { try { bytes = zlib.gunzipSync(crudo); } catch { bytes = crudo; } }
  } catch (e) { completosOk.set(fecha, 'red'); return noSePudo(`${fecha}: informe completo no descargado: ${e.message}`); }
  const fich = path.join(TMP, `${fecha}.json`); fs.writeFileSync(fich, bytes);
  const r = verificador([fich]);
  fs.rmSync(fich, { force: true });
  const ok = r.ok && r.stdout.includes(`receipt_id=${f.receipt_id} `) && sha256(bytes) === s.body.report_files?.json?.sha256;
  completosOk.set(fecha, ok);
  comprobar(ok, `${fecha}: informe completo (${(bytes.length / 1e6).toFixed(1)} MB) VERIFICADO entero; sha256 = el firmado en el resumen; receipt_id = la línea`,
    `${fecha}: el informe completo no supera la verificación o no es el que firma el resumen`);
  await esperar(PAUSA_COMPLETO_MS);
}
const aDescargar = new Set(COMPLETO ? filas.map((f) => f.fecha) : []);
if (PRERREGISTRO) for (const k of [0, 6, 13]) if (pasado(PERIODO[k]) || filas.some((f) => f.fecha === PERIODO[k])) aDescargar.add(PERIODO[k]);
for (const fecha of [...aDescargar].sort()) await completo(fecha);
fs.rmSync(TMP, { recursive: true, force: true });

// ── P: veredictos del prerregistro ──────────────────────────────────────────────────────────────────────────────
let salida = fallos === 0 ? 0 : 1;
let pendientes = [];
if (PRERREGISTRO) {
  const terminado = pasado(PERIODO[13]);
  const enPeriodo = filas.filter((f) => PERIODO.includes(f.fecha));
  const reescritura = !testigoIntacto || !ancla.ok;
  const invalidos = enPeriodo.some((f) => !verificados.has(f.fecha) && !fechasRed.has(f.fecha)); // un error de red no es un NO-GO
  const sinRed = enPeriodo.some((f) => fechasRed.has(f.fecha));
  const falta = PERIODO.some((d) => pasado(d) && !enPeriodo.some((f) => f.fecha === d));
  const tarde = enPeriodo.some((f) => tardios.has(f.fecha));
  const testigoCubre = enPeriodo.length > 0 && enPeriodo.every((f) => filasTestigo.includes(`${f.fecha} ${f.seq} ${f.receipt_id} ${f.prev ?? 'none'}`));
  const RED = 'SIN COMPROBAR (error de red)';
  const n1 = PERIODO.filter((d) => verificados.has(d) && !tardios.has(d)).length;
  const c4 = [PERIODO[0], PERIODO[6], PERIODO[13]].map((d) => completosOk.get(d));
  // Orden: NO-GO, incumplimiento definitivo, error de red, pendiente, CUMPLE. CUMPLE exige siempre que el periodo haya acabado.
  const v = {
    C1: invalidos ? 'NO-GO' : falta || tarde ? `NO CUMPLE (${n1}/14 publicados en su día)` : sinRed ? RED : terminado && n1 === 14 ? 'CUMPLE' : `PENDIENTE (${n1}/14 hasta hoy)`,
    C2: reescritura || enPeriodo.some((f) => prevRoto.has(f.fecha)) ? 'NO-GO' : falta || (enPeriodo.length > 0 && enPeriodo[0].seq !== 4) ? 'NO CUMPLE'
      : sinRed ? RED : invalidos ? 'SIN MEDIR (hay un resumen que no verifica)' : terminado ? 'CUMPLE' : 'PENDIENTE',
    C3: !testigoIntacto ? 'NO-GO' : !terminado ? 'PENDIENTE (se mide al final del periodo)' : testigoCubre ? 'CUMPLE' : 'SIN MEDIR (faltan líneas del periodo en anclas/anclas.txt)',
    C4: c4.includes(false) ? 'NO-GO' : c4.includes('falta') ? 'NO CUMPLE (falta algún día)' : c4.includes('red') ? RED : terminado && c4.every((x) => x === true) ? 'CUMPLE' : 'PENDIENTE',
  };
  console.log(`\nPrerregistro E16 (2026-12-27 → 2027-01-09), hoy = ${HOY}:`);
  for (const [k, x] of Object.entries(v)) console.log(`  ${k}: ${x}`);
  if (erroresRed.length) console.log('  (veredictos provisionales: hubo errores de red)');
  const vals = Object.values(v);
  pendientes = Object.keys(v).filter((k) => v[k] !== 'CUMPLE');
  salida = vals.some((x) => x.startsWith('NO')) || fallos > 0 ? 1 : vals.every((x) => x === 'CUMPLE') ? 0 : 2;
}
// Un error de red nunca se presenta como veredicto: si TODO lo que falló fue de red, la salida es «no se pudo
// comprobar» (código 4). Si además hubo fallos reales, manda el FALLO (código 1) y se dice cuántos no se comprobaron.
const fallosReales = fallos - erroresRed.length;
if (erroresRed.length && fallosReales === 0) {
  console.log(`\nE16 NO REPRODUCIDO: no se pudo comprobar (${erroresRed.length} errores de red; el primero: ${erroresRed[0]})`);
  process.exit(4);
}
if (fallosReales > 0) salida = 1;
if (fallos > 0) console.log(`\nE16 NO REPRODUCIDO: ${fallosReales} comprobaciones fallaron`
  + (erroresRed.length ? ` y ${erroresRed.length} no se pudieron comprobar (errores de red)` : ''));
else if (salida === 1) console.log(`\nE16 NO REPRODUCIDO: el prerregistro no se cumple (${pendientes.join(', ')})`);
else if (salida === 2) console.log(`\nE16: comprobaciones base OK; prerregistro sin cerrar (pendiente o sin medir: ${pendientes.join(', ')})`);
else console.log(`\nE16 REPRODUCIDO${HOY === RELOJ ? '' : ` (a fecha de ${HOY})`}`);
process.exit(salida);
