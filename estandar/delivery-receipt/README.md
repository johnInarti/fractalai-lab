# Delivery-receipt conformance kit

[Español](README.es.md)

Want to issue receipts instead of verifying them? Start with [your first receipt](FIRST-RECEIPT.md). To see one checked in your browser, open [the demo](https://johninarti.github.io/fractalai-lab/en.html).

Checks whether a verifier of the x402 `delivery-receipt` extension reaches the verdicts the specification expects. It works with a verifier in any language, and it does not need our library.

```
node conformance.mjs vectors/*.json -- <your command>
```

To see it pass with the verifier included here (Node.js with OpenSSL 3.5 or later, no dependencies):

```
node conformance.mjs vectors/*.json -- node adapters/node-crypto.mjs
```

The exit code is 0 only if every run conforms. `--json` prints the results as JSON.

Node 20 is built with an older OpenSSL that has no ML-DSA-65: the runner works there, the included verifier does not, and it says so.

## What is in it

| File | What it is |
|---|---|
| `vectors/delivery-receipt.vectors.json` | The 25 runs published in x402-foundation/x402#4298, unchanged. Seven of its negative fixtures are by @Tetsurohhori. |
| `vectors/delivery-receipt.v2.vectors.json` | 36 runs for payload version 2 (`destination`). **This is a proposal**: the version is not part of any merged specification. |
| `vectors/delivery-receipt.v2.frijolito.vectors.json` | 24 more runs for version 2, written by Frijolito (@slyaidevelop) and copied unchanged from [their repository](https://github.com/slyaidevelop/frijolito-skills/tree/main/x402/version-2-vectors) at `adba971`. Their license is in `vectors/LICENSE-frijolito.txt`. The file adds to the first one, and the runner joins them. |
| `conformance.mjs` | The runner. |
| `adapters/node-crypto.mjs` | A verifier on `node:crypto` only. It covers one directory epoch per run and does not chain epochs. |
| `first-receipt.mjs` | Issues a version 1 receipt, with no dependencies. |
| `generate-v2-vectors.mjs` | Rebuilds the version 2 vectors, byte for byte. Needs `@noble/curves` and `@noble/post-quantum`. |

## Connecting your verifier

The runner starts your command once per run, writes one JSON object to its stdin and reads one from its stdout.

In: `{ "id", "path", "offline", "inputs" }`. `path` is `session` or `archival`. `inputs` has the roles described in Appendix A.7 of the specification, already resolved.

Out:

```json
{
  "path": "archival",
  "valid": false,
  "longTermEvidence": true,
  "levels": { "integrity": "pass", "authentic": "pass", "trusted": "pass", "settlement": "fail" },
  "reason": { "level": "settlement", "code": "ANY_TEXT" }
}
```

`reason` is `null` when `valid` is true. Levels after the first one that did not pass can be left out. Only three codes are compared: `KEY_DIRECTORY_DIGEST_MISMATCH`, `DELIVERY_UNCONFIRMED` and, for version 2, `PAYLOAD_VERSION`.

If you only implement version 1, run `vectors/delivery-receipt.vectors.json` alone.

## What a pass does not mean

- It is not an audit or a certification. It says that a verifier agrees with these runs.
- The vectors use one directory epoch. Chaining, key revocation and rollback are not covered.
- Transactions and addresses are placeholders. Nothing here reads a chain.
