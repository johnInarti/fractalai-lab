// Delivery-receipt verifier on node:crypto only (OpenSSL >= 3.5: Node 24, or a recent Node 22). No dependencies.
// Reads one run from stdin, writes one verdict to stdout. See README.md for the two JSON shapes.
// Covers one directory epoch per run, which is what the vectors use; it does not chain epochs.
import { createHash, createPublicKey, verify } from "node:crypto";
import { readFileSync } from "node:fs";

const jcs = v =>
  v === null || typeof v !== "object" ? JSON.stringify(v)
  : Array.isArray(v) ? `[${v.map(jcs).join(",")}]`
  : `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${jcs(v[k])}`).join(",")}}`;
const sha = x => createHash("sha256").update(x).digest();
const hex = x => sha(Buffer.from(x, "utf8")).toString("hex");
const SPKI = { ed25519: "302a300506032b6570032100", "ml-dsa-65": "308207b2300b0609608648016503040312038207a100" };
const SIZE = { ed25519: 64, "ml-dsa-65": 3309 };
const b64 = s => { const b = Buffer.from(String(s), "base64"); return b.toString("base64") === s ? b : null; };
const checkSig = (alg, pub, msg, sig) => {
  try {
    const key = createPublicKey({ key: Buffer.concat([Buffer.from(SPKI[alg], "hex"), b64(pub)]), format: "der", type: "spki" });
    return verify(null, Buffer.from(msg, "utf8"), key, b64(sig));
  } catch { return false; }
};

// Without ML-DSA-65 every genuine receipt would look forged: stop instead of answering.
try {
  createPublicKey({ key: Buffer.concat([Buffer.from(SPKI["ml-dsa-65"], "hex"), Buffer.alloc(1952)]), format: "der", type: "spki" });
} catch {
  console.error(`node-crypto adapter: ML-DSA-65 is not available in Node ${process.version} (OpenSSL ${process.versions.openssl}); it needs OpenSSL 3.5 or later.`);
  process.exit(2);
}

const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const int = v => Number.isSafeInteger(v) && v >= 0;
const str = v => typeof v === "string";
const h64 = v => str(v) && /^[0-9a-f]{64}$/.test(v);
const orNull = f => v => v === null || f(v);
const shape = (o, f) => isObj(o) && Object.keys(o).length === Object.keys(f).length && Object.entries(f).every(([k, t]) => t(o[k]));
const V1 = {
  version: int, issuer: str, resourceUrl: str, method: str, scheme: str, network: str, asset: str, payTo: str,
  amount: str, payer: str, transaction: v => str(v) && v !== "", logIndex: orNull(int), paymentId: orNull(str),
  responseStatus: orNull(int), responseContentType: orNull(str), delivery: isObj,
  keyDirectoryEpoch: v => int(v) && v >= 1, keyDirectoryDigest: h64, issuedAt: int,
};
const DEST = { network: str, asset: str, amount: str, recipient: str, transaction: orNull(v => str(v) && v !== ""), logIndex: orNull(int) };
const destination = v => v === null || (shape(v, DEST) && (v.transaction !== null || v.logIndex === null));
const FIELDS = { 1: V1, 2: { ...V1, destination } };
const BODY = { mode: v => v === "body", sha256: h64 };
const STREAM = { mode: v => v === "stream", framing: v => v === "sse", frameCount: int, digest: h64 };

function integrity(r) {
  if (!isObj(r) || Object.keys(r).length !== 2 || !isObj(r.payload) || !Array.isArray(r.signatures)) return "SHAPE";
  if (!int(r.payload.version)) return "SHAPE";
  if (!FIELDS[r.payload.version]) return "PAYLOAD_VERSION"; // before looking at the members
  if (!shape(r.payload, FIELDS[r.payload.version])) return "PAYLOAD_MEMBERS";
  if (!shape(r.payload.delivery, BODY) && !shape(r.payload.delivery, STREAM)) return "DELIVERY";
  try { if (new URL(r.payload.issuer).origin !== r.payload.issuer) return "ISSUER"; new URL(r.payload.resourceUrl); } catch { return "URL"; }
  const algs = r.signatures.map(s => s?.alg);
  const ok = s => shape(s, { alg: a => a in SIZE, kid: v => str(v) && v !== "", signature: str }) && b64(s.signature)?.length === SIZE[s.alg];
  if (!r.signatures.every(ok)) return "SIGNATURES";
  return algs.length <= 4 && new Set(algs).size === algs.length && algs.includes("ed25519") && algs.includes("ml-dsa-65") ? null : "SIGNATURE_PAIR";
}

function directoryError(d, p, alg, pinned) {
  const nine = ["epoch", "governanceKeys", "issuer", "keys", "prevRoot", "publishedAt", "root", "signatures", "spec"];
  if (!isObj(d) || Object.keys(d).sort().join() !== nine.join() || d.spec !== "x402-receipt-key-directory/1") return "DIRECTORY_SHAPE";
  const by = k => (a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0);
  const { root, signatures, ...body } = d;
  if (hex(jcs({ ...body, governanceKeys: [...d.governanceKeys].sort(by("alg")), keys: [...d.keys].sort(by("kid")) })) !== root) return "DIRECTORY_ROOT";
  const gov = d.governanceKeys.find(k => k.alg === alg);
  const sig = signatures.find(s => s.alg === alg);
  if (!gov || !sig || !checkSig(alg, gov.publicKey, `x402-receipt-key-directory/1\n${root}`, sig.signature)) return "DIRECTORY_SIGNATURE";
  if (pinned && pinned[alg] !== gov.publicKey) return "NOT_PINNED";
  return d.issuer === p.issuer && d.epoch === p.keyDirectoryEpoch ? null : "DIRECTORY_ISSUER_OR_EPOCH";
}

const same = (a, b) => str(a) && str(b) && (a === b || (/^0x[0-9a-fA-F]{40}$/.test(a) && a.toLowerCase() === b.toLowerCase()));

function settlementOk(p, i) {
  const { settle: s, requirements: q } = i;
  if (!s || !q) return null;
  let ok = p.transaction === s.transaction && p.network === s.network && same(p.payer, s.payer) && p.scheme === q.scheme &&
    same(p.asset, q.asset) && same(p.payTo, q.payTo) && p.amount === (s.amount ?? q.amount) &&
    p.resourceUrl === i.resourceUrl && p.method === i.method.toUpperCase();
  if (p.version === 2) {
    const second = q.extra?.assetDeliveryMethod === "near-intents";
    const t = q.extra?.destination;
    const d = p.destination;
    ok &&= second
      ? isObj(d) && isObj(t) && d.network === t.network && same(d.asset, t.asset) && d.amount === t.amount &&
        same(d.recipient, t.recipient) && d.transaction === (s.extra?.destinationTxHash ?? null)
      : d === null;
  }
  return ok;
}

// §5.6: the events an EventSource would dispatch.
function parseStream(text) {
  const out = [];
  let data = [], type = "";
  const lines = text.replace(/^\ufeff/, "").replace(/\r\n|\r/g, "\n").split("\n");
  lines.pop(); // what follows the last line end is not a complete line
  for (const line of lines) {
    if (line === "") { if (data.join("\n") !== "") out.push({ type, data: data.join("\n") }); data = []; type = ""; continue; }
    const c = line.indexOf(":");
    const name = c < 0 ? line : line.slice(0, c);
    const value = c < 0 ? "" : line.slice(c + 1).replace(/^ /, "");
    if (name === "data") data.push(value); else if (name === "event") type = value;
  }
  return out;
}

function run({ path, offline = false, inputs: i }) {
  const levels = {};
  const alg = path === "archival" ? "ml-dsa-65" : "ed25519";
  const end = reason => ({
    path, levels, valid: reason === null, reason,
    longTermEvidence: path === "archival" && levels.authentic === "pass" && levels.trusted === "pass",
  });
  const fail = (level, code) => { levels[level] = "fail"; return end({ level, code }); };

  let receipt = i.receipt, reference = i.reference, stream = null;
  if (str(i.eventStream)) {
    const events = parseStream(i.eventStream);
    const at = events.findIndex(e => e.type === "x402-delivery-receipt");
    if (at < 0) return fail("integrity", "RECEIPT_MISSING");
    let d = sha("x402-delivery-stream/1");
    for (const e of events.slice(0, at)) {
      const f = Buffer.from(e.data, "utf8"), len = Buffer.alloc(8);
      len.writeBigUInt64BE(BigInt(f.length));
      d = sha(Buffer.concat([d, len, f]));
    }
    const terminal = JSON.parse(events[at].data);
    stream = { frameCount: at, digest: d.toString("hex"), terminal, after: events.length - at - 1 };
    receipt = terminal.receipt; reference = terminal.reference;
  }
  if (reference) {
    const doc = i.receiptDocument;
    if (!str(doc) || hex(doc) !== reference.digest) return fail("integrity", "RECEIPT_MISSING");
    receipt = JSON.parse(doc);
    if (jcs(receipt) !== doc || hex(jcs(receipt.payload)) !== reference.receiptId) return fail("integrity", "RECEIPT_MISSING");
  }

  const bad = integrity(receipt);
  if (bad) return fail("integrity", bad);
  levels.integrity = "pass";
  const p = receipt.payload;

  const dirErr = directoryError(i.directory, p, alg, i.pinnedGovernanceKeys);
  const message = `x402-delivery-receipt/1\n${hex(jcs(p))}`;
  const checked = receipt.signatures.filter(s => path === "archival" || s.alg === alg);
  const keys = checked.map(s => i.directory?.keys?.find(k => k.kid === s.kid && k.alg === s.alg));
  if (!checked.every((s, n) => keys[n] && checkSig(s.alg, keys[n].publicKey, message, s.signature))) return fail("authentic", "SIGNATURE_INVALID");
  levels.authentic = "pass";

  if (dirErr) return fail("trusted", dirErr);
  if (i.directory.root !== p.keyDirectoryDigest) return fail("trusted", "KEY_DIRECTORY_DIGEST_MISMATCH");
  const T = p.issuedAt, SKEW = 300;
  if (T > i.now + SKEW) return fail("trusted", "ISSUED_IN_FUTURE");
  if (i.directory.publishedAt > T + SKEW) return fail("trusted", "DIRECTORY_NOT_IN_FORCE");
  const live = k => k.use === "x402-delivery-receipt" && k.notBefore !== null && k.notBefore <= T &&
    (k.status === "active" ? k.notAfter === null || T <= k.notAfter : ["retiring", "retired"].includes(k.status) && k.notAfter !== null && T <= k.notAfter);
  if (!keys.every(live)) return fail("trusted", "KEY_NOT_AUTHORIZED");
  if (new URL(p.resourceUrl).origin !== p.issuer) return fail("trusted", "ISSUER_NOT_AUTHORIZED");
  levels.trusted = "pass";

  const settled = settlementOk(p, i);
  if (settled === false) return fail("settlement", "SETTLEMENT_MISMATCH");
  levels.settlement = settled ? "pass" : "not-evaluated";
  if (!settled && !offline) return end({ level: "settlement", code: "NOT_EVALUATED" });

  const d = p.delivery;
  let delivered = null;
  if (stream) {
    const eq = x => x.frameCount === d.frameCount && x.digest === d.digest;
    delivered = d.mode === "stream" && eq(stream) && eq(stream.terminal) && stream.after === 0;
  } else if (str(i.responseBody)) delivered = d.mode === "body" && hex(i.responseBody) === d.sha256;
  if (delivered && p.responseStatus !== null && i.responseStatus !== undefined) delivered = p.responseStatus === i.responseStatus;
  if (delivered === false) return fail("delivery", "DELIVERY_MISMATCH");
  levels.delivery = delivered ? "pass" : "not-evaluated";
  return end(delivered || offline ? null : { level: "delivery", code: "DELIVERY_UNCONFIRMED" });
}

process.stdout.write(JSON.stringify(run(JSON.parse(readFileSync(0, "utf8")))));
