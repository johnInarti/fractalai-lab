#!/usr/bin/env python3
"""Independent verifier (Python) for draft-romo-scitt-agentic-commerce-receipts-01 test vectors.

Written against the draft's verification procedure (Section "Verification"), NOT by porting acr.mjs.
Different code and libraries from the generator:
  CBOR     hand-written strict decoder below (generator: hand-written encoder in JS)
  ML-DSA   dilithium-py     (generator: @noble/post-quantum)
  SLH-DSA  slh-dsa (slhdsa) (generator: @noble/post-quantum)
  Ed25519  cryptography / OpenSSL, cofactorless, plus RFC 8032 point checks below (generator: @noble/curves)
  Hashes   hashlib          (generator: @noble/hashes)
Usage: python -I verify_acr.py vectors.json
"""
import hashlib, json, math, sys

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from cryptography.exceptions import InvalidSignature
from dilithium_py.ml_dsa import ML_DSA_65, ML_DSA_87
import slhdsa

FS = "acr-fs"
TYP = "application/acr+cbor"
TYP_RENEWAL = "application/acr-renewal+cbor"
MAX_DEPTH = 16
INF = math.inf

# Section 7.3 of the draft (precedence table): which reason codes mean "the receipt is bad" and which mean
# "the Verifier could not tell". Written from the draft's table, not imported from acr.mjs.
INVALID = {
    "malformed", "non_deterministic_header", "suite_inconsistent", "suite_length_mismatch",
    "suite_order_mismatch", "payload_mismatch", "header_mismatch", "suite_not_acceptable",
    "signature_invalid", "malformed_claims", "non_deterministic_claims", "issuer_mismatch",
    "key_out_of_validity", "stale_sequence", "chain_mismatch", "key_not_authorized_for_issuer",
    "digest_alg_not_acceptable", "sequence_equivocation",
}
INDETERMINATE = {"unknown_key", "unsupported_alg", "digest_alg_unsupported", "protection_lapsed"}
# AER-1 / AMEP rows of the table (steps 10e-10g, 12, 13)
INVALID |= {"superseded_authority", "settlement_reused", "aer1_replayed", "artifact_mismatch", "artifact_malformed",
            "artifact_inconsistent", "authority_revoked"}
INDETERMINATE |= {"authority_status_missing", "time_not_established"}


def result(verdict, ordering="not_evaluated", protection="not_evaluated", artifacts="not_evaluated", authority="not_evaluated"):
    cls = "valid" if verdict == "valid" else ("indeterminate" if verdict in INDETERMINATE else "invalid")
    assert verdict == "valid" or verdict in INVALID | INDETERMINATE
    return {"verdict": verdict, "class": cls, "ordering": ordering, "protection": protection,
            "artifacts": artifacts, "authority": authority}


# ------------------------------------------------------------------ strict CBOR (draft section "Strict Decoding")
class CborError(Exception):
    def __init__(self, kind):
        super().__init__(kind)
        self.kind = kind  # "wf" (not well-formed / outside profile) or "nd" (not deterministic)


class Tag:
    def __init__(self, tag, value):
        self.tag, self.value = tag, value


def dec(buf, allow_tag18=False, nd_out=None):
    """nd_out: a dict; when given, record the first determinism failure and keep decoding."""
    pos = 0

    def fail_nd():
        if nd_out is not None:
            nd_out["nd"] = True
        else:
            raise CborError("nd")

    def need(k):
        if k > len(buf) - pos:
            raise CborError("wf")

    def rd(depth):
        nonlocal pos
        if depth > MAX_DEPTH:
            raise CborError("wf")
        need(1)
        ib = buf[pos]; pos += 1
        major, ai = ib >> 5, ib & 31
        if major == 7:
            if ib == 0xF4: return False
            if ib == 0xF5: return True
            if ib == 0xF6: return None
            raise CborError("wf")
        if ai >= 28:
            raise CborError("wf")
        if ai < 24:
            v = ai
        else:
            ln = {24: 1, 25: 2, 26: 4, 27: 8}[ai]
            need(ln)
            v = int.from_bytes(buf[pos:pos + ln], "big"); pos += ln
            if v < {24: 24, 25: 0x100, 26: 0x10000, 27: 0x100000000}[ai]:
                fail_nd()
        if major == 0:
            return v
        if major == 1:
            return -1 - v
        if major == 2:
            need(v); b = bytes(buf[pos:pos + v]); pos += v
            return b
        if major == 3:
            need(v); b = bytes(buf[pos:pos + v]); pos += v
            try:
                return b.decode("utf-8", errors="strict")  # keeps a leading U+FEFF
            except UnicodeDecodeError:
                raise CborError("wf")
        if major in (2, 3, 4) and v > len(buf) - pos:
            raise CborError("wf")
        if major == 4:
            return [rd(depth + 1) for _ in range(v)]
        if major == 5:
            if v > (len(buf) - pos) / 2:
                raise CborError("wf")
            m, prev_key = {}, None
            for _ in range(v):
                ks = pos
                k = rd(depth + 1)
                kb = bytes(buf[ks:pos])
                if type(k) not in (int, str):
                    raise CborError("wf")
                if prev_key is not None and kb <= prev_key:  # bytewise order: equal = duplicate
                    fail_nd()
                prev_key = kb
                m[k] = rd(depth + 1)
            return m
        if major == 6:
            if not (allow_tag18 and depth == 2 and v == 18):
                raise CborError("wf")
            return Tag(v, rd(depth + 1))
        raise CborError("wf")

    val = rd(1)
    if pos != len(buf):
        raise CborError("wf")
    return val


