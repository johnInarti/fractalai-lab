#!/usr/bin/env python3
"""Independent verifier (Python) for draft-romo-scitt-agentic-commerce-receipts-00 test vectors.

Written against the draft's verification procedure (Section "Verification"), NOT by porting acr.mjs.
Different libraries from the generator:
  CBOR     cbor2            (generator: hand-written encoder)
  ML-DSA   dilithium-py     (generator: @noble/post-quantum)
  SLH-DSA  slh-dsa (slhdsa) (generator: @noble/post-quantum)
  Ed25519  cryptography     (generator: @noble/curves)
  SHA-256  hashlib          (generator: @noble/hashes)
Usage: python -I verify_acr.py vectors.json
"""
import hashlib, json, sys
from collections.abc import Mapping

import cbor2
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from cryptography.exceptions import InvalidSignature
from dilithium_py.ml_dsa import ML_DSA_65
import slhdsa

FS = "acr-fs"
TYP = "application/acr+cbor"


def _slh(par):
    def v(pk, msg, sig):
        return slhdsa.PublicKey.from_digest(pk, par).verify_pure(msg, sig, b"")
    return v


def _ed(pk, msg, sig):
    try:
        Ed25519PublicKey.from_public_bytes(pk).verify(sig, msg)
        return True
    except InvalidSignature:
        return False


VERIFY = {
    -49: lambda pk, m, s: ML_DSA_65.verify(pk, m, s, ctx=b""),
    -51: _slh(slhdsa.sha2_128s),
    -65601: _slh(slhdsa.sha2_128f),
    -19: _ed,
}


def canon(obj):
    # RFC 8949 4.2.1 core deterministic encoding. For the key sets used here (small ints and short
    # text strings) cbor2's canonical ordering coincides with bytewise lexicographic order.
    return cbor2.dumps(obj, canonical=True)


def sig_structure(protected, payload):
    return cbor2.dumps(["Signature1", protected, b"", payload])


def verify(bundle_bytes, policy):
    try:
        bundle = cbor2.loads(bundle_bytes)
    except Exception:
        return "malformed"
    if not isinstance(bundle, (list, tuple)) or not bundle:
        return "malformed"
    env = []
    for t in bundle:
        if not isinstance(t, cbor2.CBORTag) or t.tag != 18 or not isinstance(t.value, (list, tuple)) or len(t.value) != 4:
            return "malformed"
        phb, uh, payload, sig = t.value
        if not (isinstance(phb, bytes) and isinstance(uh, Mapping) and isinstance(payload, bytes) and isinstance(sig, bytes)):
            return "malformed"
        try:
            ph = cbor2.loads(phb)
        except Exception:
            return "malformed"
        if not isinstance(ph, Mapping):
            return "malformed"
        if canon(ph) != phb:
            return "non_deterministic_header"
        env.append((phb, ph, payload, sig))

    # foundation set
    fs0 = env[0][1].get(FS)
    if not (isinstance(fs0, (list, tuple)) and len(fs0) == 2 and isinstance(fs0[0], (list, tuple))):
        return "malformed"
    suite = fs0[0]
    for _, ph, _, _ in env:
        fs = ph.get(FS)
        if not (isinstance(fs, (list, tuple)) and len(fs) == 2 and fs[0] == suite):
            return "suite_inconsistent"
    if len(env) != len(suite):
        return "suite_length_mismatch"
    for i, (_, ph, _, _) in enumerate(env):
        if ph[FS][1] != i or ph.get(1) != suite[i]:
            return "suite_order_mismatch"
    for _, ph, payload, _ in env:
        if payload != env[0][2]:
            return "payload_mismatch"
        if ph.get(15) != env[0][1].get(15) or ph.get(3) != TYP:
            return "header_mismatch"
    if suite not in policy["acceptable_suites"]:
        return "suite_not_acceptable"
    for phb, ph, payload, sig in env:
        alg, kid = ph.get(1), ph.get(4)
        key = next((k for k in policy["trusted_keys"] if k["alg"] == alg and isinstance(kid, bytes) and k["kid_hex"] == kid.hex()), None)
        if key is None:
            return "unknown_key"
        pk = bytes.fromhex(key["pk_hex"])
        if hashlib.sha256(pk).digest() != kid:
            return "unknown_key"
        if alg not in VERIFY:
            return "unsupported_alg"
        try:
            ok = VERIFY[alg](pk, sig_structure(phb, payload), sig)
        except Exception:
            ok = False
        if not ok:
            return "signature_invalid"

    try:
        c = cbor2.loads(env[0][2])
    except Exception:
        return "malformed_claims"
    if not isinstance(c, Mapping) or c.get("v") != 1:
        return "malformed_claims"
    if canon(c) != env[0][2]:
        return "non_deterministic_claims"
    cwt = env[0][1].get(15)
    if not isinstance(cwt, Mapping) or cwt.get(1) != c.get("iss") or cwt.get(2) != (c.get("sub") or {}).get("id"):
        return "issuer_mismatch"
    seq = c["seq"]
    fkey = "%s|%s" % (c["iss"], seq["stream"].hex())
    if fkey in policy.get("floors", {}) and not seq["n"] > policy["floors"][fkey]:
        return "stale_sequence"
    prevs = policy.get("previous_payload_hex", {})
    if fkey in prevs:
        prev = seq.get("prev")
        if not prev or prev[0] != -16 or prev[1] != hashlib.sha256(bytes.fromhex(prevs[fkey])).digest():
            return "chain_mismatch"
    return "ok"


def main(path):
    data = json.load(open(path))
    fails = 0
    for v in data["vectors"]:
        reason = verify(bytes.fromhex(v["bundle_hex"]), v["policy"])
        valid = reason == "ok"
        exp = v["expected"]
        match = valid == exp["valid"] and reason == exp["reason"]
        fails += not match
        print("%-4s %-8s %-24s %s" % (v["id"], "VALID" if valid else "INVALID", reason, "PASS" if match else "FAIL (expected %s)" % exp))
    print("%d/%d vectors match the expected verdict" % (len(data["vectors"]) - fails, len(data["vectors"])))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "vectors.json"))
