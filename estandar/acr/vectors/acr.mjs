// acr.mjs — reference implementation (JavaScript) of draft-romo-scitt-agentic-commerce-receipts-00
// DRAFT / TEST ONLY. Uses the same libraries as FractalAI production (@noble/post-quantum 0.6.1,
// @noble/curves 2.2.0, @noble/hashes 2.2.0) but NEVER production keys.
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128s, slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';

// ---------------------------------------------------------------- algorithms
export const ALG = {
  ML_DSA_65: -49,          // RFC 9964
  SLH_DSA_SHA2_128S: -51,  // draft-ietf-cose-sphincs-plus-11, requested assignment (TBD1)
  ED25519: -19,            // RFC 9864
  SLH_DSA_SHA2_128F_PRIV: -65601, // PRIVATE USE (experimental): not registered anywhere
};
export const SUITE_1 = [ALG.ML_DSA_65, ALG.SLH_DSA_SHA2_128S, ALG.ED25519];
export const SUITE_X = [ALG.ML_DSA_65, ALG.SLH_DSA_SHA2_128F_PRIV, ALG.ED25519];
const SIGNERS = {
  [ALG.ML_DSA_65]: {
    keygen: (seed) => ml_dsa65.keygen(seed),
    sign: (m, sk) => ml_dsa65.sign(m, sk, { extraEntropy: false }),
    verify: (sig, m, pk) => ml_dsa65.verify(sig, m, pk),
  },
  [ALG.SLH_DSA_SHA2_128S]: {
    keygen: (seed) => slh_dsa_sha2_128s.keygen(seed),
    sign: (m, sk) => slh_dsa_sha2_128s.sign(m, sk, { extraEntropy: false }),
    verify: (sig, m, pk) => slh_dsa_sha2_128s.verify(sig, m, pk),
  },
  [ALG.SLH_DSA_SHA2_128F_PRIV]: {
    keygen: (seed) => slh_dsa_sha2_128f.keygen(seed),
    sign: (m, sk) => slh_dsa_sha2_128f.sign(m, sk, { extraEntropy: false }),
    verify: (sig, m, pk) => slh_dsa_sha2_128f.verify(sig, m, pk),
  },
  [ALG.ED25519]: {
    keygen: (seed) => ({ secretKey: seed, publicKey: ed25519.getPublicKey(seed) }),
    sign: (m, sk) => ed25519.sign(m, sk),
    verify: (sig, m, pk) => ed25519.verify(sig, m, pk),
  },
};
export const SEED_LEN = { [-49]: 32, [-51]: 48, [-65601]: 48, [-19]: 32 };

