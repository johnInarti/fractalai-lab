// E13: verificador SIN CONEXIÓN del recibo (tipo v1). Solo usa @noble/post-quantum y node:crypto.
// Uso: node verificar.mjs recibo.json cbom.json --clave-esperada=<sha256 hex | ruta a la clave pública> [--barrido]
//
// La clave esperada NO sale del recibo: tiene que venir de un canal independiente y ANTERIOR al recibo
// (repo público firmado, /.well-known, DNS). Sin ella el recibo solo probaría coherencia interna y
// cualquiera con su propia clave fabricaría uno igual de «válido» (red team E13, ataque A1).
// --clave-esperada acepta: 64 hex (huella sha256 de los 1952 B de la clave), un archivo de clave cruda
// (1952 B) o un archivo .sha256 cuya primera palabra sea la huella.
//
// Lo que este recibo NO prueba: CUÁNDO se firmó. signed_at_utc lo declara el propio firmante; no hay
// sello de tiempo de terceros. No sirve para sostener «cuándo lo supimos».
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
const TYPE = 'fractalai.e13.advisory-state-receipt.v1';
const PK_LEN = 1952;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const fail = (m, code = 2) => { console.error(`FALLA ${m}`); console.log('VEREDICTO: NO VÁLIDO'); process.exit(code); };

const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const [rf, cf] = pos;
const mode = process.argv.includes('--barrido') ? '--barrido' : undefined;
if (!rf || !cf) fail('uso: node verificar.mjs recibo.json cbom.json --clave-esperada=<sha256|archivo> [--barrido]');
const pinArgs = process.argv.filter((a) => a.startsWith('--clave-esperada='));
// R2: dos huellas son ambiguas (antes ganaba la primera en silencio): se rechaza.
if (pinArgs.length > 1) fail('--clave-esperada aparece más de una vez: se rechaza por ambigua');
const pinVal = pinArgs.length ? pinArgs[0].slice('--clave-esperada='.length) : '';
let PIN = '', pinFromFile = '';
if (/^[0-9a-fA-F]{64}$/.test(pinVal)) PIN = pinVal.toLowerCase();
else if (pinVal && fs.existsSync(pinVal)) {
  const b = fs.readFileSync(pinVal);
  if (b.length === PK_LEN) PIN = sha(b);
  else { const w = b.toString('utf8').trim().split(/\s+/)[0] || ''; if (/^[0-9a-fA-F]{64}$/.test(w)) PIN = w.toLowerCase(); }
  if (PIN) pinFromFile = pinVal;
}
if (!pinVal) fail('falta --clave-esperada=<sha256 hex | archivo de clave pública | archivo .sha256> obtenida de un canal independiente: sin clave fijada no hay emisor');
if (!PIN) fail('--clave-esperada no es una huella de 64 hex completa ni un archivo de clave/.sha256 legible (no se aceptan prefijos)');
// R2: una clave leída de la MISMA carpeta que el recibo viaja por el mismo canal que el recibo, así que
// no fija nada: quien sustituya la carpeta sustituye también la clave. Se avisa siempre en la salida.
const pinSameDir = pinFromFile && fs.realpathSync(path.dirname(path.resolve(pinFromFile))) === fs.realpathSync(path.dirname(path.resolve(rf)));

/** Claves duplicadas en cualquier objeto: lo que lee un humano (la primera) ≠ lo que usa JSON.parse (la última).
 *  Solo se llama sobre texto que ya pasó JSON.parse, así que las cadenas están bien cerradas. */
const hasDuplicateKeys = (txt) => {
  const stack = []; let i = 0, expectKey = false;
  while (i < txt.length) {
    const ch = txt[i];
    if (ch === '"') {
      let j = i + 1; while (j < txt.length && txt[j] !== '"') j += txt[j] === '\\' ? 2 : 1;
      const s = JSON.parse(txt.slice(i, j + 1));
      const top = stack[stack.length - 1];
      if (top instanceof Set && expectKey) { if (top.has(s)) return true; top.add(s); expectKey = false; }
      i = j + 1; continue;
    }
    if (ch === '{') { stack.push(new Set()); expectKey = true; }
    else if (ch === '[') stack.push([]);
    else if (ch === '}' || ch === ']') stack.pop();
    else if (ch === ',') expectKey = stack[stack.length - 1] instanceof Set;
    i++;
  }
  return false;
};
const parse = (txt, what) => { try { return JSON.parse(txt); } catch { return fail(`${what} no es JSON válido`, 1); } };

const raw = fs.readFileSync(rf, 'utf8');
const R = parse(raw, 'el recibo');
if (typeof R.canonical !== 'string') fail('el recibo no trae «canonical»', 1);
const P = parse(R.canonical, 'el canónico');
const cbomRaw = fs.readFileSync(cf);
const cbomTxt = cbomRaw.toString('utf8');
const doc = parse(cbomTxt, 'el CBOM');
const jcs = (v) => v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(jcs).join(',')}]`
  : `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${jcs(v[k])}`).join(',')}}`;
