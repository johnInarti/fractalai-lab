// Stands in for node:crypto and Buffer in the browser, just for what kit/adapters/node-crypto.mjs uses.
import { sha256 } from "@noble/hashes/sha2.js";
import { ed25519 } from "@noble/curves/ed25519.js";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
export class Buffer extends Uint8Array {
  static from(x, enc) {
    if (typeof x !== "string") return new Buffer(x);
    if (enc === "hex") return new Buffer((x.match(/../g) ?? []).map(h => parseInt(h, 16)));
    if (enc === "base64") { try { return new Buffer([...atob(x)].map(c => c.charCodeAt(0))); } catch { return new Buffer(0); } }
    return new Buffer(new TextEncoder().encode(x));
  }
  static alloc(n) { return new Buffer(n); }
  static concat(l) { const o = new Buffer(l.reduce((n, b) => n + b.length, 0)); let i = 0; for (const b of l) { o.set(b, i); i += b.length; } return o; }
  writeBigUInt64BE(v) { new DataView(this.buffer, this.byteOffset).setBigUint64(0, v); }
  toString(enc) {
    if (enc === "hex") return [...this].map(b => b.toString(16).padStart(2, "0")).join("");
    if (enc === "base64") { let s = ""; for (const b of this) s += String.fromCharCode(b); return btoa(s); }
    return new TextDecoder().decode(this);
  }
}
export const createHash = () => { const h = sha256.create(); return { update(d) { h.update(typeof d === "string" ? new TextEncoder().encode(d) : new Uint8Array(d)); return this; }, digest: e => { const b = new Buffer(h.digest()); return e ? b.toString(e) : b; } }; };
// An SPKI key is a fixed prefix (12 bytes for Ed25519, 22 for ML-DSA-65) and the raw key.
export const createPublicKey = ({ key }) => {
  const raw = key.length === 44 ? key.slice(12) : key.length === 1974 ? key.slice(22) : null;
  if (!raw) throw new Error("bad key");
  return { alg: raw.length === 32 ? "ed25519" : "ml-dsa-65", raw: new Uint8Array(raw) };
};
export const verify = (_, m, k, s) => k.alg === "ed25519"
  ? ed25519.verify(new Uint8Array(s), new Uint8Array(m), k.raw, { zip215: false })
  : ml_dsa65.verify(new Uint8Array(s), new Uint8Array(m), k.raw);
