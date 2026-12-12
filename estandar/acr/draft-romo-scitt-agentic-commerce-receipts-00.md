---
title: "Post-Quantum Verifiable Receipts for Agentic Commerce: A SCITT Profile"
abbrev: "PQ Agentic Commerce Receipts"
category: std
docname: draft-romo-scitt-agentic-commerce-receipts-00
submissiontype: IETF
number:
date:
v: 3
area: "Security"
workgroup: "Supply Chain Integrity, Transparency, and Trust"
keyword:
 - agentic commerce
 - AI agents
 - receipts
 - post-quantum
 - ML-DSA
 - SLH-DSA
 - SCITT
 - COSE
venue:
  group: "SCITT"
  type: "Working Group"
  mail: "scitt@ietf.org"
  arch: "https://mailarchive.ietf.org/arch/browse/scitt/"

author:
 -
    fullname: John Edward Romo Sanchez
    organization: FractalAI
    email: helloinvestor@fractalai.net.co

normative:
  RFC8610:
  RFC8949:
  RFC9052:
  RFC9597:
  RFC9864:
  RFC9943:
  RFC9964:
  I-D.ietf-cose-sphincs-plus:
  FIPS204:
    title: "Module-Lattice-Based Digital Signature Standard"
    author:
      org: National Institute of Standards and Technology
    seriesinfo:
      FIPS: "204"
      DOI: 10.6028/NIST.FIPS.204
    date: 2024-08
    target: https://doi.org/10.6028/NIST.FIPS.204
  FIPS205:
    title: "Stateless Hash-Based Digital Signature Standard"
    author:
      org: National Institute of Standards and Technology
    seriesinfo:
      FIPS: "205"
      DOI: 10.6028/NIST.FIPS.205
    date: 2024-08
    target: https://doi.org/10.6028/NIST.FIPS.205

informative:
  RFC6838:
  RFC8032:
  RFC9162:
  RFC9421:
  RFC9901:
  RFC9942:
  RFC10073:
  I-D.ietf-scitt-scrapi:
  I-D.ietf-jose-pq-composite-sigs:
  I-D.durga-pquip-pqc-agentic-delegation:
  I-D.durga-scitt-model-activation-binding:
  I-D.sharif-agent-audit-trail:
  I-D.emirdag-scitt-ai-agent-execution:
  I-D.noa-scitt-ai-agent-receipt:
  I-D.mih-scitt-agent-action-capsule:
  I-D.sahu-agent-action-receipts:
  I-D.vauban-x402-consolidated:
  I-D.jones-scitt-pqc-migration:
  AP2:
    title: "Agent Payments Protocol (AP2), version 0.2"
    author:
      org: Google and contributors
    date: 2026
    target: https://github.com/google-agentic-commerce/AP2
  X402:
    title: "x402 Protocol Specification, version 2"
    author:
      org: x402 Foundation
    date: 2026
    target: https://github.com/x402-foundation/x402/blob/main/specs/x402-specification-v2.md
  ACP:
    title: "Agentic Commerce Protocol"
    author:
      org: OpenAI and Stripe
    date: 2026
    target: https://github.com/agentic-commerce-protocol/agentic-commerce-protocol
  VI:
    title: "Verifiable Intent, Draft v0.1"
    author:
      org: Mastercard and contributors
    date: 2026
    target: https://github.com/agent-intent/verifiable-intent
  TAP:
    title: "Trusted Agent Protocol"
    author:
      org: Visa
    date: 2025
    target: https://developer.visa.com/capabilities/trusted-agent-protocol
  A2A:
    title: "Agent2Agent (A2A) Protocol Specification, version 1.0"
    author:
      org: Linux Foundation A2A Project
    date: 2026
    target: https://a2a-protocol.org/
  EU-AI-ACT:
    title: "Regulation (EU) 2024/1689 (Artificial Intelligence Act), as amended by Regulation (EU) 2026/1744"
    author:
      org: European Union
    date: 2026
    target: http://data.europa.eu/eli/reg/2026/1744/oj
  ACR-VECTORS:
    target: https://github.com/johnInarti/fractalai-lab/tree/main/estandar/acr
    title: "Test vectors and reference verifiers for draft-romo-scitt-agentic-commerce-receipts"
    author:
      org: FractalAI
    date: 2026

--- abstract

AI agents increasingly buy, sell and pay on behalf of people and
organizations. Existing agentic commerce protocols authorize these actions
(mandates, delegated payment tokens, signed agent requests) and settle
payments, but each produces evidence in its own format, signed with
classical algorithms, and scoped to a single protocol hop. An auditor,
merchant, payment network or regulator that later needs to establish what
an agent did, under which authority, with which model, and with what
outcome must reassemble evidence from several parties and trust that none
of it will be forgeable once cryptographically relevant quantum computers
exist.

