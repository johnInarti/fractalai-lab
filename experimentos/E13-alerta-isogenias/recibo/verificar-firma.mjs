// E13: comprueba solo la firma ML-DSA-65 del recibo (sin el CBOM, que no se publica).
// Checks only the ML-DSA-65 signature of the receipt (without the CBOM, which is not published).
// Uso / usage: node verificar-firma.mjs recibo.json
import fs from 'node:fs'; import crypto from 'node:crypto';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
const R = JSON.parse(fs.readFileSync(process.argv[2] || 'recibo.json', 'utf8'));
const pk = Buffer.from(R.public_key, 'base64');
const ctx = { context: new TextEncoder().encode('fractalai.e13.advisory-state-receipt.v1') };
const ok = ml_dsa65.verify(Buffer.from(R.signature, 'base64'), new TextEncoder().encode(R.canonical), pk, ctx);
console.log('sha256(public_key):', crypto.createHash('sha256').update(pk).digest('hex'));
console.log(ok ? 'FIRMA VÁLIDA / SIGNATURE VALID' : 'FIRMA NO VÁLIDA / SIGNATURE INVALID');
process.exit(ok ? 0 : 1);