let ok = true; const line = (p, w) => { ok &&= !!p; console.log(`${p ? 'OK   ' : 'FALLA'} ${w}`); };
const msg = new TextEncoder().encode(R.canonical);
const sig = Buffer.from(String(R.signature || ''), 'base64'), pk = Buffer.from(String(R.public_key || ''), 'base64');
const CTX = new TextEncoder().encode(TYPE);

line(!hasDuplicateKeys(raw) && !hasDuplicateKeys(R.canonical), 'sin claves duplicadas en el recibo (lo visible = lo firmado)');
line(!hasDuplicateKeys(cbomTxt), 'sin claves duplicadas en el CBOM');
// Solo v1: el v0 se firmó con contexto vacío; aceptarlo sería una vía de degradación.
line(P.type === TYPE && P.signature_context === TYPE, `tipo = ${TYPE} y contexto FIPS 204 declarado = el tipo (v0 sin contexto: rechazado)`);
line(jcs(R.payload) === R.canonical, 'JCS(payload visible) = canónico firmado');
line(sha(R.canonical) === R.canonical_sha256, `sha256(canónico) = ${String(R.canonical_sha256).slice(0, 16)}…`);
line(pk.length === PK_LEN && sha(pk) === PIN, `sha256(clave pública) = clave esperada ${PIN} (los 64 hex: compárelos completos con el canal independiente)`);
if (pinSameDir) console.log('AVISO la clave esperada se leyó de la misma carpeta que el recibo: eso NO es un canal independiente; fije la huella publicada aparte.');
line(sha(pk) === (P.key || {}).public_key_sha256, 'sha256(clave pública) = la declarada en el payload firmado');
let sigOk = false; try { sigOk = ml_dsa65.verify(sig, msg, pk, { context: CTX }); } catch { sigOk = false; }
line(sigOk, `firma ML-DSA-65 válida con contexto «${TYPE}»`);
line(sha(cbomRaw) === (P.cbom || {}).file_sha256, `sha256(CBOM) = ${String((P.cbom || {}).file_sha256).slice(0, 16)}… (firmado)`);
// Afirmaciones del payload FIRMADO contrastadas con el contenido del CBOM, no solo con su hash.
try {
  const prop = (c, n) => ((c.properties || []).find((p) => p.name === n) || {}).value;
  const ur = doc.components.filter((c) => prop(c, 'fractalai:status') === 'en-revision')
    .map((c) => ({ ref: c['bom-ref'], code: Number(prop(c, 'fractalai:occurrences')) }));
  line(jcs(ur) === jcs(P.cbom.under_review), 'under_review firmado = el que contiene el CBOM');
  const occ = Number((doc.metadata.properties.find((p) => p.name === 'fractalai:occurrences_total') || {}).value);
  const vul = doc.components.filter((c) => prop(c, 'fractalai:quantum_vulnerable') === 'true')
    .reduce((a, c) => a + Number(prop(c, 'fractalai:occurrences') || 0), 0);
  line(P.cbom.findings === occ && occ === vul, `findings firmado (${P.cbom.findings}) = occurrences_total del CBOM (${occ}) = suma de vulnerables (${vul})`);
  const tool = (doc.metadata.tools.components || []).find((t) => t.name === 'pqc-readiness-scan') || {};
  line(tool.version === P.scanner.version, `versión del escáner firmada (${P.scanner.version}) = la del CBOM (${tool.version})`);
} catch { line(false, 'el CBOM no tiene la estructura esperada'); }
console.log('AVISO signed_at_utc es una afirmación del firmante, no un sello de tiempo de terceros: no prueba «cuándo lo supimos».');
if (mode === '--barrido') {
  const flip = (buf, i) => { const b = Uint8Array.from(buf); b[i >> 3] ^= 1 << (i & 7); return b; };
  const o = { context: CTX }; const t0 = Date.now();
  let n = msg.length * 8, rej = 0; for (let i = 0; i < n; i++) if (!ml_dsa65.verify(sig, flip(msg, i), pk, o)) rej++;
  line(rej === n, `canónico: ${rej}/${n} cambios de 1 bit rechazados (exhaustivo)`);
  let m = sig.length * 8, rs = 0; for (let i = 0; i < m; i++) if (!ml_dsa65.verify(flip(sig, i), msg, pk, o)) rs++;
  line(rs === m, `firma: ${rs}/${m} cambios de 1 bit rechazados (exhaustivo)`);
  let c = CTX.length * 8, rc = 0; for (let i = 0; i < c; i++) if (!ml_dsa65.verify(sig, msg, pk, { context: flip(CTX, i) })) rc++;
  line(rc === c, `contexto: ${rc}/${c} cambios de 1 bit rechazados (exhaustivo)`);
  line(!ml_dsa65.verify(sig, msg, pk), 'la misma firma con contexto vacío: rechazada');
  console.log(`barrido: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
console.log(ok ? 'VEREDICTO: VÁLIDO' : 'VEREDICTO: NO VÁLIDO'); process.exit(ok ? 0 : 1);
