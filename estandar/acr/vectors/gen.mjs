// gen.mjs — generates vectors.json for draft-romo-scitt-agentic-commerce-receipts-00.
// TEST KEYS ONLY: every seed is derived from a PUBLIC label below, so anyone can regenerate them.
// They are worthless as secrets by design. No production key or secret is read.
import { writeFileSync } from 'node:fs';
import { sha256 } from '@noble/hashes/sha2.js';
import { ALG, SUITE_1, SUITE_X, SEED_LEN, enc, dec, Tag, makeBundle, verifyBundle, hex, utf8, digest, kidOf } from './acr.mjs';
import { ed25519 } from '@noble/curves/ed25519.js';
import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128s, slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js';

function seedFor(label, len) {
  let out = new Uint8Array(0), i = 0;
  while (out.length < len) { const b = sha256(utf8(`ACR-TEST-VECTOR-SEED/${label}/${i++}`)); const o = new Uint8Array(out.length + 32); o.set(out); o.set(b, out.length); out = o; }
  return out.slice(0, len);
}
const KG = {
  [ALG.ML_DSA_65]: (s) => ml_dsa65.keygen(s),
  [ALG.SLH_DSA_SHA2_128S]: (s) => slh_dsa_sha2_128s.keygen(s),
  [ALG.SLH_DSA_SHA2_128F_PRIV]: (s) => slh_dsa_sha2_128f.keygen(s),
  [ALG.ED25519]: (s) => ({ secretKey: s, publicKey: ed25519.getPublicKey(s) }),
};
function keyset(name) {
  const ks = {}; const seeds = {};
  for (const alg of [ALG.ML_DSA_65, ALG.SLH_DSA_SHA2_128S, ALG.SLH_DSA_SHA2_128F_PRIV, ALG.ED25519]) {
    const s = seedFor(`${name}/${alg}`, SEED_LEN[alg]); seeds[alg] = s; ks[alg] = KG[alg](s);
  }
  return { ks, seeds };
}
const ISSUER = keyset('issuer-1');
const ROGUE = keyset('rogue-1');
const ISS = 'https://operator.example/acr';
const AGENT = 'urn:example:agent:shopper-01';
const STREAM = sha256(utf8('ACR-TEST stream 1')).slice(0, 16);
const T0 = Date.UTC(2026, 11, 12, 15, 0, 0) / 1000;

// Informative preimages so a reader can recompute every digest in the claims.
const PRE = {
  x402_requirements: '{"scheme":"exact","network":"eip155:8453","amount":"10000","asset":"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913","payTo":"0x000000000000000000000000000000000000dEaD","maxTimeoutSeconds":60}',
  x402_settle: '{"success":true,"transaction":"0x' + '11'.repeat(32) + '","network":"eip155:8453","payer":"0x000000000000000000000000000000000000bEEF"}',
  request: '{"q":"quarterly risk report for ACME"}',
  result: '{"report_sha256":"' + '22'.repeat(32) + '"}',
  model_manifest: '{"model":"example-llm","revision":"2026-11","weights_root":"' + '33'.repeat(32) + '"}',
  ap2_checkout_mandate: 'eyJ...<AP2 closed Checkout Mandate SD-JWT, example bytes>',
  ap2_payment_mandate: 'eyJ...<AP2 closed Payment Mandate SD-JWT, example bytes>',
  ap2_checkout_receipt: 'eyJ...<AP2 Checkout Receipt JWT, example bytes>',
  ap2_payment_receipt: 'eyJ...<AP2 Payment Receipt JWT, example bytes>',
  cart: '{"items":[{"sku":"BOOK-42","qty":1,"price":"19.00","currency":"EUR"}]}',
};
const D = (k) => digest(utf8(PRE[k]));
const model = new Map([['id', 'example-llm'], ['ver', '2026-11'], ['root', D('model_manifest')]]);

