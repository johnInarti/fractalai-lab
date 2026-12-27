// FRACTALAI-midas-stress-v1 (informe diario) y FRACTALAI-midas-stress-wallet-v1 (recibo «Prueba tu billetera»):
// canonical, firma, verificación y CADENA de informes. Módulo ISOMORFO (Node 20 y navegador): sin node:crypto ni
// Buffer, para que el verificador del navegador (/midas/stress), el API y el script diario usen EXACTAMENTE la misma
// función. ML-DSA-65 (FIPS 204) con @noble/post-quantum — la misma biblioteca que las alertas MIDAS.
//
//   canonical       = líneas clave=valor en orden FIJO; body_sha256 = sha256(JCS(cuerpo)); todo DERIVADO del cuerpo.
//   receipt_id      = sha256(canonical)
//   served_message  = "FRACTALAI-x402-served-v1\n<ruta>\n<receipt_id>"
//                     ruta = midas-stress (informe diario) | midas-stress-wallet (recibo de billetera)
//   firma           = ml_dsa65.sign(utf8(served_message), secretKey)   (firma «hedged», como producción)
//
// SEPARACIÓN DE DOMINIO (la clave es la de recibos x402, X402_RECEIPT_SEED, la misma que firma las alertas):
//   - alerta MIDAS:      served_message con ruta `midas-alert`; canonical empieza por FRACTALAI-midas-alert-v1|v2|v3.
//   - informe diario:    ruta `midas-stress`;        canonical empieza por FRACTALAI-midas-stress-v1.
//   - recibo de cartera: ruta `midas-stress-wallet`; canonical empieza por FRACTALAI-midas-stress-wallet-v1.
//   La ruta va DENTRO de los bytes firmados: una firma de un tipo nunca verifica como otro (pruebas en
//   frontend/__tests__/midas-stress-dominio.test.ts y ops/midas-estres/test/cadena.test.mjs).
//
// JCS ESTRICTO: claves ordenadas a toda profundidad; números SOLO enteros seguros (sin -0, sin float): los montos van
// como cadenas decimales de micro-USD y el HF como cadena wad (10¹⁸) o entero ·10⁴.
//
// CADENA (desde el 21-dic-2026): cada informe lleva en su cuerpo firmado `seq` (1, 2, 3…) y `prev_receipt_id`
// (receipt_id del informe anterior; null en el primero). El informe del 20-dic-2026 es anterior a la cadena (sin esos
// campos): se admite SOLO como primer eslabón, SOLO si su receipt_id es LEGACY_RECEIPT_ID, y cuenta como seq 1.
// HUECOS (ronda 3, A3): si faltan días entre un informe y el anterior, el siguiente los lista FIRMADOS en
// `dias_sin_informe` (AAAA-MM-DD, crecientes); el verificador acepta el hueco SOLO si esa lista coincide exactamente.
// RESUMEN (FRACTALAI-midas-stress-summary-v1, ruta midas-stress-summary): ~96 KB (aviso > 100 KB, tope 512 KB), firmado aparte, referencia el
// informe completo (receipt_id + sha256 de los bytes servidos). Se verifica solo, sin descargar los 14 MB.
// Los bytes se leen SIEMPRE con parsearEstricto (claves duplicadas, números no mínimos y escapes innecesarios = error).
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { sha256 } from 'noble-hashes-v2/sha2.js';

export const STRESS_DOMAIN = 'FRACTALAI-midas-stress-v1';
export const WALLET_DOMAIN = 'FRACTALAI-midas-stress-wallet-v1';
export const SERVED_DOMAIN = 'FRACTALAI-x402-served-v1';
export const STRESS_ROUTE_ID = 'midas-stress';
export const WALLET_ROUTE_ID = 'midas-stress-wallet';
export const SUMMARY_DOMAIN = 'FRACTALAI-midas-stress-summary-v1';
export const SUMMARY_ROUTE_ID = 'midas-stress-summary';
/** Rutas de served_message reservadas a los documentos MIDAS de estrés (lib/pqc-receipt-verifier las rechaza). */
export const RUTAS_ESTRES = Object.freeze([STRESS_ROUTE_ID, WALLET_ROUTE_ID, SUMMARY_ROUTE_ID]);
export const KEY_STATUS = ['test', 'production'];

/**
 * ANCLA DE LA CLAVE DE PRODUCCIÓN: sha256 (hex) de los 1952 bytes de la clave pública ML-DSA-65 de producción
 * (la de X402_RECEIPT_SEED). Fijada el 20-dic-2026: coincide con GET /api/x402/receipt-key y con la clave `active`
 * kid 86c139c960bb274c de /.well-known/fractalai-key-directory. Si se rota la clave, se actualiza aquí.
 */
export const PRODUCTION_PUBKEY_SHA256 = 'fb353a83bdfb97376606ef19086f1018e1a874eb1dd2c7686154ec8a4a91139b';
/**
 * Huellas (sha256 de la clave pública) de claves derivadas de semillas que están en el código fuente o se usaron como
 * PRUEBA pública: se rechazan SIEMPRE, digan lo que digan key_status:
 *   - semilla de desarrollo de recibos x402 ("A2"×16, lib/x402-receipt-signer DEV_FALLBACK_SEED_HEX);
 *   - semilla de demo de anclas ('de300000'×8, lib/x402-receipt-anchor-agent DEMO_FALLBACK_SEED_HEX);
 *   - antigua semilla de PRUEBA del API (sha256 de un texto público; eliminada del código el 20-dic-2026).
 */
export const CLAVES_VETADAS = Object.freeze([
  'e4482a35a25d44ef5b0c7e6c83492763d31e06b140924897d02a9dea8a0998e7',
  '353b930dba050f800b92a6e19f571302b148a0a957bc47262d571246d828298a',
  '7140bb4c1d5777f66fbe5c2e3e6ac7fca189f970b55f4a080cc011f829238fed',
]);
/** El único informe anterior a la cadena que se admite (20-dic-2026, sin seq/prev_receipt_id). */
export const LEGACY_RECEIPT_ID = '5032af6e0140d91a05357d5ecb817980428763e613fe3b00ac6a004674775202';
/** Validez del recibo de billetera: expires_at = observed_at + 15 min. */
/** B1 (ronda 3): edad máxima del bloque leído respecto a observed_at en un recibo de billetera. */
export const WALLET_MAX_EDAD_BLOQUE_S = 600;
export const WALLET_TTL_S = 900;
const HEX64 = /^[0-9a-f]{64}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const DIR = /^0x[0-9a-f]{40}$/;