This document defines the Agentic Commerce Receipt (ACR): a small,
deterministic CBOR claim set that binds an agent action to references to
its authorization (for example an AP2 mandate or an x402 payment
requirement), its inputs, the identity of the model that produced it, the
payment evidence and the outcome, together with a per-stream sequence
number and hash chain. An ACR is carried as one or more COSE_Sign1
envelopes over the same payload, each signed with a different signature
foundation (lattice-based ML-DSA-65, hash-based SLH-DSA and classical
Ed25519 in the default suite), all of which must verify. The primary
envelope is a valid SCITT Signed Statement, so receipts can be registered
with a SCITT Transparency Service. Verification is offline and requires
only the receipt and pinned issuer keys.

--- middle

# Introduction

Agentic commerce protocols are converging on a common shape: a principal
authorizes an agent (an AP2 mandate {{AP2}}, a Mastercard Verifiable Intent
credential {{VI}}, an ACP delegated payment {{ACP}}, a post-quantum
delegation chain {{I-D.durga-pquip-pqc-agentic-delegation}}); the agent
identifies itself to a counterparty (Visa Trusted Agent Protocol {{TAP}} and
other uses of HTTP Message Signatures {{RFC9421}}, A2A Agent Cards {{A2A}});
and a payment is settled (x402 {{X402}}, card networks, PSP tokens).

Each of these protocols produces evidence about its own step. AP2, for
example, defines Checkout and Payment Receipts signed by the verifying
party; x402 returns a settlement response naming a transaction. What none of
them defines is a portable record, issued by the party operating the agent,
that:

1. links authorization, action, model identity, payment and outcome for one
   agent action into a single signed object;
2. orders the actions of an agent in a stream whose truncation, reordering,
   replay and insertion are detectable;
3. remains verifiable offline, years later, by a party that trusts none of
   the online services involved; and
4. survives the failure of any single signature algorithm, including the
   failure of classical algorithms to a cryptographically relevant quantum
   computer (CRQC).

Record retention horizons make the last point practical rather than
theoretical: dispute, audit and regulatory evidence is commonly retained
for years (see {{EU-AI-ACT}} for logging and retention obligations on
high-risk AI systems), which exceeds the expected safe lifetime of
classical signatures against "forge later" attacks on archived evidence.

This document specifies the Agentic Commerce Receipt as a profile of SCITT
{{RFC9943}}. It does not define a new log, a new authorization protocol or
a new payment protocol. It composes with them: protocol objects are
referenced by digest and typed by a binding identifier ({{bindings}}).

## Goals and Non-Goals

Goals:

* A minimal claim set sufficient for an auditor to answer "which agent, on
  whose authority, did what, with which model and inputs, paid how, with
  what result, and in which order".
* Offline verification with pinned keys; no callback to the issuer, the
  merchant, the facilitator or any transparency service.
* Signature-foundation diversity with all-must-verify semantics and
  explicit downgrade protection.
* Registration of the primary envelope as a SCITT Signed Statement without
  modification.

Non-goals:

* Proving that the agent's decision was correct, that its inputs were
  true, or that the model behaved as intended. An ACR proves authorship and
  integrity of a statement made by its issuer, and nothing more
  ({{sec-what-proved}}).
* Replacing mandates, payment tokens or settlement messages.
* Defining agent identity. Agent identifiers are opaque strings, ideally
  resolvable through an existing mechanism (an A2A Agent Card, a SPIFFE ID,
  a TAP key directory entry).

## Relationship to Other Work

Several individual Internet-Drafts define records of AI agent actions,
including {{I-D.sharif-agent-audit-trail}}, {{I-D.emirdag-scitt-ai-agent-execution}},
{{I-D.noa-scitt-ai-agent-receipt}}, {{I-D.mih-scitt-agent-action-capsule}} and
{{I-D.sahu-agent-action-receipts}}; {{I-D.vauban-x402-consolidated}} defines
receipts for x402 specifically. This document differs in three respects,
and its authors would welcome convergence with any of them:

1. It is scoped to commerce: it defines typed references to authorization
   and payment artifacts of the main agentic commerce protocols and a
   mapping for each ({{bindings}}).
2. Its signature layer is multi-foundation by construction: the default
   suite combines a lattice-based, a hash-based and a classical signature,
   and the verifier is told, in signed data, exactly which foundations the
   issuer committed to ({{multi}}).
3. It binds a model identity digest into every receipt, intended to
   reference a signed model manifest such as the Model Activation Binding
   Token of {{I-D.durga-scitt-model-activation-binding}}.

The signature layer ({{multi}}) is deliberately separable from the claim set
({{claims}}). It can be applied to other agent-record payloads, and the
claim set can be carried by other envelopes.

# Conventions and Definitions

{::boilerplate bcp14-tagged}

This document uses CDDL {{RFC8610}} and CBOR diagnostic notation
{{RFC8949}}.

Principal:
: The person or organization on whose authority an agent acts.

Agent:
: Software that takes actions, including commercial actions, on behalf of
  a Principal, typically using one or more AI models.

Operator:
: The party that runs the Agent and is accountable for its actions. In this
  profile the Operator is the Issuer of receipts.

Issuer:
: As in {{RFC9943}}: the party that signs Signed Statements. Here, the
  Operator.

Counterparty:
: A merchant, service or other agent with which the Agent transacts.