// ---------------------------------------------------------------- deterministic CBOR (RFC 8949 4.2.1)
export class Tag { constructor(tag, value) { this.tag = tag; this.value = value; } }
const cat = (arrs) => { const n = arrs.reduce((a, b) => a + b.length, 0); const o = new Uint8Array(n); let i = 0; for (const a of arrs) { o.set(a, i); i += a.length; } return o; };
function head(major, n) {
  if (typeof n === 'bigint') n = Number(n);
  if (n < 24) return Uint8Array.of((major << 5) | n);
  if (n < 0x100) return Uint8Array.of((major << 5) | 24, n);
  if (n < 0x10000) return Uint8Array.of((major << 5) | 25, n >> 8, n & 0xff);
  if (n < 0x100000000) return Uint8Array.of((major << 5) | 26, (n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff);
  const b = new Uint8Array(9); b[0] = (major << 5) | 27; let v = BigInt(n);
  for (let i = 8; i >= 1; i--) { b[i] = Number(v & 0xffn); v >>= 8n; } return b;
}
const cmpBytes = (a, b) => { for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]; return a.length - b.length; };
export function enc(v) {
  if (v === null) return Uint8Array.of(0xf6);
  if (v === true) return Uint8Array.of(0xf5);
  if (v === false) return Uint8Array.of(0xf4);
  if (typeof v === 'number') {
    if (!Number.isInteger(v)) throw new Error('floats not allowed');
    return v >= 0 ? head(0, v) : head(1, -1 - v);
  }
  if (typeof v === 'string') { const b = new TextEncoder().encode(v); return cat([head(3, b.length), b]); }
  if (v instanceof Uint8Array) return cat([head(2, v.length), v]);
  if (Array.isArray(v)) return cat([head(4, v.length), ...v.map(enc)]);
  if (v instanceof Tag) return cat([head(6, v.tag), enc(v.value)]);
  if (v instanceof Map || typeof v === 'object') {
    const entries = (v instanceof Map ? [...v.entries()] : Object.entries(v)).map(([k, x]) => [enc(k), enc(x)]);
    entries.sort((a, b) => cmpBytes(a[0], b[0]));
    for (let i = 1; i < entries.length; i++) if (cmpBytes(entries[i - 1][0], entries[i][0]) === 0) throw new Error('dup key');
    return cat([head(5, entries.length), ...entries.flat()]);
  }
  throw new Error('unsupported ' + typeof v);
}
// minimal decoder (maps -> Map, so integer and text labels both survive)
export function dec(buf) {
  let p = 0;
  const rd = () => {
    const ib = buf[p++]; const major = ib >> 5; const ai = ib & 31; let n;
    if (ai < 24) n = ai; else if (ai === 24) n = buf[p++]; else if (ai === 25) { n = (buf[p] << 8) | buf[p + 1]; p += 2; }
    else if (ai === 26) { n = ((buf[p] << 24) >>> 0) + (buf[p + 1] << 16) + (buf[p + 2] << 8) + buf[p + 3]; p += 4; }
    else if (ai === 27) { let v = 0n; for (let i = 0; i < 8; i++) v = (v << 8n) | BigInt(buf[p + i]); p += 8; n = Number(v); }
    else throw new Error('indefinite/reserved not allowed');
    switch (major) {
      case 0: return n; case 1: return -1 - n;
      case 2: { const b = buf.slice(p, p + n); p += n; return b; }
      case 3: { const b = buf.slice(p, p + n); p += n; return new TextDecoder('utf-8', { fatal: true }).decode(b); }
      case 4: { const a = []; for (let i = 0; i < n; i++) a.push(rd()); return a; }
      case 5: { const m = new Map(); for (let i = 0; i < n; i++) { const k = rd(); if (m.has(k)) throw new Error('dup'); m.set(k, rd()); } return m; }
      case 6: return new Tag(n, rd());
      case 7: if (ai === 20) return false; if (ai === 21) return true; if (ai === 22) return null; throw new Error('simple/float not allowed');
    }
  };
  const v = rd(); if (p !== buf.length) throw new Error('trailing bytes'); return v;
}

// ---------------------------------------------------------------- helpers
export const hex = (b) => Buffer.from(b).toString('hex');
export const unhex = (h) => new Uint8Array(Buffer.from(h, 'hex'));
export const utf8 = (s) => new TextEncoder().encode(s);
export const digest = (bytes) => [-16, sha256(bytes)]; // [COSE hash alg SHA-256 (-16), value]
export const kidOf = (pk) => sha256(pk);
export const FS_LABEL = 'acr-fs';      // header parameter label (TBD int in IANA section)
export const TYP = 'application/acr+cbor';

export function sigStructure(protectedBytes, payload) {
  return enc(['Signature1', protectedBytes, new Uint8Array(0), payload]);
}

// Build an ACR bundle: one COSE_Sign1 per suite member, same payload, same acr-fs.
export function makeBundle({ claims, suite, keys, iss, sub }) {
  const payload = enc(claims);
  return suite.map((alg, i) => {
    const k = keys[alg];
    const ph = new Map([[1, alg], [4, kidOf(k.publicKey)], [15, new Map([[1, iss], [2, sub]])], [3, TYP], [FS_LABEL, [suite, i]]]);
    const phb = enc(ph);
    const sig = SIGNERS[alg].sign(sigStructure(phb, payload), k.secretKey);
    return new Tag(18, [phb, new Map(), payload, sig]);
  });
}