// ─── utilidades isomorfas ────────────────────────────────────────────────────────────────────────────────
const utf8 = (s) => new TextEncoder().encode(s);
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
export function b64encode(bytes) {
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + CH)));
  return btoa(s);
}
export function b64decode(b64) {
  const s = atob(String(b64).trim());
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
export function hexToBytes(h) {
  if (!/^(?:[0-9a-fA-F]{2})*$/.test(h)) throw new Error('hex inválido');
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(2 * i, 2 * i + 2), 16);
  return out;
}

export function jcsEstricto(v, ruta = '$') {
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v) || Object.is(v, -0)) throw new Error(`midas-stress: ${ruta} no es un entero seguro (${v})`);
    return JSON.stringify(v);
  }
  if (typeof v === 'bigint') throw new Error(`midas-stress: ${ruta} es BigInt (debe ir como cadena decimal)`);
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map((x, i) => jcsEstricto(x, `${ruta}[${i}]`)).join(',') + ']';
  if (typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + jcsEstricto(v[k], `${ruta}.${k}`)).join(',') + '}';
  throw new Error(`midas-stress: ${ruta} tipo no admitido`);
}
export const sha256hex = (s) => hex(sha256(typeof s === 'string' ? utf8(s) : s));

// ─── claves ──────────────────────────────────────────────────────────────────────────────────────────────
/**
 * Par de claves desde la semilla de 32 bytes: ml_dsa65.keygen(semilla), EXACTAMENTE como
 * frontend/lib/x402-receipt-signer.ts (getKeypair) deriva la clave de recibos x402 desde X402_RECEIPT_SEED.
 */
export function clavesDesdeSemilla(seed) {
  if (!(seed instanceof Uint8Array) || seed.length !== 32) throw new Error('midas-stress: la semilla debe tener 32 bytes');
  return ml_dsa65.keygen(seed);
}
/** Semillas que están en el código fuente (nunca valen como producción): la de desarrollo de recibos x402 ("A2"×16). */
export const SEMILLAS_PUBLICAS = ['4132'.repeat(16), 'de300000'.repeat(8)];

/** sha256 hex de los bytes de una clave pública en base64 (la huella que se ancla). '' si no decodifica. */
export function huellaClave(b64) {
  try { return sha256hex(b64decode(String(b64))); } catch { return ''; }
}

// ─── JSON ESTRICTO ───────────────────────────────────────────────────────────────────────────────────────
// Un solo objeto por cadena de bytes: rechaza claves duplicadas (JSON.parse se queda con la última, un lector por regex
// con la primera), números que no sean enteros seguros escritos en forma mínima (2.0, 20e-1, 1e3, -0, 007) y escapes
// innecesarios en cadenas (\u0046 por F, \/): cada cadena debe estar escrita EXACTAMENTE como la escribe JSON.stringify.
const RE_CADENA = /"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;
const RE_NUMERO = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
export function parsearEstricto(texto) {
  if (typeof texto !== 'string') throw new Error('JSON estricto: se esperaba texto');
  const s = texto; const n = s.length; let i = 0;
  const err = (m) => { throw new Error(`JSON estricto: ${m} (posición ${i})`); };
  const ws = () => { while (i < n) { const c = s.charCodeAt(i); if (c === 32 || c === 10 || c === 13 || c === 9) i++; else break; } };
  const cadena = () => {
    RE_CADENA.lastIndex = i; const m = RE_CADENA.exec(s); if (!m) err('cadena mal formada');
    const crudo = m[0]; i += crudo.length;
    if (crudo.indexOf('\\') < 0) return crudo.slice(1, -1);
    const v = JSON.parse(crudo);
    if (JSON.stringify(v) !== crudo) err('escape innecesario o no canónico en una cadena');
    return v;
  };
  const valor = (prof) => {
    if (prof > 64) err('anidamiento excesivo');
    ws(); const c = s[i];
    if (c === '{') {
      i++; const o = {}; ws();
      if (s[i] === '}') { i++; return o; }
      for (;;) {
        ws(); if (s[i] !== '"') err('se esperaba una clave');
        const k = cadena();
        if (k === '__proto__') err('clave __proto__ no admitida');
        if (Object.prototype.hasOwnProperty.call(o, k)) err(`clave duplicada «${k.slice(0, 40)}»`);
        ws(); if (s[i] !== ':') err('se esperaba «:»'); i++;
        o[k] = valor(prof + 1); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === '}') { i++; return o; }
        err('se esperaba «,» o «}»');
      }
    }
    if (c === '[') {
      i++; const a = []; ws();
      if (s[i] === ']') { i++; return a; }
      for (;;) {
        a.push(valor(prof + 1)); ws();
        if (s[i] === ',') { i++; continue; }
        if (s[i] === ']') { i++; return a; }
        err('se esperaba «,» o «]»');
      }
    }
    if (c === '"') return cadena();
    if (c === 't' && s.startsWith('true', i)) { i += 4; return true; }
    if (c === 'f' && s.startsWith('false', i)) { i += 5; return false; }
    if (c === 'n' && s.startsWith('null', i)) { i += 4; return null; }
    RE_NUMERO.lastIndex = i; const m = RE_NUMERO.exec(s);
    if (!m || !m[0]) err('valor no válido');
    const crudo = m[0];
    if (/[.eE]/.test(crudo)) err(`número no entero o no mínimo (${crudo.slice(0, 24)})`);
    const v = Number(crudo);
    if (!Number.isSafeInteger(v) || crudo === '-0') err(`número fuera de rango o -0 (${crudo.slice(0, 24)})`);
    i += crudo.length; return v;
  };
  const v = valor(0); ws();
  if (i !== n) err('texto sobrante tras el valor');
  return v;
}

// ─── política de clave (común a informe, resumen y recibo de billetera) ─────────────────────────────────
/**
 * - clave derivada de una semilla pública o de PRUEBA (CLAVES_VETADAS) → FALLO siempre;
 * - key_status=production con una clave distinta de la anclada (PRODUCTION_PUBKEY_SHA256) → FALLO;
 * - exigirProduccion → FALLO salvo key_status=production Y clave anclada (si el ancla está vacía, falla).
 * opciones.huellaProduccion sustituye al ancla (solo pruebas). Devuelve true si la clave es la de producción anclada.
 */
function politicaClave(env, opciones, ok, avisos) {
  const esperada = opciones.huellaProduccion !== undefined ? opciones.huellaProduccion : PRODUCTION_PUBKEY_SHA256;
  const huella = huellaClave(env?.public_key);
  ok('clave no derivada de una semilla pública o de PRUEBA', !!huella && !CLAVES_VETADAS.includes(huella), 'la clave sale de una semilla publicada en el código fuente: cualquiera puede firmar con ella');
  const anclada = !!esperada && huella === esperada;
  if (env?.key_status === 'production') {
    if (esperada) ok('key_status=production con la clave de producción anclada', anclada, `se declara de producción pero la clave (sha256 ${huella.slice(0, 16)}…) no es la anclada`);
    else avisos.push('La clave de producción aún no está anclada en el código (PRODUCTION_PUBKEY_SHA256 vacía): key_status=production es solo lo que dice el documento.');
  }
  if (opciones.exigirProduccion) ok('clave de producción anclada', env?.key_status === 'production' && anclada, esperada ? 'no es la clave de producción anclada' : 'no hay clave de producción anclada en el código (PRODUCTION_PUBKEY_SHA256 vacía)');
  return anclada;
}

