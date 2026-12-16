// acr.mjs — reference implementation (JavaScript) of draft-romo-scitt-agentic-commerce-receipts-01
// DRAFT / TEST ONLY. Uses the same libraries as FractalAI production (@noble/post-quantum 0.6.1,
// @noble/curves 2.2.0, @noble/hashes 2.2.0) but NEVER production keys.
import { ml_dsa65, ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128s, slh_dsa_sha2_128f, slh_dsa_sha2_256s } from '@noble/post-quantum/slh-dsa.js';
import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256, sha384, sha512, sha512_256 } from '@noble/hashes/sha2.js';
import { sha1 } from '@noble/hashes/legacy.js';
import { shake128, shake256 } from '@noble/hashes/sha3.js';

// ---------------------------------------------------------------- algorithms
export const ALG = {
  ML_DSA_65: -49,          // RFC 9964
  ML_DSA_87: -50,          // RFC 9964
  SLH_DSA_SHA2_128S: -61,  // draft-ietf-cose-sphincs-plus-12, requested assignment (TBD1); was -51 in -11
  ED25519: -19,            // RFC 9864
  SLH_DSA_SHA2_128F_PRIV: -65601, // PRIVATE USE (experimental): not registered anywhere
  SLH_DSA_SHA2_256S_PRIV: -65602, // PRIVATE USE (experimental): category 5 sets are not registered for COSE
};
export const SUITE_1 = [ALG.ML_DSA_65, ALG.SLH_DSA_SHA2_128S, ALG.ED25519];
export const SUITE_2 = [ALG.ML_DSA_87, ALG.SLH_DSA_SHA2_256S_PRIV]; // high-assurance (category 5), no classical member
export const SUITE_X = [ALG.ML_DSA_65, ALG.SLH_DSA_SHA2_128F_PRIV, ALG.ED25519];
const SIGNERS = {
  [ALG.ML_DSA_65]: {
    keygen: (seed) => ml_dsa65.keygen(seed),
    sign: (m, sk) => ml_dsa65.sign(m, sk, { extraEntropy: false }),
    verify: (sig, m, pk) => ml_dsa65.verify(sig, m, pk),
  },
  [ALG.ML_DSA_87]: {
    keygen: (seed) => ml_dsa87.keygen(seed),
    sign: (m, sk) => ml_dsa87.sign(m, sk, { extraEntropy: false }),
    verify: (sig, m, pk) => ml_dsa87.verify(sig, m, pk),
  },
  [ALG.SLH_DSA_SHA2_256S_PRIV]: {
    keygen: (seed) => slh_dsa_sha2_256s.keygen(seed),
    sign: (m, sk) => slh_dsa_sha2_256s.sign(m, sk, { extraEntropy: false }),
    verify: (sig, m, pk) => slh_dsa_sha2_256s.verify(sig, m, pk),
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
export const SEED_LEN = { [-49]: 32, [-50]: 32, [-61]: 48, [-65601]: 48, [-65602]: 96, [-19]: 32 };

// ---------------------------------------------------------------- deterministic CBOR (RFC 8949 4.2.1)
export class Tag { constructor(tag, value) { this.tag = tag; this.value = value; } }
const cat = (arrs) => { const n = arrs.reduce((a, b) => a + b.length, 0); const o = new Uint8Array(n); let i = 0; for (const a of arrs) { o.set(a, i); i += a.length; } return o; };
function head(major, n) {
  if (typeof n === 'bigint') {
    if (n <= BigInt(Number.MAX_SAFE_INTEGER)) n = Number(n);
    else { const b = new Uint8Array(9); b[0] = (major << 5) | 27; let v = n; for (let i = 8; i >= 1; i--) { b[i] = Number(v & 0xffn); v >>= 8n; } return b; }
  }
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
  if (typeof v === 'bigint') return v >= 0n ? head(0, v) : head(1, -1n - v);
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
// strict decoder (Section "Parsing" of the draft). One left-to-right pass over exactly one data item.
// Every failure is 'wf' (not well-formed, or outside the ACR CBOR profile: indefinite lengths, floats,
// simple values other than false/true/null, tags other than 18 at the envelope position, map keys other
// than int/tstr, nesting deeper than MAX_DEPTH, trailing octets) or 'nd' (well-formed but not in core
// deterministic encoding: non-minimal heads, map keys not in bytewise order, duplicate keys).
// Integers cover the full CBOR range (-2^64 .. 2^64-1); values outside +-(2^53-1) are BigInt.
export class CborError extends Error { constructor(kind) { super(kind); this.kind = kind; } }
export const MAX_DEPTH = 16;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
export function dec(buf, { allowTag18 = true, ndOut = null } = {}) {
  if (!(buf instanceof Uint8Array)) throw new CborError('wf');
  let p = 0;
  const wf = () => { throw new CborError('wf'); };
  // ndOut: record the first determinism failure and keep decoding (step 8 checks "v" before determinism)
  const nd = () => { if (ndOut) { ndOut.nd = true; return; } throw new CborError('nd'); };
  const need = (k) => { if (k > buf.length - p) wf(); };
  const arg = (ai) => {
    if (ai < 24) return BigInt(ai);
    const len = ai === 24 ? 1 : ai === 25 ? 2 : ai === 26 ? 4 : 8;
    need(len);
    let v = 0n; for (let i = 0; i < len; i++) v = (v << 8n) | BigInt(buf[p + i]); p += len;
    const min = ai === 24 ? 24n : ai === 25 ? 0x100n : ai === 26 ? 0x10000n : 0x100000000n;
    if (v < min) nd();
    return v;
  };
  const num = (v) => (v <= MAX_SAFE && v >= -MAX_SAFE ? Number(v) : v);
  const rd = (depth) => {
    if (depth > MAX_DEPTH) wf();
    need(1);
    const ib = buf[p++]; const major = ib >> 5; const ai = ib & 31;
    if (major === 7) { if (ib === 0xf4) return false; if (ib === 0xf5) return true; if (ib === 0xf6) return null; wf(); }
    if (ai >= 28) wf();
    const big = arg(ai);
    if (major === 0) return num(big);
    if (major === 1) return num(-1n - big);
    if (major === 6) { if (!(allowTag18 && depth === 2 && big === 18n)) wf(); return new Tag(18, rd(depth + 1)); }
    if (big > BigInt(buf.length - p)) wf(); // no length can exceed the octets left
    const n = Number(big);
    switch (major) {
      case 2: { need(n); const b = buf.slice(p, p + n); p += n; return b; }
      case 3: { need(n); const b = buf.subarray(p, p + n); p += n; let s; try { s = UTF8.decode(b); } catch { wf(); } return s; }
      case 4: { const a = []; for (let i = 0; i < n; i++) a.push(rd(depth + 1)); return a; }
      case 5: {
        if (n > (buf.length - p) / 2) wf();
        const m = new Map(); let prevKey = null;
        for (let i = 0; i < n; i++) {
          const ks = p; const k = rd(depth + 1); const kb = buf.subarray(ks, p);
          if (typeof k !== 'number' && typeof k !== 'bigint' && typeof k !== 'string') wf();
          if (prevKey !== null && cmpBytes(kb, prevKey) <= 0) nd(); // equal = duplicate
          prevKey = kb; m.set(k, rd(depth + 1));
        }
        return m;
      }
    }
    wf();
  };
  const v = rd(1);
  if (p !== buf.length) wf();
  return v;
}
const decKind = (bytes, opts) => { try { return { v: dec(bytes, opts) }; } catch (e) { return { err: e instanceof CborError ? e.kind : 'wf' }; } };

// ---------------------------------------------------------------- helpers
export const hex = (b) => Buffer.from(b).toString('hex');
export const unhex = (h) => new Uint8Array(Buffer.from(h, 'hex'));
export const utf8 = (s) => new TextEncoder().encode(s);
export const digest = (bytes) => [-16, sha256(bytes)]; // [COSE hash alg SHA-256 (-16), value]
export const kidOf = (pk) => sha256(pk);
export const FS_LABEL = 'acr-fs';      // header parameter label (TBD int in IANA section)
export const TYP = 'application/acr+cbor';
export const TYP_RENEWAL = 'application/acr-renewal+cbor';

export function sigStructure(protectedBytes, payload) {
  return enc(['Signature1', protectedBytes, new Uint8Array(0), payload]);
}

// Build an ACR bundle: one COSE_Sign1 per suite member, same payload, same acr-fs.
export function makeBundle({ claims, suite, keys, iss, sub, rawPayload, extraHeader = [] }) {
  const payload = rawPayload ?? enc(claims); // rawPayload: only for negative test vectors (N15)
  return suite.map((alg, i) => {
    const k = keys[alg];
    const ph = new Map([[1, alg], [4, kidOf(k.publicKey)], [15, new Map([[1, iss], [2, sub]])], [3, TYP], [FS_LABEL, [suite, i]], ...extraHeader]);
    const phb = enc(ph);
    const sig = SIGNERS[alg].sign(sigStructure(phb, payload), k.secretKey);
    return new Tag(18, [phb, new Map(), payload, sig]);
  });
}


// ---------------------------------------------------------------- verifier (Section 7 of the draft, -01)
// policy = {
//   key_sets: [{ iss, epoch, not_before, not_after|null, compromised_at?, keys: [{ kid: hex, alg, pk: Uint8Array }] }],
//             (every Key Set belongs to exactly one Issuer: its keys are authorized for that iss only)
//   acceptable_suites: [[...algs]],              // a suite whose index 0 is not post-quantum is never acceptable
//   acceptable_digest_algs?: [int],              // default [-16, -43, -44]; "MUST NOT" algorithms never accepted
//   floors:   { 'iss|stream_hex': n },           // optional ordering state (Stream head)
//   previous: { 'iss|stream_hex': payloadBytes },// optional ordering state (payload at the head)
//   state_authoritative?: boolean,               // false: state restored from an older copy, not usable (Section 4.4)
//   now?, alg_distrust?: { 'alg': t }, archive_key_sets?, archive_acceptable_suites?  // archival renewal (Section 11.4)
// }
// renewals = [Uint8Array]: renewal records carried with the bundle (acr-renewals), in chain order.
// Result = { verdict: 'valid' | reason code, class: 'valid' | 'invalid' | 'indeterminate',
//            ordering: 'checked' | 'gap' | 'not_evaluated', protection: 'intact' | 'renewed' | 'lapsed' | 'not_evaluated',
//            artifacts: 'checked' | 'not_evaluated', authority: 'live' | 'not_evaluated' }
// State for steps 10e-10g (optional, authoritative under the same condition as the Stream head):
//   superseded: { 'iss|stream_hex': ['alg:hex', ...] }, settlements: { 'iss|proto|network|ref': 'iss|stream_hex|n' },
//   aer1_index: { 'id:<id>' | 'receipt:alg:hex': 'iss|stream_hex|n' }, require_status: [binding-id] (step 13)
// pres (step 12/13, optional) = { artifacts: { position: Uint8Array }, aer1_section6: bool, authenticated: [position],
//   action_time: { t, bound } }
export const REASON_CLASS = {
  // the receipt is bad (or fails the Verifier's stated policy)
  malformed: 'invalid', non_deterministic_header: 'invalid', suite_inconsistent: 'invalid',
  suite_length_mismatch: 'invalid', suite_order_mismatch: 'invalid', payload_mismatch: 'invalid',
  header_mismatch: 'invalid', suite_not_acceptable: 'invalid', signature_invalid: 'invalid',
  malformed_claims: 'invalid', non_deterministic_claims: 'invalid', issuer_mismatch: 'invalid',
  key_not_authorized_for_issuer: 'invalid', digest_alg_not_acceptable: 'invalid',
  key_out_of_validity: 'invalid', stale_sequence: 'invalid', sequence_equivocation: 'invalid', chain_mismatch: 'invalid',
  // the Verifier lacks what it needs to decide
  unknown_key: 'indeterminate', unsupported_alg: 'indeterminate', digest_alg_unsupported: 'indeterminate',
  protection_lapsed: 'indeterminate',
  state_unusable: 'indeterminate', // the Verifier's own state (floor, head) cannot be read exactly
  // AER-1 / AMEP (Sections "Authority Status and Changes", "AER-1 Receipts under ACR"; steps 10e-10g, 12, 13)
  superseded_authority: 'invalid', settlement_reused: 'invalid', aer1_replayed: 'invalid',
  artifact_mismatch: 'invalid', artifact_malformed: 'invalid', artifact_inconsistent: 'invalid',
  authority_revoked: 'invalid', authority_status_missing: 'indeterminate', time_not_established: 'indeterminate',
};
// Result: six fields (Section 7.3). artifacts: 'checked' | 'not_evaluated'; authority: 'live' | 'not_evaluated'.
const res = (verdict, ordering = 'not_evaluated', protection = 'not_evaluated', artifacts = 'not_evaluated', authority = 'not_evaluated') =>
  ({ verdict, class: verdict === 'valid' ? 'valid' : REASON_CLASS[verdict], ordering, protection, artifacts, authority });
const eqb = (a, b) => a.length === b.length && cmpBytes(a, b) === 0;
const isInt = (x) => (typeof x === 'number' && Number.isInteger(x)) || typeof x === 'bigint';
const isUint = (x) => isInt(x) && x >= 0;
const isTstr = (x) => typeof x === 'string';
const isBstr = (x) => x instanceof Uint8Array;
const isMap = (x) => x instanceof Map;
const hasOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const keysOk = (m, req, opt = []) => { for (const k of m.keys()) if (!req.includes(k) && !opt.includes(k)) return false; return req.every((k) => m.has(k)); };
const nonEmpty = (a, f) => Array.isArray(a) && a.length > 0 && a.every(f);
const INF = Number.POSITIVE_INFINITY;

// Post-quantum signature algorithms (Section 6.1): ML-DSA-44/65/87 (RFC 9964), SLH-DSA-SHA2-128s (requested -61)
// and the private-use SLH-DSA values of the test vectors. Index 0 of every acceptable suite must be one of them.
export const PQ_ALGS = new Set([-48, -49, -50, -61, -65601, -65602]);

// Digest algorithms (Section 4.2, Table "Digest algorithms"): COSE hash algorithm -> output octets, function,
// and whether it is forbidden ("MUST NOT"). The kid is always SHA-256 and is not a digest in this sense.
export const DIGEST_ALGS = {
  [-16]: { name: 'SHA-256', len: 32, f: (b) => sha256(b) },
  [-43]: { name: 'SHA-384', len: 48, f: (b) => sha384(b) },
  [-44]: { name: 'SHA-512', len: 64, f: (b) => sha512(b) },
  [-17]: { name: 'SHA-512/256', len: 32, f: (b) => sha512_256(b) },
  [-18]: { name: 'SHAKE128', len: 32, f: (b) => shake128(b, { dkLen: 32 }) },
  [-45]: { name: 'SHAKE256', len: 64, f: (b) => shake256(b, { dkLen: 64 }) },
  [-14]: { name: 'SHA-1', len: 20, f: (b) => sha1(b), forbidden: true },
  [-15]: { name: 'SHA-256/64', len: 8, f: (b) => sha256(b).slice(0, 8), forbidden: true },
};
export const DEFAULT_DIGEST_ALGS = [-16, -43, -44];
const dAlg = (a) => (typeof a === 'number' && hasOwn(DIGEST_ALGS, String(a)) ? DIGEST_ALGS[a] : undefined);
const digestAcceptable = (a, policy) => { const t = dAlg(a); return !!t && !t.forbidden && (policy.acceptable_digest_algs ?? DEFAULT_DIGEST_ALGS).includes(a); };
// digest = [alg: int, value: bstr], value non-empty and, for an algorithm of the table, of its output length (step 8c).
const isDigest = (d) => { if (!Array.isArray(d) || d.length !== 2 || !isInt(d[0]) || !isBstr(d[1]) || d[1].length === 0) return false; const t = dAlg(d[0]); return !t || d[1].length === t.len; };
const STATUS = ['success', 'failure', 'denied', 'pending', 'reversed', 'unknown'];
export const AER1_KEY = 'https://datatracker.ietf.org/doc/draft-zambo-aer1/';
const dkey = (d) => `${d[0]}:${hex(d[1])}`;
const deq = (a, b) => a[0] === b[0] && eqb(a[1], b[1]);
// Full acr-claims CDDL of Section 4.1 (closed maps; "out" required; "ext" keys are text) and the structural rules of
// "act", "pay" and the AER-1 profile binding. Returns { ds, aer1 }: the list of every value in a position typed
// "digest", and the AER-1 binding map (or null); null when the claims do not match.
export function claimsShape(c) {
  const ds = [];
  const D = (x) => { if (!isDigest(x)) return false; ds.push(x); return true; };
  if (!isMap(c) || !keysOk(c, ['v', 'iss', 'sub', 'iat', 'seq', 'act', 'out'], ['auth', 'in', 'model', 'pay', 'ext'])) return null;
  if (c.get('v') !== 1 || !isTstr(c.get('iss')) || !isUint(c.get('iat'))) return null;
  const sub = c.get('sub');
  if (!isMap(sub) || !keysOk(sub, ['id'], ['card', 'inst']) || !isTstr(sub.get('id'))) return null;
  if ((sub.has('card') && !D(sub.get('card'))) || (sub.has('inst') && !isTstr(sub.get('inst')))) return null;
  const seq = c.get('seq');
  if (!isMap(seq) || !keysOk(seq, ['stream', 'n'], ['prev']) || !isBstr(seq.get('stream')) || seq.get('stream').length !== 16) return null;
  const n = seq.get('n');
  if (!isUint(n) || n < 1 || (n > 1) !== seq.has('prev')) return null; // n >= 1; prev present iff n > 1
  if (seq.has('prev') && !D(seq.get('prev'))) return null;
  // act: params optional; supersedes present iff type = "authority-change", which carries params and no pay
  const act = c.get('act');
  if (!isMap(act) || !keysOk(act, ['type'], ['target', 'params', 'supersedes']) || !isTstr(act.get('type'))) return null;
  if ((act.has('target') && !isTstr(act.get('target'))) || (act.has('params') && !D(act.get('params')))) return null;
  const isChange = act.get('type') === 'authority-change';
  if (isChange !== act.has('supersedes')) return null;
  if (isChange && (!nonEmpty(act.get('supersedes'), D) || !act.has('params') || c.has('pay'))) return null;
  // auth: optional status reference "st" = { ref: digest, asof: uint }
  if (c.has('auth') && !nonEmpty(c.get('auth'), (a) => isMap(a) && keysOk(a, ['type', 'ref'], ['st']) && isTstr(a.get('type')) && D(a.get('ref')) &&
      (!a.has('st') || (isMap(a.get('st')) && keysOk(a.get('st'), ['ref', 'asof']) && D(a.get('st').get('ref')) && isUint(a.get('st').get('asof')))))) return null;
  if (c.has('in') && !nonEmpty(c.get('in'), D)) return null;
  if (c.has('model')) {
    const m = c.get('model');
    if (!isMap(m) || !keysOk(m, ['id'], ['ver', 'root']) || !isTstr(m.get('id'))) return null;
    if ((m.has('ver') && !isTstr(m.get('ver'))) || (m.has('root') && !D(m.get('root')))) return null;
  }
  // pay: "role" required; "settles" iff settlement, naming an authorization of the same proto; settlement needs "ref";
  // no two settlements with the same (proto, network, ref)
  if (c.has('pay')) {
    const pay = c.get('pay');
    if (!nonEmpty(pay, (x) => isMap(x) && keysOk(x, ['proto', 'role', 'evidence'], ['network', 'ref', 'settles']) && isTstr(x.get('proto'))
      && ['authorization', 'settlement'].includes(x.get('role')) && D(x.get('evidence'))
      && (!x.has('network') || isTstr(x.get('network'))) && (!x.has('ref') || isTstr(x.get('ref'))))) return null;
    const seen = new Set();
    for (const p of pay) {
      if (p.get('role') === 'authorization') { if (p.has('settles')) return null; continue; }
      const s = p.get('settles');
      if (!isUint(s) || s >= pay.length || pay[Number(s)].get('role') !== 'authorization' || pay[Number(s)].get('proto') !== p.get('proto') || !p.has('ref')) return null;
      const k = JSON.stringify([p.get('proto'), p.get('network') ?? '', p.get('ref')]);
      if (seen.has(k)) return null; seen.add(k);
    }
  }
  const out = c.get('out');
  if (!isMap(out) || !keysOk(out, ['status'], ['result', 'receipts']) || !STATUS.includes(out.get('status'))) return null;
  if ((out.has('result') && !D(out.get('result'))) || (out.has('receipts') && !nonEmpty(out.get('receipts'), D))) return null;
  let aer1 = null;
  if (c.has('ext')) {
    const e = c.get('ext'); if (!isMap(e) || e.size === 0 || ![...e.keys()].every(isTstr)) return null;
    // AER-1 profile binding (Section "AER-1 Receipts under ACR")
    if (e.has(AER1_KEY)) {
      const b = e.get(AER1_KEY);
      if (!isMap(b) || !keysOk(b, ['receipt', 'id', 'schema', 'created_at', 'provenance'], ['input']) || !D(b.get('receipt'))) return null;
      if (!['id', 'schema', 'created_at', 'provenance'].every((k) => isTstr(b.get(k)) && b.get(k).length > 0)) return null;
      if (b.has('input') && !D(b.get('input'))) return null;
      if (!out.has('result') || !out.has('receipts') || !out.get('receipts').some((d) => deq(d, b.get('receipt')))) return null;
      if (b.has('input') ? !(act.has('params') && deq(act.get('params'), b.get('input'))) : act.has('params')) return null;
      if (isChange) return null;
      aer1 = b;
    }
  }
  return { ds, aer1 };
}
export const claimsDigests = (c) => { const r = claimsShape(c); return r ? r.ds : null; };
export const claimsValid = (c) => claimsDigests(c) !== null;
// Header parameters. crit (2) may list only parameters this profile understands and that are present.
const H_ALG = 1, H_CRIT = 2, H_TYP = 3, H_KID = 4, H_CWT = 15;
const CRIT_UNDERSTOOD = [H_CWT, FS_LABEL];
const UH_FORBIDDEN = [H_ALG, H_CRIT, H_KID, FS_LABEL];
function protectedHeaderOk(ph) { // step 2c
  if (!isInt(ph.get(H_ALG)) || !isBstr(ph.get(H_KID))) return false;
  const fs = ph.get(FS_LABEL);
  if (!Array.isArray(fs) || fs.length !== 2 || !nonEmpty(fs[0], isInt) || !isUint(fs[1])) return false;
  if (ph.has(H_CRIT)) {
    const cr = ph.get(H_CRIT);
    if (!Array.isArray(cr) || cr.length === 0 || new Set(cr).size !== cr.length) return false;
    if (!cr.every((l) => CRIT_UNDERSTOOD.includes(l) && ph.has(l))) return false;
  }
  return true;
}
function unprotectedHeaderOk(uh, ph) { // step 2d: the unprotected header can never affect verification
  for (const [k, v] of uh) {
    if (UH_FORBIDDEN.includes(k)) return false;
    if (ph.has(k) && !eqb(enc(v), enc(ph.get(k)))) return false;
  }
  return true;
}
// Ed25519: keys must be canonical encodings of points of prime order (not small or mixed order, not the
// identity) and R must be torsion-free. With both, noble's cofactored equation and OpenSSL's cofactorless
// equation give the same answer.
function keyUsable(alg, pk) {
  if (alg !== ALG.ED25519) return true;
  try { const A = ed25519.Point.fromBytes(pk, false); return !A.is0() && A.isTorsionFree(); } catch { return false; }
}
function sigOk(alg, sig, msg, pk) {
  try {
    if (alg === ALG.ED25519) {
      if (sig.length !== 64 || !keyUsable(alg, pk)) return false;
      if (!ed25519.Point.fromBytes(sig.subarray(0, 32), false).isTorsionFree()) return false;
      return ed25519.verify(sig, msg, pk, { zip215: false });
    }
    return SIGNERS[alg].verify(sig, msg, pk);
  } catch { return false; }
}
// Steps 1-7 (shared by ACR bundles and renewal records, which differ only in content type and trust inputs).
// keyPolicy = { key_sets, acceptable_suites }. Returns { fail } or { env, suite, matched, claimedIss }.
export const MAX_BUNDLE_OCTETS = 262144; // step 1: a bundle (or renewal record) larger than 256 KiB is "malformed" (K7)
function envelopeLayer(bundleBytes, typ, keyPolicy) {
  // Step 1: the size limit, then the bundle, for EVERY element, before any protected header is decoded
  if (!isBstr(bundleBytes) || bundleBytes.length > MAX_BUNDLE_OCTETS) return { fail: 'malformed' };
  const b = decKind(bundleBytes, { allowTag18: true });
  if (b.err || !Array.isArray(b.v) || b.v.length === 0) return { fail: 'malformed' };
  for (const t of b.v) {
    if (!(t instanceof Tag) || t.tag !== 18 || !Array.isArray(t.value) || t.value.length !== 4) return { fail: 'malformed' };
    const [phb, uh, payload, sig] = t.value;
    if (!isBstr(phb) || !isMap(uh) || !isBstr(payload) || !isBstr(sig)) return { fail: 'malformed' };
  }
  // Step 2: (a) every protected header is exactly one well-formed map, then (b) every one is deterministic,
  // then (c) alg/kid/acr-fs/crit well-typed and (d) unprotected header neither forbidden nor contradicting
  const env = [];
  for (const t of b.v) {
    const [phb, uh, payload, sig] = t.value;
    const nd = { nd: false };
    const h = decKind(phb, { allowTag18: false, ndOut: nd });
    if (h.err || !isMap(h.v)) return { fail: 'malformed' };
    env.push({ phb, ph: h.v, uh, payload, sig, nd: nd.nd });
  }
  for (const e of env) if (e.nd) return { fail: 'non_deterministic_header' };
  for (const e of env) if (!protectedHeaderOk(e.ph) || !unprotectedHeaderOk(e.uh, e.ph)) return { fail: 'malformed' };
  // Step 3/4: foundation-set consistency
  const suite = env[0].ph.get(FS_LABEL)[0];
  for (const e of env) if (!eqb(enc(e.ph.get(FS_LABEL)[0]), enc(suite))) return { fail: 'suite_inconsistent' };
  if (env.length !== suite.length) return { fail: 'suite_length_mismatch' };
  for (let i = 0; i < env.length; i++) {
    if (env[i].ph.get(FS_LABEL)[1] !== i || env[i].ph.get(H_ALG) !== suite[i]) return { fail: 'suite_order_mismatch' };
  }
  // Step 5: same payload, same CWT claims and content type everywhere (envelope by envelope: 5a then 5b)
  for (const e of env) {
    if (!eqb(e.payload, env[0].payload)) return { fail: 'payload_mismatch' };
    if (!eqb(enc(e.ph.get(H_CWT) ?? null), enc(env[0].ph.get(H_CWT) ?? null)) || e.ph.get(H_TYP) !== typ) return { fail: 'header_mismatch' };
  }
  // Step 6: policy on the suite. At least one post-quantum signature, always: the Primary Envelope (index 0) MUST be
  // post-quantum, and a suite that is not is never acceptable, even if a (non-conforming) policy lists it.
  if (!PQ_ALGS.has(suite[0]) || !(keyPolicy.acceptable_suites ?? []).some((s) => eqb(enc(s), enc(suite)))) return { fail: 'suite_not_acceptable' };
  // Step 7: claimed Issuer, keys and signatures (ALL must verify), envelope by envelope
  const cwt0 = env[0].ph.get(H_CWT);
  const claimedIss = isMap(cwt0) ? cwt0.get(1) : undefined;
  if (!isTstr(claimedIss) || claimedIss.length === 0) return { fail: 'issuer_mismatch' };
  const held = [];
  for (const ks of keyPolicy.key_sets ?? []) for (const k of ks.keys) held.push({ ...k, set: ks });
  const matched = [];
  for (const e of env) {
    const alg = e.ph.get(H_ALG); const kid = e.ph.get(H_KID);
    // (b) the key must be held at all, in ANY Key Set (otherwise: could not tell)
    // kid compared as octets: a configured hexadecimal kid is case-insensitive, and must be valid hexadecimal
    const known = held.filter((k) => k.alg === alg && kidMatches(k.kid, kid) && isBstr(k.pk) && eqb(kidOf(k.pk), kid));
    if (known.length === 0) return { fail: 'unknown_key' };
    // (c) issuer binding: only Key Sets OF THE CLAIMED ISSUER may supply the key
    const cands = known.filter((k) => k.set.iss === claimedIss);
    if (cands.length === 0) return { fail: 'key_not_authorized_for_issuer' };
    if (!SIGNERS[alg]) return { fail: 'unsupported_alg' };
    if (!sigOk(alg, e.sig, sigStructure(e.phb, e.payload), cands[0].pk)) return { fail: 'signature_invalid' };
    matched.push(cands);
  }
  return { env, suite, matched, claimedIss };
}
function kidMatches(cfg, kid) {
  if (isBstr(cfg)) return eqb(cfg, kid);
  return typeof cfg === 'string' && /^(?:[0-9a-fA-F]{2})*$/.test(cfg) && eqb(unhex(cfg), kid);
}
const inValidity = (set, t) => t >= set.not_before && (set.not_after === null || set.not_after === undefined || t < set.not_after);

// ---------------------------------------------------------------- archival renewal (Section 11.4)
const distrustOf = (policy, alg) => { const v = policy.alg_distrust?.[String(alg)]; return v === undefined || v === null ? INF : v; };
// Lapse time of a signed object: the latest, over its envelopes, of min(distrust time of the algorithm,
// compromise time of the key). The object stays protected while one envelope is sound.
function lapseTime(layer, policy) {
  let L = -INF;
  layer.env.forEach((e, i) => {
    const comp = Math.min(...layer.matched[i].map((k) => (typeof k.set.compromised_at === 'number' ? k.set.compromised_at : INF)));
    L = Math.max(L, Math.min(distrustOf(policy, e.ph.get(H_ALG)), comp));
  });
  return L;
}
// Signed core: the bundle with every unprotected header replaced by an empty map, deterministically encoded.
export const signedCore = (env) => enc(env.map((e) => new Tag(18, [e.phb, new Map(), e.payload, e.sig])));
// K3: the evaluation time is "now" when the configuration gives it. A deployment gives the current time; a test vector
// without "now" is evaluated at the fixed time of Appendix A, 2026-12-12T15:00:00Z (the "iat" of P1).
// (K3b: configError has already refused a "now" that is present, not null and not an integer in [0, 2^53 - 1].)
export const VECTOR_EVALUATION_TIME = 1797087600;
function protectionStatus(layer, renewals, policy) {
  const now = typeof policy.now === 'number' ? policy.now : VECTOR_EVALUATION_TIME;
  const LB = lapseTime(layer, policy);
  if (now < LB) return 'intact';
  const core = signedCore(layer.env);
  const arch = { key_sets: policy.archive_key_sets ?? [], acceptable_suites: policy.archive_acceptable_suites ?? [] };
  const chain = []; // { bytes, T, P }
  for (const rb of renewals ?? []) {
    const j = chain.length + 1;
    if (!isBstr(rb)) break;
    const lay = envelopeLayer(rb, TYP_RENEWAL, arch);                              // 1: verifies as a bundle
    if (lay.fail) break;
    const r = decKind(lay.env[0].payload, { allowTag18: false });                  // 2: well-formed payload
    if (r.err || !isMap(r.v)) break;
    const c = r.v;
    if (!keysOk(c, ['v', 'time', 'target'], ['prior']) || c.get('v') !== 1 || !isUint(c.get('time'))) break;
    const T = c.get('time'); const tgt = c.get('target');
    if (!isDigest(tgt) || !dAlg(tgt[0]) || dAlg(tgt[0]).forbidden) break;            // 3: Hj in the table, not MUST NOT
    const H = tgt[0]; const hf = dAlg(H).f;
    if (!lay.matched.every((cs) => cs.some((k) => inValidity(k.set, T)))) break;     // T within the archive Key Set
    if (!eqb(tgt[1], hf(core))) break;                                              // target = digest of the signed core
    if (j === 1) { if (c.has('prior')) break; } else {
      const pr = c.get('prior');
      // "prior" covers the SIGNED CORE of each earlier record, so a COSE Receipt attached later does not break the chain (K2)
      if (!Array.isArray(pr) || pr.length !== j - 1 || !pr.every((d, m) => isDigest(d) && d[0] === H && eqb(d[1], hf(chain[m].core)))) break;
    }
    if (!(T < distrustOf(policy, H))) break;                                        // 3: T before Hj is distrusted
    if (j === 1) { if (!(T < LB)) break; } else { const p = chain[j - 2]; if (!(T > p.T && T < p.P)) break; } // 4
    chain.push({ core: signedCore(lay.env), T, P: Math.min(lapseTime(lay, policy), distrustOf(policy, H)) });
  }
  return chain.some((x) => now < x.P) ? 'renewed' : 'lapsed';
}

// ---------------------------------------------------------------- referenced artifacts (step 12) and authority (step 13)
// Strict I-JSON (RFC 7493): UTF-8 without a byte order mark, RFC 8259 grammar, no duplicate member names at any depth,
// no unpaired surrogate escapes, nesting at most JSON_MAX_DEPTH. Integers in [-(2^53-1), 2^53-1] are numbers; every other number is kept as { num: text }
// and compared by its text. Returns { v } or { err }.
export const JSON_MAX_DEPTH = 64; // arrays and objects nested at most 64 deep (step 12b)
export function parseIJson(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return { err: 'bom' };
  let s; try { s = UTF8.decode(bytes); } catch { return { err: 'utf8' }; }
  let i = 0;
  const ws = () => { while (i < s.length && (s[i] === ' ' || s[i] === '\t' || s[i] === '\n' || s[i] === '\r')) i++; };
  const fail = (m) => { throw new Error(m); };
  const ESC = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
  function str() {
    if (s[i] !== '"') fail('str'); i++; let o = '';
    for (;;) {
      if (i >= s.length) fail('eos');
      const ch = s[i++];
      if (ch === '"') break;
      if (ch < ' ') fail('ctl');
      if (ch !== '\\') { o += ch; continue; }
      const e = s[i++];
      if (e === 'u') { const h = s.slice(i, i + 4); if (!/^[0-9a-fA-F]{4}$/.test(h)) fail('u'); o += String.fromCharCode(parseInt(h, 16)); i += 4; }
      else if (e !== undefined && hasOwn(ESC, e)) o += ESC[e];
      else fail('esc');
    }
    for (let k = 0; k < o.length; k++) {
      const u = o.charCodeAt(k);
      if (u >= 0xd800 && u <= 0xdbff) { const v = o.charCodeAt(k + 1); if (!(v >= 0xdc00 && v <= 0xdfff)) fail('surrogate'); k++; }
      else if (u >= 0xdc00 && u <= 0xdfff) fail('surrogate');
    }
    return o;
  }
  const NUM = /-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?/y;
  function num() {
    NUM.lastIndex = i; const m = NUM.exec(s);
    if (!m) fail('num'); i += m[0].length;
    if (!m[2] && !m[3]) { const v = Number(m[0]); if (Number.isSafeInteger(v)) return v === 0 ? 0 : v; }
    return { num: m[0] };
  }
  function val(depth) { // depth = containers already open around this value
    ws();
    const ch = s[i];
    if ((ch === '{' || ch === '[') && depth + 1 > JSON_MAX_DEPTH) fail('depth');
    if (ch === '{') {
      i++; const o = new Map(); ws();
      if (s[i] === '}') { i++; return o; }
      for (;;) { ws(); const k = str(); ws(); if (s[i++] !== ':') fail(':'); if (o.has(k)) fail('duplicate'); o.set(k, val(depth + 1)); ws(); if (s[i] === ',') { i++; continue; } if (s[i++] !== '}') fail('}'); return o; }
    }
    if (ch === '[') {
      i++; const a = []; ws();
      if (s[i] === ']') { i++; return a; }
      for (;;) { a.push(val(depth + 1)); ws(); if (s[i] === ',') { i++; continue; } if (s[i++] !== ']') fail(']'); return a; }
    }
    if (ch === '"') return str();
    if (s.startsWith('true', i)) { i += 4; return true; }
    if (s.startsWith('false', i)) { i += 5; return false; }
    if (s.startsWith('null', i)) { i += 4; return null; }
    return num();
  }
  try { const v = val(0); ws(); if (i !== s.length) fail('trailing'); return { v }; } catch (e) { return { err: e.message }; }
}
const jget = (o, ...path) => { let v = o; for (const k of path) { if (!(v instanceof Map) || !v.has(k)) return undefined; v = v.get(k); } return v; };
function jeq(a, b) {
  if (a instanceof Map && b instanceof Map) return a.size === b.size && [...a.keys()].every((k) => b.has(k) && jeq(a.get(k), b.get(k)));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, k) => jeq(x, b[k]));
  if (a && b && typeof a === 'object' && typeof b === 'object' && 'num' in a && 'num' in b && !(a instanceof Map) && !(b instanceof Map) && !Array.isArray(a) && !Array.isArray(b)) return a.num === b.num;
  return a === b;
}
const isTime = (x) => Number.isSafeInteger(x) && x >= 0;
// Digest positions of a claim set in the order of step 12, with the type of each JSON-typed artifact (step 12b).
export function artifactPositions(c, aer1) {
  const P = [];
  const act = c.get('act'); const out = c.get('out'); const pay = c.get('pay') ?? [];
  const x402auth = pay.some((p) => p.get('proto') === 'x402/2' && p.get('role') === 'authorization');
  if (act.has('params')) P.push(['act.params', act.get('params'), x402auth ? 'x402-payment-requirements' : null]);
  (c.get('auth') ?? []).forEach((a, i) => {
    const amep = a.get('type') === 'amep-mandate';
    P.push([`auth/${i}`, a.get('ref'), amep ? 'amep-mandate' : null]);
    if (a.has('st')) P.push([`auth/${i}/st`, a.get('st').get('ref'), amep ? 'amep-status' : null]);
  });
  (c.get('in') ?? []).forEach((d, i) => P.push([`in/${i}`, d, null]));
  pay.forEach((p, i) => P.push([`pay/${i}`, p.get('evidence'),
    p.get('proto') === 'x402/2' ? (p.get('role') === 'authorization' ? 'x402-payment-payload' : 'x402-settlement-response') : null]));
  if (out.has('result')) P.push(['out.result', out.get('result'), null]);
  (out.get('receipts') ?? []).forEach((d, i) => P.push([`out.receipts/${i}`, d, null]));
  if (aer1) P.push(['aer1', aer1.get('receipt'), 'aer1-receipt']);
  return P;
}
// Step 12. Returns { fail } or { J (parsed typed artifacts by position), status }.
function artifactStep(c, aer1, pres) {
  const arts = pres.artifacts ?? {};
  const used = artifactPositions(c, aer1).filter(([pos]) => hasOwn(arts, pos) && isBstr(arts[pos]));
  // (a) every presented position: digest computed with the algorithm the claim names (all positions first)
  for (const [pos, d] of used) if (!eqb(dAlg(d[0]).f(arts[pos]), d[1])) return { fail: 'artifact_mismatch' };
  // (b) typed artifacts are strict I-JSON objects; the AER-1 receipt also passed AER-1 Section 6
  const J = {};
  for (const [pos, , type] of used) {
    if (!type) continue;
    const r = parseIJson(arts[pos]);
    if (r.err || !(r.v instanceof Map)) return { fail: 'artifact_malformed' };
    if (type === 'aer1-receipt' && pres.aer1_section6 !== true) return { fail: 'artifact_malformed' };
    J[pos] = r.v;
  }
  // (c) agreement with the claims and with each other (exact comparison)
  const bad = { fail: 'artifact_inconsistent' };
  const out = c.get('out');
  if (J.aer1) {
    const o = J.aer1; const r = out.get('result');
    const created = o.has('created_at') ? o.get('created_at') : jget(o, 'timestamp');
    const ok = jget(o, 'id') === aer1.get('id') && jget(o, 'receipt_schema_version') === aer1.get('schema') &&
      created === aer1.get('created_at') && jget(o, 'provenance_class') === aer1.get('provenance') &&
      r[0] === -16 && jget(o, 'output_hash') === 'sha256:' + hex(r[1]) &&
      (aer1.has('input') ? (aer1.get('input')[0] === -16 && jget(o, 'input_hash') === 'sha256:' + hex(aer1.get('input')[1])) : !o.has('input_hash'));
    if (!ok) return bad;
  }
  const pay = c.get('pay') ?? [];
  for (let i = 0; i < pay.length; i++) {
    const p = pay[i]; const o = J[`pay/${i}`];
    if (!o) continue;
    if (p.get('role') === 'authorization') {
      const acc = jget(o, 'accepted'); const au = jget(o, 'payload', 'authorization');
      if (!(acc instanceof Map) || !(au instanceof Map) || o.has('transaction')) return bad;
      if (!jeq(jget(acc, 'payTo'), jget(au, 'to')) || !jeq(jget(acc, 'amount'), jget(au, 'value'))) return bad;
      if (p.has('network') && jget(acc, 'network') !== p.get('network')) return bad;
      if (J['act.params'] && !jeq(J['act.params'], acc)) return bad;
    } else {
      if (typeof jget(o, 'transaction') !== 'string' || o.has('accepted') || o.has('payload')) return bad;
      if (jget(o, 'transaction') !== p.get('ref')) return bad;
      if (p.has('network') && jget(o, 'network') !== p.get('network')) return bad;
      if (jget(o, 'success') !== true && out.get('status') === 'success') return bad;
      const a = J[`pay/${Number(p.get('settles'))}`];
      if (a) {
        if (o.has('amount') && !jeq(jget(o, 'amount'), jget(a, 'payload', 'authorization', 'value'))) return bad;
        if (o.has('payer') && jget(a, 'payload', 'authorization', 'from') !== undefined && !jeq(jget(o, 'payer'), jget(a, 'payload', 'authorization', 'from'))) return bad;
      }
    }
  }
  const auth = c.get('auth') ?? [];
  for (let i = 0; i < auth.length; i++) {
    const m = J[`auth/${i}`]; const st = J[`auth/${i}/st`];
    if (m && (jget(m, 'kind') !== 'mandate' || typeof jget(m, 'id') !== 'string')) return bad;
    if (st) {
      if (jget(st, 'kind') !== 'status' || !isTime(jget(st, 'as_of')) || jget(st, 'as_of') !== Number(auth[i].get('st').get('asof'))) return bad;
      if (st.has('revoked_at') && !isTime(jget(st, 'revoked_at'))) return bad;
      if (m && !jeq(jget(st, 'target'), jget(m, 'id'))) return bad;
    }
  }
  return { J, status: used.length ? 'checked' : 'not_evaluated' };
}
// Step 13. "iat" is never used: it is the signing time. Returns { fail } or { status: 'live' | 'not_evaluated' }.
function authorityStep(c, J, policy, pres) {
  const req = Array.isArray(policy.require_status) ? policy.require_status : [];
  // F5: t and b are non-negative integers (a JSON number with an integral value in [0, 2^53 - 1]) in the units of "iat";
  // anything else is no Independent Action Time.
  const at = pres.action_time && isTime(pres.action_time.t) && isTime(pres.action_time.bound) ? pres.action_time : null;
  const authn = Array.isArray(pres.authenticated) ? pres.authenticated : [];
  const commits = c.has('pay');                        // a status is required only when the receipt commits funds
  const E = [];
  (c.get('auth') ?? []).forEach((a, i) => {
    const st = J[`auth/${i}/st`];
    if (!((commits && req.includes(a.get('type'))) || st)) return;
    E.push({ st, authn: authn.includes(`auth/${i}/st`) });
  });
  if (E.length === 0) return { status: 'not_evaluated' };
  // (a) a status the Issuer committed to shows the authority revoked at or before the action (over every entry first)
  for (const e of E) if (e.st && e.st.has('revoked_at') && at && at.t - at.bound >= e.st.get('revoked_at')) return { fail: 'authority_revoked' };
  // (b) no usable status: absent, not authenticated under its own protocol, or not revoked and older than the action
  for (const e of E) {
    if (!e.st || !e.authn) return { fail: 'authority_status_missing' };
    if (!e.st.has('revoked_at') && at && e.st.get('as_of') < at.t - at.bound) return { fail: 'authority_status_missing' };
  }
  // (c) the action is not placed clearly before or after the status by an independent time
  for (const e of E) {
    if (!at) return { fail: 'time_not_established' };
    if (e.st.has('revoked_at')) { if (!(at.t + at.bound < e.st.get('revoked_at'))) return { fail: 'time_not_established' }; }
    else if (!(e.st.get('as_of') > at.t + at.bound)) return { fail: 'time_not_established' };
  }
  return { status: 'live' };
}

// ---------------------------------------------------------------- Stream ordering (step 10a-10d)
// Verifier state the Verifier cannot read exactly is a Verifier-state error: "state_unusable" (indeterminate), NEVER
// "valid" (decision of 14 Dec 2026). That is: a floor that is not an exact unsigned integer; a held head that is not
// octets, or does not decode as a claim set with a uint seq.n; a head whose n is not the floor.
// Floors are compared exactly (Section "Parsing": integers MUST NOT be rounded). Accepted: a BigInt, a safe-integer
// Number, or a decimal string (how vectors.json writes floors above 2^53 - 1, which JSON numbers do not carry exactly
// in every implementation).
const U64_MAX = (1n << 64n) - 1n;
export function floorValue(F) {
  if (typeof F === 'bigint' && F >= 0n && F <= U64_MAX) return F;
  if (typeof F === 'number' && Number.isSafeInteger(F) && F >= 0) return BigInt(F);
  if (typeof F === 'string' && /^(0|[1-9][0-9]{0,19})$/.test(F) && BigInt(F) <= U64_MAX) return BigInt(F);
  return null;
}
// Returns { fail, ordering } or { ordering: 'checked' | 'gap' | 'not_evaluated' }.
function orderingStep(c, payload, policy) {
  const seq = c.get('seq');
  const key = `${esc(c.get('iss'))}|${hex(seq.get('stream'))}`;
  const unusable = { fail: 'state_unusable', ordering: 'not_evaluated' };
  const hasF = hasOwn(policy.floors, key); const hasH = hasOwn(policy.previous, key);
  if (!hasF && !hasH) return { ordering: 'not_evaluated' };
  let F = hasF ? floorValue(policy.floors[key]) : undefined;
  if (F === null) return unusable;
  const head = hasH ? policy.previous[key] : undefined;
  if (hasH) {
    if (!isBstr(head)) return unusable;
    const h = decKind(head, { allowTag18: false });
    const hn = isMap(h.v) && isMap(h.v.get('seq')) ? h.v.get('seq').get('n') : undefined;
    if (!isUint(hn) || (F !== undefined && BigInt(hn) !== F)) return unusable;
    F = BigInt(hn); // the floor is the "n" of the held head payload
  }
  const n = BigInt(seq.get('n')); const Fb = F;
  const prev = seq.get('prev');
  const prevIsHead = () => head !== undefined && Array.isArray(prev) && eqb(prev[1], dAlg(prev[0]).f(head));
  if (n < Fb) return { fail: 'stale_sequence' };
  if (n === Fb) return { fail: head !== undefined && !eqb(payload, head) ? 'sequence_equivocation' : 'stale_sequence' };
  if (n === Fb + 1n) {
    if (head !== undefined && !prevIsHead()) return { fail: 'chain_mismatch' };
    return { ordering: 'checked' };
  }
  // n > F + 1: a gap. "prev" names the receipt n - 1. If it equals the digest of the held head payload and that
  // payload carries an "n" other than n - 1, the chain is provably broken: not a gap.
  if (prevIsHead()) {
    const h = decKind(head, { allowTag18: false });
    const hn = isMap(h.v) && isMap(h.v.get('seq')) ? h.v.get('seq').get('n') : undefined;
    if (isUint(hn) && BigInt(hn) !== n - 1n) return { fail: 'chain_mismatch' };
  }
  return { ordering: 'gap' };
}
// F6: state keys and positions of vectors.json join their components with "|". Every text component (iss, proto, network,
// ref, AER-1 id) is escaped first ("%" as "%25", then "|" as "%7C"), so that the join is injective: without it,
// ("n", "a|b") and ("n|a", "b") give the same settlement key. Stream (hex), n (decimal) and digests (alg:hex) carry neither.
export const esc = (s) => String(s).replace(/%/g, '%25').replace(/\|/g, '%7C');
const settlementKey = (iss, p) => `${esc(iss)}|${esc(p.get('proto'))}|${p.has('network') ? esc(p.get('network')) : ''}|${esc(p.get('ref'))}`;
const aer1Keys = (b) => [`id:${esc(b.get('id'))}`, `receipt:${dkey(b.get('receipt'))}`];

// ---------------------------------------------------------------- full procedure
export function verifyBundle(bundleBytes, policy, renewals = [], pres = {}) {
  const lay = envelopeLayer(bundleBytes, TYP, policy);
  if (lay.fail) return res(lay.fail);
  const { env, matched } = lay;
  // Step 8: claims (8a one well-formed map with "v" = 1, 8b deterministic, 8c full CDDL, 8d CWT iss/sub,
  // 8e digest algorithm acceptable, 8f digest algorithm recognised)
  const ndc = { nd: false };
  const cl = decKind(env[0].payload, { allowTag18: false, ndOut: ndc });
  if (cl.err) return res('malformed_claims');
  const c = cl.v;
  if (!isMap(c) || c.get('v') !== 1) return res('malformed_claims');
  if (ndc.nd) return res('non_deterministic_claims');
  const sh = claimsShape(c);
  if (!sh) return res('malformed_claims');
  const { ds, aer1 } = sh;
  const seq = c.get('seq'); const iat = c.get('iat');
  const cwt = env[0].ph.get(H_CWT);
  if (!isMap(cwt) || cwt.get(1) !== c.get('iss') || cwt.get(2) !== c.get('sub').get('id')) return res('issuer_mismatch');
  if (ds.some((d) => dAlg(d[0]) && !digestAcceptable(d[0], policy))) return res('digest_alg_not_acceptable');
  if (ds.some((d) => !dAlg(d[0]))) return res('digest_alg_unsupported');
  // Step 9: (a) key validity (key epochs) within the claimed Issuer's sets, (b) protection (archival renewal)
  for (const cands of matched) if (!cands.some((k) => inValidity(k.set, iat))) return res('key_out_of_validity');
  const protection = protectionStatus(lay, renewals, policy);
  if (protection === 'lapsed') return res('protection_lapsed', 'not_evaluated', 'lapsed');
  // Step 10: ordering against an authoritative Stream head (Section 4.4), then the state checks 10e-10g
  let ordering = 'not_evaluated';
  if (policy.state_authoritative !== false) {
    const o = orderingStep(c, env[0].payload, policy);
    if (o.fail) return res(o.fail, o.ordering ?? 'checked', protection);
    ordering = o.ordering;
    const iss = c.get('iss');
    const key = `${esc(iss)}|${hex(seq.get('stream'))}`; const here = `${key}|${seq.get('n')}`;
    // (e) an authority superseded earlier in this Stream (needs the Stream's state: ordering checked or gap)
    if (ordering !== 'not_evaluated') {
      const sup = hasOwn(policy.superseded, key) && Array.isArray(policy.superseded[key]) ? policy.superseded[key] : [];
      if ((c.get('auth') ?? []).some((a) => sup.includes(dkey(a.get('ref'))))) return res('superseded_authority', ordering, protection);
    }
    if (c.get('out').get('status') !== 'reversed') {
      // (f) one settlement, one receipt (per Issuer, across its Streams)
      const idx = policy.settlements ?? {};
      for (const p of c.get('pay') ?? []) {
        if (p.get('role') !== 'settlement') continue;
        const k = settlementKey(iss, p);
        if (hasOwn(idx, k) && idx[k] !== here) return res('settlement_reused', ordering, protection);
      }
      // (g) one AER-1 receipt, one ACR position (every Issuer the Verifier has seen)
      if (aer1) {
        const ai = policy.aer1_index ?? {};
        for (const k of aer1Keys(aer1)) if (hasOwn(ai, k) && ai[k] !== here) return res('aer1_replayed', ordering, protection);
      }
    }
  }
  // Step 12: referenced artifacts, if presented
  const a = artifactStep(c, aer1, pres ?? {});
  if (a.fail) return res(a.fail, ordering, protection);
  // Step 13: authority status and independent time
  const t = authorityStep(c, a.J, policy, pres ?? {});
  if (t.fail) return res(t.fail, ordering, protection, a.status);
  return res('valid', ordering, protection, a.status, t.status);
}

// ---------------------------------------------------------------- Verifier state (Section 7.2, "State update")
// After a result whose verdict is "valid" or a code of step 12 or 13: Stream head (ordering checked, or a Stream the
// Verifier starts: policy.start_streams), superseded digests of an authority change, settlements and AER-1 receipts not
// yet indexed. Pure: returns a new state object { floors, previous_payload_hex, superseded, settlements, aer1_index }.
const STEP_12_13 = ['artifact_mismatch', 'artifact_malformed', 'artifact_inconsistent', 'authority_revoked', 'authority_status_missing', 'time_not_established'];
export function nextState(bundleBytes, policyJson, result) {
  const p = policyJson;
  const s = JSON.parse(JSON.stringify({ floors: p.floors ?? {}, previous_payload_hex: p.previous_payload_hex ?? {},
    superseded: p.superseded ?? {}, settlements: p.settlements ?? {}, aer1_index: p.aer1_index ?? {} }));
  if (!(result.verdict === 'valid' || STEP_12_13.includes(result.verdict))) return s;
  const payload = dec(bundleBytes)[0].value[2]; const c = dec(payload, { allowTag18: false }); const seq = c.get('seq'); const iss = c.get('iss');
  const key = `${esc(iss)}|${hex(seq.get('stream'))}`; const here = `${key}|${seq.get('n')}`;
  if (result.ordering === 'checked' || (result.ordering === 'not_evaluated' && p.state_authoritative !== false && p.start_streams)) {
    const nn = BigInt(seq.get('n')); s.floors[key] = nn <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(nn) : String(nn); s.previous_payload_hex[key] = hex(payload);
    if (c.get('act').get('type') === 'authority-change') s.superseded[key] = [...new Set([...(s.superseded[key] ?? []), ...c.get('act').get('supersedes').map(dkey)])];
  }
  for (const x of c.get('pay') ?? []) if (x.get('role') === 'settlement') s.settlements[settlementKey(iss, x)] ??= here;
  const b = c.has('ext') ? c.get('ext').get(AER1_KEY) : undefined;
  if (b) for (const k of aer1Keys(b)) s.aer1_index[k] ??= here;
  return s;
}

// ---------------------------------------------------------------- JSON formats of vectors.json
// a head that is not hexadecimal stays a string: step 10 then reports state_unusable
const strictUnhex = (h) => (typeof h === 'string' && /^(?:[0-9a-fA-F]{2})*$/.test(h) ? unhex(h) : h);
const keySetsFromJson = (arr) => (arr ?? []).map((ks) => ({ ...ks, keys: ks.keys.map((k) => ({ alg: k.alg, kid: k.kid_hex, pk: unhex(k.pk_hex) })) }));
// Configuration checks (K8, K3b): a Verifier refuses a configuration whose list of acceptable digest algorithms does not
// include SHA-256, or whose "now" is not an integer. Returns an error string or null. Runners refuse such a policy. A listed
// suite without a post-quantum algorithm at index 0 is NOT a reason to refuse: it is ignored, and step 6 rejects a bundle
// of that suite (Section "Semantics"; vectors N34, N35, P19), as a listed digest algorithm marked "MUST NOT" is (D02).
export function configError(p) {
  const l = p.acceptable_digest_algs;
  // K8: an absent or null list is the default list; members are JSON numbers compared by value (-16.0 is -16), other
  // members match nothing; a list that does not include SHA-256 (-16) is refused.
  if (l !== undefined && l !== null && !(Array.isArray(l) && l.includes(-16))) return 'acceptable_digest_algs without SHA-256 (-16)';
  // K3b: "now", when present, is an integer as a floor written as a JSON number is: an integral value in [0, 2^53 - 1]
  // (1.0, 1e0 and -0.0 are integers). null is the same as absent (the fixed evaluation time). Any other value (text,
  // boolean, 1.5, a negative number, 2^53 or more) is an error in the configuration: refused, never read as absent.
  if (p.now !== undefined && p.now !== null && !isTime(p.now)) return '"now" is not an integer in [0, 2^53 - 1]';
  return null;
}
export function policyFromJson(p) {
  const ce = configError(p); if (ce) throw new Error('configuration refused: ' + ce);
  return { ...p, key_sets: keySetsFromJson(p.key_sets), archive_key_sets: keySetsFromJson(p.archive_key_sets), floors: p.floors ?? {},
    previous: Object.fromEntries(Object.entries(p.previous_payload_hex ?? {}).map(([k, h]) => [k, strictUnhex(h)])) };
}
export function presentationFromJson(p = {}) {
  return { ...p, artifacts: Object.fromEntries(Object.entries(p.artifacts_hex ?? {}).map(([k, h]) => [k, unhex(h)])) };
}
