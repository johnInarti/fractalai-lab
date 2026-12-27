#!/usr/bin/env node
// Verificador OFFLINE de la prueba de estrés MIDAS (sin red, sin confiar en FractalAI). Lee los bytes con el parser
// ESTRICTO (claves duplicadas, números no mínimos o escapes innecesarios = error) y aplica la política de clave:
// una clave derivada de una semilla pública o de PRUEBA falla siempre; key_status=production solo vale con la clave
// anclada en el código (PRODUCTION_PUBKEY_SHA256 en frontend/lib/midas-stress/canonical.mjs).
// N8 (equipo rojo, ronda 2): por DEFECTO se EXIGE producción con la clave anclada. Un informe firmado con una clave de
// prueba (cualquiera puede generar una y firmar lo que quiera) solo verifica con --permitir-prueba explícito, y aun así
// la salida dice «clave=test». --exigir-produccion se sigue aceptando (es lo que se hace por defecto).
//   node verificar.mjs informe.json [--clave-publica clave.b64] [--firma firma.ml-dsa-65.b64] [--permitir-prueba]
//   node verificar.mjs --resumen AAAA-MM-DD.summary.json [--clave-publica clave.b64] [--permitir-prueba]
//   node verificar.mjs --cadena <dir> [--ancla anclas.txt] [--hoy AAAA-MM-DD] [--permitir-huecos] [--clave-publica f] [--permitir-prueba]
//       cada AAAA-MM-DD.json del directorio + la CADENA (seq, prev_receipt_id, días consecutivos, misma clave; latest.json
//       debe ser el último). Con --ancla: la cabeza es la última línea anclada, ningún receipt_id queda fuera y el último
//       informe es de hoy o de ayer (--hoy fija la fecha de referencia).
// Sale con 0 solo si TODAS las comprobaciones pasan.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
// MEDIA-1 (ronda 4): --cadena verifica en flujo (un informe en memoria cada vez, ~70 MB vivos), pero sin tope de montón
// V8 deja crecer la basura hasta ~1 GB de RSS con 130 informes. Se relanza a sí mismo con un tope de 512 MB (con 300
// ya pasa: 0,47 GB de RSS) salvo que quien lo llama ya haya fijado uno.
if (process.argv.includes('--cadena') && !process.env.MIDAS_VERIFICAR_TOPE
  && !process.execArgv.some((x) => x.startsWith('--max-old-space-size')) && !/--max-old-space-size/.test(process.env.NODE_OPTIONS ?? '')) {
  const r = spawnSync(process.execPath, ['--max-old-space-size=512', ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, MIDAS_VERIFICAR_TOPE: '1' } });
  process.exit(r.status ?? 1);
}
import { verificarInforme, verificarCadena, verificarResumen, parsearEstricto, huellaClave, PRODUCTION_PUBKEY_SHA256 } from '../../frontend/lib/midas-stress/canonical.mjs';
const a = process.argv.slice(2);
const opt = (k) => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : undefined; };
const leer = (f) => { try { return parsearEstricto(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(`FALLA ${f}: ${e.message}`); console.log('NO VERIFICADO'); process.exit(1); } };
const clave = opt('clave-publica') ? fs.readFileSync(opt('clave-publica'), 'utf8') : undefined;
const permitirPrueba = a.includes('--permitir-prueba');
if (permitirPrueba && a.includes('--exigir-produccion')) { console.error('uso: --permitir-prueba y --exigir-produccion se excluyen'); process.exit(2); }
const exigirProduccion = !permitirPrueba;
if (permitirPrueba) console.log('AVISO --permitir-prueba: se aceptan informes firmados con una clave de PRUEBA (no prueban nada sobre FractalAI).');
const pintar = (r) => { for (const c of r.checks) console.log(`${c.ok ? 'OK   ' : 'FALLA'} ${c.name}${c.detail ? ' — ' + c.detail : ''}`); for (const w of r.avisos) console.log(`AVISO ${w}`); };
const estadoClave = (env, r) => (r.clave_anclada ? 'production (clave anclada)' : env.key_status === 'production' ? 'production DECLARADA, clave NO anclada' : env.key_status);

if (opt('cadena')) {
  const dir = opt('cadena');
  const nombres = fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
  // MEDIA-1 (ronda 4): en flujo, un informe cada vez (cargar() se llama al verificar ese eslabón y el sobre se suelta).
  const eslabones = nombres.map((nombre) => ({ nombre, cargar: () => leer(path.join(dir, nombre)) }));
  const rl = path.join(dir, 'latest.json');
  const r = verificarCadena(eslabones, {
    clavePublicaB64: clave, exigirProduccion, permitirHuecos: a.includes('--permitir-huecos'),
    ...(fs.existsSync(rl) ? { latest: leer(rl) } : {}),
    ...(opt('ancla') ? { ancla: fs.readFileSync(opt('ancla'), 'utf8') } : {}),
    ...(opt('hoy') ? { hoy: opt('hoy') } : {}),
  });
  pintar(r);
  for (const e of r.eslabones) console.log(`  seq ${e.seq}  ${e.fecha}  ${e.receipt_id}  ${e.key_status}`);
  if (!opt('ancla')) console.log('AVISO Sin --ancla no se detecta que se haya truncado la cola de la cadena (borrar el último día y reescribir latest.json).');
  console.log(r.ok ? `CADENA VERIFICADA (${r.eslabones.length} informes)` : 'CADENA NO VERIFICADA');
  process.exit(r.ok ? 0 : 1);
}
if (opt('resumen')) {
  const env = leer(opt('resumen'));
  const r = verificarResumen(env, { clavePublicaB64: clave, exigirProduccion });
  pintar(r);
  console.log(r.ok ? `RESUMEN VERIFICADO receipt_id=${env.receipt_id} informe=${env.body.report_receipt_id} clave=${estadoClave(env, r)}` : 'RESUMEN NO VERIFICADO');
  process.exit(r.ok ? 0 : 1);
}
if (!a[0] || a[0].startsWith('--')) { console.error('uso: verificar.mjs informe.json [--clave-publica f] [--firma f] [--permitir-prueba] | --resumen f | --cadena <dir> [--ancla f] [--hoy AAAA-MM-DD]'); process.exit(2); }
const env = leer(a[0]);
const r = verificarInforme(env, {
  clavePublicaB64: clave,
  firmaSeparadaB64: opt('firma') ? fs.readFileSync(opt('firma'), 'utf8') : undefined,
  exigirProduccion,
});
pintar(r);
if (!PRODUCTION_PUBKEY_SHA256) console.log('AVISO PRODUCTION_PUBKEY_SHA256 está vacía en este verificador: ningún informe cuenta como producción verificada.');
console.log(r.ok ? `VERIFICADO receipt_id=${env.receipt_id} clave=${estadoClave(env, r)} sha256(clave)=${huellaClave(env.public_key)}` : 'NO VERIFICADO');
process.exit(r.ok ? 0 : 1);