// ─── informe diario ──────────────────────────────────────────────────────────────────────────────────────
/** ¿El cuerpo lleva los campos de cadena? Lanza si lleva uno solo o con forma inválida. */
export function cadenaDelCuerpo(body) {
  const tieneSeq = Object.prototype.hasOwnProperty.call(body, 'seq');
  const tienePrev = Object.prototype.hasOwnProperty.call(body, 'prev_receipt_id');
  if (!tieneSeq && !tienePrev) return null; // informe anterior a la cadena (20-dic-2026)
  if (tieneSeq !== tienePrev) throw new Error('midas-stress: seq y prev_receipt_id van juntos');
  if (!Number.isSafeInteger(body.seq) || body.seq < 1) throw new Error('midas-stress: seq debe ser entero ≥ 1');
  if (body.prev_receipt_id !== null && (typeof body.prev_receipt_id !== 'string' || !HEX64.test(body.prev_receipt_id))) throw new Error('midas-stress: prev_receipt_id debe ser sha256 hex o null');
  if ((body.seq === 1) !== (body.prev_receipt_id === null)) throw new Error('midas-stress: seq=1 si y solo si prev_receipt_id=null');
  let dias_sin_informe = [];
  if (Object.prototype.hasOwnProperty.call(body, 'dias_sin_informe')) {
    const d = body.dias_sin_informe;
    if (body.seq === 1 || !Array.isArray(d) || d.length === 0 || d.length > 3660) throw new Error('midas-stress: dias_sin_informe debe ser una lista no vacía (y solo con seq > 1)');
    for (let i = 0; i < d.length; i++) {
      if (typeof d[i] !== 'string' || !FECHA.test(d[i]) || (i > 0 && !(d[i] > d[i - 1])) || !(d[i] < body.report_date)) throw new Error('midas-stress: dias_sin_informe: fechas AAAA-MM-DD crecientes y anteriores a report_date');
    }
    dias_sin_informe = d;
  }
  return { seq: body.seq, prev_receipt_id: body.prev_receipt_id, dias_sin_informe };
}

/** Canonical del informe diario: 8 líneas (anterior a la cadena) o 10 (con seq y prev_receipt_id). Lanza ante un cuerpo mal formado. */
export function stressCanonical(body, keyStatus) {
  if (!body || typeof body !== 'object' || body.format !== STRESS_DOMAIN) throw new Error('midas-stress: body.format debe ser ' + STRESS_DOMAIN);
  if (typeof body.report_date !== 'string' || !FECHA.test(body.report_date)) throw new Error('midas-stress: report_date debe ser AAAA-MM-DD');
  if (!Number.isSafeInteger(body.generated_at) || body.generated_at <= 0) throw new Error('midas-stress: generated_at debe ser entero > 0');
  if (!KEY_STATUS.includes(keyStatus)) throw new Error('midas-stress: key_status debe ser test|production');
  const interno = body.interno === true && body.publicado === false;
  const publico = body.interno === false && body.publicado === true;
  if (!interno && !publico) throw new Error('midas-stress: interno/publicado deben ser (true,false) o (false,true)');
  if (!Array.isArray(body.posiciones) || !Array.isArray(body.escenarios)) throw new Error('midas-stress: faltan posiciones o escenarios');
  const ids = Object.keys(body.cadenas ?? {}).map(Number).sort((a, b) => a - b);
  if (!ids.length) throw new Error('midas-stress: sin cadenas');
  const chains = ids.map((id) => { const b = body.cadenas[id].bloque_mercado; if (!Number.isSafeInteger(b)) throw new Error('midas-stress: bloque_mercado'); return `${id}:${b}`; }).join(',');
  const cad = cadenaDelCuerpo(body);
  return [
    STRESS_DOMAIN,
    `report_date=${body.report_date}`,
    `generated_at=${body.generated_at}`,
    `chains=${chains}`,
    `positions=${body.posiciones.length}`,
    `scenarios=${body.escenarios.length}`,
    ...(cad ? [`seq=${cad.seq}`, `prev_receipt_id=${cad.prev_receipt_id ?? 'none'}`] : []),
    `key_status=${keyStatus}`,
    `body_sha256=${sha256hex(jcsEstricto(body))}`,
  ].join('\n');
}
export const servedMessage = (receiptId) => `${SERVED_DOMAIN}\n${STRESS_ROUTE_ID}\n${receiptId}`;
export const servedMessageWallet = (receiptId) => `${SERVED_DOMAIN}\n${WALLET_ROUTE_ID}\n${receiptId}`;

function sobre(format, canonical, served, kp, keyStatus, body, firmar) {
  const receipt_id = sha256hex(canonical);
  const served_message = served(receipt_id);
  const sig = firmar ? firmar(utf8(served_message)) : ml_dsa65.sign(utf8(served_message), kp.secretKey); // @noble 0.6: sign(message, secretKey)
  return { format, algorithm: 'ML-DSA-65', standard: 'FIPS 204', key_status: keyStatus, public_key: b64encode(kp.publicKey), canonical, receipt_id, served_message, signature: b64encode(sig), body };
}

/** Firma el cuerpo del informe. seed: Uint8Array(32). Devuelve el sobre completo (YYYY-MM-DD.json). */
export function firmarInforme(body, seed, keyStatus) {
  const kp = clavesDesdeSemilla(seed);
  return sobre(STRESS_DOMAIN, stressCanonical(body, keyStatus), servedMessage, kp, keyStatus, body);
}

