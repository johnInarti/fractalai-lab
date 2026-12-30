#!/usr/bin/env node
// Issues a delivery receipt (payload version 1) with node:crypto only. Node.js 24 or later, no dependencies.
//   node first-receipt.mjs <output-dir> [payment.json]
// The first run creates four keys in <output-dir>/keys; later runs reuse them. See FIRST-RECEIPT.md.
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [out, paymentFile] = process.argv.slice(2);
if (!out) { console.error("usage: node first-receipt.mjs <output-dir> [payment.json]"); process.exit(2); }
if (Number(process.versions.node.split(".")[0]) < 24) { console.error(`Node ${process.version} cannot create ML-DSA-65 keys: use Node 24 or later`); process.exit(2); }
const EXAMPLE = {
  resourceUrl: "https://api.example.com/premium-data", method: "GET", contentType: "application/json",
  body: '{"price":"64012.55"}', logIndex: null,
  requirements: {
    scheme: "exact", network: "eip155:8453", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    payTo: "0x209693Bc6afc0C5328bA36FaF03C514EF312287C", amount: "10000", maxTimeoutSeconds: 60, extra: {},
  },
  settle: {
    success: true, transaction: "0x" + "a1".repeat(32), network: "eip155:8453",
    payer: "0x857b06519E91e3A54538791bDbb0E22373e36b66",
  },
};
const p = paymentFile ? JSON.parse(readFileSync(paymentFile, "utf8")) : EXAMPLE;
if (p.settle?.success !== true) { console.error("the payment did not settle: no receipt"); process.exit(1); }

// JSON Canonicalization Scheme (RFC 8785), enough for the strings, integers and nulls used here.
const jcs = v =>
  v === null || typeof v !== "object" ? JSON.stringify(v)
  : Array.isArray(v) ? `[${v.map(jcs).join(",")}]`
  : `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${jcs(v[k])}`).join(",")}}`;
const sha = s => createHash("sha256").update(s, "utf8").digest("hex");
const ALGS = ["ed25519", "ml-dsa-65"];

// 1. Keys: a governance pair that signs the directory, and a receipt pair that signs receipts.
mkdirSync(join(out, "keys"), { recursive: true, mode: 0o700 });
const key = (role, alg) => {
  const file = join(out, "keys", `${role}-${alg}.pem`);
  if (!existsSync(file)) {
    const pem = generateKeyPairSync(alg).privateKey.export({ format: "pem", type: "pkcs8" });
    writeFileSync(file, pem, { mode: 0o600, flag: "wx" });
  }
  const priv = createPrivateKey(readFileSync(file));
  const raw = createPublicKey(priv).export({ format: "der", type: "spki" }).subarray(alg === "ed25519" ? 12 : 22);
  const publicKey = raw.toString("base64");
  return { alg, publicKey, kid: sha(publicKey).slice(0, 16), sign: m => sign(null, Buffer.from(m, "utf8"), priv).toString("base64") };
};
const governance = ALGS.map(a => key("governance", a));
const signers = ALGS.map(a => key("receipt", a));

// 2. Key directory, epoch 1. Serve it at /.well-known/x402-receipt-keys and never edit it: a change is a new epoch.
const now = Math.floor(Date.now() / 1000);
const issuer = new URL(p.resourceUrl).origin;
const dirFile = join(out, "x402-receipt-keys.json");
if (!existsSync(dirFile)) {
  const body = {
    spec: "x402-receipt-key-directory/1", issuer, epoch: 1, prevRoot: "0".repeat(64), publishedAt: now,
    governanceKeys: governance.map(({ alg, publicKey }) => ({ alg, publicKey })),
    keys: signers.map(({ kid, alg, publicKey }) => ({
      kid, alg, publicKey, use: "x402-delivery-receipt", status: "active", notBefore: now, notAfter: null, revokedAt: null,
    })).sort((a, b) => (a.kid < b.kid ? -1 : 1)),
  };
  const root = sha(jcs(body));
  const signatures = governance.map(g => ({ alg: g.alg, signature: g.sign(`x402-receipt-key-directory/1\n${root}`) }));
  writeFileSync(dirFile, JSON.stringify({ ...body, root, signatures }, null, 2), { flag: "wx" });
}
const directory = JSON.parse(readFileSync(dirFile, "utf8"));
if (directory.issuer !== issuer) { console.error(`this directory belongs to ${directory.issuer}, not to ${issuer}`); process.exit(1); }

// 3. The receipt: what was asked, what was paid and the digest of the exact body that was sent.
const { requirements: q, settle: s } = p;
const payload = {
  version: 1, issuer, resourceUrl: p.resourceUrl, method: p.method.toUpperCase(),
  scheme: q.scheme, network: s.network, asset: q.asset, payTo: q.payTo, amount: s.amount ?? q.amount,
  payer: s.payer, transaction: s.transaction, logIndex: p.logIndex ?? null, paymentId: p.paymentId ?? null,
  responseStatus: null, responseContentType: p.contentType ?? null,
  delivery: { mode: "body", sha256: sha(p.body) },
  keyDirectoryEpoch: directory.epoch, keyDirectoryDigest: directory.root, issuedAt: now,
};
const receiptId = sha(jcs(payload));
const receipt = {
  payload,
  signatures: signers.map(k => ({ alg: k.alg, kid: k.kid, signature: k.sign(`x402-delivery-receipt/1\n${receiptId}`) })),
};
const document = jcs(receipt); // serve exactly these bytes at receiptUrl
const reference = { receiptId, receiptUrl: `${issuer}/x402/receipts/${receiptId}`, digest: sha(document) };

// 4. Files to serve, and a run for any verifier in this kit.
writeFileSync(join(out, `${receiptId}.json`), document);
writeFileSync(join(out, "payment-response.json"), JSON.stringify({ ...s, extensions: { ...s.extensions, "delivery-receipt": { info: reference } } }, null, 2));
writeFileSync(join(out, "run.json"), JSON.stringify({
  id: "first-receipt", path: "archival", offline: false,
  inputs: {
    reference, receiptDocument: document, directory, now, settle: s, requirements: q, resourceUrl: p.resourceUrl, method: p.method, responseBody: p.body,
    pinnedGovernanceKeys: Object.fromEntries(governance.map(g => [g.alg, g.publicKey])),
  },
}));
console.log(`receipt ${receiptId}`);