// ---------------------------------------------------------------- verifier (Section 7 of the draft)
// policy = { trusted: [{kid:hex, alg, pk:Uint8Array}], acceptable_suites: [[...algs]], floors: {iss|stream_hex: n}, previous: {iss|stream_hex: payloadBytes} }
const bad = (reason) => ({ valid: false, reason });
const eqb = (a, b) => a.length === b.length && cmpBytes(a, b) === 0;
export function verifyBundle(bundleBytes, policy) {
  let bundle;
  try { bundle = dec(bundleBytes); } catch { return bad('malformed'); }
  if (!Array.isArray(bundle) || bundle.length === 0) return bad('malformed');
  const env = [];
  for (const t of bundle) {
    if (!(t instanceof Tag) || t.tag !== 18 || !Array.isArray(t.value) || t.value.length !== 4) return bad('malformed');
    const [phb, uh, payload, sig] = t.value;
    if (!(phb instanceof Uint8Array) || !(uh instanceof Map) || !(payload instanceof Uint8Array) || !(sig instanceof Uint8Array)) return bad('malformed');
    let ph; try { ph = dec(phb); } catch { return bad('malformed'); }
    if (!(ph instanceof Map)) return bad('malformed');
    if (!eqb(enc(ph), phb)) return bad('non_deterministic_header');
    env.push({ phb, ph, payload, sig });
  }
  // Step 2: foundation-set consistency
  const fs0 = env[0].ph.get(FS_LABEL);
  if (!Array.isArray(fs0) || fs0.length !== 2 || !Array.isArray(fs0[0])) return bad('malformed');
  const suite = fs0[0];
  for (const e of env) {
    const fs = e.ph.get(FS_LABEL);
    if (!Array.isArray(fs) || fs.length !== 2 || !eqb(enc(fs[0]), enc(suite))) return bad('suite_inconsistent');
  }
  if (env.length !== suite.length) return bad('suite_length_mismatch');
  for (let i = 0; i < env.length; i++) {
    if (env[i].ph.get(FS_LABEL)[1] !== i || env[i].ph.get(1) !== suite[i]) return bad('suite_order_mismatch');
  }
  // Step 3: same payload, same CWT claims and typ everywhere
  for (const e of env) {
    if (!eqb(e.payload, env[0].payload)) return bad('payload_mismatch');
    if (!eqb(enc(e.ph.get(15) ?? null), enc(env[0].ph.get(15) ?? null)) || e.ph.get(3) !== TYP) return bad('header_mismatch');
  }
  // Step 4: policy on the suite
  if (!policy.acceptable_suites.some((s) => eqb(enc(s), enc(suite)))) return bad('suite_not_acceptable');
  // Step 5+6: keys and signatures (ALL must verify)
  for (const e of env) {
    const alg = e.ph.get(1); const kid = e.ph.get(4);
    const key = policy.trusted.find((k) => k.alg === alg && kid instanceof Uint8Array && k.kid === hex(kid));
    if (!key) return bad('unknown_key');
    if (!SIGNERS[alg]) return bad('unsupported_alg');
    let ok = false; try { ok = SIGNERS[alg].verify(e.sig, sigStructure(e.phb, e.payload), key.pk); } catch { ok = false; }
    if (!ok) return bad('signature_invalid');
  }
  // Step 7: claims
  let c; try { c = dec(env[0].payload); } catch { return bad('malformed_claims'); }
  if (!(c instanceof Map) || c.get('v') !== 1) return bad('malformed_claims');
  if (!eqb(enc(c), env[0].payload)) return bad('non_deterministic_claims');
  const cwt = env[0].ph.get(15);
  if (!(cwt instanceof Map) || cwt.get(1) !== c.get('iss') || cwt.get(2) !== c.get('sub')?.get('id')) return bad('issuer_mismatch');
  // Step 8: sequence floor and chain
  const seq = c.get('seq'); const key = `${c.get('iss')}|${hex(seq.get('stream'))}`;
  const n = seq.get('n');
  if (policy.floors && key in policy.floors && !(n > policy.floors[key])) return bad('stale_sequence');
  if (policy.previous && key in policy.previous) {
    const prev = seq.get('prev');
    if (!prev || prev[0] !== -16 || !eqb(prev[1], sha256(policy.previous[key]))) return bad('chain_mismatch');
  }
  return { valid: true, reason: 'ok' };
}