/** Comprobaciones derivadas: recuentos por escenario y cadena = posiciones con hf_e4_por_escenario < 10⁴; totales = Σ cadenas. */
export function problemasDerivados(body) {
  const p = [];
  const ids = Object.keys(body.cadenas).map(Number);
  const porCadena = new Map(ids.map((id) => [id, []]));
  for (const x of body.posiciones) porCadena.get(x.chain_id)?.push(x);
  body.escenarios.forEach((e, k) => {
    let n = 0; let deuda = 0n; let pen = 0n; let dpos = 0n;
    for (const id of ids) {
      const c = e.por_cadena[id];
      if (!c) { p.push(`escenario ${e.id}: falta la cadena ${id}`); continue; }
      const cuenta = porCadena.get(id).filter((x) => x.hf_e4_por_escenario[k] !== null && x.hf_e4_por_escenario[k] < 10000).length;
      if (cuenta !== c.n_hf_bajo_1) p.push(`escenario ${e.id} cadena ${id}: n_hf_bajo_1=${c.n_hf_bajo_1} pero ${cuenta} posiciones con HF < 1`);
      n += c.n_hf_bajo_1; deuda += BigInt(c.deuda_liquidable_micro_usd); pen += BigInt(c.penalizacion_micro_usd); dpos += BigInt(c.deuda_posiciones_bajo_1_micro_usd);
      if (c.top.length > 20) p.push(`escenario ${e.id} cadena ${id}: top > 20`);
    }
    if (e.total.n_hf_bajo_1 !== n || e.total.deuda_liquidable_micro_usd !== deuda.toString() || e.total.penalizacion_micro_usd !== pen.toString() || e.total.deuda_posiciones_bajo_1_micro_usd !== dpos.toString()) p.push(`escenario ${e.id}: el total no es la suma de las cadenas`);
  });
  for (const id of ids) if (body.cadenas[id].n_posiciones !== porCadena.get(id).length) p.push(`cadena ${id}: n_posiciones no cuadra`);
  return p;
}

const CLAVES_SOBRE = 'algorithm,body,canonical,format,key_status,public_key,receipt_id,served_message,signature,standard';

function firmaValida(env) {
  try {
    const pk = b64decode(String(env.public_key)); const sig = b64decode(String(env.signature));
    if (pk.length !== 1952 || sig.length !== 3309) return false;
    return ml_dsa65.verify(sig, utf8(String(env.served_message)), pk);
  } catch { return false; }
}

/**
 * Verificación OFFLINE de un informe. opciones: { clavePublicaB64?: string (clave esperada), exigirProduccion?: bool,
 * huellaProduccion?: string (solo pruebas: sustituye a PRODUCTION_PUBKEY_SHA256), firmaSeparadaB64?: string,
 * sinDerivados?: bool }. Devuelve { ok, checks: [{ name, ok, detail? }], avisos: [], clave_anclada }.
 * Usa SIEMPRE el objeto de parsearEstricto(bytes) (no JSON.parse): un mismo archivo, un solo objeto.
 */
export function verificarInforme(env, opciones = {}) {
  const checks = []; const avisos = [];
  const ok = (name, cond, detail) => checks.push({ name, ok: !!cond, ...(cond ? {} : { detail }) });
  ok('sobre con exactamente los campos v1', env && typeof env === 'object' && Object.keys(env).sort().join(',') === CLAVES_SOBRE, 'campos del sobre distintos de: ' + CLAVES_SOBRE);
  ok('format/algorithm/standard = FRACTALAI-midas-stress-v1 / ML-DSA-65 / FIPS 204', env?.format === STRESS_DOMAIN && env?.algorithm === 'ML-DSA-65' && env?.standard === 'FIPS 204', 'cabecera del sobre alterada (¿es un recibo de billetera o una alerta?)');
  let canonicalRe = null;
  try { canonicalRe = stressCanonical(env?.body, env?.key_status); } catch (e) { ok('cuerpo canonicalizable (JCS estricto)', false, e.message); }
  if (canonicalRe !== null) {
    ok('cuerpo canonicalizable (JCS estricto)', true);
    ok('canonical reconstruido desde el cuerpo == canonical firmado', canonicalRe === env.canonical, 'difiere: el cuerpo o la cabecera se alteraron');
  }
  ok('receipt_id = sha256(canonical)', typeof env?.canonical === 'string' && sha256hex(env.canonical) === env.receipt_id, 'receipt_id no es el hash del canonical');
  ok('served_message = FRACTALAI-x402-served-v1 / midas-stress / receipt_id', env?.served_message === servedMessage(env?.receipt_id), 'served_message mal formado (¿ruta midas-alert o midas-stress-wallet?)');
  ok('firma ML-DSA-65 válida sobre served_message', firmaValida(env ?? {}), 'firma inválida');
  if (opciones.firmaSeparadaB64 !== undefined) ok('firma separada == firma del sobre', opciones.firmaSeparadaB64.trim() === env?.signature, 'la firma separada no coincide');
  if (opciones.clavePublicaB64 !== undefined) ok('clave pública == la esperada', opciones.clavePublicaB64.trim() === env?.public_key, 'clave pública distinta de la esperada');
  const anclada = politicaClave(env, opciones, ok, avisos);
  if (env?.key_status === 'test') avisos.push('FIRMADO CON CLAVE DE PRUEBA: no es la clave de producción de FractalAI.');
  if (!opciones.sinDerivados && env?.body && Array.isArray(env.body.escenarios) && env.body.cadenas && Array.isArray(env.body.posiciones)) {
    let pr; try { pr = problemasDerivados(env.body); } catch (e) { pr = [e.message]; }
    ok('hechos derivados coherentes (recuentos y totales)', pr.length === 0, pr.slice(0, 5).join('; '));
  }
  return { ok: checks.every((c) => c.ok), checks, avisos, clave_anclada: anclada };
}

// ─── ANCLA de la cadena (anclas.txt, solo añadir) ───────────────────────────────────────────────────────
const RE_ANCLA = /^(\d{4}-\d{2}-\d{2}) ([1-9]\d*) ([0-9a-f]{64}) ([0-9a-f]{64}|none)$/;
/** Línea del archivo ancla para un informe: «fecha seq receipt_id prev» (prev = none en el primero). */
export function lineaAncla(env) {
  const cad = cadenaDelCuerpo(env.body);
  return `${env.body.report_date} ${cad ? cad.seq : 1} ${env.receipt_id} ${cad?.prev_receipt_id ?? 'none'}`;
}
/** Lee anclas.txt: { ok, lineas: [{fecha, seq, receipt_id, prev}], errores }. Exige una cadena coherente línea a línea. */
export function parsearAnclas(texto) {
  const errores = []; const lineas = [];
  const filas = String(texto ?? '').split('\n');
  if (filas[filas.length - 1] === '') filas.pop();
  filas.forEach((l, k) => {
    const m = RE_ANCLA.exec(l);
    if (!m) { errores.push(`línea ${k + 1} mal formada`); return; }
    const f = { fecha: m[1], seq: Number(m[2]), receipt_id: m[3], prev: m[4] === 'none' ? null : m[4] };
    const a = lineas[lineas.length - 1];
    if (!a) { if (f.seq !== 1 || f.prev !== null) errores.push(`línea ${k + 1}: la primera debe ser seq 1 sin prev`); }
    else {
      if (!(f.fecha > a.fecha)) errores.push(`línea ${k + 1}: fecha no posterior a ${a.fecha}`);
      if (f.seq !== a.seq + 1) errores.push(`línea ${k + 1}: seq ${f.seq} tras ${a.seq}`);
      if (f.prev !== a.receipt_id) errores.push(`línea ${k + 1}: prev no es el receipt_id de la línea anterior`);
    }
    lineas.push(f);
  });
  if (!lineas.length && !errores.length) errores.push('ancla vacía');
  return { ok: errores.length === 0, lineas, errores };
}

