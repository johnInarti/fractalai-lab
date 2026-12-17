// Verificador sin conexión: node verificar3.mjs informe.canonico.json recibo.json llaves.json
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import fs from 'node:fs';
const [m, s, k] = process.argv.slice(2);
const msg = fs.readFileSync(m), r = JSON.parse(fs.readFileSync(s)), p = JSON.parse(fs.readFileSync(k)).claves_publicas;
const ctx = new TextEncoder().encode(r.context), d = (x) => Buffer.from(x, 'base64');
const res = {
  'ML-DSA-65': ml_dsa65.verify(d(r.firmas['ML-DSA-65']), msg, d(p['ML-DSA-65']), { context: ctx }),
  'SLH-DSA-SHA2-128f': slh_dsa_sha2_128f.verify(d(r.firmas['SLH-DSA-SHA2-128f']), msg, d(p['SLH-DSA-SHA2-128f']), { context: ctx }),
  'Ed25519': ed25519.verify(d(r.firmas['Ed25519']), Buffer.concat([Buffer.from(ctx), Buffer.from([0]), msg]), d(p['Ed25519'])),
};
for (const [a, ok] of Object.entries(res)) console.log(a.padEnd(18), ok ? 'válida' : 'INVÁLIDA');
const todo = Object.values(res).every(Boolean); console.log(todo ? 'RECIBO VÁLIDO (3/3)' : 'RECIBO INVÁLIDO'); process.exit(todo ? 0 : 1);