def dec_kind(b, allow_tag18=False, nd_out=None):
    try:
        return dec(b, allow_tag18, nd_out), None
    except CborError as e:
        return None, e.kind
    except Exception:
        return None, "wf"


def _head(major, n):
    if n < 24: return bytes([(major << 5) | n])
    for ai, ln in ((24, 1), (25, 2), (26, 4), (27, 8)):
        if n < 256 ** ln:
            return bytes([(major << 5) | ai]) + n.to_bytes(ln, "big")


def enc_sig_structure(protected, payload):
    # ["Signature1", protected, h'', payload]
    t = b"Signature1"
    return (_head(4, 4) + _head(3, len(t)) + t + _head(2, len(protected)) + protected
            + _head(2, 0) + _head(2, len(payload)) + payload)


def enc_det(x):
    """Deterministic encoding of decoded values (used to compare suites and CWT maps)."""
    if x is False: return b"\xf4"
    if x is True: return b"\xf5"
    if x is None: return b"\xf6"
    if type(x) is int: return _head(0, x) if x >= 0 else _head(1, -1 - x)
    if type(x) is bytes: return _head(2, len(x)) + x
    if type(x) is str: b = x.encode("utf-8"); return _head(3, len(b)) + b
    if type(x) is list: return _head(4, len(x)) + b"".join(enc_det(i) for i in x)
    if type(x) is dict:
        items = sorted((enc_det(k), enc_det(v)) for k, v in x.items())
        return _head(5, len(items)) + b"".join(k + v for k, v in items)
    raise ValueError("unsupported")