const diasUTC = (f) => Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)) - 1, Number(f.slice(8, 10))) / 86400000;
export const hoyUTC = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);

/**
 * CADENA de informes. eslabones: [{ nombre?: 'AAAA-MM-DD.json', env }]. Además de cada informe (verificarInforme con
 * la misma política de clave, salvo opciones.yaVerificados) comprueba:
 *   - orden por report_date, días CONSECUTIVOS: un hueco es FALLO salvo que el informe siguiente lo declare FIRMADO en
 *     dias_sin_informe con exactamente esos días (A3); opciones.permitirHuecos baja a aviso un hueco NO declarado;
 *   - el primero: seq=1 y prev=null; un informe sin cadena solo si es el del 20-dic-2026 (LEGACY_RECEIPT_ID);
 *   - cada siguiente: seq = anterior + 1 y prev_receipt_id = receipt_id del anterior;
 *   - la MISMA clave pública en toda la cadena (un cambio de clave es FALLO);
 *   - nombre de archivo = report_date + '.json'; opciones.latest debe ser el último eslabón;
 *   - opciones.ancla (texto de anclas.txt): la cabeza es la ÚLTIMA línea anclada y ningún receipt_id queda fuera;
 *   - opciones.hoy (AAAA-MM-DD; con ancla, por defecto hoy UTC): el último informe es de hoy o de ayer.
 * Truncar, bifurcar, reiniciar seq o presentar un legado como cabeza se detecta con el ancla + la frescura.
 */
/**
 * Copia PROPIA de una cadena. V8 representa los trozos que devuelve slice() (y el parser estricto los usa) como vistas
 * del texto original: guardar un receipt_id de un informe de 20 MB guardaría vivo el texto entero (~40 MB). null/undefined
 * pasan tal cual.
 */
export function copiaTexto(x) {
  if (typeof x !== 'string') return x;
  return new TextDecoder().decode(new TextEncoder().encode(x)); // sin Buffer: este módulo corre también en el navegador
}

export function verificarCadena(eslabones, opciones = {}) {
  const checks = []; const avisos = [];
  const ok = (name, cond, detail) => checks.push({ name, ok: !!cond, ...(cond ? {} : { detail }) });
  const legado = opciones.legadoReceiptId !== undefined ? opciones.legadoReceiptId : LEGACY_RECEIPT_ID;
  if (!Array.isArray(eslabones) || eslabones.length === 0) { ok('al menos un informe', false, 'directorio vacío'); return { ok: false, checks, avisos, eslabones: [] }; }
  const filas = [];
  // MEDIA-1 (ronda 4): un eslabón puede traer `cargar()` en vez de `env`: se lee, verifica y suelta de uno en uno (de cada
  // informe solo quedan fecha/seq/prev/receipt_id/clave). Con 130 informes de 20 MB, cargarlos todos agotaba la memoria.
  for (const e of eslabones) {
    const env = e.env !== undefined ? e.env : e.cargar(); const etiqueta = e.nombre ?? env?.body?.report_date ?? '?';
    if (!opciones.yaVerificados) {
      const r = verificarInforme(env, { clavePublicaB64: opciones.clavePublicaB64, sinDerivados: opciones.sinDerivados, exigirProduccion: opciones.exigirProduccion, huellaProduccion: opciones.huellaProduccion });
      ok(`${etiqueta}: informe verificado`, r.ok, r.checks.filter((c) => !c.ok).map((c) => c.name + (c.detail ? ` (${c.detail})` : '')).join('; '));
      if (!r.ok) continue;
    }
    let cad = null;
    try { cad = cadenaDelCuerpo(env.body); } catch (err) { ok(`${etiqueta}: campos de cadena`, false, err.message); continue; }
    if (e.nombre !== undefined) ok(`${etiqueta}: nombre = report_date.json`, e.nombre === `${env.body.report_date}.json`, `el archivo ${e.nombre} contiene el informe del ${env.body.report_date}`);
    const previa = filas.length ? filas[filas.length - 1].public_key : null;
    // copiaTexto: las cadenas del parser son trozos (slices) del texto de 20 MB y lo mantendrían vivo entero.
    filas.push({ fecha: copiaTexto(env.body.report_date), seq: cad ? cad.seq : null, prev: copiaTexto(cad ? cad.prev_receipt_id : null), huecos: cad ? cad.dias_sin_informe.map(copiaTexto) : [], legado: cad === null, receipt_id: copiaTexto(env.receipt_id), key_status: copiaTexto(env.key_status), public_key: previa === env.public_key ? previa : copiaTexto(env.public_key), etiqueta: copiaTexto(etiqueta) });
  }
  filas.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
  for (let i = 0; i < filas.length; i++) {
    const f = filas[i];
    if (i === 0) {
      if (f.legado) {
        ok(`${f.etiqueta}: informe anterior a la cadena admitido`, f.receipt_id === legado, 'un informe sin seq/prev_receipt_id solo vale si es el del 20-dic-2026 (receipt_id fijo en el código)');
        f.seq = 1; avisos.push(`${f.etiqueta}: informe anterior a la cadena (20-dic-2026); cuenta como seq 1.`);
      } else ok(`${f.etiqueta}: primer eslabón (seq=1, prev_receipt_id=null)`, f.seq === 1 && f.prev === null, `empieza en seq=${f.seq}: falta(n) el/los informe(s) anterior(es)`);
      continue;
    }
    const a = filas[i - 1];
    ok(`${f.etiqueta}: fecha posterior a ${a.fecha}`, f.fecha > a.fecha, `fecha repetida ${f.fecha}`);
    if (f.fecha > a.fecha) {
      const faltan = [];
      for (let d = diasUTC(a.fecha) + 1; d < diasUTC(f.fecha); d++) faltan.push(new Date(d * 86400000).toISOString().slice(0, 10));
      const firmados = f.huecos ?? [];
      const iguales = firmados.length === faltan.length && firmados.every((x, j) => x === faltan[j]);
      if (faltan.length === 0) ok(`${f.etiqueta}: día siguiente a ${a.fecha}`, firmados.length === 0, `declara dias_sin_informe (${firmados.slice(0, 3).join(', ')}) sin hueco real`);
      else if (iguales) avisos.push(`${f.etiqueta}: ${faltan.length} día(s) sin informe entre ${a.fecha} y ${f.fecha}, declarados y firmados en dias_sin_informe.`);
      else if (opciones.permitirHuecos && firmados.length === 0) avisos.push(`${f.etiqueta}: faltan ${faltan.length} día(s) entre ${a.fecha} y ${f.fecha}.`);
      else ok(`${f.etiqueta}: día siguiente a ${a.fecha} o hueco firmado`, false, firmados.length ? `dias_sin_informe firmado (${firmados.slice(0, 3).join(', ')}) ≠ días que faltan (${faltan.slice(0, 3).join(', ')})` : `hueco de ${faltan.length} día(s) sin informe y sin dias_sin_informe firmado`);
    }
    if (f.legado) { ok(`${f.etiqueta}: lleva seq/prev_receipt_id`, false, 'un informe sin cadena solo puede ser el primero'); continue; }
    ok(`${f.etiqueta}: seq = ${a.seq + 1}`, f.seq === a.seq + 1, `seq=${f.seq} tras seq=${a.seq} (¿se borró o reordenó un día?)`);
    ok(`${f.etiqueta}: prev_receipt_id = receipt_id del ${a.fecha}`, f.prev === a.receipt_id, `prev_receipt_id=${String(f.prev).slice(0, 16)}… no es el del ${a.fecha} (${a.receipt_id.slice(0, 16)}…)`);
    ok(`${f.etiqueta}: misma clave pública que el ${a.fecha}`, f.public_key === a.public_key, `cambio de clave dentro de la cadena (${a.key_status} → ${f.key_status})`);
  }
  const ult = filas[filas.length - 1];
  if (opciones.latest !== undefined) ok('latest.json = último eslabón', !!ult && opciones.latest?.receipt_id === ult.receipt_id, 'latest.json no apunta al último informe del directorio (¿se borró el último día?)');
  if (opciones.ancla !== undefined) {
    const an = parsearAnclas(opciones.ancla);
    ok('ancla bien formada y coherente', an.ok, an.errores.slice(0, 3).join('; '));
    const porId = new Map(an.lineas.map((l) => [l.receipt_id, l]));
    const cabeza = an.lineas[an.lineas.length - 1];
    ok('cabeza de la cadena = última línea anclada', !!ult && !!cabeza && cabeza.receipt_id === ult.receipt_id && cabeza.fecha === ult.fecha, `la cabeza (${ult?.fecha} ${ult?.receipt_id.slice(0, 16)}…) no es la última anclada (${cabeza?.fecha} ${cabeza?.receipt_id.slice(0, 16)}…): ¿se truncó, bifurcó o reinició la cadena?`);
    const fuera = filas.filter((f) => { const l = porId.get(f.receipt_id); return !l || l.fecha !== f.fecha || l.seq !== f.seq; });
    ok('todos los receipt_id están en el ancla', fuera.length === 0, `fuera del ancla: ${fuera.map((f) => f.fecha).slice(0, 5).join(', ')}`);
    const ids = new Set(filas.map((f) => f.receipt_id));
    const desde = filas[0]?.fecha ?? '';
    const faltan = an.lineas.filter((l) => l.fecha >= desde && !ids.has(l.receipt_id));
    ok('cada línea anclada tiene su informe', faltan.length === 0, `anclados sin informe: ${faltan.map((l) => l.fecha).slice(0, 5).join(', ')}`);
  }
  const hoy = opciones.hoy !== undefined ? opciones.hoy : opciones.ancla !== undefined ? hoyUTC() : undefined;
  if (hoy !== undefined) {
    const d = ult ? diasUTC(hoy) - diasUTC(ult.fecha) : Infinity;
    ok(`último informe de hoy o de ayer (${hoy})`, d === 0 || d === 1, `el último informe es del ${ult?.fecha}: ${d} día(s) de antigüedad (¿se truncó la cadena o se paró el diario?)`);
  }
  return { ok: checks.length > 0 && checks.every((c) => c.ok), checks, avisos, eslabones: filas.map((f) => ({ fecha: f.fecha, seq: f.seq, receipt_id: f.receipt_id, prev_receipt_id: f.prev, key_status: f.key_status })) };
}

