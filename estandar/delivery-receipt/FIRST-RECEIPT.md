# Issue your first receipt

[Español](PRIMER-RECIBO.md)

A delivery receipt says, signed by the seller: this payment was settled, and this is the digest of what I sent for it. The buyer can check it years later without calling you.

You need Node.js 24 or later. Nothing to install, no account, no real payment.

## 1. Issue one and check it

```
node first-receipt.mjs out
node adapters/node-crypto.mjs < out/run.json
```

The second command prints the verdict. Look for `"valid":true` and `"longTermEvidence":true`.

Now break it. Open `out/run.json`, change one character inside `responseBody` and check again: it fails at `delivery`.

## 2. Use a payment of yours

Save it as `payment.json` and run `node first-receipt.mjs my-shop payment.json`, with a new output folder:

```json
{
  "resourceUrl": "https://api.your-shop.com/data",
  "method": "GET",
  "contentType": "application/json",
  "body": "the exact response body you sent",
  "logIndex": null,
  "requirements": { "the": "payment requirements the buyer accepted" },
  "settle": { "the": "settlement response of your facilitator" }
}
```

## 3. Put it in your server

| When | What |
|---|---|
| Once | Serve `x402-receipt-keys.json` at `/.well-known/x402-receipt-keys`. |
| After each payment, when the body is complete | Build and sign the receipt. Without a successful settlement there is no receipt. |
| Before sending the response | Add `extensions["delivery-receipt"]` to `PAYMENT-RESPONSE`, as in `payment-response.json`. |
| From then on | Serve the receipt at its `receiptUrl`, with exactly the bytes of its file, and never change them. |

The script is short so that you can port it to your language. If you use the x402 TypeScript server, the [reference extension](https://github.com/johnInarti/x402/tree/feat/delivery-receipt-extension/typescript/packages/extensions/src/delivery-receipt) does all of this. It is a proposal and is not on npm yet.

## Before using it for real

- **Protect the keys.** The script leaves them in files that only your user can read. In production keep the governance pair offline, away from the server: it decides which keys are yours.
- **Never edit the published directory.** Changing a key means a new epoch, chained to the previous one (§7 of the [specification](https://github.com/x402-foundation/x402/pull/3783)). This script only creates the first.
- **Only text bodies here.** For binary content, hash the bytes you send.
- **Know what it proves.** It is the seller's signed word about what was sent. It does not say that the content was correct, and it is not an outside witness.

## Tell us

If you issue one for a payment on a public network, [open an issue](https://github.com/johnInarti/fractalai-lab/issues/new) with its link. We will check it on both paths and publish the result, good or bad, only if you agree.
