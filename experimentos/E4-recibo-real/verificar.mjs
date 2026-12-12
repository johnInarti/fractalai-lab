// Verificador SIN CONEXIÓN e independiente del recibo x402 de FractalAI (E4).
// Offline, independent verifier for a FractalAI x402 receipt (E4).
// Uso / usage: node verificar.mjs first-settlement.json receipt-key.json
// Solo usa @noble (código abierto); no importa nada de FractalAI.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js';
import { ed25519 } from '@noble/curves/ed25519.js';

const [, , rf = 'first-settlement.json', kf = 'receipt-key.json'] = process.argv;
const resp = JSON.parse(readFileSync(rf, 'utf8'));
const dir = JSON.parse(readFileSync(kf, 'utf8'));
const r = resp.x402_receipt.receipt;
const b64 = (s) => Uint8Array.from(Buffer.from(s, 'base64'));
const utf8 = (s) => new TextEncoder().encode(s);
const sha = (s) => createHash('sha256').update(s).digest('hex');
// JCS (RFC 8785) suficiente para JSON sin flotantes / enough for float-free JSON
const jcs = (v) => v === null || typeof v !== 'object' ? JSON.stringify(v)
  : Array.isArray(v) ? `[${v.map(jcs).join(',')}]`
  : `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${jcs(v[k])}`).join(',')}}`;

let ok = true; const line = (pass, what) => { ok &&= pass; console.log(`${pass ? 'OK  ' : 'FALLA'}  ${what}`); };
const canon = r.ml_dsa65.signed_canonical;
const c = JSON.parse(canon);
line([r.slh_dsa, r.ed25519].every((f) => f.signed_canonical === canon), 'las 3 firmas cubren el MISMO canónico / same canonical');
line(sha(canon) === r.ml_dsa65.signed_payload_sha256, `sha256(canónico) = ${sha(canon).slice(0, 16)}…`);
line(ml_dsa65.verify(b64(r.ml_dsa65.signature), utf8(canon), b64(r.ml_dsa65.public_key)), 'ML-DSA-65 (FIPS 204, retículos / lattice)');
line(slh_dsa_sha2_128f.verify(b64(r.slh_dsa.signature), utf8(canon), b64(r.slh_dsa.public_key), { context: utf8(r.slh_dsa.context) }), 'SLH-DSA-SHA2-128f (FIPS 205, hash)');
line(ed25519.verify(b64(r.ed25519.signature), utf8(canon), b64(r.ed25519.public_key), { zip215: false }), 'Ed25519 (RFC 8032, curva elíptica / classical)');
// Fijación de llaves / key pinning
line(r.ml_dsa65.public_key === dir.public_key, `llave ML-DSA-65 = llave publicada (kid ${dir.kid}, época ${dir.key_directory_epoch})`);
const af = dir.additional_foundations || {};
line(af.slh_dsa?.public_key === r.slh_dsa.public_key, 'llave SLH-DSA = la publicada en receipt-key (aún FUERA del directorio firmado por épocas)');
line(af.ed25519?.public_key === r.ed25519.public_key, 'llave Ed25519 = la publicada en receipt-key (aún FUERA del directorio firmado por épocas)');
// Vínculo con el pago / binding to the payment
const bl = `payment_sha256=${r.binding.payment_sha256} | request_sha256=${r.binding.request_sha256} | result_sha256=${r.binding.result_sha256}`;
line(sha(bl) === c.output_hash, 'binding → output_hash firmado / signed');
line(sha(jcs(r.settlement)) === r.binding.payment_sha256, 'sha256(JCS(settlement)) = payment_sha256');
// Alteración: un solo byte del canónico debe romper las 3 firmas
const t = canon.replace('"timestamp":', '"timestamp":1');
line(!ml_dsa65.verify(b64(r.ml_dsa65.signature), utf8(t), b64(r.ml_dsa65.public_key)) && !ed25519.verify(b64(r.ed25519.signature), utf8(t), b64(r.ed25519.public_key)), 'canónico alterado → rechazado / tampered → rejected');
console.log(`\nPago: ${r.settlement.amount} (6 dec. USDC) de ${r.settlement.payer} a ${r.settlement.payTo}, Base tx ${r.settlement.txHash}, bloque ${r.settlement.settle_block_number}`);
console.log(ok ? '\nVEREDICTO: VÁLIDO / VALID' : '\nVEREDICTO: NO VÁLIDO / INVALID'); process.exit(ok ? 0 : 1);
