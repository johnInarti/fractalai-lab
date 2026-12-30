// Builds vectors/delivery-receipt.v2.vectors.json from the published test seeds. It does not use any
// receipt library: only @noble primitives and the JCS below. Expected verdicts are written by hand
// from the spec text. Both signatures are deterministic, so the output is reproducible.
//   node generate-v2-vectors.mjs <v1 vectors.json> <output.json>
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { ed25519 } from "@noble/curves/ed25519";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

const [src, dst] = process.argv.slice(2);
const v1 = JSON.parse(readFileSync(src, "utf8")).endToEnd;
const jcs = v => v === null || typeof v !== "object" ? JSON.stringify(v)
  : Array.isArray(v) ? `[${v.map(jcs).join(",")}]`
  : `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${jcs(v[k])}`).join(",")}}`;
const sha = s => createHash("sha256").update(s, "utf8").digest("hex");
const seed = alg => Uint8Array.from(Buffer.from(v1.seeds.receiptKeys[alg], "hex"));
const pq = ml_dsa65.keygen(seed("ml-dsa-65"));
const kid = alg => v1.receipt.signatures.find(s => s.alg === alg).kid;
const b64 = b => Buffer.from(b).toString("base64");
const sign = payload => {
  const m = new TextEncoder().encode(`x402-delivery-receipt/1\n${sha(jcs(payload))}`);
  return { payload, signatures: [
    { alg: "ed25519", kid: kid("ed25519"), signature: b64(ed25519.sign(m, seed("ed25519"))) },
    { alg: "ml-dsa-65", kid: kid("ml-dsa-65"), signature: b64(ml_dsa65.sign(m, pq.secretKey, { extraEntropy: false })) },
  ] };
};
// Self-check: the same code must reproduce the published version 1 signatures.
if (jcs(sign(v1.receipt.payload)) !== jcs(v1.receipt)) throw new Error("does not reproduce the published v1 receipt");

const DELIVERY_TX = `0x${"d2".repeat(32)}`;
const terms = {
  network: "eip155:8453", asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  amount: "1000000", recipient: "0x209693Bc6afc0C5328bA36FaF03C514EF312287C",
};
const requirements = {
  scheme: "exact", network: "eip155:42161", asset: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
  payTo: `0x${"de".repeat(20)}`, amount: "1005000", maxTimeoutSeconds: 600,
  extra: { assetTransferMethod: "transaction-proof", bindingMode: "instrument", assetDeliveryMethod: "near-intents",
    paymentFlow: "upfront", destination: terms },
};
const settle = {
  success: true, transaction: `0x${"d1".repeat(32)}`, network: "eip155:42161", payer: v1.settle.payer, amount: "1005000",
  extra: { destinationNetwork: terms.network, destinationTxHash: DELIVERY_TX, destinationAmount: terms.amount },
};
const settleNoTx = { ...settle, extra: { destinationNetwork: terms.network, destinationAmount: terms.amount } };

const deposit = { ...v1.receipt.payload, network: settle.network, asset: requirements.asset, payTo: requirements.payTo,
  amount: settle.amount, transaction: settle.transaction, logIndex: 4 };
const dest = { ...terms, transaction: DELIVERY_TX, logIndex: 7 };
const v2 = (over = {}, base = deposit) => ({ ...base, version: 2, destination: dest, ...over });
const { destination: _d, ...noDestination } = v2();

const good = sign(v2());
const tampered = structuredClone(good);
tampered.payload.destination.recipient = `0x${"ba".repeat(20)}`;

const broken = structuredClone(good);
const edSig = Buffer.from(broken.signatures[0].signature, "base64");
edSig[10] ^= 1;
broken.signatures[0].signature = b64(edSig);

const S = { settle, requirements }, N = { settle: settleNoTx, requirements }, O = { settle: v1.settle, requirements: v1.requirements };
const fail = (level, code) => ({ level, code });
// name: [description, receipt, what the client observed, expected first failure]
const cases = {
  delivered: ["A payment delivered on a second network; both transfers signed.", good, S, null],
  deliveryTxUnknown: ["The settlement reported no delivery transaction: transaction and logIndex are null.",
    sign(v2({ destination: { ...dest, transaction: null, logIndex: null } })), N, null],
  noSecondTransfer: ["An ordinary payment in version 2: destination is present and null.",
    sign(v2({ destination: null }, v1.receipt.payload)), O, null],
  version1Deposit: ["A version 1 receipt for the same kind of payment: valid, and it only describes the deposit.",
    sign(deposit), S, null],
  recipientChangedResigned: ["The issuer signed another recipient than the accepted terms.",
    sign(v2({ destination: { ...dest, recipient: `0x${"ba".repeat(20)}` } })), S, fail("settlement", "SETTLEMENT_MISMATCH")],
  networkChangedResigned: ["The issuer signed another network than the accepted terms.",
    sign(v2({ destination: { ...dest, network: "eip155:10" } })), S, fail("settlement", "SETTLEMENT_MISMATCH")],
  assetChangedResigned: ["The issuer signed another asset than the accepted terms.",
    sign(v2({ destination: { ...dest, asset: `0x${"aa".repeat(20)}` } })), S, fail("settlement", "SETTLEMENT_MISMATCH")],
  amountChangedResigned: ["The issuer signed a smaller delivered amount than the accepted terms.",
    sign(v2({ destination: { ...dest, amount: "999999" } })), S, fail("settlement", "SETTLEMENT_MISMATCH")],
  deliveryTxChangedResigned: ["The issuer signed another delivery transaction than the settlement reported.",
    sign(v2({ destination: { ...dest, transaction: `0x${"d3".repeat(32)}` } })), S, fail("settlement", "SETTLEMENT_MISMATCH")],
  secondTransferHidden: ["destination is null although the accepted terms have a second transfer.",
    sign(v2({ destination: null })), S, fail("settlement", "SETTLEMENT_MISMATCH")],
  secondTransferInvented: ["destination is set although the accepted terms have no second transfer.",
    sign(v2({}, v1.receipt.payload)), O, fail("settlement", "SETTLEMENT_MISMATCH")],
  recipientChangedUnsigned: ["The recipient was changed after signing.", tampered, S, fail("authentic", "SIGNATURE_INVALID")],
  ed25519Broken: ["The ml-dsa-65 signature is good and the ed25519 one is not: both paths reject it (section 6.1, no split verdict).",
    broken, S, fail("authentic", "SIGNATURE_INVALID")],
  destinationAbsent: ["Version 2 without destination: every member is always present.", sign(noDestination), S, fail("integrity", "PAYLOAD_FIELDS")],
  version1WithDestination: ["Version 1 does not have this member.", sign({ ...deposit, destination: dest }), S, fail("integrity", "PAYLOAD_FIELDS")],
  logIndexWithoutTransaction: ["A log index needs the transaction it belongs to.",
    sign(v2({ destination: { ...dest, transaction: null } })), N, fail("integrity", "PAYLOAD_FIELD_destination")],
  destinationExtraMember: ["destination has exactly six members.",
    sign(v2({ destination: { ...dest, bridge: "x" } })), S, fail("integrity", "PAYLOAD_FIELD_destination")],
  unknownVersion: ["A later version with a member this text does not define: the version is what is reported.",
    sign({ ...v2(), version: 3, later: null }), S, fail("integrity", "PAYLOAD_VERSION")],
};

const LEVELS = ["integrity", "authentic", "trusted", "settlement", "delivery"];
const fixtures = {}, expectedVerdicts = [];
for (const [name, [description, receipt, seen, reason]] of Object.entries(cases)) {
  const observed = seen === O ? "ordinary" : seen === N ? "crossNetworkNoTx" : "crossNetwork";
  fixtures[name] = { description, receipt };
  for (const path of ["session", "archival"]) {
    const upTo = reason ? LEVELS.indexOf(reason.level) : LEVELS.length;
    const levels = Object.fromEntries(LEVELS.slice(0, upTo).map(l => [l, "pass"]));
    if (reason) levels[reason.level] = "fail";
    const ref = p => ({ $ref: p });
    expectedVerdicts.push({
      id: `v2/${name}/${path}`, vector: `/fixtures/${name}`, path, offline: false,
      inputs: { receipt: ref(`/fixtures/${name}/receipt`), directory: ref("/base/directory"), pinnedGovernanceKeys: ref("/base/governanceKeys"),
        now: ref("/base/now"), settle: ref(`/observed/${observed}/settle`), requirements: ref(`/observed/${observed}/requirements`),
        resourceUrl: ref("/base/resourceUrl"), method: "GET", responseBody: ref("/base/body") },
      levels, valid: !reason, longTermEvidence: path === "archival" && upTo > LEVELS.indexOf("trusted"), reason,
    });
  }
}
const { directory, governanceKeys, now, resourceUrl, body, seeds } = v1;
writeFileSync(dst, `${JSON.stringify({
  spec: "specs/extensions/delivery-receipt.md, payload version 2 (proposal)",
  description: "Payload version 2: `destination`, the second transfer of a payment delivered to the merchant on another network. Same format and comparison rule as Appendix A.7. Transactions and addresses are placeholders, not real transfers.",
  proposal: "@slyaidevelop, x402-foundation/x402#3758, 2026-12-22",
  definedCodes: ["PAYLOAD_VERSION"],
  base: { directory, governanceKeys, now, resourceUrl, body, seeds },
  observed: { crossNetwork: S, crossNetworkNoTx: N, ordinary: O },
  fixtures, expectedVerdicts,
}, null, 2)}\n`);
console.log(`${Object.keys(fixtures).length} fixtures, ${expectedVerdicts.length} runs`);