// ─── RESUMEN firmado (FRACTALAI-midas-stress-summary-v1) ────────────────────────────────────────────────
// ~96 KB (aviso > 100 KB; > 512 KB no se publica) y verificable SOLO: lo firma la misma clave, con su propia ruta (midas-stress-summary) y referencia el
// informe completo por receipt_id, canonical y sha256 de los bytes servidos (.json, .json.gz, .json.br).
export const TOP_RESUMEN = 6;
const ARCHIVOS_RESUMEN = ['json', 'gz', 'br'];

/** Cuerpo del resumen a partir del sobre completo ya verificado. archivos: { json|gz|br: { bytes, sha256 } }. */
export function construirResumen(env, archivos) {
  const b = env.body;
  const cad = cadenaDelCuerpo(b);
  const ids = Object.keys(b.cadenas).map(Number).sort((x, y) => x - y);
  const cadenas = {};
  for (const id of ids) {
    const c = b.cadenas[id];
    cadenas[id] = { nombre: c.nombre, pool: c.pool, oraculo: c.oraculo, pool_revision: c.pool_revision, bloque_mercado: c.bloque_mercado, timestamp_mercado: c.timestamp_mercado, n_posiciones: c.n_posiciones, n_hf_exacto_wei: c.n_hf_exacto_wei, colateral_micro_usd: c.colateral_micro_usd, deuda_micro_usd: c.deuda_micro_usd, cobertura: c.cobertura, descartes: c.descartes };
  }
  const big = (x) => BigInt(String(x ?? '0'));
  const escenarios = b.escenarios.map((e) => {
    const por_cadena = {}; const top = [];
    for (const id of ids) {
      const c = e.por_cadena[id]; if (!c) continue;
      por_cadena[id] = { ...(c.familia_listada === false ? { familia_listada: false } : {}), n_hf_bajo_1: c.n_hf_bajo_1, deuda_liquidable_micro_usd: c.deuda_liquidable_micro_usd, penalizacion_micro_usd: c.penalizacion_micro_usd }; // el resto, en el informe completo
      for (const t of c.top ?? []) top.push({ chain_id: id, usuario: t.usuario, colateral_simbolos: (t.colateral_simbolos ?? []).slice(0, 3), deuda_simbolos: (t.deuda_simbolos ?? []).slice(0, 3), hf_e4_base: t.hf_e4_base ?? null, hf_e4_escenario: t.hf_e4_escenario ?? null, liquidable: !!t.liquidable, deuda_liquidable_micro_usd: t.deuda_liquidable_micro_usd ?? '0' });
    }
    top.sort((x, y) => (x.liquidable !== y.liquidable ? (x.liquidable ? -1 : 1) : big(y.deuda_liquidable_micro_usd) > big(x.deuda_liquidable_micro_usd) ? 1 : big(y.deuda_liquidable_micro_usd) < big(x.deuda_liquidable_micro_usd) ? -1 : (x.hf_e4_escenario ?? 1e9) - (y.hf_e4_escenario ?? 1e9)));
    return { id: e.id, tipo: e.tipo, titulo: e.titulo, familia: e.familia ?? null, bps: e.bps ?? null, total: e.total, por_cadena, top: top.slice(0, TOP_RESUMEN) };
  });
  return {
    format: SUMMARY_DOMAIN,
    report_date: b.report_date,
    report_receipt_id: env.receipt_id,
    report_canonical: env.canonical,
    report_files: Object.fromEntries(ARCHIVOS_RESUMEN.map((k) => [k, { bytes: archivos[k].bytes, sha256: archivos[k].sha256 }])),
    resumen: {
      report_date: b.report_date, generated_at: b.generated_at, seq: cad ? cad.seq : 1, prev_receipt_id: cad ? cad.prev_receipt_id : null,
      aviso: b.aviso ?? null, parametros: b.parametros ?? null, factores_margen: b.factores_margen ?? null, historico: b.historico ?? null, supuestos: b.supuestos ?? [],
      posiciones_count: b.posiciones.length, cadenas, ...(cad?.dias_sin_informe?.length ? { dias_sin_informe: cad.dias_sin_informe } : {}), ...(b.cadenas_no_disponibles ? { cadenas_no_disponibles: b.cadenas_no_disponibles } : {}), escenarios,
    },
  };
}