function claims1() {
  return new Map([
    ['v', 1], ['iss', ISS], ['sub', new Map([['id', AGENT]])], ['iat', T0],
    ['seq', new Map([['stream', STREAM], ['n', 1]])],
    ['act', new Map([['type', 'purchase'], ['target', 'https://api.example/report'], ['params', D('request')]])],
    ['auth', [new Map([['type', 'x402-payment-requirements'], ['ref', D('x402_requirements')]])]],
    ['in', [D('request')]],
    ['model', model],
    ['pay', [new Map([['proto', 'x402/2'], ['network', 'eip155:8453'], ['ref', '0x' + '11'.repeat(32)], ['evidence', D('x402_settle')]])]],
    ['out', new Map([['status', 'success'], ['result', D('result')]])],
  ]);
}
const c1 = claims1(); const p1 = enc(c1);
function claims2(prevPayload, n = 2) {
  return new Map([
    ['v', 1], ['iss', ISS], ['sub', new Map([['id', AGENT]])], ['iat', T0 + 120],
    ['seq', new Map([['stream', STREAM], ['n', n], ['prev', digest(prevPayload)]])],
    ['act', new Map([['type', 'checkout'], ['target', 'https://merchant.example/checkout/abc'], ['params', D('cart')]])],
    ['auth', [new Map([['type', 'ap2-checkout-mandate'], ['ref', D('ap2_checkout_mandate')]]), new Map([['type', 'ap2-payment-mandate'], ['ref', D('ap2_payment_mandate')]])]],
    ['model', model],
    ['pay', [new Map([['proto', 'ap2'], ['ref', 'payment_id:pay_0001'], ['evidence', D('ap2_payment_receipt')]])]],
    ['out', new Map([['status', 'success'], ['receipts', [D('ap2_checkout_receipt'), D('ap2_payment_receipt')]]])],
  ]);
}
const c2 = claims2(p1);

const mk = (claims, suite, ks = ISSUER.ks) => makeBundle({ claims, suite, keys: ks, iss: ISS, sub: AGENT });
const encB = (b) => enc(b);
const trusted = (suiteAlgs) => [...new Set(suiteAlgs)].map((alg) => ({ kid: hex(kidOf(ISSUER.ks[alg].publicKey)), alg, pk: ISSUER.ks[alg].publicKey }));
const fkey = `${ISS}|${hex(STREAM)}`;
const basePolicy = { trusted: trusted([...SUITE_1, ...SUITE_X]), acceptable_suites: [SUITE_1] };

const vectors = [];
function add(id, description, bundleBytes, policy, expect) {
  const got = verifyBundle(bundleBytes, policy);
  if (got.valid !== expect.valid || got.reason !== expect.reason) throw new Error(`${id}: JS verifier got ${JSON.stringify(got)} expected ${JSON.stringify(expect)}`);
  vectors.push({
    id, description,
    bundle_hex: hex(bundleBytes),
    policy: {
      trusted_keys: policy.trusted.map((k) => ({ alg: k.alg, kid_hex: k.kid, pk_hex: hex(k.pk) })),
      acceptable_suites: policy.acceptable_suites,
      floors: policy.floors ?? {},
      previous_payload_hex: Object.fromEntries(Object.entries(policy.previous ?? {}).map(([k, v]) => [k, hex(v)])),
    },
    expected: expect,
  });
  console.log(`${id.padEnd(4)} ${expect.valid ? 'VALID  ' : 'INVALID'} ${expect.reason.padEnd(22)} ${bundleBytes.length} B`);
}

const B1 = mk(c1, SUITE_1); const B1b = encB(B1);
add('P1', 'x402 purchase, suite 1 (ML-DSA-65, SLH-DSA-SHA2-128s, Ed25519), first record of the stream', B1b, basePolicy, { valid: true, reason: 'ok' });
const B2 = mk(c2, SUITE_1); const B2b = encB(B2);
add('P2', 'AP2 checkout+payment mandates, n=2 chained to P1 (verifier holds P1 payload and floor n=1)', B2b,
  { ...basePolicy, floors: { [fkey]: 1 }, previous: { [fkey]: p1 } }, { valid: true, reason: 'ok' });
const B3 = mk(c1, SUITE_X); const B3b = encB(B3);
add('P3', 'production-compatible experimental suite: SLH-DSA-SHA2-128f under PRIVATE-USE alg -65601', B3b,
  { ...basePolicy, acceptable_suites: [SUITE_1, SUITE_X] }, { valid: true, reason: 'ok' });