Authorization Artifact:
: An object produced by an authorization protocol that grants the Agent
  authority for an action, for example an AP2 mandate, a Verifiable Intent
  credential, an x402 PaymentRequirements object, or a delegation chain.

Payment Evidence:
: An object produced by a payment protocol that records the result of a
  payment, for example an x402 SettlementResponse or an AP2 Payment Receipt.

Agentic Commerce Receipt (ACR):
: The claim set defined in {{claims}}, signed as defined in {{cose}}.

Foundation:
: The mathematical assumption underlying a signature algorithm: for
  example module lattices (ML-DSA {{FIPS204}}), hash functions (SLH-DSA
  {{FIPS205}}) or elliptic curves (Ed25519 {{RFC8032}}).

Foundation Suite:
: An ordered list of COSE algorithm identifiers, one per envelope in an
  ACR Bundle.

ACR Bundle:
: A CBOR array of COSE_Sign1 messages, one per algorithm of a Foundation
  Suite, all over the same payload.

Primary Envelope:
: The first COSE_Sign1 of an ACR Bundle. It is a SCITT Signed Statement.

Stream:
: A sequence of ACRs from one Issuer, identified by a random 128-bit
  stream identifier, typically one per Agent instance or per session.

Sequence Floor:
: The highest sequence number a Verifier has already accepted for a
  Stream. A receipt at or below the floor is stale.

# Architecture

~~~ ascii-art
            mandate /
Principal --delegation--> Agent --request+payment--> Merchant
                            |                            |
            action, inputs, |                            | receipts,
            model, payment, |                            | settlement
            outcome         v                            |
                      +-----------+ <--------------------+
                      | Operator  |
                      | (Issuer)  |--primary envelope--> SCITT TS
                      +-----------+                         |
                            | ACR Bundle                    |
                            v                     COSE Receipt
                 Verifier: auditor, network, <-------------+
                 merchant (offline, pinned keys)