const lineasCanon = (c) => Object.fromEntries(String(c).split('\n').slice(1).map((x) => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));

/** Canonical del resumen (8 líneas). Comprueba que report_canonical es el del receipt_id y concuerda con el resumen. */
export function summaryCanonical(body, keyStatus) {
  if (!body || typeof body !== 'object' || body.format !== SUMMARY_DOMAIN) throw new Error('midas-stress-summary: body.format debe ser ' + SUMMARY_DOMAIN);
  if (typeof body.report_date !== 'string' || !FECHA.test(body.report_date)) throw new Error('midas-stress-summary: report_date');
  if (typeof body.report_receipt_id !== 'string' || !HEX64.test(body.report_receipt_id)) throw new Error('midas-stress-summary: report_receipt_id');
  if (typeof body.report_canonical !== 'string' || sha256hex(body.report_canonical) !== body.report_receipt_id) throw new Error('midas-stress-summary: report_canonical no es el del report_receipt_id');
  if (!body.report_canonical.startsWith(STRESS_DOMAIN + '\n')) throw new Error('midas-stress-summary: report_canonical no es de un informe diario');
  const l = lineasCanon(body.report_canonical);
  if (l.report_date !== body.report_date) throw new Error('midas-stress-summary: report_date distinta de la del informe');
  if (!KEY_STATUS.includes(keyStatus) || l.key_status !== keyStatus) throw new Error('midas-stress-summary: key_status distinto del del informe');
  const r = body.resumen;
  if (!r || typeof r !== 'object' || r.report_date !== body.report_date) throw new Error('midas-stress-summary: resumen.report_date');
  if (l.seq !== undefined ? !(r.seq === Number(l.seq) && (r.prev_receipt_id ?? 'none') === l.prev_receipt_id) : !(r.seq === 1 && r.prev_receipt_id === null)) throw new Error('midas-stress-summary: seq/prev del resumen ≠ los del informe');
  if (r.posiciones_count !== Number(l.positions) || !Array.isArray(r.escenarios) || r.escenarios.length !== Number(l.scenarios)) throw new Error('midas-stress-summary: recuentos del resumen ≠ los del informe');
  for (const k of ARCHIVOS_RESUMEN) {
    const f = body.report_files?.[k];
    if (!f || !Number.isSafeInteger(f.bytes) || f.bytes <= 0 || typeof f.sha256 !== 'string' || !HEX64.test(f.sha256)) throw new Error(`midas-stress-summary: report_files.${k}`);
  }
  return [
    SUMMARY_DOMAIN,
    `report_date=${body.report_date}`,
    `report_receipt_id=${body.report_receipt_id}`,
    `report_json_sha256=${body.report_files.json.sha256}`,
    `report_gz_sha256=${body.report_files.gz.sha256}`,
    `report_br_sha256=${body.report_files.br.sha256}`,
    `key_status=${keyStatus}`,
    `body_sha256=${sha256hex(jcsEstricto(body))}`,
  ].join('\n');
}
export const servedMessageSummary = (receiptId) => `${SERVED_DOMAIN}\n${SUMMARY_ROUTE_ID}\n${receiptId}`;

/** Firma el resumen. firmante: { publicKey, secretKey? , firmar? } o una semilla Uint8Array(32). */
export function firmarResumen(body, firmante, keyStatus) {
  const kp = firmante instanceof Uint8Array ? clavesDesdeSemilla(firmante) : firmante;
  return sobre(SUMMARY_DOMAIN, summaryCanonical(body, keyStatus), servedMessageSummary, kp, keyStatus, body, kp.firmar);
}

/** Verifica un resumen SOLO (sin el informe completo). Misma política de clave que el informe. */
export function verificarResumen(env, opciones = {}) {
  const checks = []; const avisos = [];
  const ok = (name, cond, detail) => checks.push({ name, ok: !!cond, ...(cond ? {} : { detail }) });
  ok('sobre con exactamente los campos v1', env && typeof env === 'object' && Object.keys(env).sort().join(',') === CLAVES_SOBRE, 'campos del sobre distintos');
  ok('format = FRACTALAI-midas-stress-summary-v1 / ML-DSA-65 / FIPS 204', env?.format === SUMMARY_DOMAIN && env?.algorithm === 'ML-DSA-65' && env?.standard === 'FIPS 204', 'no es un resumen de la prueba de estrés');
  let c = null; try { c = summaryCanonical(env?.body, env?.key_status); } catch (e) { ok('resumen canonicalizable y coherente con el informe', false, e.message); }
  if (c !== null) { ok('resumen canonicalizable y coherente con el informe', true); ok('canonical reconstruido == canonical firmado', c === env.canonical, 'difiere'); }
  ok('receipt_id = sha256(canonical)', typeof env?.canonical === 'string' && sha256hex(env.canonical) === env.receipt_id, 'receipt_id');
  ok('served_message = FRACTALAI-x402-served-v1 / midas-stress-summary / receipt_id', env?.served_message === servedMessageSummary(env?.receipt_id), 'served_message');
  ok('firma ML-DSA-65 válida sobre served_message', firmaValida(env ?? {}), 'firma inválida');
  if (opciones.clavePublicaB64 !== undefined) ok('clave pública == la esperada', String(opciones.clavePublicaB64).trim() === env?.public_key, 'clave distinta de la esperada');
  const anclada = politicaClave(env, opciones, ok, avisos);
  if (c !== null) {
    const pr = [];
    for (const e of env.body.resumen.escenarios) {
      let n = 0; let d = 0n;
      for (const x of Object.values(e.por_cadena ?? {})) { n += x.n_hf_bajo_1; d += BigInt(x.deuda_liquidable_micro_usd); }
      if (e.total?.n_hf_bajo_1 !== n || e.total?.deuda_liquidable_micro_usd !== d.toString()) pr.push(e.id);
    }
    ok('totales del resumen = suma de las cadenas', pr.length === 0, pr.slice(0, 5).join(', '));
  }
  return { ok: checks.every((x) => x.ok), checks, avisos, clave_anclada: anclada };
}