// N1 tampered claim: flip one byte of the payload in every envelope (consistent tampering)
{
  const t = p1.slice(); const idx = Buffer.from(t).indexOf(Buffer.from('success')); t[idx] = 'S'.charCodeAt(0);
  const nb = B1.map((x) => new Tag(18, [x.value[0], x.value[1], t, x.value[3]]));
  add('N1', 'tampered claim: out.status "success" -> "Success" in all three envelopes', encB(nb), basePolicy, { valid: false, reason: 'signature_invalid' });
}
add('N2', 'dropped signature: SLH-DSA envelope removed (acr-fs still lists 3 algorithms)', encB([B1[0], B1[2]]), basePolicy, { valid: false, reason: 'suite_length_mismatch' });
add('N3', 'wrong order: SLH-DSA and Ed25519 envelopes swapped', encB([B1[0], B1[2], B1[1]]), basePolicy, { valid: false, reason: 'suite_order_mismatch' });
add('N4', 'stale sequence: valid P1 replayed to a verifier whose floor for the stream is already n=1', B1b, { ...basePolicy, floors: { [fkey]: 1 } }, { valid: false, reason: 'stale_sequence' });
{
  // N5 mixed payloads: each envelope individually valid, but Ed25519 envelope signs different claims
  const other = mk(claims2(p1), SUITE_1);
  add('N5', 'mixed payloads: Ed25519 envelope is a valid signature over a DIFFERENT record', encB([B1[0], B1[1], other[2]]), basePolicy, { valid: false, reason: 'payload_mismatch' });
}
{
  const downgraded = mk(c1, [ALG.ED25519]);
  add('N6', 'downgrade: classical-only bundle (Ed25519 alone), all signatures valid, policy requires suite 1', encB(downgraded), basePolicy, { valid: false, reason: 'suite_not_acceptable' });
}
{
  const rogue = mk(c1, SUITE_1, ROGUE.ks);
  add('N7', 'unknown key: well-formed suite-1 bundle signed by keys the verifier does not trust', encB(rogue), basePolicy, { valid: false, reason: 'unknown_key' });
}
{
  const c2bad = claims2(enc(claims2(p1, 9)));
  add('N8', 'chain break: n=2 record whose prev digest does not match the P1 payload the verifier holds', encB(mk(c2bad, SUITE_1)),
    { ...basePolicy, floors: { [fkey]: 1 }, previous: { [fkey]: p1 } }, { valid: false, reason: 'chain_mismatch' });
}
{
  // N9 signature from the trusted ML-DSA key but over a different protected header (kid swapped into acr-fs index) -> header substitution
  const x = B1[1]; const ph = dec(x.value[0]); ph.set('acr-fs', [SUITE_1, 1]); ph.set(3, 'application/json');
  const nb = [B1[0], new Tag(18, [enc(ph), x.value[1], x.value[2], x.value[3]]), B1[2]];
  add('N9', 'header substitution: content type changed in the SLH-DSA protected header (signature no longer covers it)', encB(nb), basePolicy, { valid: false, reason: 'header_mismatch' });
}

const out = {
  draft: 'draft-romo-scitt-agentic-commerce-receipts-00',
  status: 'DRAFT test vectors. TEST KEYS ONLY (seeds derived from public labels). Not production keys.',
  generator: { language: 'JavaScript (Node)', libs: { '@noble/post-quantum': '0.6.1', '@noble/curves': '2.2.0', '@noble/hashes': '2.2.0' } },
  algorithms: { '-49': 'ML-DSA-65 (RFC 9964)', '-51': 'SLH-DSA-SHA2-128s (draft-ietf-cose-sphincs-plus-11, requested)', '-19': 'Ed25519 (RFC 9864)', '-65601': 'SLH-DSA-SHA2-128f, PRIVATE USE, experimental' },
  test_key_seeds_hex: { issuer: Object.fromEntries(Object.entries(ISSUER.seeds).map(([a, s]) => [a, hex(s)])), rogue: Object.fromEntries(Object.entries(ROGUE.seeds).map(([a, s]) => [a, hex(s)])) },
  preimages: PRE,
  vectors,
};
writeFileSync(new URL('./vectors.json', import.meta.url), JSON.stringify(out, null, 1));
writeFileSync(new URL('./p1-claims.cbor', import.meta.url), p1);
writeFileSync(new URL('./p1-bundle.cbor', import.meta.url), B1b);
console.log(`wrote ${vectors.length} vectors`);