~~~
{: #fig-arch title="Roles"}

For each action it wishes to make accountable, the Operator assembles the
claim set, signs it once per algorithm of its Foundation Suite, and
delivers the resulting ACR Bundle to whoever needs it (the Principal, the
Counterparty, an archive). It MAY register the Primary Envelope with a
SCITT Transparency Service and attach the resulting COSE Receipt
{{RFC9942}}.

Which actions require an ACR is a policy decision outside the scope of this
document. Operators SHOULD issue an ACR for every action that commits
funds, accepts terms, or discloses regulated data, and SHOULD issue an ACR
with an outcome of "denied" when such an action is refused, so that the
absence of an action is also evidenced.

# Claims {#claims}

## Claim Set

The ACR payload is a CBOR map with text-string keys, encoded with the core
deterministic encoding requirements of {{Section 4.2.1 of RFC8949}}.
Floating-point values, indefinite-length items and duplicate keys MUST NOT
appear.

~~~ cddl
acr-claims = {
  "v": 1,                     ; version of this profile
  "iss": tstr,                ; Issuer (Operator) identifier, a URI
  "sub": agent-ref,           ; the Agent
  "iat": uint,                ; issuer-asserted, epoch seconds
  "seq": sequence,            ; stream position
  "act": action,              ; what was done
  ? "auth": [+ authz-ref],    ; authority under which it was done
  ? "in": [+ digest],         ; inputs the decision depended on
  ? "model": model-ref,       ; model that produced the decision
  ? "pay": [+ payment-ref],   ; payment evidence
  "out": outcome,             ; result
  ? "ext": { + tstr => any }  ; extensions, keys registered or URIs
}

agent-ref = {
  "id": tstr,                 ; stable agent identifier (URI)
  ? "card": digest,           ; e.g. digest of an A2A Agent Card
  ? "inst": tstr              ; agent instance or workload identifier
}

sequence = {
  "stream": bstr .size 16,    ; random stream identifier
  "n": uint,                  ; 1 for the first receipt of a stream
  ? "prev": digest            ; digest of previous payload
}

action = {
  "type": tstr,               ; e.g. "purchase", "checkout"
  ? "target": tstr,           ; URI of the resource or counterparty
  "params": digest            ; digest of the action parameters
}

authz-ref = {
  "type": binding-id,         ; see the Bindings section
  "ref": digest               ; digest of the exact artifact bytes
}

model-ref = {
  "id": tstr,                 ; model identifier
  ? "ver": tstr,              ; version or revision
  ? "root": digest            ; digest of a signed model manifest
}

payment-ref = {
  "proto": binding-id,        ; e.g. "x402/2", "ap2", "acp"
  ? "network": tstr,          ; e.g. CAIP-2 chain id, card network
  ? "ref": tstr,              ; transaction or payment identifier
  "evidence": digest          ; digest of the payment evidence bytes
}

outcome = {
  "status": "success" / "failure" / "denied" /
            "pending" / "reversed",
  ? "result": digest,         ; digest of the result delivered
  ? "receipts": [+ digest]    ; digests of counterparty receipts
}

digest = [
  alg: int,                   ; COSE hash algorithm, -16 = SHA-256
  value: bstr
]

binding-id = tstr
~~~
{: #cddl-claims title="ACR claim set"}

## Digests

Every reference to an external object is a digest of the exact octets of
that object as it was received or produced (for a JWT or SD-JWT, the
compact serialization; for a JSON message, the octets as transmitted). An
ACR never re-serializes the referenced object. Issuers MUST support SHA-256
(COSE algorithm -16) and MAY use other COSE hash algorithms; Verifiers MUST
reject digests whose algorithm they do not support.

Digests of low-entropy objects (for example a short cart) can be inverted
by guessing. Issuers SHOULD ensure referenced objects contain a salt or
other high-entropy member, or reference a salted container instead
({{privacy}}).

## Time

"iat" is asserted by the Issuer and is not independently verifiable from
the receipt alone. Independent time evidence comes from transparency
registration ({{transparency}}) or from time evidence inside referenced
artifacts (for example a block timestamp of a settled payment).

## Sequence and Chain {#sequence}

Each Stream starts at "n" = 1 and increments by exactly one per receipt.
For "n" greater than 1, "prev" MUST be present and MUST be the digest of
the payload octets of the receipt with sequence number "n" - 1.

A Verifier that keeps state per (Issuer, stream) records a Sequence Floor.
A receipt whose "n" is not greater than the floor MUST be rejected as stale.
A Verifier holding the previous payload MUST check "prev". Truncation of
the end of a stream is not detectable from the chain alone; it is detected
by comparing against a later signed head, a transparency log, or a
counterparty's copy ({{sec-truncation}}).

# COSE Encoding {#cose}

## Protected Header

Each envelope of an ACR Bundle is a COSE_Sign1 {{RFC9052}} whose protected
header contains:

alg (1):
: The algorithm of this envelope. MUST equal the algorithm at this
  envelope's index in the Foundation Suite.

kid (4):
: The SHA-256 digest of the public key octets for this algorithm. Required
  by {{RFC9943}} when no X.509 header is present.

content type (3):
: "application/acr+cbor".

CWT Claims (15):
: A map containing at least iss (1), equal to the "iss" claim, and sub (2),
  equal to the "sub"."id" claim, as required for SCITT Signed Statements by
  {{RFC9943}}; see {{RFC9597}}.

acr-fs (TBD1):
: The Foundation Suite parameter: a two-element array of the suite and
  the zero-based index of this envelope within it.

~~~ cddl
acr-fs-value = [
  suite: [+ int],             ; ordered COSE algorithm identifiers
  index: uint                 ; position of this envelope
]
~~~

Until a value is assigned, implementations of this draft use the text label
"acr-fs".

The protected header MUST be encoded deterministically. The CWT Claims, the
content type and the suite MUST be identical in all envelopes of a bundle.

## Payload

The payload is the deterministically encoded claim set, embedded (not
detached) in every envelope. All envelopes of a bundle MUST carry
byte-identical payloads. Since ACR claim sets are small (the example in
{{vectors}} is 627 octets), embedding avoids a separate integrity channel.

## Unprotected Header

The unprotected header is empty when the bundle is created. After
registration with a SCITT Transparency Service, the COSE Receipt
{{RFC9942}} is placed in the "receipts" header parameter (394) of the
Primary Envelope's unprotected header. This does not affect any signature.

## ACR Bundle

~~~ cddl
acr-bundle = [+ COSE_Sign1_Tagged]
~~~

The bundle has exactly as many envelopes as the suite has algorithms,
ordered by index. The Primary Envelope (index 0) MUST use a post-quantum
algorithm.

# Multi-Foundation Signatures {#multi}

## Default Suite

Implementations MUST support Foundation Suite 1:

| Index | Algorithm | COSE alg | Foundation |
|---|---|---|---|
| 0 | ML-DSA-65 | -49 | module lattices |
| 1 | SLH-DSA-SHA2-128s | -51 (requested) | hash functions |
| 2 | Ed25519 | -19 | elliptic curve (classical) |
{: #tab-suite title="Foundation Suite 1"}

ML-DSA-65 is specified in {{FIPS204}} with COSE identifiers from {{RFC9964}};
SLH-DSA-SHA2-128s in {{FIPS205}} with the identifier requested in
{{I-D.ietf-cose-sphincs-plus}}; Ed25519 in {{RFC8032}} with the identifier
from {{RFC9864}}. All three use pure signing with an empty context string, as required by
their COSE specifications. Domain separation comes from the COSE
Sig_structure, the content type and the acr-fs parameter, all of which are
signed.

Suite 1 is approximately 11.2 KB of signatures per receipt (3309 + 7856 +
64 octets), plus three protected headers and three copies of the payload.

## Rationale: Why Parallel Envelopes

LAMPS has standardized composite ML-DSA for X.509 {{RFC10073}}, and
{{I-D.ietf-jose-pq-composite-sigs}} defines composite signatures for JOSE
and COSE. A composite signature binds one post-quantum and one traditional
component into a single algorithm identifier, and both must verify. This
profile instead uses one COSE_Sign1 per foundation because:

1. It allows a hash-based foundation. Composite constructions pair ML-DSA
   with a traditional algorithm; they do not add SLH-DSA, whose security
   rests only on hash-function properties and which is therefore the most
   conservative hedge against a cryptanalytic break of lattices.
2. The Primary Envelope is an ordinary SCITT Signed Statement with a single
   registered algorithm, and can be registered, transported and verified by
   SCITT implementations that know nothing about this profile.
3. Archival re-signing (adding a new foundation years later) produces a new
   bundle without altering existing envelopes.

The cost is that envelopes can be separated from each other. This profile
compensates by committing, in every envelope's protected header, to the
full suite and to the envelope's position, so that removal, reordering,
substitution and mixing are detected ({{verify}}).

A composite algorithm MAY appear as a member of a Foundation Suite (for
example a composite ML-DSA-65 with Ed25519 algorithm as index 0), in which
case its own all-components-must-verify rule applies within that envelope.

This approach matches the dual-envelope pattern of
{{I-D.jones-scitt-pqc-migration}} and the hybrid suite of
{{I-D.durga-pquip-pqc-agentic-delegation}} (two independent signatures over
the same pre-image, both mandatory), extended with an explicit signed suite
commitment and a third foundation.

## Signing

To create an ACR Bundle, the Issuer:

1. Encodes the claim set deterministically, producing payload P.
2. For each index i of its suite S: builds the protected header with alg =
   S\[i\], kid, content type, CWT Claims and acr-fs = \[S, i\]; encodes it
   deterministically as H_i; computes the Sig_structure
   \["Signature1", H_i, h'', P\]; signs it with the key for S\[i\].
3. Emits the array of the resulting COSE_Sign1_Tagged messages in index
   order.

An Issuer MUST NOT issue two different payloads with the same (iss,
stream, n). An Issuer SHOULD use hedged (randomized) signing where the
algorithm supports it; deterministic signing is used in the test vectors
only to make them reproducible.

## Semantics

A bundle is valid only if every envelope verifies. There is no "k of n"
mode: a Verifier that accepted any single foundation would reduce the
security of the bundle to that of its weakest member. A Verifier that
cannot verify a member algorithm MUST treat the bundle as unverifiable,
not as partially valid. Verifiers apply a local policy listing the suites
they accept ({{verify}}, step 5); suites that omit every post-quantum
algorithm MUST NOT be accepted for receipts intended to outlive a CRQC.

# Verification Procedure {#verify}

A Verifier is configured with:

* a set of trusted keys, each with its algorithm and kid, obtained out of
  band (pinned);
* the list of acceptable Foundation Suites;
* optionally, per (iss, stream): a Sequence Floor and the payload of the
  latest accepted receipt.

Given an ACR Bundle, the Verifier performs the following steps in order and
stops at the first failure, returning the reason code shown.

1. Decode the bundle as a non-empty CBOR array of COSE_Sign1_Tagged (tag
   18) messages, each with a bstr protected header, a map unprotected
   header, a bstr payload and a bstr signature. Otherwise: "malformed".
2. Decode each protected header as a map; it MUST be deterministically
   encoded. Otherwise: "malformed" or "non_deterministic_header".
3. Let S be the suite in acr-fs of the first envelope. Every envelope MUST
   carry acr-fs with the same suite S. Otherwise: "suite_inconsistent".
4. The number of envelopes MUST equal the length of S. Otherwise:
   "suite_length_mismatch". For each envelope at position i, the acr-fs
   index MUST equal i and alg MUST equal S\[i\]. Otherwise:
   "suite_order_mismatch".
5. Every envelope MUST carry a byte-identical payload (otherwise
   "payload_mismatch") and identical CWT Claims, and content type
   "application/acr+cbor" (otherwise "header_mismatch").
6. S MUST be one of the acceptable suites. Otherwise:
   "suite_not_acceptable".
7. For each envelope, select the trusted key whose algorithm equals alg and
   whose kid equals the kid header. Otherwise: "unknown_key". Verify the
   signature over \["Signature1", protected, h'', payload\] with the empty
   context string. Any failure: "signature_invalid".
8. Decode the payload as an acr-claims map with "v" = 1, deterministically
   encoded. Otherwise: "malformed_claims" or "non_deterministic_claims".
   The CWT Claims iss and sub MUST equal "iss" and "sub"."id". Otherwise:
   "issuer_mismatch".
9. If a Sequence Floor is held for (iss, stream), "n" MUST be greater than
   it. Otherwise: "stale_sequence". If the previous payload is held, "prev"
   MUST be its SHA-256 digest. Otherwise: "chain_mismatch".
10. If a COSE Receipt is present in the Primary Envelope and the Verifier
    trusts the Transparency Service, verify it per {{RFC9942}}. Failure of
    this optional step MUST be reported separately from the result of
    steps 1-9.

On success the Verifier MAY raise the floor to "n" and store the payload.
Steps 3-5 run before any signature verification so that structurally
inconsistent bundles are rejected cheaply; implementations MAY reorder
steps internally provided the result is identical. The reason codes are
used by the test vectors ({{vectors}}) to check that independent
implementations agree on why a bundle fails, not only that it fails.

# Transparency Anchoring {#transparency}

Offline verification proves that the holder's receipt is authentic. It
does not prove that the Issuer did not also sign a conflicting receipt
(equivocation), nor bound when the receipt existed. Registering the
Primary Envelope with a SCITT Transparency Service {{RFC9943}} through
{{I-D.ietf-scitt-scrapi}} provides both, to the extent the Transparency
Service and its log are trusted and monitored.

Issuers SHOULD register at least the receipts of actions that commit
funds, and SHOULD periodically register a signed stream head (a receipt
whose action type is "stream-head" and whose "params" digest covers the
last "n" and payload digest) so that truncation becomes detectable.

Because only the Primary Envelope is registered, the COSE Receipt
attests to the payload and the full suite commitment (both are in its
protected header and payload), but the Transparency Service is not required
to verify the non-primary envelopes. Verifiers still perform {{verify}} on
the whole bundle.

Transparency Services built on Merkle-tree logs in the style of
{{RFC9162}} provide inclusion and consistency proofs; auditors SHOULD
monitor log consistency rather than rely on a single inclusion proof.

Other anchoring mechanisms (public blockchains, RFC 3161 time-stamping,
OpenTimestamps) can be used in addition; their evidence is carried in
"ext" or alongside the bundle and is out of scope.

# Bindings to Agentic Commerce Protocols {#bindings}

A binding identifier names the protocol and object type of a referenced
artifact so that a Verifier knows how to obtain and interpret the octets
behind a digest. This section defines initial identifiers. In all cases the
digest covers the exact octets exchanged in that protocol.

| Protocol object | ACR claim | binding-id |
|---|---|---|
| AP2 closed Checkout Mandate (SD-JWT) | auth | ap2-checkout-mandate |
| AP2 closed Payment Mandate (SD-JWT) | auth | ap2-payment-mandate |
| AP2 open (intent) Mandate | auth | ap2-open-mandate |
| AP2 Checkout / Payment Receipt (JWT) | out.receipts | (digest only) |
| AP2 payment_id | pay (proto, ref) | ap2 |
| x402 PaymentRequirements (accepted) | auth | x402-payment-requirements |
| x402 SettlementResponse | pay (evidence, ref, network) | x402/2 |
| ACP delegated payment request | auth | acp-delegated-payment |
| ACP checkout completion response | out.result | (digest only) |
| Verifiable Intent L3 credential | auth | vi-execution |
| TAP / RFC 9421 signature headers | in | (digest only) |
| A2A signed Agent Card | sub.card | (digest only) |
| PQ agentic delegation chain | auth | pq-agentic-delegation |
| Model Activation Binding Token | model.root | (digest only) |
{: #tab-bindings title="Initial bindings"}

References: AP2 {{AP2}}; x402 {{X402}}; ACP {{ACP}}; Verifiable Intent
{{VI}}; Visa TAP {{TAP}} and HTTP Message Signatures {{RFC9421}}; A2A
{{A2A}}; PQ agentic delegation {{I-D.durga-pquip-pqc-agentic-delegation}};
Model Activation Binding {{I-D.durga-scitt-model-activation-binding}}.
For x402, "pay"."ref" carries the SettlementResponse "transaction" and
"pay"."network" its "network"; the PaymentPayload MAY be referenced as a
second "pay" entry.

Notes:

* AP2 mandates already contain hashes that join checkout and payment
  ("checkout_hash", "transaction_id"). The ACR does not replace that
  linkage; it adds the Operator's signed statement that a given agent action
  relied on these exact mandates, ordered in a stream, under a post-quantum
  signature.
* AP2 Checkout and Payment Receipts are signed by the verifying party
  (merchant, credential provider). Referencing their digests in
  "out.receipts" lets an auditor check both sides from one record.
* x402 settlement responses identify an on-chain transaction; the on-chain
  record is independent time and payment evidence.
* TAP and Mastercard Agent Pay authenticate the agent to the merchant at
  request time with HTTP Message Signatures. Those signatures are request
  authentication, not receipts; their digests can be included as inputs.

The bindings above are informative descriptions of third-party
specifications as of the date of this document and will need review as
those specifications evolve. They have not been reviewed by the owners of
those specifications.

# Privacy Considerations {#privacy}

ACRs carry digests, not contents, of mandates, carts, inputs and results.
Digests of low-entropy data can be reversed by enumeration; the referenced
objects SHOULD include salts (AP2 SD-JWT disclosures are salted
{{RFC9901}}) or the Issuer SHOULD reference a salted wrapper.

"sub", "iss", "target" and "pay"."ref" can identify parties and link
transactions. Registering receipts in a public transparency log makes these
values public. Operators SHOULD register only the receipts whose
publication is acceptable, SHOULD consider pseudonymous stream identifiers
and agent instance identifiers, and MAY register a digest-only Signed
Statement (hash envelope) referencing the bundle instead of the bundle
itself.

Retention obligations and data protection obligations can conflict;
because ACRs contain no personal data by design except identifiers chosen
by the Operator, the conflict is reduced but not eliminated.

# Security Considerations

## What a Valid Receipt Proves {#sec-what-proved}

A valid ACR proves that holders of the pinned keys signed exactly these
claims, and that the bundle was not truncated, reordered or mixed. It does
NOT prove that the action happened, that the referenced artifacts are
authentic (they must be verified under their own protocols), that the model
named in "model" actually produced the output, that the inputs were true,
or that the time in "iat" is correct. Binding "model" to the model actually
executed requires runtime attestation, for example
{{I-D.durga-scitt-model-activation-binding}}.

## Algorithm Failure and Downgrade

The suite is in every signed protected header, so an attacker cannot strip
envelopes or replace the suite without invalidating signatures. Downgrade
to a weaker suite issued legitimately by the Issuer (for example
classical-only) is prevented by Verifier policy (step 6), not by the
receipt. If one foundation is broken, an attacker can forge that envelope
but not the others; since all must verify, the bundle remains
unforgeable as long as one foundation holds and the corresponding key is
not compromised.

## Key Compromise and Rotation

Compromise of one key of a suite has the same effect as a break of that
foundation. Compromise of all keys allows forgery of new receipts; receipts
registered in a transparency log before the compromise remain
distinguishable by their inclusion time. Issuers SHOULD keep keys of
different foundations in separate key stores, derived from independent
seeds, and SHOULD publish key sets with validity periods (key epochs).

## Equivocation and Truncation {#sec-truncation}

An Issuer can sign two different receipts for the same (stream, n) and show
each to a different party. Sequence floors detect this only for a Verifier
that sees both. Transparency registration and counterparty retention of
receipts make equivocation detectable. Deleting the tail of a stream is not
detectable from the chain; signed stream heads registered in a transparency
log bound it.

## Replay

A valid receipt presented again is detected by a stateful Verifier through
the Sequence Floor. Stateless Verifiers cannot detect replay and MUST NOT
use ACR validity alone to authorize a new payment.

## Parsing

Verifiers MUST reject indefinite-length items, duplicate map keys,
non-deterministic encodings, trailing bytes and unknown "v" values. The
signature covers the protected header and payload octets exactly as
received; the deterministic-encoding checks exist so that two
implementations never disagree on which claims were signed.

## Signature Sizes and Denial of Service

SLH-DSA verification is more expensive than ML-DSA or Ed25519. Verifiers
SHOULD perform the structural steps (1-6) before any signature verification,
and SHOULD limit bundle size (Suite 1 bundles are about 14 KB).

## Randomness

ML-DSA and SLH-DSA support hedged signing. Deterministic signing is
acceptable but removes protection against some fault attacks; hedged
signing is RECOMMENDED for production.

# IANA Considerations

## COSE Header Parameter

IANA is requested to register the following in the "COSE Header
Parameters" registry:

* Name: acr-fs
* Label: TBD1 (requested from the range 256 to 65535)
* Value Type: array
* Value Registry: COSE Algorithms
* Description: Foundation Suite and envelope index of an Agentic Commerce
  Receipt bundle
* Reference: this document

## Media Type

IANA is requested to register the media type "application/acr+cbor" per
{{RFC6838}}:

* Type name: application
* Subtype name: acr+cbor
* Required parameters: none
* Optional parameters: none
* Encoding considerations: binary (CBOR)
* Security considerations: see the Security Considerations section of this
  document
* Interoperability considerations: none
* Published specification: this document
* Applications that use this media type: agentic commerce systems, audit and
  dispute tooling
* Fragment identifier considerations: none
* Additional information: none
* Person and email address to contact for further information: the author
* Intended usage: COMMON
* Restrictions on usage: none
* Author/Change controller: IETF

## ACR Binding Identifiers Registry

IANA is requested to create the "Agentic Commerce Receipt Binding
Identifiers" registry with the policy Specification Required. Each entry
has a binding-id (text string), a description, and a reference. Initial
contents are the binding-id values in {{tab-bindings}}, with this document
as reference.

## ACR Foundation Suites Registry

IANA is requested to create the "Agentic Commerce Receipt Foundation
Suites" registry with the policy Specification Required, listing named
suites (an identifier, an ordered list of COSE algorithm values, and a
reference). Initial entry: "suite-1" = \[-49, -51, -19\], this document.
Registration is informative; the suite carried in a receipt is always the
explicit algorithm list.

--- back

# Test Vectors {#vectors}

Twelve test vectors accompany this draft {{ACR-VECTORS}}. They were
generated with a JavaScript implementation using the @noble/post-quantum
0.6.1, @noble/curves 2.2.0 and @noble/hashes 2.2.0 libraries, and verified
by an independently written Python implementation using cbor2,
dilithium-py, slh-dsa and the Python cryptography package. Both
implementations return the same verdict and the same reason code for all
twelve vectors.

All keys are test keys whose seeds are derived from public labels
("ACR-TEST-VECTOR-SEED/..."); they MUST NOT be used for any other purpose.
Signatures in the vectors are deterministic so that the file can be
regenerated byte for byte.

| ID | Case | Expected |
|---|---|---|
| P1 | x402 purchase, Suite 1, first receipt of a stream | valid |
| P2 | AP2 checkout and payment mandates, n = 2 chained to P1, floor 1 | valid |
| P3 | Suite with SLH-DSA-SHA2-128f under a private-use algorithm value (-65601) | valid (if suite accepted) |
| N1 | outcome status altered in all envelopes | signature_invalid |
| N2 | SLH-DSA envelope removed | suite_length_mismatch |
| N3 | SLH-DSA and Ed25519 envelopes swapped | suite_order_mismatch |
| N4 | P1 replayed to a Verifier with floor 1 | stale_sequence |
| N5 | Ed25519 envelope validly signs a different payload | payload_mismatch |
| N6 | Ed25519-only bundle, all signatures valid | suite_not_acceptable |
| N7 | Suite 1 bundle signed by untrusted keys | unknown_key |
| N8 | n = 2 with a "prev" that does not match P1 | chain_mismatch |
| N9 | content type changed in one protected header | header_mismatch |
{: #tab-vectors title="Test vectors"}

The P1 payload in diagnostic notation:

~~~ cbor-diag
{
  "v": 1,
  "in": [[-16, h'7c7d1f89822577cd239819f4429b795d
                 0458529fc9772c3c1df434f26f48da94']],
  "act": {
    "type": "purchase",
    "params": [-16, h'7c7d1f89822577cd239819f4429b795d
                      0458529fc9772c3c1df434f26f48da94'],
    "target": "https://api.example/report"
  },
  "iat": 1797087600,
  "iss": "https://operator.example/acr",
  "out": {
    "result": [-16, h'6bc09ee3aeaaeb903b818eb2252c38d5
                      8ec9a8b189a85156114e15fc5f79e6b3'],
    "status": "success"
  },
  "pay": [{
    "ref": "0x11111111111111111111111111111111"
           "11111111111111111111111111111111",
    "proto": "x402/2",
    "network": "eip155:8453",
    "evidence": [-16, h'bc805b2683f0209b5eb85fbe2e9eab55
                        0af2e93cdbc50eeebfc34a3b3a7ebb10']
  }],
  "seq": {"n": 1, "stream": h'2ebe15782fe07624b0b29ae16c23f988'},
  "sub": {"id": "urn:example:agent:shopper-01"},
  "auth": [{
    "ref": [-16, h'9a6ccc8129fedb8978c8cbee94f196c3
                   0609146057ff15f765f7b87a4d2378a0'],
    "type": "x402-payment-requirements"
  }],
  "model": {
    "id": "example-llm",
    "ver": "2026-11",
    "root": [-16, h'1fa4f085d849799b461c7f990aeddf1c
                    5e8ca1d0410564c044f665def74c769b']
  }
}
~~~

(Adjacent text strings are concatenated, per {{Appendix G.4 of RFC8610}}.)

The encoded P1 payload is 627 octets with SHA-256
f9952324a75cbb2b48ecaa5404fbdba4eca5b30650004e4d42c514ceb0a8c98d.
The P1 bundle is 13562 octets with SHA-256
0b187465f033490dd2ea565f72c0b0cdf2a6e259d5c9e18e1bd1a47eb4c18d60.

The protected header of the P1 Primary Envelope:

~~~ cbor-diag
{
  1: -49,
  3: "application/acr+cbor",
  4: h'be045316ccea66b664c8e44784fbe174
       7e610ca0fa7f5ad8fc531355001d8b7d',
  15: {1: "https://operator.example/acr",
       2: "urn:example:agent:shopper-01"},
  "acr-fs": [[-49, -51, -19], 0]
}
~~~

# Implementation Status

This section is to be removed before publication as an RFC, following
RFC 7942.

* Reference implementations (JavaScript generator and verifier; Python
  verifier) of this draft exist alongside the test vectors. Both were
  written by the same author, using disjoint cryptographic and CBOR
  libraries.
* FractalAI has operated, since December 2026, a production service that
  issues payment receipts signed with ML-DSA-65, SLH-DSA-SHA2-128f and
  Ed25519 over the same canonical bytes. That deployment predates this
  draft and does NOT yet use the format defined here: it uses a JSON
  canonical form, SLH-DSA-SHA2-128f with a non-empty FIPS 205 context
  string, and no COSE envelope. Migration to this profile is planned.
  The cryptographic implementations used are open-source libraries, not
  CMVP-validated modules.

# Open Issues

* Integer claim keys instead of text keys (smaller, less readable).
* Whether SLH-DSA-SHA2-128s (registered path, smaller, slower to sign) or
  the "f" variant (faster signing, larger, not yet registered for COSE)
  should be in the default suite.
* Whether the claim set should be aligned with, or replaced by, one of the
  existing agent record drafts, keeping only the multi-foundation signature
  layer and the commerce bindings.
* Whether binding identifiers should be URIs.
* Signed stream heads: dedicated structure versus a receipt with a reserved
  action type.
* Intended status (Standards Track versus Informational or Experimental).

# Acknowledgments
{:numbered="false"}

This draft builds on the SCITT architecture and on the PQ agentic
delegation work of Raghuvar Karthik Durga, whose test vectors were
contributed by the author.