# ------------------------------------------------------------------ Ed25519 point checks (RFC 8032 5.1.3)
_P = 2**255 - 19
_L = 2**252 + 27742317777372353535851937790883648493
_D = (-121665 * pow(121666, _P - 2, _P)) % _P
_I = pow(2, (_P - 1) // 4, _P)


def _ed_decode(b):
    if len(b) != 32: return None
    y = int.from_bytes(b, "little"); sign = y >> 255; y &= (1 << 255) - 1
    if y >= _P: return None
    x2 = (y * y - 1) * pow(_D * y * y + 1, _P - 2, _P) % _P
    if x2 == 0:
        if sign: return None
        return (0, y, 1, 0)
    x = pow(x2, (_P + 3) // 8, _P)
    if (x * x - x2) % _P != 0: x = x * _I % _P
    if (x * x - x2) % _P != 0: return None
    if x & 1 != sign: x = _P - x
    return (x, y, 1, x * y % _P)


def _ed_add(p, q):
    x1, y1, z1, t1 = p; x2, y2, z2, t2 = q
    a = (y1 - x1) * (y2 - x2) % _P; b = (y1 + x1) * (y2 + x2) % _P
    c = 2 * t1 * t2 * _D % _P; d = 2 * z1 * z2 % _P
    e, f, g, h = b - a, d - c, d + c, b + a
    return (e * f % _P, g * h % _P, f * g % _P, e * h % _P)


def _ed_mul(k, p):
    q = (0, 1, 1, 0)
    while k:
        if k & 1: q = _ed_add(q, p)
        p = _ed_add(p, p); k >>= 1
    return q


def _ed_is_identity(p):
    x, y, z, _ = p
    return x % _P == 0 and (y - z) % _P == 0


def _ed_prime_order(b, allow_identity):
    pt = _ed_decode(b)
    if pt is None: return False
    if _ed_is_identity(pt): return allow_identity
    return _ed_is_identity(_ed_mul(_L, pt))


def _ed_verify(pk, msg, sig):
    if len(sig) != 64 or not _ed_prime_order(sig[:32], allow_identity=True):
        return False
    try:
        Ed25519PublicKey.from_public_bytes(pk).verify(sig, msg)  # OpenSSL: cofactorless, s < L
        return True
    except InvalidSignature:
        return False


def _slh(par):
    def v(pk, msg, sig):
        return slhdsa.PublicKey.from_digest(pk, par).verify_pure(msg, sig, b"")
    return v


VERIFY = {
    -49: lambda pk, m, s: ML_DSA_65.verify(pk, m, s, ctx=b""),
    -50: lambda pk, m, s: ML_DSA_87.verify(pk, m, s, ctx=b""),
    -61: _slh(slhdsa.sha2_128s),        # requested in draft-ietf-cose-sphincs-plus-12
    -65601: _slh(slhdsa.sha2_128f),     # private use
    -65602: _slh(slhdsa.sha2_256s),     # private use
    -19: _ed_verify,
}


def key_usable(alg, pk):
    return _ed_prime_order(pk, allow_identity=False) if alg == -19 else True


# ------------------------------------------------------------------ digest algorithms (Section 4.2, table D)
# COSE hash algorithm -> (output octets, function, forbidden "MUST NOT")
TABLE_D = {
    -16: (32, lambda b: hashlib.sha256(b).digest(), False),
    -43: (48, lambda b: hashlib.sha384(b).digest(), False),
    -44: (64, lambda b: hashlib.sha512(b).digest(), False),
    -17: (32, lambda b: hashlib.new("sha512_256", b).digest(), False),
    -18: (32, lambda b: hashlib.shake_128(b).digest(32), False),
    -45: (64, lambda b: hashlib.shake_256(b).digest(64), False),
    -14: (20, lambda b: hashlib.sha1(b).digest(), True),
    -15: (8, lambda b: hashlib.sha256(b).digest()[:8], True),
}
DEFAULT_DIGEST_ALGS = (-16, -43, -44)
# Post-quantum signature algorithms (Section 6.1): index 0 of an acceptable suite must be one of these.
PQ_ALGS = {-48, -49, -50, -61, -65601, -65602}


def d_alg(a):
    return TABLE_D.get(a) if type(a) is int else None


# ------------------------------------------------------------------ claim-set schema
def is_int(x): return type(x) is int
def is_uint(x): return type(x) is int and x >= 0
def is_tstr(x): return type(x) is str
def is_bstr(x): return type(x) is bytes
def is_map(x): return type(x) is dict
def is_num(x): return type(x) in (int, float)
def keys_ok(m, req, opt=()):
    return all(k in req or k in opt for k in m) and all(k in m for k in req)
def is_digest(d):
    if not (type(d) is list and len(d) == 2 and type(d[0]) is int and is_bstr(d[1]) and len(d[1]) > 0):
        return False
    t = d_alg(d[0])
    return t is None or len(d[1]) == t[0]
def non_empty(a, f): return type(a) is list and len(a) > 0 and all(f(i) for i in a)
STATUS = ("success", "failure", "denied", "pending", "reversed", "unknown")
AER1_KEY = "https://datatracker.ietf.org/doc/draft-zambo-aer1/"


def same_digest(a, b):
    return a[0] == b[0] and a[1] == b[1]


def dkey(d):
    return "%d:%s" % (d[0], d[1].hex())


def claims_shape(c):
    """Step 8c: the acr-claims CDDL with closed maps and the rules of "act", "pay" and the AER-1 binding.
    Returns (every value in a "digest" position, the AER-1 binding or None), or None."""
    ds = []

    def D(x):
        if not is_digest(x):
            return False
        ds.append(x)
        return True

    if not is_map(c) or not keys_ok(c, ("v", "iss", "sub", "iat", "seq", "act", "out"), ("auth", "in", "model", "pay", "ext")):
        return None
    if not (is_int(c["v"]) and c["v"] == 1) or not is_tstr(c["iss"]) or not is_uint(c["iat"]):
        return None
    sub = c["sub"]
    if not is_map(sub) or not keys_ok(sub, ("id",), ("card", "inst")) or not is_tstr(sub["id"]):
        return None
    if ("card" in sub and not D(sub["card"])) or ("inst" in sub and not is_tstr(sub["inst"])):
        return None
    seq = c["seq"]
    if not is_map(seq) or not keys_ok(seq, ("stream", "n"), ("prev",)) or not is_bstr(seq["stream"]) or len(seq["stream"]) != 16:
        return None
    if not is_int(seq["n"]) or seq["n"] < 1 or (seq["n"] > 1) != ("prev" in seq):
        return None
    if "prev" in seq and not D(seq["prev"]):
        return None
    act = c["act"]
    if not is_map(act) or not keys_ok(act, ("type",), ("target", "params", "supersedes")) or not is_tstr(act["type"]):
        return None
    if ("target" in act and not is_tstr(act["target"])) or ("params" in act and not D(act["params"])):
        return None
    change = act["type"] == "authority-change"          # "supersedes" iff authority change; it has params, no pay
    if change != ("supersedes" in act):
        return None
    if change and not (non_empty(act["supersedes"], D) and "params" in act and "pay" not in c):
        return None

    def authz(a):
        if not (is_map(a) and keys_ok(a, ("type", "ref"), ("st",)) and is_tstr(a["type"]) and D(a["ref"])):
            return False
        st = a.get("st")
        return st is None and "st" not in a or (is_map(st) and keys_ok(st, ("ref", "asof")) and D(st["ref"]) and is_uint(st["asof"]))
    if "auth" in c and not non_empty(c["auth"], authz):
        return None
    if "in" in c and not non_empty(c["in"], D):
        return None
    if "model" in c:
        m = c["model"]
        if not is_map(m) or not keys_ok(m, ("id",), ("ver", "root")) or not is_tstr(m["id"]):
            return None
        if ("ver" in m and not is_tstr(m["ver"])) or ("root" in m and not D(m["root"])):
            return None
    if "pay" in c:
        pay = c["pay"]
        if not non_empty(pay, lambda x: is_map(x) and keys_ok(x, ("proto", "role", "evidence"), ("network", "ref", "settles"))
                         and is_tstr(x["proto"]) and x["role"] in ("authorization", "settlement") and is_tstr(x["role"])
                         and D(x["evidence"])
                         and ("network" not in x or is_tstr(x["network"])) and ("ref" not in x or is_tstr(x["ref"]))):
            return None
        seen = set()
        for p in pay:
            if p["role"] == "authorization":
                if "settles" in p:
                    return None
                continue
            k = p.get("settles")
            if not (is_uint(k) and k < len(pay) and pay[k]["role"] == "authorization" and pay[k]["proto"] == p["proto"] and "ref" in p):
                return None
            key = (p["proto"], p.get("network", ""), p["ref"])
            if key in seen:
                return None
            seen.add(key)
    out = c["out"]
    if not is_map(out) or not keys_ok(out, ("status",), ("result", "receipts")) or not (is_tstr(out["status"]) and out["status"] in STATUS):
        return None
    if ("result" in out and not D(out["result"])) or ("receipts" in out and not non_empty(out["receipts"], D)):
        return None
    binding = None
    if "ext" in c:
        e = c["ext"]
        if not is_map(e) or not e or not all(is_tstr(k) for k in e):
            return None
        if AER1_KEY in e:                                # Section "AER-1 Receipts under ACR"
            b = e[AER1_KEY]
            if not (is_map(b) and keys_ok(b, ("receipt", "id", "schema", "created_at", "provenance"), ("input",)) and D(b["receipt"])):
                return None
            if not all(is_tstr(b[k]) and b[k] for k in ("id", "schema", "created_at", "provenance")):
                return None
            if "input" in b and not D(b["input"]):
                return None
            if "result" not in out or "receipts" not in out or not any(same_digest(d, b["receipt"]) for d in out["receipts"]):
                return None
            if "input" in b:
                if not ("params" in act and same_digest(act["params"], b["input"])):
                    return None
            elif "params" in act:
                return None
            if change:
                return None
            binding = b
    return ds, binding


def claims_digests(c):
    r = claims_shape(c)
    return None if r is None else r[0]


# ------------------------------------------------------------------ referenced artifacts (step 12), authority (step 13)
SAFE = 2 ** 53 - 1
JSON_MAX_DEPTH = 64          # arrays and objects nested at most 64 deep


class Num:
    """A JSON number that is not an integer in [-(2^53-1), 2^53-1]; compared by its text, never by value."""
    def __init__(self, t):
        self.t = t

    def __eq__(self, o):
        return isinstance(o, Num) and o.t == self.t

    def __hash__(self):
        return hash(self.t)


class _Dup(Exception):
    pass


def _members(pairs):
    o = {}
    for k, v in pairs:
        if k in o:
            raise _Dup(k)
        o[k] = v
    return o


def _int(t):
    if len(t.lstrip("-")) > 16:          # more than 16 digits is never a safe integer (no leading zeros in JSON)
        return Num(t)
    v = int(t)
    return v if -SAFE <= v <= SAFE else Num(t)


def _no_surrogates(v):
    if type(v) is str:
        return not any(0xD800 <= ord(ch) <= 0xDFFF for ch in v)
    if type(v) is dict:
        return all(_no_surrogates(k) and _no_surrogates(x) for k, x in v.items())
    if type(v) is list:
        return all(_no_surrogates(x) for x in v)
    return True


def _depth_ok(text):
    """Containers open at once, counted outside strings."""
    d, ins, esc = 0, False, False
    for ch in text:
        if ins:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                ins = False
        elif ch == '"':
            ins = True
        elif ch in "[{":
            d += 1
            if d > JSON_MAX_DEPTH:
                return False
        elif ch in "]}":
            d -= 1
    return True


def parse_ijson(b):
    """Strict I-JSON (RFC 7493) -> the parsed value, or None."""
    if b[:3] == b"\xef\xbb\xbf":
        return None
    try:
        text = b.decode("utf-8", errors="strict")
    except UnicodeDecodeError:
        return None
    if not _depth_ok(text):
        return None

    def const(_):
        raise ValueError("constant")
    try:
        v = json.loads(text, object_pairs_hook=_members, parse_int=_int, parse_float=Num, parse_constant=const)
    except Exception:
        return None
    return v if _no_surrogates(v) else None


MISSING = object()


def jget(o, *path):
    for k in path:
        if type(o) is not dict or k not in o:
            return MISSING
        o = o[k]
    return o


def jeq(a, b):
    if type(a) is dict and type(b) is dict:
        return a.keys() == b.keys() and all(jeq(a[k], b[k]) for k in a)
    if type(a) is list and type(b) is list:
        return len(a) == len(b) and all(jeq(x, y) for x, y in zip(a, b))
    if type(a) is not type(b):
        return False
    return a == b


def is_time(x):
    return type(x) is int and 0 <= x <= SAFE


def json_uint(x):
    """A configuration or Presentation number (parsed by the json module): its integral value in [0, 2^53-1], or None.
    1.0 and -0.0 are integral values; bool is not a number."""
    if type(x) is float and x.is_integer():
        x = int(x)
    return x if is_time(x) else None


def artifact_positions(c, b):
    """Digest positions in the order of step 12, with the type of each JSON-typed artifact."""
    act, out, pay = c["act"], c["out"], c.get("pay", [])
    x402auth = any(p["proto"] == "x402/2" and p["role"] == "authorization" for p in pay)
    P = []
    if "params" in act:
        P.append(("act.params", act["params"], "x402-payment-requirements" if x402auth else None))
    for i, a in enumerate(c.get("auth", [])):
        amep = a["type"] == "amep-mandate"
        P.append(("auth/%d" % i, a["ref"], "amep-mandate" if amep else None))
        if "st" in a:
            P.append(("auth/%d/st" % i, a["st"]["ref"], "amep-status" if amep else None))
    for i, d in enumerate(c.get("in", [])):
        P.append(("in/%d" % i, d, None))
    for i, p in enumerate(pay):
        t = None
        if p["proto"] == "x402/2":
            t = "x402-payment-payload" if p["role"] == "authorization" else "x402-settlement-response"
        P.append(("pay/%d" % i, p["evidence"], t))
    if "result" in out:
        P.append(("out.result", out["result"], None))
    for i, d in enumerate(out.get("receipts", [])):
        P.append(("out.receipts/%d" % i, d, None))
    if b is not None:
        P.append(("aer1", b["receipt"], "aer1-receipt"))
    return P


def step12(c, b, pres):
    """Returns (code or None, parsed typed artifacts, artifacts status)."""
    arts = pres.get("artifacts") or {}
    used = [p for p in artifact_positions(c, b) if type(arts.get(p[0])) is bytes]
    for pos, d, _ in used:                                              # (a) all positions first
        if TABLE_D[d[0]][1](arts[pos]) != d[1]:
            return "artifact_mismatch", None, None
    J = {}
    for pos, _, typ in used:                                            # (b)
        if typ is None:
            continue
        o = parse_ijson(arts[pos])
        if type(o) is not dict:
            return "artifact_malformed", None, None
        if typ == "aer1-receipt" and pres.get("aer1_section6") is not True:
            return "artifact_malformed", None, None
        J[pos] = o
    bad = ("artifact_inconsistent", None, None)                         # (c)
    out = c["out"]
    if "aer1" in J:
        o, r = J["aer1"], out["result"]
        created = o["created_at"] if "created_at" in o else jget(o, "timestamp")
        if not (jeq(jget(o, "id"), b["id"]) and jeq(jget(o, "receipt_schema_version"), b["schema"]) and jeq(created, b["created_at"])
                and jeq(jget(o, "provenance_class"), b["provenance"]) and r[0] == -16 and jeq(jget(o, "output_hash"), "sha256:" + r[1].hex())):
            return bad
        if "input" in b:
            if not (b["input"][0] == -16 and jeq(jget(o, "input_hash"), "sha256:" + b["input"][1].hex())):
                return bad
        elif "input_hash" in o:
            return bad
    pay = c.get("pay", [])
    for i, p in enumerate(pay):
        o = J.get("pay/%d" % i)
        if o is None:
            continue
        if p["role"] == "authorization":
            acc, au = jget(o, "accepted"), jget(o, "payload", "authorization")
            if type(acc) is not dict or type(au) is not dict or "transaction" in o:
                return bad
            if not jeq(jget(acc, "payTo"), jget(au, "to")) or not jeq(jget(acc, "amount"), jget(au, "value")):
                return bad
            if "network" in p and not jeq(jget(acc, "network"), p["network"]):
                return bad
            if "act.params" in J and not jeq(J["act.params"], acc):
                return bad
        else:
            tx = jget(o, "transaction")
            if type(tx) is not str or "accepted" in o or "payload" in o or tx != p["ref"]:
                return bad
            if "network" in p and not jeq(jget(o, "network"), p["network"]):
                return bad
            if jget(o, "success") is not True and out["status"] == "success":
                return bad
            a = J.get("pay/%d" % p["settles"])
            if a is not None:
                val, frm = jget(a, "payload", "authorization", "value"), jget(a, "payload", "authorization", "from")
                if "amount" in o and not jeq(o["amount"], val):
                    return bad
                if "payer" in o and frm is not MISSING and not jeq(o["payer"], frm):
                    return bad
    for i, a in enumerate(c.get("auth", [])):
        m, st = J.get("auth/%d" % i), J.get("auth/%d/st" % i)
        if m is not None and not (jeq(jget(m, "kind"), "mandate") and type(jget(m, "id")) is str):
            return bad
        if st is not None:
            ao = jget(st, "as_of")
            if not (jeq(jget(st, "kind"), "status") and is_time(ao) and ao == a["st"]["asof"]):
                return bad
            if "revoked_at" in st and not is_time(st["revoked_at"]):
                return bad
            if m is not None and not jeq(jget(st, "target"), m["id"]):
                return bad
    return None, J, ("checked" if used else "not_evaluated")


def step13(c, J, policy, pres):
    """Returns (code or None, authority status). "iat" is never used: it is the signing time."""
    req = policy.get("require_status") or []
    at = pres.get("action_time")
    t = bnd = None
    # F5: t and b are non-negative integers (a JSON number with an integral value in [0, 2^53 - 1]) in the units of
    # "iat"; anything else is no Independent Action Time.
    if type(at) is dict:
        t, bnd = json_uint(at.get("t")), json_uint(at.get("bound"))
        if t is None or bnd is None:
            t = bnd = None
    authn = pres.get("authenticated") or []
    commits = "pay" in c                                 # a status is required only when the receipt commits funds
    E = []
    for i, a in enumerate(c.get("auth", [])):
        st = J.get("auth/%d/st" % i)
        if (commits and a["type"] in req) or st is not None:
            E.append((st, "auth/%d/st" % i in authn))
    if not E:
        return None, "not_evaluated"
    for st, _ in E:                                      # (a) over every entry first
        if st is not None and "revoked_at" in st and t is not None and t - bnd >= st["revoked_at"]:
            return "authority_revoked", None
    for st, ok in E:                                     # (b)
        if st is None or not ok:
            return "authority_status_missing", None
        if "revoked_at" not in st and t is not None and st["as_of"] < t - bnd:
            return "authority_status_missing", None
    for st, _ in E:                                      # (c)
        if t is None:
            return "time_not_established", None
        if "revoked_at" in st:
            if not t + bnd < st["revoked_at"]:
                return "time_not_established", None
        elif not st["as_of"] > t + bnd:
            return "time_not_established", None
    return None, "live"


# ------------------------------------------------------------------ verification procedure
H_ALG, H_CRIT, H_TYP, H_KID, H_CWT = 1, 2, 3, 4, 15
CRIT_UNDERSTOOD = (H_CWT, FS)
UH_FORBIDDEN = (H_ALG, H_CRIT, H_KID, FS)


def protected_header_ok(ph):  # step 2c
    if not (is_int(ph.get(H_ALG)) and is_bstr(ph.get(H_KID))):
        return False
    fs = ph.get(FS)
    if not (type(fs) is list and len(fs) == 2 and non_empty(fs[0], is_int) and is_uint(fs[1])):
        return False
    if H_CRIT in ph:
        cr = ph[H_CRIT]
        if type(cr) is not list or not cr or len(set(cr)) != len(cr):
            return False
        if not all(type(l) in (int, str) and l in CRIT_UNDERSTOOD and l in ph for l in cr):
            return False
    return True


def unprotected_header_ok(uh, ph):  # step 2d: never affects verification
    for k, v in uh.items():
        if k in UH_FORBIDDEN:
            return False
        if k in ph and enc_det(v) != enc_det(ph[k]):
            return False
    return True


def strict_hex(h):
    """Hexadecimal text (either case, no separators) -> bytes; anything else -> None."""
    if type(h) is not str or len(h) % 2 or any(ch not in "0123456789abcdefABCDEF" for ch in h):
        return None
    return bytes.fromhex(h)


class Fail(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code


MAX_BUNDLE_OCTETS = 262144     # a bundle (or renewal record) larger than 256 KiB is "malformed"


def config_error(p):
    """A Verifier refuses a configuration whose acceptable digest algorithms omit SHA-256 (K8). Error string or None."""
    lst = p.get("acceptable_digest_algs")
    # K8: an absent or null list is the default list; members are JSON numbers compared by value (-16.0 is -16), other
    # members match nothing; a list that does not include SHA-256 (-16) is refused.
    if lst is not None and not (type(lst) is list and -16 in [x for x in lst if type(x) in (int, float)]):
        return "acceptable_digest_algs without SHA-256 (-16)"
    # K3b: "now", when present, is an integer as a floor written as a JSON number is: an integral value in [0, 2^53 - 1]
    # (1.0, 1e0 and -0.0 are integers). None (JSON null) is the same as absent (the fixed evaluation time). Any other
    # value (text, boolean, 1.5, a negative number, 2^53 or more) is an error in the configuration: refused.
    now = p.get("now")
    if now is not None and json_uint(now) is None:
        return '"now" is not an integer in [0, 2^53 - 1]'
    return None


def envelope_layer(bundle_bytes, typ, key_sets, suites):
    """Steps 1-7, shared by ACR bundles and renewal records. Returns (env, matched); raises Fail(code)."""
    # step 1: the size limit (K7), then every element before any protected header is decoded
    if not isinstance(bundle_bytes, (bytes, bytearray)) or len(bundle_bytes) > MAX_BUNDLE_OCTETS:
        raise Fail("malformed")
    bundle, err = dec_kind(bundle_bytes, allow_tag18=True)
    if err or type(bundle) is not list or not bundle:
        raise Fail("malformed")
    for t in bundle:
        if not isinstance(t, Tag) or t.tag != 18 or type(t.value) is not list or len(t.value) != 4:
            raise Fail("malformed")
        phb, uh, payload, sig = t.value
        if not (is_bstr(phb) and is_map(uh) and is_bstr(payload) and is_bstr(sig)):
            raise Fail("malformed")
    # step 2: (a) every header one well-formed map, then (b) every header deterministic, then (c)/(d)
    env = []
    for t in bundle:
        phb, uh, payload, sig = t.value
        nd = {"nd": False}
        ph, err = dec_kind(phb, nd_out=nd)
        if err or not is_map(ph):
            raise Fail("malformed")
        env.append((phb, ph, uh, payload, sig, nd["nd"]))
    if any(e[5] for e in env):
        raise Fail("non_deterministic_header")
    for _, ph, uh, _, _, _ in env:
        if not protected_header_ok(ph) or not unprotected_header_ok(uh, ph):
            raise Fail("malformed")
    # steps 3/4
    suite = env[0][1][FS][0]
    for e in env:
        if enc_det(e[1][FS][0]) != enc_det(suite):
            raise Fail("suite_inconsistent")
    if len(env) != len(suite):
        raise Fail("suite_length_mismatch")
    for i, e in enumerate(env):
        if e[1][FS][1] != i or e[1][H_ALG] != suite[i]:
            raise Fail("suite_order_mismatch")
    # step 5
    for _, ph, _, payload, _, _ in env:
        if payload != env[0][3]:
            raise Fail("payload_mismatch")
        if enc_det(ph.get(H_CWT)) != enc_det(env[0][1].get(H_CWT)) or ph.get(H_TYP) != typ:
            raise Fail("header_mismatch")
    # step 6: at least one post-quantum signature, always (index 0 post-quantum), and the suite listed by policy
    if suite[0] not in PQ_ALGS or not any(enc_det(s) == enc_det(suite) for s in suites):
        raise Fail("suite_not_acceptable")
    # step 7
    cwt0 = env[0][1].get(H_CWT)
    claimed = cwt0.get(1) if is_map(cwt0) else None
    if not is_tstr(claimed) or not claimed:
        raise Fail("issuer_mismatch")
    held = [(ks, k) for ks in key_sets for k in ks["keys"]]
    matched = []
    for phb, ph, _, payload, sig, _ in env:
        alg, kid = ph[H_ALG], ph[H_KID]
        # kid compared as octets; configured hexadecimal is case-insensitive and must be valid
        known = [(ks, k) for ks, k in held
                 if k["alg"] == alg and strict_hex(k.get("kid_hex")) == kid
                 and strict_hex(k.get("pk_hex")) is not None
                 and hashlib.sha256(strict_hex(k["pk_hex"])).digest() == kid]
        if not known:
            raise Fail("unknown_key")
        cands = [(ks, k) for ks, k in known if ks.get("iss") == claimed]
        if not cands:
            raise Fail("key_not_authorized_for_issuer")
        if alg not in VERIFY:
            raise Fail("unsupported_alg")
        pk = strict_hex(cands[0][1]["pk_hex"])
        try:
            ok = key_usable(alg, pk) and VERIFY[alg](pk, enc_sig_structure(phb, payload), sig)
        except Exception:
            ok = False
        if not ok:
            raise Fail("signature_invalid")
        matched.append(cands)
    return env, matched


def in_validity(ks, t):
    return ks["not_before"] <= t and (ks["not_after"] is None or t < ks["not_after"])


# ------------------------------------------------------------------ archival renewal (Section 11.4)
def distrust(policy, alg):
    v = (policy.get("alg_distrust") or {}).get(str(alg))
    return INF if v is None else v


def lapse_time(env, matched, policy):
    """Latest, over the envelopes, of min(distrust of the algorithm, compromise of the key)."""
    L = -INF
    for e, cands in zip(env, matched):
        comp = min(ks["compromised_at"] if is_num(ks.get("compromised_at")) else INF for ks, _ in cands)
        L = max(L, min(distrust(policy, e[1][H_ALG]), comp))
    return L


def signed_core(env):
    """The bundle with every unprotected header replaced by an empty map, deterministically encoded."""
    out = _head(4, len(env))
    for phb, _, _, payload, sig, _ in env:
        out += _head(6, 18) + _head(4, 4) + enc_det(phb) + b"\xa0" + enc_det(payload) + enc_det(sig)
    return out


VECTOR_EVALUATION_TIME = 1797087600


def protection_status(env, matched, renewals, policy):
    # K3: "now" when given; a deployment gives the current time, a test vector without "now" is evaluated at the fixed
    # time of Appendix A, 2026-12-12T15:00:00Z (the "iat" of P1)
    now = policy.get("now") if is_num(policy.get("now")) else VECTOR_EVALUATION_TIME
    LB = lapse_time(env, matched, policy)
    if now < LB:
        return "intact"
    core = signed_core(env)
    chain = []  # (bytes, T, P)
    for rb in renewals:
        j = len(chain) + 1
        if type(rb) is not bytes:
            break
        try:                                                     # 1: verifies as a bundle of a trusted archive
            renv, rmatched = envelope_layer(rb, TYP_RENEWAL, policy.get("archive_key_sets") or [],
                                            policy.get("archive_acceptable_suites") or [])
        except Fail:
            break
        c, err = dec_kind(renv[0][3])                            # 2: payload
        if err or not is_map(c) or not keys_ok(c, ("v", "time", "target"), ("prior",)):
            break
        if not (is_int(c["v"]) and c["v"] == 1 and is_uint(c["time"])):
            break
        T, tgt = c["time"], c["target"]
        if not is_digest(tgt) or d_alg(tgt[0]) is None or d_alg(tgt[0])[2]:   # 3: Hj in table D, not MUST NOT
            break
        H = tgt[0]
        hf = d_alg(H)[1]
        if not all(any(in_validity(ks, T) for ks, _ in cs) for cs in rmatched):
            break
        if tgt[1] != hf(core):
            break
        if j == 1:
            if "prior" in c:
                break
        else:
            pr = c.get("prior")
            if not (type(pr) is list and len(pr) == j - 1 and all(
                    is_digest(d) and d[0] == H and d[1] == hf(chain[m][0]) for m, d in enumerate(pr))):   # over signed cores (K2)
                break
        if not T < distrust(policy, H):
            break
        if j == 1 and not T < LB:                                # 4
            break
        if j > 1 and not (chain[-1][1] < T < chain[-1][2]):
            break
        chain.append((signed_core(renv), T, min(lapse_time(renv, rmatched, policy), distrust(policy, H))))
    return "renewed" if any(now < P for _, _, P in chain) else "lapsed"


SAFE_INT = 2 ** 53 - 1
U64_MAX = 2 ** 64 - 1
# Verifier state the Verifier cannot read exactly is a Verifier-state error: "state_unusable" (indeterminate), never
# "valid" (decision of 14 Dec 2026): a floor that is not an exact unsigned integer; a held head that is not hexadecimal
# octets, or not a claim set with a uint seq.n; a head whose n is not the floor.
INDETERMINATE.add("state_unusable")


def floor_value(F):
    """Exact floors: a JSON integer in [0, 2^53-1] (an integral float too) or a decimal string up to 2^64-1. Larger JSON
    numbers are refused: not every JSON implementation carries them exactly (vectors.json writes them as strings)."""
    if type(F) is float and F.is_integer() and abs(F) <= SAFE_INT:
        F = int(F)
    if type(F) is int and 0 <= F <= SAFE_INT:
        return F
    if type(F) is str and F.isascii() and F.isdigit() and len(F) <= 20 and (F == "0" or F[0] != "0") and int(F) <= U64_MAX:
        return int(F)
    return None


def ordering_step(c, payload, policy):
    """Step 10a-10d. Returns (code or None, ordering)."""
    seq = c["seq"]
    fkey = "%s|%s" % (esc(c["iss"]), seq["stream"].hex())
    floors = policy.get("floors") or {}
    prevs = policy.get("previous_payload_hex") or {}
    unusable = ("state_unusable", "not_evaluated")
    if fkey not in floors and fkey not in prevs:
        return None, "not_evaluated"
    F = None
    if fkey in floors:
        F = floor_value(floors[fkey])
        if F is None:
            return unusable
    head = None
    if fkey in prevs:
        head = strict_hex(prevs[fkey])
        if head is None:
            return unusable
        h, err = dec_kind(head)
        hn = h.get("seq", {}).get("n") if is_map(h) and is_map(h.get("seq")) else None
        if not is_uint(hn) or (F is not None and hn != F):
            return unusable
        F = hn                                               # the floor is the "n" of the held head payload
    n, prev = seq["n"], seq.get("prev")
    prev_is_head = head is not None and type(prev) is list and prev[1] == d_alg(prev[0])[1](head)
    if n < F:
        return "stale_sequence", "checked"
    if n == F:
        return ("sequence_equivocation" if head is not None and payload != head else "stale_sequence"), "checked"
    if n == F + 1:
        if head is not None and not prev_is_head:
            return "chain_mismatch", "checked"
        return None, "checked"
    # n > F + 1: a gap; but a prev equal to the digest of a held head payload whose n is not n - 1 is a provable break
    if prev_is_head:
        h, err = dec_kind(head)
        hn = h["seq"].get("n") if is_map(h) and is_map(h.get("seq")) else None
        if is_uint(hn) and hn != n - 1:
            return "chain_mismatch", "checked"
    return None, "gap"


def esc(s):
    """F6: every text component of a state key or position (iss, proto, network, ref, AER-1 id) is escaped ("%" as "%25",
    then "|" as "%7C") before joining with "|", so the join is injective. Stream (hex), n and digests need no escaping."""
    return s.replace("%", "%25").replace("|", "%7C")


def settlement_key(iss, p):
    return "%s|%s|%s|%s" % (esc(iss), esc(p["proto"]), esc(p.get("network", "")), esc(p["ref"]))


def aer1_keys(b):
    return ("id:" + esc(b["id"]), "receipt:" + dkey(b["receipt"]))


def verify(bundle_bytes, policy, renewals=(), pres=None):
    pres = pres or {}
    try:
        env, matched = envelope_layer(bundle_bytes, TYP, policy.get("key_sets") or [], policy.get("acceptable_suites") or [])
    except Fail as f:
        return result(f.code)
    payload = env[0][3]
    # step 8: (a) one map with v = 1, (b) deterministic, (c) CDDL, (d) CWT iss/sub, (e)/(f) digest algorithms
    ndc = {"nd": False}
    c, err = dec_kind(payload, nd_out=ndc)
    if err or not is_map(c) or not (is_int(c.get("v")) and c.get("v") == 1):
        return result("malformed_claims")
    if ndc["nd"]:
        return result("non_deterministic_claims")
    sh = claims_shape(c)
    if sh is None:
        return result("malformed_claims")
    ds, binding = sh
    seq, iat = c["seq"], c["iat"]
    cwt = env[0][1].get(H_CWT)
    if not is_map(cwt) or cwt.get(1) != c["iss"] or cwt.get(2) != c["sub"]["id"]:
        return result("issuer_mismatch")
    accept = policy.get("acceptable_digest_algs")
    accept = DEFAULT_DIGEST_ALGS if accept is None else accept
    if any(d_alg(d[0]) is not None and (d_alg(d[0])[2] or d[0] not in accept) for d in ds):
        return result("digest_alg_not_acceptable")
    if any(d_alg(d[0]) is None for d in ds):
        return result("digest_alg_unsupported")
    # step 9: (a) key epochs within the claimed Issuer's sets, (b) protection
    for cands in matched:
        if not any(in_validity(ks, iat) for ks, _ in cands):
            return result("key_out_of_validity")
    prot = protection_status(env, matched, [bytes(r) for r in renewals], policy)
    if prot == "lapsed":
        return result("protection_lapsed", "not_evaluated", "lapsed")
    # step 10: ordering against an authoritative Stream head, then the state checks 10e-10g
    ordering = "not_evaluated"
    if policy.get("state_authoritative") is not False:
        code, ordering = ordering_step(c, payload, policy)
        if code:
            return result(code, ordering, prot)
        iss = c["iss"]
        key = "%s|%s" % (esc(iss), seq["stream"].hex())
        here = "%s|%d" % (key, seq["n"])
        if ordering != "not_evaluated":                                     # (e)
            sup = (policy.get("superseded") or {}).get(key)
            sup = sup if type(sup) is list else []
            if any(dkey(a["ref"]) in sup for a in c.get("auth", [])):
                return result("superseded_authority", ordering, prot)
        if c["out"]["status"] != "reversed":
            idx = policy.get("settlements") or {}                           # (f)
            for p in c.get("pay", []):
                if p["role"] == "settlement":
                    k = settlement_key(iss, p)
                    if k in idx and idx[k] != here:
                        return result("settlement_reused", ordering, prot)
            if binding is not None:                                         # (g)
                ai = policy.get("aer1_index") or {}
                for k in aer1_keys(binding):
                    if k in ai and ai[k] != here:
                        return result("aer1_replayed", ordering, prot)
    code, J, astat = step12(c, binding, pres)                               # step 12
    if code:
        return result(code, ordering, prot)
    code, auth_stat = step13(c, J, policy, pres)                            # step 13
    if code:
        return result(code, ordering, prot, astat)
    return result("valid", ordering, prot, astat, auth_stat)


def presentation(p):
    """JSON presentation of vectors.json -> the form verify() takes (artifact octets as bytes)."""
    p = dict(p or {})
    p["artifacts"] = {k: bytes.fromhex(h) for k, h in (p.get("artifacts_hex") or {}).items()}
    return p


FIELDS = ("verdict", "class", "ordering", "protection", "artifacts", "authority")


def main(path):
    data = json.load(open(path))
    fails = 0
    for v in data["vectors"]:
        exp = v["expected"]
        ce = config_error(v["policy"])
        if ce:
            # a refused configuration gives no verdict: it matches only a vector that expects CONFIG_REFUSED (K3b, K8)
            got = {"verdict": "CONFIG_REFUSED", **{k: "-" for k in FIELDS[1:]}}
        elif exp.get("verdict") == "CONFIG_REFUSED":
            got = {"verdict": "configuration_accepted", **{k: "-" for k in FIELDS[1:]}}
        else:
            got = verify(bytes.fromhex(v["bundle_hex"]), v["policy"], [bytes.fromhex(r) for r in v.get("renewals_hex", [])],
                         presentation(v.get("presentation")))
        match = all(k not in exp or got[k] == exp[k] for k in FIELDS)
        fails += not match
        tail = "PASS" if match else "FAIL (expected %s)" % exp
        if ce and not match:
            tail += " configuration refused: %s" % ce
        print("%-4s %-30s %-14s %-14s %-14s %-14s %-14s %s" % (v["id"], got["verdict"], got["class"], got["ordering"], got["protection"],
                                                             got["artifacts"], got["authority"], tail))
    n = len(data["vectors"])
    print("%d/%d vectors match the expected verdict, class, ordering, protection, artifacts and authority status" % (n - fails, n))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "vectors.json"))