// ─── recibo de billetera (FRACTALAI-midas-stress-wallet-v1) ─────────────────────────────────────────────
/**
 * Canonical del recibo de billetera (11 líneas). No puede confundirse con el informe diario: otra primera línea y otra
 * ruta. Lleva FRESCURA: block_timestamp (sello del bloque leído) y expires_at = observed_at + 15 min.
 */
export function walletCanonical(body, keyStatus) {
  if (!body || typeof body !== 'object' || body.format !== WALLET_DOMAIN) throw new Error('midas-stress-wallet: body.format debe ser ' + WALLET_DOMAIN);
  if (!Number.isSafeInteger(body.chain_id) || body.chain_id <= 0) throw new Error('midas-stress-wallet: chain_id');
  if (typeof body.address !== 'string' || !DIR.test(body.address)) throw new Error('midas-stress-wallet: address (0x + 40 hex en minúsculas)');
  if (!Number.isSafeInteger(body.block) || body.block <= 0) throw new Error('midas-stress-wallet: block');
  if (!Number.isSafeInteger(body.observed_at) || body.observed_at <= 0) throw new Error('midas-stress-wallet: observed_at');
  if (!Number.isSafeInteger(body.block_timestamp) || body.block_timestamp <= 0 || body.block_timestamp > body.observed_at + 60) throw new Error('midas-stress-wallet: block_timestamp');
  if (body.expires_at !== body.observed_at + WALLET_TTL_S) throw new Error('midas-stress-wallet: expires_at debe ser observed_at + 900');
  if (!Array.isArray(body.escenarios)) throw new Error('midas-stress-wallet: escenarios');
  if (body.informe_diario_receipt_id !== null && (typeof body.informe_diario_receipt_id !== 'string' || !HEX64.test(body.informe_diario_receipt_id))) throw new Error('midas-stress-wallet: informe_diario_receipt_id');
  if (!KEY_STATUS.includes(keyStatus)) throw new Error('midas-stress-wallet: key_status debe ser test|production');
  return [
    WALLET_DOMAIN,
    `chain_id=${body.chain_id}`,
    `address=${body.address}`,
    `block=${body.block}`,
    `block_timestamp=${body.block_timestamp}`,
    `observed_at=${body.observed_at}`,
    `expires_at=${body.expires_at}`,
    `scenarios=${body.escenarios.length}`,
    `daily_report=${body.informe_diario_receipt_id ?? 'none'}`,
    `key_status=${keyStatus}`,
    `body_sha256=${sha256hex(jcsEstricto(body))}`,
  ].join('\n');
}

/**
 * Firma un recibo de billetera. `firmante` = { publicKey: Uint8Array, secretKey?: Uint8Array, firmar?: (bytes) => Uint8Array }:
 * el API pasa la función de firma de producción (lib/x402-receipt-signer) para no duplicar la clave.
 */
export function firmarBilletera(body, firmante, keyStatus) {
  return sobre(WALLET_DOMAIN, walletCanonical(body, keyStatus), servedMessageWallet, firmante, keyStatus, body, firmante.firmar);
}

/**
 * opciones: { ahora?: ms (def. Date.now()), clavePublicaB64?, huellaProduccion? (solo pruebas), permitirPrueba?: bool }.
 * Por defecto EXIGE la clave de producción anclada y que el recibo no haya caducado (expires_at).
 */
export function verificarBilletera(env, opciones = {}) {
  const checks = []; const avisos = [];
  const ok = (name, cond, detail) => checks.push({ name, ok: !!cond, ...(cond ? {} : { detail }) });
  ok('sobre con exactamente los campos v1', env && typeof env === 'object' && Object.keys(env).sort().join(',') === CLAVES_SOBRE, 'campos del sobre distintos');
  ok('format = FRACTALAI-midas-stress-wallet-v1 / ML-DSA-65 / FIPS 204', env?.format === WALLET_DOMAIN && env?.algorithm === 'ML-DSA-65' && env?.standard === 'FIPS 204', 'no es un recibo de billetera');
  let c = null; try { c = walletCanonical(env?.body, env?.key_status); } catch (e) { ok('cuerpo canonicalizable', false, e.message); }
  if (c !== null) ok('canonical reconstruido == canonical firmado', c === env.canonical, 'difiere');
  ok('receipt_id = sha256(canonical)', typeof env?.canonical === 'string' && sha256hex(env.canonical) === env.receipt_id, 'receipt_id');
  ok('served_message = FRACTALAI-x402-served-v1 / midas-stress-wallet / receipt_id', env?.served_message === servedMessageWallet(env?.receipt_id), 'served_message');
  ok('firma ML-DSA-65 válida sobre served_message', firmaValida(env ?? {}), 'firma inválida');
  if (opciones.clavePublicaB64 !== undefined) ok('clave pública == la esperada', String(opciones.clavePublicaB64).trim() === env?.public_key, 'clave distinta');
  const anclada = politicaClave(env, { ...opciones, exigirProduccion: !opciones.permitirPrueba }, ok, avisos);
  const ahora = Math.floor((opciones.ahora ?? Date.now()) / 1000);
  if (c !== null) {
    ok('recibo vigente (expires_at no superado)', ahora <= env.body.expires_at, `caducó el ${new Date(env.body.expires_at * 1000).toISOString()}`);
    ok('observed_at no está en el futuro', env.body.observed_at <= ahora + 300, 'observed_at posterior a ahora');
    // B1 (ronda 3): un bloque más de 10 min anterior a observed_at = lectura de un RPC atrasado; no vale como «ahora»
    ok('bloque leído reciente (≤ 10 min antes de observed_at)', env.body.block_timestamp >= env.body.observed_at - WALLET_MAX_EDAD_BLOQUE_S, `el bloque es de ${env.body.observed_at - env.body.block_timestamp} s antes de observed_at (RPC atrasado)`);
  }
  if (env?.key_status === 'test') avisos.push('FIRMADO CON CLAVE DE PRUEBA: no es la clave de producción de FractalAI.');
  return { ok: checks.every((x) => x.ok), checks, avisos, clave_anclada: anclada };
}
