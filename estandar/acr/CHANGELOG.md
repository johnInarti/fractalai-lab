# Changelog — draft-romo-scitt-agentic-commerce-receipts

## -01

Security: the -00 verification procedure and both -00 reference verifiers selected a verification key by
(alg, kid) across every trusted key, without checking that the key belongs to the Issuer the receipt claims.
-01 makes issuer binding normative (Section 7.1, step 7, Section 12.5): Key Sets are held per Issuer and bound
to its "iss"; a key held only for another Issuer gives "key_not_authorized_for_issuer" (invalid). Vectors N16
to N20 are accepted by the -00 verifiers and rejected by the -01 verifiers. See the repository's security
advisory.

Main changes in the text:

- Six-part verification result (verdict, class, ordering, protection, artifacts, authority); every reason
  code has a class and a place in one total order (Section 7.3). "Indeterminate" is neither invalid nor valid.
- Key epochs: Key Sets carry validity periods; "unknown_key" and "key_out_of_validity" (Sections 7.2, 12.3).
- Per-claim checkability table (Section 12.1); carriage of the result in AP2 and x402 bindings (Section 9.1).
- Sequence rules, digest-algorithm table and reason-code precedence (Sections 4.4, 4.2, 7.3).
- Archival renewal by an Archive Authority (Section 12.4).
- AER-1 receipts under ACR (Section 10); payment roles, authority status and authority changes (Sections 4.1,
  4.5), from an interoperability run with the AMEP project and the AER-1 conformance corpus.
- Strict CBOR decoding, a 262,144-octet bundle limit and a nesting limit (Section 12.10).
- Every acceptable suite has a post-quantum algorithm in its first envelope. Suite 2: ML-DSA-87 +
  SLH-DSA-SHA2-256s. SLH-DSA-SHA2-128s moves from -51 to -61 (draft-ietf-cose-sphincs-plus-12).
- Implementation Status (Appendix B, RFC 7942).

Vectors: 12 in -00, 289 in -01 (`vectors/vectors.json`, sha256
a7c18a42f88becfc42f14bd2f0cbbaf8f317fdcb572923b2b3e0e3acb981c25c). The JavaScript and Python reference
verifiers return the expected six-part result on 289/289.

## -00

First version: 12 test vectors (3 valid, 9 invalid), JavaScript reference implementation and Python verifier.
