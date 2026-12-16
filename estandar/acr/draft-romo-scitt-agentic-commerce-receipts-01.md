---
title: "Post-Quantum Verifiable Receipts for Agentic Commerce: A SCITT Profile"
abbrev: "PQ Agentic Commerce Receipts"
category: std
docname: draft-romo-scitt-agentic-commerce-receipts-01
submissiontype: IETF
number:
date: 2026-12-17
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
    ins: J. Romo Sanchez
    name: John Romo Sanchez
    surname: Romo Sanchez
    org: FractalAI
    country: Colombia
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
  RFC4998:
  RFC7493:
  RFC9054:
  RFC6283:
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
  I-D.zambo-aer1:
  I-D.dogru-cedulon-core:
  I-D.dogru-cedulon-pq-hybrid:
  I-D.housley-lamps-rfc3161-update:
  CNSA2:
    title: "Announcing the Commercial National Security Algorithm Suite 2.0"
    author:
      org: National Security Agency
    seriesinfo:
      "NSA Cybersecurity Advisory": "U/OO/194427-22, PP-22-1338, Ver. 1.0"
    date: 2022-09
    target: https://media.defense.gov/2022/Sep/07/2003071834/-1/-1/0/CSA_CNSA_2.0_ALGORITHMS_.PDF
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
  AMEP:
    title: "AMEP: Agentic Mandate Evidence Protocol, specification v0.2 (commit 86d38886141eaab3e41d2581b9aa5323f92b4d97)"
    author:
      org: AMEP project
    date: 2026-12
    target: https://github.com/stafordtituss/amep/blob/86d38886141eaab3e41d2581b9aa5323f92b4d97/spec/amep-v0.2.md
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
its authorization (for example an AP2 or AMEP mandate), its parameters
(for example the x402 payment requirements it accepted), its inputs,
the identity of the model that produced it, the payment evidence, each
item with its role (authorization or settlement), and the outcome,
together with a per-stream sequence
number and hash chain. An ACR is carried as one or more COSE_Sign1
envelopes over the same payload, each signed with a different signature
foundation (lattice-based ML-DSA-65, hash-based SLH-DSA and classical
Ed25519 in the default suite), all of which must verify. The primary
envelope is a valid SCITT Signed Statement, so receipts can be registered
with a SCITT Transparency Service. Verification is offline and requires
only the receipt and pinned issuer keys. The verification result
separates a verdict on the bundle, whose reason codes distinguish "the
receipt is invalid" from "the Verifier could not tell", from a separate
status saying whether the receipt's ordering in its stream was evaluated,
and from a protection status saying whether its signatures, or archival
renewal records, still distinguish it from a forgery. When the referenced
artifacts are presented with the receipt, the result also says whether
they match and agree with the signed claims, and whether the status of
the authority relied on was established at an independently known time.
Every accepted receipt carries at least one post-quantum signature.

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

Other related drafts occupy neighbouring slots:

* AER-1 {{I-D.zambo-aer1}} specifies a portable execution receipt for one
  AI agent tool call. As its own Security Considerations section states,
  issuer authentication is not part of that specification and it defines
  no signature scheme: verification proves that the recorded bytes were
  not altered after minting, not who minted them, and binding a receipt
  to its issuer requires an out-of-band trust root or a signature scheme
  documented alongside the receipt. AER-1 can register its anchored
  digest with a SCITT Transparency Service as the payload of a Signed
  Statement. It is therefore a payload profile that can sit on a common
  signed layer such as the one in {{multi}}, rather than an alternative
  to it.
* Cedulon {{I-D.dogru-cedulon-core}} specifies auditable payments for AI
  agents on top of HTTP 402, AP2 and card systems: a signed Trade
  Manifest before payment, a default-deny Policy Decision Point, a Spend
  Receipt carried as a COSE/CWT claim set, and reconciliation against
  rail extracts. Its hybrid profile {{I-D.dogru-cedulon-pq-hybrid}} adds
  one ML-DSA-87 COSE_Sign1 over the same payload as the Ed25519 one;
  under a hybrid policy both signatures must verify under pinned keys,
  and a Verifier that does not implement the hybrid profile reads only
  the nested classical object. Its experience is that keeping the
  signature layer separable from the claim set allowed the second
  signature to be added without changing the claims, which is the same
  design choice made here.

The signature layer ({{multi}}) is deliberately separable from the claim set
({{claims}}). It can be applied to other agent-record payloads, and the
claim set can be carried by other envelopes. Which claim set the agent
record drafts converge on is a question for the working group's
consolidation process, to be decided on verified evidence; this document
contributes the multi-foundation post-quantum signature layer, the
commerce bindings, and a verification result whose reason codes let
independent implementations agree on why a bundle fails
({{verify-result}}).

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
: The sequence number of the latest receipt a Verifier has accepted, with
  ordering status "checked", for a Stream. Together with, optionally, the
  payload of that receipt it is the head of the Stream for that Verifier
  ({{sequence}}).

Post-Quantum Algorithm:
: A signature algorithm whose security is not known to be broken by a
  cryptographically relevant quantum computer (CRQC); for this document,
  the algorithms of {{tab-pq-algs}}.

Key Set (Key Epoch):
: A set of public keys of one Issuer, at most one per algorithm, together
  with the Issuer identifier ("iss") it belongs to and a validity period
  \[not_before, not_after) expressed in epoch seconds. A key in a Key Set
  is authorized to sign receipts for that Issuer only. An Issuer rotates
  keys by publishing a new Key Set whose validity starts where the
  previous one ends.

Archive Authority:
: A party trusted by a Verifier for time, such as a time-stamping
  authority, a SCITT Transparency Service or the Verifier's own archive,
  that signs renewal records ({{sec-renewal}}).

Verification Result:
: The output of the procedure in {{verify}}: a verdict ("valid" or a
  reason code), the class of that reason code, an ordering status, a
  protection status, an artifacts status and an authority status
  ({{verify-result}}).

Presentation:
: Material given to a Verifier together with a bundle, outside the
  bundle: the octets of referenced artifacts, each at a named position
  of the claim set, and optionally an independent action time
  ({{verify}}). A presentation never comes from the unprotected header.

Independent Action Time:
: A time for the action that the Verifier obtained from a source other
  than the Issuer's "iat" (for example the executed time of a
  facilitator-signed settlement), with a bound on its error. Both are
  non-negative integers in seconds since the epoch, the units of "iat".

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
  "type": tstr,               ; e.g. "purchase", "authority-change"
  ? "target": tstr,           ; URI of the resource or counterparty
  ? "params": digest,         ; digest of the action parameters
  ? "supersedes": [+ digest]  ; iff "type" is "authority-change"
}

authz-ref = {
  "type": binding-id,         ; see the Bindings section
  "ref": digest,              ; digest of the exact artifact bytes
  ? "st": status-ref          ; status of that authority relied on
}

status-ref = {
  "ref": digest,              ; digest of the exact status artifact
  "asof": uint                ; that artifact's own "as of" time
}

model-ref = {
  "id": tstr,                 ; model identifier
  ? "ver": tstr,              ; version or revision
  ? "root": digest            ; digest of a signed model manifest
}

payment-ref = {
  "proto": binding-id,        ; e.g. "x402/2", "ap2", "acp"
  "role": "authorization" / "settlement",
  ? "network": tstr,          ; e.g. CAIP-2 chain id, card network
  ? "ref": tstr,              ; transaction or payment identifier
  ? "settles": uint,          ; iff "role" is "settlement"
  "evidence": digest          ; digest of the payment evidence bytes
}

outcome = {
  "status": "success" / "failure" / "denied" /
            "pending" / "reversed" / "unknown",
  ? "result": digest,         ; digest of the result delivered
  ? "receipts": [+ digest]    ; digests of counterparty receipts
}

digest = [
  alg: int,                   ; COSE hash algorithm, see Digests
  value: bstr
]

binding-id = tstr
~~~
{: #cddl-claims title="ACR claim set"}

The following rules are part of acr-claims; a claim set that breaks one
of them does not match it (step 8 of {{verify}}, "malformed_claims"):

* "act"."supersedes" is present if and only if "act"."type" is
  "authority-change". A receipt of type "authority-change" MUST carry
  "params" (the digest of the artifact that changes the authority, for
  example a revocation) and MUST NOT carry "pay"
  ({{authority-status}}).
* Every "pay" entry states its "role". An entry with "role"
  "settlement" MUST carry "ref" and "settles"; "settles" is the index,
  in the same "pay" array, of an entry with "role" "authorization" and
  the same "proto". An entry with "role" "authorization" MUST NOT carry
  "settles". No two "settlement" entries of one receipt have the same
  ("proto", "network", "ref"); an absent "network" counts as the empty
  string.
* If "ext" carries the AER-1 binding ({{sec-aer1}}), the rules of that
  section hold.

"act"."params" is optional: an action whose parameters are not recorded
(for example an AER-1 tool call without "input_hash") omits it rather
than carrying a digest of nothing. "out"."status" "unknown" states that
the Issuer makes no statement about the outcome; it is not "failure".
The "role" of a "pay" entry is stated by the Issuer under every
signature, so that a Verifier given the payment evidence checks it
against the stated role (step 12 of {{verify}}) instead of inferring the
role from the presence of "ref".

## Digests {#digests}

Every reference to an external object is a digest of the exact octets of
that object as it was received or produced (for a JWT or SD-JWT, the
compact serialization; for a JSON message, the octets as transmitted). An
ACR never re-serializes the referenced object.

Every value in a position of type "digest" in {{cddl-claims}} is a pair
of a COSE hash algorithm identifier {{RFC9054}} and a non-empty hash
value. The algorithm identifier is part of the signed payload, so it is
bound by every signature of the bundle and cannot be changed without
invalidating them.

Issuers MUST support SHA-256 (-16) and SHOULD use it for every digest of
a receipt. Issuers MAY use SHA-384 (-43) or SHA-512 (-44). Issuers MUST
NOT use an algorithm marked "MUST NOT" in {{tab-digest-algs}}, and MUST
NOT use an algorithm whose output is shorter than 256 bits.

| COSE alg | Name | Output (octets) | Issuer | Verifier default |
|---|---|---|---|---|
| -16 | SHA-256 | 32 | MUST support, SHOULD use | accept |
| -43 | SHA-384 | 48 | MAY | accept |
| -44 | SHA-512 | 64 | MAY | accept |
| -17 | SHA-512/256 | 32 | MAY | policy |
| -18 | SHAKE128 (256-bit output) | 32 | MAY | policy |
| -45 | SHAKE256 (512-bit output) | 64 | MAY | policy |
| -14 | SHA-1 | 20 | MUST NOT | MUST NOT accept |
| -15 | SHA-256/64 | 8 | MUST NOT | MUST NOT accept |
{: #tab-digest-algs title="Digest algorithms"}

Every Verifier MUST recognise the algorithms in {{tab-digest-algs}},
with their output lengths, and holds a list of acceptable digest
algorithms that MUST include SHA-256 and MUST NOT include an algorithm
marked "MUST NOT". The default list is SHA-256, SHA-384 and SHA-512; a
configuration that gives no list, or gives the list as null (in a JSON
configuration), uses the default list (vector F11). The members of the
list are numbers compared by value, so -16.0 is -16 (vector F12); a
member that is not a number names no algorithm. A
Verifier MUST refuse a configuration whose list does not include
SHA-256: it verifies nothing under that configuration. An
algorithm marked "MUST NOT" that a configuration lists anyway is
ignored, so that step 8(e) still rejects it (vector D02), in the same
way as a listed suite without a post-quantum Primary Envelope
({{semantics}}). In
step 8 of {{verify}}, for every digest in the claim set: an empty value,
or a value whose length differs from the output length of a recognised
algorithm, makes the claims malformed ("malformed_claims"); a recognised
algorithm that is not in the acceptable list is rejected
("digest_alg_not_acceptable", invalid), even if a local policy lists an
algorithm marked "MUST NOT"; an algorithm the Verifier does not
recognise makes the result "digest_alg_unsupported" (indeterminate). A
Verifier that compares a digest with an object, or with a previous
payload, MUST compute it with exactly the algorithm named in the digest,
and MUST NOT accept a match under any other algorithm. These rules apply
to positions typed "digest" by this document; digests inside "ext" are
governed by the extension that defines them. The kid ({{cose}}) is
always SHA-256 and is not a "digest" in this sense.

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

Each Stream starts at "n" = 1 and increments by exactly one per
receipt. A receipt with "n" = 1 MUST NOT contain "prev". A receipt with
"n" greater than 1 MUST contain "prev", the digest ({{digests}}) of the
payload octets of the receipt with sequence number "n" - 1 in the same
Stream. "n" = 0 is not allowed. These rules are checked by every
Verifier, stateful or not (step 8 of {{verify}}).

An Issuer MUST NOT issue two different payloads with the same (iss,
stream, n). An Issuer MUST durably record the "n" and the payload digest
of a receipt before releasing it. An Issuer that cannot establish, from
durable state, the last "n" and payload of a Stream (for example after
a crash or a restore from backup) MUST NOT continue that Stream: it
starts a new Stream with a fresh random identifier. A new Stream MAY
reference the last receipt known for the old one in an extension; it is
not a continuation for the purposes of "prev".

A Verifier that keeps ordering state for an (Issuer, stream) holds its
head: the Sequence Floor F, which is the "n" of the latest receipt it
accepted with ordering status "checked", and optionally the payload of
that receipt. A Verifier that holds the payload but no floor takes F
from the "n" of that payload. Ordering state that the Verifier cannot
read exactly is a Verifier-state error, never evidence about the
receipt: a floor that is not an exact unsigned integer (integers are
never rounded, {{sec-parsing}}; the forms a configuration may use are
in {{vectors}}), a held head that is not exactly one deterministically
encoded, untagged CBOR data item that is a map whose "seq" is a map
with an unsigned integer "n", or a held head whose "n" differs from the
floor. A head need not satisfy the rest of the claims CDDL: only its
"seq"."n" and its octets (for "prev") are used (vectors F01 to F03). The Verifier then reports "state_unusable"
(indeterminate) and MUST NOT report "valid" for that receipt until its
state is repaired. A Verifier SHOULD hold the head payload as well as
the floor: with the floor alone, "prev" of the next receipt is not
checked, and a fork by the Issuer at n = F + 1 goes undetected. Given a
receipt with sequence number n (step 10 of {{verify}}):

* n < F: the receipt is stale ("stale_sequence"). A replay of an
  earlier receipt and a conflicting earlier receipt cannot be told apart
  without the earlier payload.
* n = F: if the Verifier holds the head payload and the receipt's payload
  differs from it, the Issuer has signed two different payloads for the
  same (iss, stream, n) ("sequence_equivocation"); the Verifier SHOULD
  retain both bundles as evidence. Otherwise the receipt is a replay of
  the head ("stale_sequence").
* n = F + 1: if the Verifier holds the head payload, "prev" MUST equal
  the digest of that payload computed with the algorithm named in
  "prev" (otherwise "chain_mismatch"). The ordering status is "checked".
* n > F + 1: one or more receipts are missing between the head and this
  receipt. The ordering status is "gap": the receipt is not stale, its
  "prev" cannot be checked, and nothing is alleged against it. One case
  is decidable: if the Verifier holds the head payload, "prev" equals
  its digest, and the "n" of that payload is not n - 1, then "prev"
  names a receipt that is not the one at n - 1, and the receipt is
  "chain_mismatch" with ordering status "checked".

A Verifier advances its head only on a "valid" verdict with ordering
status "checked", and MUST durably record the new head before it relies
on that result to authorize an action. It MUST NOT advance the head on
ordering status "gap"; it MAY keep such receipts and evaluate them again,
in order, once the missing receipts have been received. A receipt with
ordering status "gap" MUST NOT be used, alone, to authorize a payment,
in the same way as one with "not_evaluated" ({{sec-replay}}).

A Verifier that has lost its ordering state, or that restores it from a
copy that may be older than its last recorded head (for example a
backup or a snapshot), MUST treat that state as absent, and report
ordering status "not_evaluated", until it has re-established the head
from a source it trusts (its own write-ahead record, a signed stream
head in a transparency log, or the Issuer's countersigned head).
Otherwise receipts accepted between the copy and the loss would be
accepted again as "checked".

"Stale", "gap", "truncated" and "not evaluated" are different
statements. A Verifier that holds no ordering state for the (Issuer,
stream) of a receipt has no evidence about its ordering. It reports the
ordering status "not_evaluated" ({{verify-result}}) and MUST NOT report
the receipt as stale, replayed, equivocating, out of sequence or
truncated. Truncation of the end of a stream is not detectable from the
chain alone; it is detected by comparing against a later signed head,
a transparency log, or a counterparty's copy ({{sec-truncation}}).
The first receipt a Verifier sees for a Stream is "not_evaluated"; the
Verifier MAY then start ordering state at that receipt's "n", and a later
"checked" status attests continuity from that point only.

## Authority Status and Changes {#authority-status}

"auth"."st" records the status of an authority artifact that the Issuer
relied on: "st"."ref" is the digest of the exact status artifact, and
"st"."asof" repeats that artifact's own "as of" time, so that a Verifier
without the artifact still sees how fresh it was. For the binding
"amep-mandate" the status artifact is an AMEP status record ({{AMEP}}:
kind "status", target, as_of, and revoked_at when revoked), signed under
AMEP.

What "st" establishes: that the Issuer, under every signature of the
bundle, committed to having relied on that status. What it does not
establish: that the status is authentic (it is verified under its own
protocol and reported to the Verifier as authenticated, step 13), that
it was the latest status (AMEP status records are not sequenced), or
that the action happened before a revocation (that needs an Independent
Action Time, step 13). An Issuer that omits "st" makes no statement
about status; a Verifier whose policy requires a status then returns
"authority_status_missing".

A receipt whose "act"."type" is "authority-change" records, in the
Issuer's Stream, that the authority artifacts listed in
"act"."supersedes" are no longer relied on from that Stream position
on. "act"."params" is the digest of the artifact that made the change
(for AMEP, the principal's revocation), and "auth" names the authority
that replaces them, if any. A Verifier holding the Stream's state
rejects later receipts of that Stream that still cite a superseded
authority ("superseded_authority", step 10). The value
"authority-change" of "act"."type" is reserved by this document.

What an authority change establishes: an in-stream, Issuer-signed
statement that cannot be removed without breaking the chain
({{sequence}}). What it does not establish: anything outside that
Stream. Another Stream of the same Issuer, or another Issuer, can still
cite the superseded authority without a state-holding Verifier noticing
(vector C11); a status ("st") that shows the revocation is the defence
there ({{sec-evidence-reuse}}).

# COSE Encoding {#cose}

## Protected Header

Each envelope of an ACR Bundle is a COSE_Sign1 {{RFC9052}} whose protected
header contains:

alg (1):
: The algorithm of this envelope. MUST equal the algorithm at this
  envelope's index in the Foundation Suite.

kid (4):
: The SHA-256 digest (32 octets) of the raw public key octets for this
  algorithm, in the encoding defined by the algorithm's specification:
  the public key encoding of {{FIPS204}} (pkEncode) for ML-DSA, the
  public key PK.seed || PK.root of {{FIPS205}} for SLH-DSA, and the
  32-octet public key of {{RFC8032}} for Ed25519. The digest is not
  computed over a SubjectPublicKeyInfo or COSE_Key structure. A kid is
  required by {{RFC9943}} when no X.509 header is present. The algorithm
  is bound to the key through the protected alg parameter, since
  Verifiers select keys by the pair (alg, kid) ({{verify}}, step 7).
  Whether to move to a digest over the canonical SubjectPublicKeyInfo DER
  encoding, as {{I-D.dogru-cedulon-pq-hybrid}} does, so that kid values
  agree across drafts, is an open issue ({{open-issues}}).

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

## Unprotected Header {#unprotected-header}

The unprotected header is empty when the bundle is created. After
registration with a SCITT Transparency Service, the COSE Receipt
{{RFC9942}} is placed in the "receipts" header parameter (394) of the
Primary Envelope's unprotected header. This does not affect any signature.

Because it is not signed, the unprotected header MUST NOT influence
verification. It MUST NOT contain alg (1), crit (2), kid (4) or acr-fs,
and a parameter that also appears in the protected header MUST carry an
identical value there; Verifiers reject a bundle that violates either rule
({{verify}}, step 2). Other parameters, such as "receipts", are ignored by
the procedure, except that they count toward the size limit of step 1. Renewal records ({{sec-renewal}}) are carried in the
"acr-renewals" parameter (TBD2) of the Primary Envelope as an array of
bstr; they are not covered by the bundle's signatures, carry their own,
and are used only as evidence in step 9.

## ACR Bundle

~~~ cddl
acr-bundle = [+ COSE_Sign1_Tagged]
~~~

The bundle has exactly as many envelopes as the suite has algorithms,
ordered by index. The Primary Envelope (index 0) MUST use a post-quantum
algorithm ({{tab-pq-algs}}), so every bundle carries at least one
post-quantum signature.

# Multi-Foundation Signatures {#multi}

## Default Suite and High-Assurance Suite

Implementations MUST support Foundation Suite 1:

| Index | Algorithm | COSE alg | Foundation |
|---|---|---|---|
| 0 | ML-DSA-65 | -49 | module lattices |
| 1 | SLH-DSA-SHA2-128s | -61 (requested) | hash functions |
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

The value -61 is the assignment requested for SLH-DSA-SHA2-128s in
{{I-D.ietf-cose-sphincs-plus}} as of its -12 revision (earlier revisions
requested -51, which the -00 version of this document used). Until IANA
assigns a value, implementations of this draft use -61.

Implementations MAY also support Foundation Suite 2, intended for receipts
that must meet a category 5 security level, for example deployments
aligned with CNSA 2.0 {{CNSA2}}:

| Index | Algorithm | COSE alg | Foundation |
|---|---|---|---|
| 0 | ML-DSA-87 | -50 | module lattices |
| 1 | SLH-DSA-SHA2-256s | TBD (private use -65602 in the test vectors) | hash functions |
{: #tab-suite2 title="Foundation Suite 2 (optional)"}

Suite 2 has no classical member. ML-DSA-87 raises the security level of
the lattice member (NIST category 5 instead of 3), but it does NOT add
foundation diversity: ML-DSA-65 and ML-DSA-87 rest on the same module
lattice assumptions, and a cryptanalytic break of one is expected to
affect the other. Suite 2 therefore pairs ML-DSA-87 with a hash-based
member at the same category. CNSA 2.0 lists ML-DSA-87 for general
signing but does not list SLH-DSA; in a deployment constrained to CNSA
2.0, ML-DSA-87 is the conformant member and SLH-DSA-SHA2-256s is an
additional hedge, not a substitute.

The "s" (small) parameter set is chosen over the "f" (fast) one because
receipts are signed once, stored for years and verified many times. With
the reference implementation used for the test vectors, an
SLH-DSA-SHA2-256s signature is 29792 octets against 49856 for
SLH-DSA-SHA2-256f (40% smaller per archived receipt), verification is
about twice as fast (about 5 ms against 10 ms), and signing is about ten
times slower (about 3.6 s against 0.34 s in pure JavaScript; native
implementations are substantially faster). Signing cost falls on the
Issuer once per receipt; size and verification cost fall on every holder
and every Verifier for the life of the record. Suite 2 is about 34.4 KB
of signatures per receipt (4627 + 29792 octets); a Suite 2 bundle is
about 36 KB.

{{I-D.ietf-cose-sphincs-plus}} deliberately registers only the category 1
"small" SLH-DSA parameter sets, so SLH-DSA-SHA2-256s has no COSE algorithm
value. The SHA-2 based category 3 and 5 parameter sets of {{FIPS205}} use
SHA-512 for the functions affected by the chaining-state collision
attacks on SHA-256 based SPHINCS+ at higher security categories, as
discussed in that document. Until a value is registered, Suite 2 can only be used
with a private-use algorithm value agreed between the parties, and the
test vectors use -65602 for that purpose.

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
3. A receipt can be kept verifiable after its algorithms weaken by
   archival renewal ({{sec-renewal}}), which adds evidence next to the
   bundle without altering or re-signing it. Re-signing the same claims
   later with the Issuer's current keys is not a renewal: "iat" falls in
   an earlier Key Set, so step 9 rejects it ("key_out_of_validity").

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

## Semantics {#semantics}

A bundle is valid only if every envelope verifies. There is no "k of n"
mode: a Verifier that accepted any single foundation would reduce the
security of the bundle to that of its weakest member. A Verifier that
cannot verify a member algorithm MUST treat the bundle as unverifiable
(reason code "unsupported_alg", class "indeterminate"), not as partially
valid and not as invalid. Verifiers apply a local policy listing the suites
they accept ({{verify}}, step 6).

At least one post-quantum signature is always required. Every suite a
Verifier accepts MUST have a post-quantum algorithm at index 0, and a
conforming configuration lists no other suite. A suite that a
configuration lists without one is ignored: step 6 rejects a bundle of
that suite with "suite_not_acceptable", as if the suite were not listed
(vectors N34 and N35), and the configuration is not refused for it, so
its other suites remain usable (vector P19). This is the rule of
{{digests}} for a listed digest algorithm marked "MUST NOT", which is
ignored so that step 8(e) still rejects it (vector D02): an entry that
this document prohibits is ignored where it is used, whereas a
configuration that lacks something every configuration must have, or
gives a value that cannot be read (a digest list without SHA-256,
{{digests}}; an evaluation time that is not an integer, {{verify}}),
is refused as a whole. A Verifier MAY warn its operator about an
ignored entry. No local policy can make a classical-only bundle, or a
bundle whose Primary Envelope is classical, valid. Classical members
such as Ed25519 are permitted only in addition to a post-quantum
Primary Envelope.

| COSE alg | Algorithm |
|---|---|
| -48, -49, -50 | ML-DSA-44, -65, -87 {{FIPS204}} {{RFC9964}} |
| -61 (requested) | SLH-DSA-SHA2-128s {{FIPS205}} |
| -65601, -65602 (private use, vectors) | SLH-DSA-SHA2-128f, -256s |
{: #tab-pq-algs title="Post-quantum algorithms"}

{{tab-pq-algs}} is a closed list: the post-quantum algorithms of this
document are exactly the COSE algorithm values it names, and step 6
treats every other value, including other SLH-DSA parameter sets and
composite algorithms, as not post-quantum. A value is added only by a
revision of this document or by a registration in the ACR Foundation
Suites registry that names it ({{iana}}); the private-use values are
for the test vectors and for agreements between the parties that use
them.

# Verification Procedure {#verify}

## Verifier Inputs

A Verifier is configured with:

* for each Issuer it trusts, one or more Key Sets of that Issuer, each
  bound to the Issuer identifier ("iss"), with its validity period and,
  for each key, its algorithm and kid, obtained out of band (pinned). A
  Verifier that is expected to evaluate receipts issued before a key
  rotation holds the Key Sets of earlier epochs as well as the current
  one ({{sec-key-epochs}}). A Verifier that accepts the same key for more
  than one Issuer lists it in a Key Set of each of them; a key is never
  authorized for an Issuer by being held for another
  ({{sec-cross-issuer}}). A kid is compared as octets; where a
  configuration writes it in hexadecimal, upper and lower case are
  equivalent;
* the list of acceptable Foundation Suites, each with a post-quantum
  algorithm at index 0 (a listed suite without one is ignored, not a
  reason to refuse the configuration: {{semantics}});
* the list of acceptable digest algorithms ({{digests}});
* optionally, per (iss, stream): the head of the Stream (a Sequence Floor
  and, optionally, the payload of the receipt at the floor), together
  with whether that state is authoritative ({{sequence}});
* the evaluation time, which is the current time unless the Verifier is
  asked to evaluate at another time (for example by an auditor
  reconstructing a past decision). A deployed Verifier always has one:
  it uses the current time when it is given no other. Test vectors that
  give no evaluation time are evaluated at the fixed time defined in
  {{vectors}}, so that their results do not depend on when they are run.
  An evaluation time given to the Verifier is an integer as t and b
  below are; a configuration that gives one that is not is an error in
  the configuration, which the Verifier refuses (it verifies nothing
  under it) rather than falling back to another time;
  optionally, for each signature and
  hash algorithm,
  a distrust time from which it no longer provides security, and for each
  Key Set, a compromise time from which its private keys may have been
  known to others; and the Key Sets and acceptable suites of the Archive
  Authorities it trusts ({{sec-renewal}});
* optionally, further state, authoritative or not as the Stream head
  is: per (iss, stream), the set of superseded authority digests
  ({{authority-status}}); an index of settlements already relied on,
  keyed by (iss, proto, network, ref), where an absent "network" is the
  empty string, and giving the (iss, stream, n) that cited each; and an index of AER-1 receipts, keyed by their id and
  by the digest of their octets, giving the (iss, stream, n) that cited
  each ({{sec-aer1}}). State that is not authoritative is not used;
* optionally, a Presentation: the octets of artifacts referenced by the
  receipt, each at a position ("act.params", "auth/i", "auth/i/st",
  "in/i", "pay/i", "out.result", "out.receipts/j", "aer1"); for the
  AER-1 octets, the result of the AER-1 Section 6 checks run on them;
  the positions of the status artifacts that the Verifier authenticated
  under their own protocol; and an Independent Action Time t with a
  bound b, never derived from "iat". t and b are non-negative integers
  (in seconds, the units of "iat") at most 2^53 - 1. Written as JSON
  numbers, as in the vector file, they follow the rule for floors in
  {{vectors}}: a number whose value is an integer in \[0, 2^53 - 1\],
  so 102.0, 1e2 and -0.0 are integers (vectors G01 to G04) and
  9007199254740992 (2^53) is not (G05). A t or b that is not such an
  integer gives no Independent Action Time (vectors F24, F25, G05);
* a status policy: the "auth" binding-ids for which a status is required
  when the receipt commits funds (that is, carries "pay").

## Procedure

Given an ACR Bundle, the Verifier performs the following steps in order
and stops at the first failure, returning the reason code shown. A step
is completed before the next one starts. Within a step, the checks are
made in the order written; where a step says "for each envelope", all
the checks of that step are made on envelope 0, then on envelope 1, and
so on, so that the first failing check of the lowest index decides. The
result is therefore a function of the bundle and the Verifier's inputs
only: two conforming Verifiers with the same inputs return the same
six parts of the result ({{verify-result}}, {{tab-precedence}}). Implementations MAY evaluate checks in a different
order internally (for example to verify signatures in parallel),
provided the reported result is the one this order defines.

1. A bundle larger than 262144 octets is "malformed", before any
   decoding ({{sec-dos}}). Decode the bundle, under the rules of {{sec-parsing}}, as a non-empty
   CBOR array of COSE_Sign1_Tagged (tag 18) messages, each with a bstr
   protected header, a map unprotected header, a bstr payload and a bstr
   signature. The bundle MUST be exactly one CBOR data item: octets
   following it make the bundle malformed. This step is completed for
   every element of the array before step 2 starts. Otherwise:
   "malformed".
2. (a) Decode each protected header as exactly one well-formed CBOR map
   under {{sec-parsing}}, with no octets following it (otherwise
   "malformed"). A header that is not well formed is "malformed" even if
   it is also not deterministically encoded. (b) Each protected header
   MUST be deterministically encoded (otherwise
   "non_deterministic_header"). (c) In each protected header, alg MUST be
   an integer, kid a byte string and acr-fs a two-element array of a
   non-empty array of integers and an unsigned integer; if crit (2) is
   present it MUST be a non-empty array, without repetitions, of labels
   that this profile understands (the CWT Claims and acr-fs) and that are
   present in the protected header; (d) each unprotected header MUST
   satisfy {{unprotected-header}}. Otherwise: "malformed". Check (a) is
   applied to every envelope before (b), and (b) before (c) and (d).
3. Let S be the suite in acr-fs of the first envelope. Every envelope MUST
   carry acr-fs with the same suite S. Otherwise: "suite_inconsistent".
4. (a) The number of envelopes MUST equal the length of S (otherwise
   "suite_length_mismatch"). (b) For each envelope at position i, the
   acr-fs index MUST equal i and alg MUST equal S\[i\] (otherwise
   "suite_order_mismatch").
5. For each envelope: (a) its payload MUST be byte-identical to that of
   envelope 0 (otherwise "payload_mismatch"); (b) its CWT Claims MUST be
   identical to those of envelope 0 and its content type MUST be
   "application/acr+cbor" (otherwise "header_mismatch").
6. The first algorithm of S MUST be a post-quantum algorithm
   ({{tab-pq-algs}}) and S MUST be one of the acceptable suites. Otherwise: "suite_not_acceptable".
7. (a) Let I, the claimed Issuer, be the iss (label 1) of the CWT Claims
   of envelope 0, identical in every envelope after step 5. If I is not
   a non-empty text string: "issuer_mismatch". Then, for each envelope:
   (b) find, in all Key Sets the Verifier holds, the keys whose algorithm
   equals alg, whose kid equals the kid header (compared as octets), and
   whose public key octets hash to that kid; if there is none:
   "unknown_key"; (c) keep only the keys held in a Key Set of Issuer I;
   if none remains: "key_not_authorized_for_issuer"; (d) if the Verifier
   does not implement alg: "unsupported_alg"; (e) verify the signature,
   with a kept key, over \["Signature1", protected, h'', payload\] with
   the empty context string; any failure: "signature_invalid". For
   Ed25519, a key that is not the canonical encoding of a point of prime
   order (a small-order or mixed-order point, or the identity) is never
   usable, and a signature whose R is not torsion-free is invalid
   ({{sec-parsing}}).
8. (a) Decode the payload as exactly one well-formed CBOR data item (under
   {{sec-parsing}}), a map whose "v" is the integer 1; otherwise
   "malformed_claims". (b) It MUST be deterministically encoded;
   otherwise "non_deterministic_claims". (c) It MUST match the acr-claims
   CDDL of {{cddl-claims}} exactly: every map is closed (no member other
   than those listed; extensions go in "ext"), every required member,
   including "out", is present with its type, the rules of {{sequence}}
   on "n" and "prev" hold, and every digest value is non-empty and has
   the output length of its algorithm when the algorithm is in
   {{tab-digest-algs}}; otherwise "malformed_claims". (d) The CWT Claims
   iss and sub MUST equal "iss" and "sub"."id"; otherwise
   "issuer_mismatch". (e) If any digest uses an algorithm of
   {{tab-digest-algs}} that is not acceptable:
   "digest_alg_not_acceptable". (f) If any digest uses an algorithm not
   in {{tab-digest-algs}}: "digest_alg_unsupported".
9. (a) For each envelope, "iat" MUST fall within the validity period
   \[not_before, not_after) of at least one held Key Set of Issuer I that
   contains the key selected in step 7. Key Sets of other Issuers are not
   considered. Otherwise: "key_out_of_validity". (b) Protection
   ({{sec-renewal}}): if the bundle's protection has lapsed at the
   evaluation time and no renewal record establishes its existence
   before the lapse: "protection_lapsed". The protection status is
   "intact" or "renewed".
10. Ordering and Verifier state. If the Verifier's state is not
    authoritative ({{sequence}}), the ordering status is
    "not_evaluated" and this step ends without failure. Otherwise, if
    the Verifier holds a floor or a head payload for (iss, stream) that
    it cannot read exactly ({{sequence}}): "state_unusable" (ordering
    status "not_evaluated"). If it holds neither, the ordering status is
    "not_evaluated" and checks (a) to (e) are skipped. With F the
    Sequence Floor and n the receipt's "n": (a) if n < F,
    "stale_sequence"; if n = F, "sequence_equivocation" when the head
    payload is held and differs from the payload, else
    "stale_sequence"; (b) if n = F + 1 and the head payload is held,
    "prev" MUST be its digest under the algorithm named in "prev"
    (otherwise "chain_mismatch"); in these cases the ordering status is
    "checked"; (c) if n > F + 1, the ordering status is "gap", (d)
    except in the decidable case of {{sequence}} ("chain_mismatch",
    ordering status "checked"). (e) If the ordering
    status is "checked" or "gap" and the "ref" of an "auth" entry is in
    the superseded set held for (iss, stream):
    "superseded_authority". (f) If "out"."status" is not "reversed",
    for each "pay" entry with "role" "settlement": if the settlement
    index holds (iss, proto, network, ref) at a position other than this
    receipt's (iss, stream, n): "settlement_reused". (g) If
    "out"."status" is not "reversed" and the receipt carries the AER-1
    binding: if the AER-1 index holds the binding's "id", or its
    "receipt" digest, at a position other than (iss, stream, n):
    "aer1_replayed". Checks (f) and (g) do not need the Stream's floor;
    they run whenever the index is held.
11. If a COSE Receipt is present in the Primary Envelope and the Verifier
    trusts the Transparency Service, verify it per {{RFC9942}}. Failure of
    this optional step MUST be reported separately from the result of
    the other steps.
12. Referenced artifacts, if a Presentation gives any. The positions are
    taken in this order: act.params, auth/0, auth/0/st, auth/1, ...,
    in/0, ..., pay/0, ..., out.result, out.receipts/0, ..., aer1. (a)
    For every presented position that the receipt has, the digest of the
    octets, computed with the algorithm named in the claim, MUST equal
    the claimed value (otherwise "artifact_mismatch"); this check is made
    at every position before (b) starts. A presented position that the
    claim set does not have (for example "pay/7" when "pay" has fewer
    entries, "auth/0/st" when that entry has no "st", or "aer1" when the
    receipt has no AER-1 binding) is ignored in steps 12 and 13 and does
    not make the artifacts status "checked" (vectors F34, F35, K03). (b) Every presented position of a known type (x402
    PaymentRequirements at act.params when "pay" has an x402/2
    "authorization" entry; the AMEP mandate at auth/i and the AMEP status
    at auth/i/st for "amep-mandate"; the x402 PaymentPayload or
    SettlementResponse at pay/i by "role", for "proto" "x402/2"; the AER-1 receipt at
    "aer1")
    MUST be strict I-JSON {{RFC7493}}: UTF-8 without a byte order mark,
    no duplicate member names at any depth, no unpaired surrogate
    escapes, arrays and objects nested at most 64 deep, and a JSON
    object at the top. Whether a number is an integer is decided by its
    syntax: a number written without fraction or exponent and in
    \[-(2^53-1), 2^53-1\] is an integer ("-0" is the integer 0); every
    other number, such as 1e4 or 10000.0, is kept as its text and
    compared as text, never by value (vectors K07, F32, F33). For "aer1", the AER-1
    Section 6 result MUST be given and MUST be a pass. Otherwise:
    "artifact_malformed". (c) The presented artifacts MUST agree with the
    claims and with each other, with exact comparison (normalization,
    such as hexadecimal case or number forms, belongs to the bound
    protocol, not to ACR); otherwise "artifact_inconsistent":
    * AER-1: "id", "receipt_schema_version", "created_at" (or
      "timestamp" when "created_at" is absent; when both are present,
      "created_at" is the one compared, vectors F20, F21) and
      "provenance_class" equal the binding; "out"."result" uses SHA-256
      and "output_hash" is "sha256:" followed by its lowercase
      hexadecimal value; "input_hash" is present if and only if the
      binding has "input", and then "input" uses SHA-256 and
      "input_hash" equals it in the same form. A binding whose
      "out"."result" or "input" uses another algorithm is not
      "malformed_claims"; it fails here, and only when the AER-1 octets
      are presented (vectors F22, F23);
    * x402 authorization: "accepted" and "payload"."authorization" are
      objects and there is no "transaction"; each of the pairs
      ("accepted"."payTo", "authorization"."to") and
      ("accepted"."amount", "authorization"."value") is either absent
      on both sides or present on both sides and equal (vectors F15,
      F16); "accepted"."network" equals
      "pay"."network" if that is given; if act.params is presented,
      "accepted" equals it;
    * x402 settlement: "transaction" is a string equal to "pay"."ref",
      and there is no "accepted" or "payload"; "network" equals
      "pay"."network" if that is given; if "out"."status" is "success",
      "success" is true; if the settled authorization is presented: when
      the settlement has "amount", the authorization has "value" and the
      two are equal (F17, F19), and when the settlement has "payer" and
      the authorization has "from", the two are equal (a "payer" or
      "from" present on one side only is not compared, F18);
    * AMEP: the auth artifact has kind "mandate" and a string "id"; the
      status artifact has kind "status", a non-negative integer "as_of"
      (at most 2^53-1) equal to "st"."asof", a non-negative integer
      "revoked_at" (at most 2^53-1) if present (vector F31), and a
      "target" equal to the mandate "id" when the mandate is presented.
13. Authority status, if the status policy requires it or a status
    artifact was presented. The entries considered are the "auth"
    entries whose binding-id is in the status policy when the receipt
    carries "pay", and every "auth" entry whose status artifact, of a
    known type, was presented. In this document the only status of a
    known type is the AMEP status at auth/i/st of an "amep-mandate"
    entry: a status presented for an entry of another binding is checked
    in step 12(a) only, and is not considered here; if the status policy
    requires a status for that binding, the entry is considered as one
    with no presented status (vectors F29, F30). Let t and b be the Independent Action Time and its bound,
    if given; "iat" is never used here. (a) If a considered status shows
    "revoked_at" and t - b >= revoked_at: "authority_revoked"; this
    check is made for every entry before (b). (b) If a considered entry
    has no presented status, or its status was not authenticated, or the
    status is not revoked and t is given and as_of < t - b:
    "authority_status_missing". (c) If t is not given, or a status shows
    revoked_at and t + b >= revoked_at, or a status is not revoked and
    as_of <= t + b: "time_not_established". Otherwise the authority
    status is "live".

After a result whose verdict is "valid", or a code of step 12 or 13, a
Verifier that keeps state MAY record: the head (n and payload) if the
ordering status was "checked", or if the Verifier starts the Stream at
this receipt ({{sequence}}); for an "authority-change" receipt with
ordering status "checked", the "supersedes" digests in the Stream's
superseded set; each settlement (iss, proto, network, ref) not yet
indexed, with (iss, stream, n); and the AER-1 "id" and "receipt" digest
not yet indexed, with (iss, stream, n). Steps 12 and 13 judge the
Presentation and the authority, not the Issuer's sequence, so their
failures do not stop the Stream from advancing. No state is recorded
after any other code, and the head never advances on ordering status
"gap" or "not_evaluated". Steps 3-6 run before any signature
verification so that structurally inconsistent bundles are rejected
cheaply. The reason codes are used by the test vectors ({{vectors}}) to
check that independent implementations agree on why a bundle fails, not
only that it fails.

## Verification Result {#verify-result}

The result of the procedure has six parts, which a Verifier reports
together and which MUST NOT be collapsed into a single boolean:

verdict:
: "valid", or the reason code of the first failing check in the order of
  {{tab-precedence}}.

class:
: "valid" for a valid verdict; otherwise the class of the reason code
  from {{tab-precedence}}: "invalid" (the bundle is bad, or fails the
  Verifier's stated policy) or "indeterminate" (the Verifier lacks what it
  needs to decide).

ordering:
: "checked" if step 10 compared the receipt with an authoritative Stream
  head; "gap" if the receipt is ahead of the head by more than one;
  "not_evaluated" if the Verifier held no authoritative ordering state for
  (iss, stream) or the procedure stopped before step 10.

protection:
: "intact" if at least one envelope's algorithm is trusted and its key
  uncompromised at the evaluation time; "renewed" (with the time T1 of
  the first renewal record) if only renewal records keep the receipt
  verifiable; "lapsed" with the code "protection_lapsed"; "not_evaluated"
  if the procedure stopped before step 9(b).

artifacts:
: "checked" if step 12 evaluated at least one presented artifact;
  "not_evaluated" otherwise, or if the procedure stopped before step 12
  completed.

authority:
: "live" if step 13 established, for every entry it considered, a
  status that was live at the Independent Action Time; "not_evaluated"
  if step 13 considered no entry, or the procedure stopped before it
  completed.

A stateless Verifier that completes steps 1-9 therefore reports
verdict "valid" with ordering "not_evaluated", not "stale_sequence" and
not "truncated". A "valid" verdict with artifacts "not_evaluated" says
nothing about the referenced artifacts, and with authority
"not_evaluated" nothing about the status of the authority relied on.

The checks are made in the following total order; the first failing row
gives the verdict and its class. Rows of steps 2, 4(b), 5 and 7 are
applied as described in {{verify}}: where a step works envelope by
envelope, all its rows are applied to one envelope before the next.

| # | Step | Check | Reason code | Class |
|---|---|---|---|---|
| 1 | 1 | at most 262144 octets; one CBOR item, non-empty array of tagged COSE_Sign1 | malformed | invalid |
| 2 | 2a | every protected header one well-formed map | malformed | invalid |
| 3 | 2b | every protected header deterministic | non_deterministic_header | invalid |
| 4 | 2c, 2d | alg, kid, acr-fs, crit; unprotected header | malformed | invalid |
| 5 | 3 | same suite in every envelope | suite_inconsistent | invalid |
| 6 | 4a | envelope count = suite length | suite_length_mismatch | invalid |
| 7 | 4b | index and alg, per envelope | suite_order_mismatch | invalid |
| 8 | 5a | payload, per envelope | payload_mismatch | invalid |
| 9 | 5b | CWT Claims and content type, per envelope | header_mismatch | invalid |
| 10 | 6 | first algorithm post-quantum; suite acceptable | suite_not_acceptable | invalid, policy |
| 11 | 7a | claimed Issuer present | issuer_mismatch | invalid |
| 12 | 7b | key held, per envelope | unknown_key | indeterminate |
| 13 | 7c | key held for I, per envelope | key_not_authorized_for_issuer | invalid, policy |
| 14 | 7d | alg implemented, per envelope | unsupported_alg | indeterminate |
| 15 | 7e | signature, per envelope | signature_invalid | invalid |
| 16 | 8a | claims one map, "v" = 1 | malformed_claims | invalid |
| 17 | 8b | claims deterministic | non_deterministic_claims | invalid |
| 18 | 8c | closed CDDL, sequence rules, digest lengths | malformed_claims | invalid |
| 19 | 8d | CWT iss and sub = claims | issuer_mismatch | invalid |
| 20 | 8e | digest algorithms acceptable | digest_alg_not_acceptable | invalid, policy |
| 21 | 8f | digest algorithms recognised | digest_alg_unsupported | indeterminate |
| 22 | 9a | "iat" in a Key Set of I, per envelope | key_out_of_validity | invalid |
| 23 | 9b | protection intact or renewed | protection_lapsed | indeterminate |
| 24 | 10 | ordering state readable exactly | state_unusable | indeterminate |
| 25 | 10a | n < F, or n = F without a differing head | stale_sequence | invalid |
| 26 | 10a | n = F with a differing head payload | sequence_equivocation | invalid |
| 27 | 10b, 10d | "prev" against the head | chain_mismatch | invalid |
| 28 | 10e | an "auth" ref superseded in this Stream | superseded_authority | invalid |
| 29 | 10f | a settlement already relied on at another position | settlement_reused | invalid |
| 30 | 10g | an AER-1 receipt already relied on at another position | aer1_replayed | invalid |
| 31 | 12a | presented octets match the signed digest, every position | artifact_mismatch | invalid |
| 32 | 12b | typed artifacts strict I-JSON; AER-1 Section 6 passed | artifact_malformed | invalid |
| 33 | 12c | artifacts agree with the claims and each other | artifact_inconsistent | invalid |
| 34 | 13a | a status shows revocation at or before the action | authority_revoked | invalid |
| 35 | 13b | required status absent, unauthenticated or stale | authority_status_missing | indeterminate |
| 36 | 13c | Independent Action Time missing or too close | time_not_established | indeterminate |
{: #tab-precedence title="Reason codes in precedence order"}

This table lists all 32 reason codes of this version. Rows 24 and 28
to 36 were added in this revision under the rule below: row 24 comes
between rows 23 and 25 (the former rows 24 to 26 move down by one), and
rows 28 to 36 come after them. Rows 28 to 30 need Verifier state, rows
31 to 33 a Presentation, and rows 34 to 36 a status policy or a
presented status. Vectors M30 to M39 ({{vectors}}) fix the order of the
new rows against the old ones. A later revision,
or an extension that defines additional checks, MUST give each new
reason code a position in this order (a step, a check and the rows it
comes between) and a class, so that the order stays total; a Verifier
MUST NOT report a code that has no position in the order it implements.

When several checks fail, the class is that of the reported code; an
"indeterminate" verdict does not imply that the bundle would be valid
with more information. Because step 7 works envelope by envelope, the
class of a bundle with two defects can depend on which envelope fails
first (a bad signature in envelope 0 and an unknown key in envelope 2 is
"invalid"; the reverse is "indeterminate"). Envelope positions are fixed
by the suite (step 4), so this is deterministic.

An "indeterminate" result is not evidence against the receipt. It means
that the Verifier was not configured with the Key Set the receipt needs
("unknown_key"), does not implement one of its algorithms
("unsupported_alg"), does not recognise a digest algorithm
("digest_alg_unsupported"), or that the receipt's signatures no longer
distinguish it from a forgery and the Verifier was not given a renewal
record that predates the lapse, which an archive may hold
("protection_lapsed"), or that the Verifier's own ordering state could
not be read exactly ("state_unusable"), or that its policy requires a
status of the authority that it was not given, could not authenticate,
or that is too old ("authority_status_missing"), or that it has a
status but no Independent Action Time placing the action clearly
before or after it ("time_not_established"); another Verifier, or the
same Verifier after obtaining what is missing, may reach a definite
verdict. "state_unusable" describes the Verifier, not the receipt: it
is never reported as "valid", because a Verifier that could not read
its state cannot tell a replay from a new receipt. A Verifier MUST
NOT report an indeterminate result as invalid, and MUST NOT treat it as
valid. "suite_not_acceptable", "digest_alg_not_acceptable" and
"key_not_authorized_for_issuer" are definite rejections under the
Verifier's own policy (for example a classical-only suite, SHA-1, or a
key the Verifier holds only for another Issuer); they are in the invalid
class because the Verifier has everything it needs to decide, even
though the bundle may verify under a different policy. A classical-only suite, or a suite
with a classical Primary Envelope, is never acceptable under any policy
({{semantics}}).

"key_not_authorized_for_issuer" is in the invalid class and
"unknown_key" in the indeterminate class, although both depend on the
Key Sets the Verifier holds. The Key Sets a Verifier holds for an Issuer
are its configuration of the keys it accepts for that Issuer
({{verify}}), and both codes are results relative to that configuration,
as "suite_not_acceptable" is relative to the list of acceptable suites.
They differ in what the configuration says about the key. For
"unknown_key" it says nothing: the key is in no held Key Set, the
Verifier cannot attribute it to any Issuer, and a Key Set it lacks (for
example one of an earlier epoch of the claimed Issuer, vector N11) may
be exactly what the receipt needs; the Verifier could not tell. For
"key_not_authorized_for_issuer" the configuration attributes the key to
one or more other Issuers and not to the claimed one; the Verifier
needs nothing more to apply its configuration, and the answer under it
is "not valid for this Issuer". The answer is definite under that
configuration, not independent of it: since one key may be listed in
Key Sets of two Issuers ({{verify}}), a Verifier whose configuration
also lists the key in a Key Set of the claimed Issuer reaches a
different verdict, as one with different acceptable suites does
(vector P18 is the bundle of N16 under such a configuration, and is
valid). What cannot change the outcome is a Key Set of any other
Issuer, because no such Key Set authorizes a key for the claimed one.
The result therefore means either a misattribution by the holder of
another Issuer's key, or a configuration in which a key that serves two
Issuers is listed for only one; the remedy for the second is to list
the key for both, not to treat the result as indeterminate. The check
runs in step 7, before signature verification and before the validity
check of step 9, so that the validity period of another Issuer's Key
Set can never make a key acceptable for the claimed Issuer.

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

A time-stamp or anchor that covers only a signature value does not
identify the key that produced it; see the discussion of RFC 3161
signature time-stamps in {{I-D.housley-lamps-rfc3161-update}}. Anchors and
time-stamps of ACRs SHOULD therefore cover the protected header and the
payload of every envelope, not the signature value alone. Since the
unprotected header and the outer encoding are not signed, an anchor
SHOULD cover the SHA-256 digest of each envelope's deterministically
re-encoded \[protected, payload, signature\] rather than the octets of
the bundle as received, which a third party can re-encode.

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
| AP2 Payment Mandate | pay, role "authorization" (evidence) | ap2 |
| AP2 Payment Receipt and payment_id | pay, role "settlement" (evidence, ref, settles) | ap2 |
| x402 PaymentRequirements (accepted) | act.params | (digest only) |
| x402 PaymentPayload | pay, role "authorization" (evidence, network) | x402/2 |
| x402 SettlementResponse | pay, role "settlement" (evidence, ref, network, settles) | x402/2 |
| AMEP mandate | auth | amep-mandate |
| AMEP status record | auth.st | (digest only; type implied by amep-mandate) |
| AMEP revocation | act.params of an "authority-change" | (digest only) |
| AER-1 receipt | ext (AER-1 binding) | profile, {{sec-aer1}} |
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
Model Activation Binding {{I-D.durga-scitt-model-activation-binding}};
AMEP {{AMEP}}; AER-1 {{I-D.zambo-aer1}}.
For x402, the PaymentPayload is a "pay" entry with "role"
"authorization"; the SettlementResponse is a "pay" entry with "role"
"settlement", "ref" = its "transaction", "network" = its "network", and
"settles" = the index of the authorization it settles. The
PaymentRequirements the client accepted are the parameters of the
action: "act"."params" is their digest. They are what the action asked
for, not the authority under which it was done; the -00 binding of the
requirements to "auth" ("x402-payment-requirements") is withdrawn. For
AP2, the Payment Mandate is the "authorization" entry and the Payment
Receipt, with "ref" = the payment_id, the "settlement" entry.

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

## Carrying the Verification Outcome {#outcome-carriage}

The status fields of the bound protocols have their own, narrower answer
spaces. Receipts and settlement responses of agentic commerce protocols
typically carry a two-valued result (success or error) that describes
the outcome of that protocol step, as reported by the party that signed
it. An ACR Verification Result ({{verify-result}}) has a different
subject (the ACR bundle, not the payment) and a third possible answer
(indeterminate).

Therefore:

* The ACR Verification Result (its six parts) is
  carried outside the bound protocol's own status or result field, for
  example as a separate verification record kept alongside the bound
  protocol's receipt. It MUST NOT be written into, and MUST NOT
  overwrite, a status, result or error field defined by the bound
  protocol.
* An "indeterminate" result, and an ordering status of "not_evaluated"
  or "gap", MUST NOT be mapped to an error, failure or rejection value of the
  bound protocol. A reader of the bound protocol's record would otherwise
  see "the payment processor said no" where the ACR Verifier only said "I
  could not tell".
* Conversely, the bound protocol's status, as referenced from "out" or
  "pay", is an assertion by the party that signed that artifact, and a
  "valid" ACR verdict does not make it a verified fact ({{sec-what-proved}}).

# AER-1 Receipts under ACR {#sec-aer1}

An AER-1 receipt ({{I-D.zambo-aer1}}) is a JSON object that commits to
a tool call's output ("output_hash"), optionally its input
("input_hash"), and its metadata ("metadata_hash"). It carries no
signature, and its JSON is not canonicalized. An Issuer that wraps an
AER-1 receipt in an ACR uses the extension key
"https://datatracker.ietf.org/doc/draft-zambo-aer1/" (with the final
"/"; a key that differs in any octet is another extension), whose value
is the closed map:

~~~ cddl
aer1-binding = {
  "receipt": digest,      ; digest of the exact octets of the AER-1
                          ; receipt as received, never re-serialized
  "id": tstr,             ; its "id"
  "schema": tstr,         ; its "receipt_schema_version"
  "created_at": tstr,     ; its "created_at" or "timestamp", verbatim
  "provenance": tstr,     ; its "provenance_class"
  ? "input": digest       ; [-16, input_hash], when it has one
}
~~~
{: #cddl-aer1 title="AER-1 binding"}

All text members are non-empty. The rest of the claim set MUST be
consistent with the binding (step 8c, "malformed_claims"):

* "out"."result" MUST be present (it is \[-16, output_hash\]), and
  "out"."receipts" MUST contain "receipt";
* if "input" is present, "act"."params" MUST be present and equal to
  it; if it is absent, "act"."params" MUST be absent;
* the binding MUST NOT appear on an "authority-change" receipt.

The AER-1 octets are conveyed alongside the bundle (for example in the
same response, or by reference), never in the unprotected header, which
does not affect verification. A Verifier that is given them, together
with the result of the AER-1 Section 6 checks run on them, evaluates
them in step 12 at position "aer1"; a Verifier that is not given them
verifies the receipt and reports artifacts "not_evaluated". Step 12b
parses them, like every typed artifact, as strict I-JSON {{RFC7493}}
with at most 64 nested arrays and objects; the limit is part of this
profile so that two Verifiers never disagree on a deep artifact.

What the profile establishes: that the Issuer signed, under every
signature of the bundle, exactly those AER-1 octets and the stated id,
schema version, creation time and provenance class; and, with the
octets presented, that the receipt is well-formed I-JSON that passed
the AER-1 Section 6 checks and agrees with the binding. What it does
not establish: that the tool ran, that the output is true, or that the
provenance class is honest. AER-1's own anchoring remains independent.

Binding the exact octets means that an equivalent receipt re-serialized
by a relay (member order, whitespace, a canonical form) is rejected
("artifact_mismatch", vector A09). This false rejection is deliberate:
AER-1 does not canonicalize, and any other choice would let a relay
change members outside "metadata_hash" without detection. Weaker
bindings (an "id" alone, or the output digest alone) each let a
different genuine receipt be substituted (vector A08).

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

Every claim of a valid ACR is bound by all signatures of the bundle, but
only some of them can be checked by an ACR Verifier. The table below
distinguishes them, so that a report can say "checked and consistent" for
the former and "carried, signed, not checked" for the latter. A signed
claim in the second group MUST NOT be presented as a verified fact.

| Claim | Bound by signatures | Checkable by the ACR Verifier |
|---|---|---|
| v | yes | yes (step 8) |
| iss, sub.id | yes | yes: consistency with the protected CWT Claims (step 8) and that every key is in a pinned Key Set of that iss (step 7); not that the Operator is who it claims to be beyond the key pinning |
| sub.card, sub.inst | yes | digest/identifier only; the Agent Card itself must be verified under its own protocol |
| iat | yes | no: issuer-asserted; used only for the Key Set validity check (step 9), which detects inconsistency, not falsehood |
| digest algorithms | yes | yes: recognised, acceptable, and of the right length (step 8) |
| seq.stream, seq.n, seq.prev | yes | well-formedness always (step 8); continuity only with ordering state (step 10, ordering status "checked"); "gap" or "not_evaluated" otherwise |
| act.type, act.target | yes | no: issuer assertion |
| act.params, in | yes | digest only: checkable against the referenced octets if presented (step 12) |
| act.supersedes | yes | only with the Stream's state (step 10e) |
| auth (type, ref) | yes | digest only: that the referenced authorization artifact was itself valid is not checkable by the ACR Verifier and must be verified under its own protocol |
| auth.st (ref, asof) | yes | digest, and "asof" against the presented status (step 12c); liveness only with an authenticated status and an Independent Action Time (step 13) |
| model.id, model.ver | yes | no: that the named model actually ran is not checkable from the receipt |
| model.root | yes | digest only: checkable against a model manifest; runtime binding requires attestation |
| pay (proto, network, ref) | yes | no: issuer assertion; independently checkable only against the payment system (for example an on-chain transaction); agreement with presented evidence (step 12c) |
| pay.role, pay.settles | yes | agreement with the presented evidence (step 12c); that the payment happened only against the payment system |
| pay.evidence | yes | digest only: checkable against the payment evidence octets |
| out.status | yes | no: issuer assertion; agreement with a presented settlement (step 12c) |
| out.result, out.receipts | yes | digest only: checkable against the result or counterparty receipts, which carry their own signatures |
| ext AER-1 binding | yes | exact octets (12a), I-JSON and AER-1 Section 6 (12b), agreement with id, schema, created_at, provenance, output and input (12c); not that the tool ran |
| ext (other) | yes | no, unless the extension defines a check |
{: #tab-claims-checkable title="Per-claim checkability"}

## Algorithm Failure and Downgrade

The suite is in every signed protected header, so an attacker cannot strip
envelopes or replace the suite without invalidating signatures. Downgrade
to a weaker suite issued legitimately by the Issuer is prevented by
Verifier policy (step 6), not by the receipt; a classical-only suite is
rejected by step 6 whatever the policy says ({{semantics}}). If one
foundation is broken, an attacker can forge that envelope but not the
others; since all must verify, the bundle remains unforgeable as long as
one foundation holds and the corresponding key is not compromised.

Digest algorithms are signed with the claims, so an attacker cannot
downgrade them in an existing receipt. An Issuer could choose a weak
algorithm to keep the ability to present a different object later;
Verifier policy prevents that ("digest_alg_not_acceptable"). A hash
algorithm that weakens after a receipt was issued is handled by archival
renewal ({{sec-renewal}}), which re-binds the receipt, but not the
objects it references: their holders must preserve those objects with
their own evidence.

## Key Compromise, Rotation and Key Epochs {#sec-key-epochs}

Compromise of one key of a suite has the same effect as a break of that
foundation. Compromise of all keys allows forgery of new receipts; receipts
registered in a transparency log before the compromise remain
distinguishable by their inclusion time. Issuers SHOULD keep keys of
different foundations in separate key stores, derived from independent
seeds, and SHOULD publish Key Sets with validity periods (key epochs).

Receipts are retained for longer than signing keys are used, so the
obligation to keep keys verifiable cannot rest on the Issuer alone. A
Verifier, or an archive acting for it, that is expected to evaluate
receipts after a rotation SHOULD retain every Key Set it has trusted,
with its validity period, for at least as long as it retains or may be
asked to evaluate receipts signed under it, so that a receipt from epoch
N remains verifiable once epoch N+1 is current. Retiring a Key Set ends
its use for new receipts; it does not make the receipts signed during its
validity period invalid.

The intended Verifier behaviour across an epoch boundary is:

* A receipt signed with an epoch-N key and whose "iat" falls within
  epoch N is valid for a Verifier that holds the epoch-N Key Set, whether
  or not it also holds later Key Sets.
* A Verifier that holds only later Key Sets reports "unknown_key", which
  is in the indeterminate class: it has no evidence either way, and MUST
  NOT report the receipt as invalid. Rotation therefore does not silently
  turn earlier receipts into failures; it turns them into "could not
  tell" until the Verifier is given the earlier Key Set.
* A receipt signed with a key whose Key Set validity does not contain its
  "iat" (for example a retired key used after the rotation) is reported
  as "key_out_of_validity", which is in the invalid class.
* Each signed object is evaluated against the Key Set covering its own
  "iat". A later statement about an earlier receipt (for example a
  receipt with outcome "reversed" that references it) is signed and
  verified under the epoch current when it was issued, and the earlier
  receipt is verified under its own epoch. Neither evaluation depends on
  the other.

"iat" is asserted by the Issuer. The validity check of step 9 of {{verify}} detects an Issuer, or a holder of a retired key, that
signs with a key outside its declared validity using an honest "iat"; it
does not detect a holder of a compromised retired key that also backdates
"iat". Registration time from a verified COSE Receipt ({{transparency}})
bounds that case, and a Verifier that holds one SHOULD also check that
the registration time is consistent with the Key Set validity, reporting
that check separately as in step 11.

A Key Set's validity period ("not_after") ends its use for new receipts;
it is not a compromise. A Verifier that learns that the private keys of a
Key Set may have been disclosed records a compromise time for that Key
Set, which step 9 uses through {{sec-renewal}}. A receipt signed with
such keys, with an "iat" inside the Key Set's validity, is
indistinguishable from one forged after the compromise unless it was
renewed or registered before it.

## Archival Renewal {#sec-renewal}

The signatures of a bundle protect it until its lapse time L, defined
as follows. For each envelope i, let L_i be the earlier of the distrust
time of its algorithm and the compromise time of its key (infinite when
the Verifier knows neither). The compromise time of a key is the
earliest compromise time of all the Key Sets of the claimed Issuer that
hold that key, whether or not their validity covers "iat" (vector
R19): a compromise known for one Key Set is not undone by another that
holds the same key. L is the latest L_i: a bundle remains
protected while at least one envelope's algorithm is trusted and its key
uncompromised ({{multi}}). At an evaluation time t >= L, the signatures
alone no longer distinguish the receipt from a forgery.

Archival renewal preserves the evidence that the bundle existed before
L. It is performed by an Archive Authority, in the style of the Archive
Time-Stamps of Evidence Records {{RFC4998}} {{RFC6283}}. It is not
performed by the Issuer: a signature made by the Issuer at renewal time
is a new statement about that time and proves nothing about the past,
and the same claims re-signed under a later Key Set fail step 9
("key_out_of_validity").

A renewal record is a bundle in the format of {{cose}}, signed by the
Archive Authority with its own Foundation Suite (with a post-quantum
Primary Envelope, {{semantics}}) and Key Sets, with content type
"application/acr-renewal+cbor". Its CWT Claims carry the Archive
Authority as iss (1), which is the claimed Issuer of step 7 for the
record; sub (2) MAY be present (for example to name the archive's
service) and is compared only between the record's own envelopes
(step 5b), never with the renewed receipt (vector R20). The payload
is:

~~~ cddl
acr-renewal = {
  "v": 1,
  "time": uint,               ; renewal time T, epoch seconds,
                              ; asserted by the Archive Authority
  "target": digest,           ; digest of the signed core of the ACR
  ? "prior": [+ digest]       ; digests of earlier renewal records
}
~~~

The signed core of an ACR bundle is its deterministic encoding with
every unprotected header replaced by an empty map, so that attaching
COSE Receipts or renewal records does not change it; the signed core
of a renewal record is defined in the same way. The first record R1 of
a chain has no "prior". Record Rj (j > 1) has "prior" equal to the
digests of the signed cores of R1 ... R(j-1), in order, so that a COSE
Receipt attached to an earlier record later does not break the chain
(vector R18); "target" and "prior" are
computed with the same hash algorithm Hj, which MAY differ from
H(j-1); a renewal with a new hash algorithm rehashes the bundle and
all earlier records, as in the hash-tree renewal of {{RFC4998}}.

The protection lapse time P(Rj) of a record is the earlier of its own
lapse time (computed as for a bundle, over the Archive Authority's
algorithms and keys) and the distrust time of Hj. Given records R1 ...
Rk, a Verifier uses the longest prefix R1 ... Rj in which every record:

1. verifies as a bundle (steps 1 to 7 of {{verify}}) under a Key Set of
   an Archive Authority the Verifier trusts, with that content type;
2. has a well-formed, deterministically encoded payload as above (a
   closed map; a record whose payload is not deterministically encoded
   is not used, vector R17), a "time" T within the validity of that Key Set, a
   "target" equal to the digest of the signed core under its algorithm
   Hj, and the required "prior";
3. uses an Hj in {{tab-digest-algs}} not marked "MUST NOT", with T
   earlier than the distrust time of Hj;
4. for R1: T1 < L (the receipt's own lapse time); for Rj, j > 1:
   T(j-1) < Tj < P(R(j-1)).

The bundle is "renewed" at evaluation time t if some record Rj of that
prefix has t < P(Rj); the Verifier then reports protection status
"renewed" and the time T1: the receipt existed, with these signatures,
no later than T1. Otherwise, if t >= L, step 9 returns
"protection_lapsed" (indeterminate): the receipt is not shown to be
forged, but it can no longer be told apart from a forgery with the
evidence given; an archive holding earlier evidence may change the
result. If t < L the status is "intact" and renewal records are not
needed. Records outside the prefix are ignored; the Verifier SHOULD
report why, separately from the verdict, as for step 11. A renewed
receipt still goes through step 10.

The renewal record's "time" is trusted as far as the Archive Authority
is trusted, as with a time-stamping authority; a compromised or
dishonest Archive Authority can backdate it, and using a Transparency
Service (whose log can be audited) or two independent archives reduces
that risk. A COSE Receipt from a trusted Transparency Service for the
Primary Envelope gives the same evidence for the payload and the
primary signature, with the registration time in the role of T1; it does
not cover the other envelopes. An archive MAY instead keep an Evidence
Record {{RFC4998}} or {{RFC6283}} whose data object is the signed core;
the time and renewal rules above apply to its Archive Time-Stamps.

Renewal binds the receipt, not the objects it references by digest. If
a hash algorithm used inside the claims is later distrusted, the holder
of each referenced object must preserve that object with its own
evidence; otherwise a second preimage found later cannot be told apart
from the original object.

Renewal must happen before the protection lapses. Archives SHOULD renew
when any algorithm of a stored bundle or of its latest renewal record is
scheduled for distrust, using algorithms and keys not affected, and
SHOULD renew with a new hash algorithm before the one in use is
distrusted. Vectors R01 to R20 ({{vectors}}) cover renewal before and
after a key compromise, untrusted archives, transplanted and altered
records, chains, hash and algorithm renewal, and the rejected Issuer
re-signing.

## Cross-Issuer Key Confusion {#sec-cross-issuer}

Trusting a key is not the same as authorizing it for an Issuer. A
Verifier that pins the keys of several Issuers and checks only that each
key is trusted, selecting keys by (alg, kid) across all of them, accepts
a receipt signed with the keys of Issuer B that declares Issuer A, and
attributes the action to A. Because ordering state is kept per (iss,
stream), the same receipt can also raise A's Sequence Floor and replace
A's stored payload, so that A's next genuine receipt is reported as
"stale_sequence" or "chain_mismatch". A key that the Verifier holds
under both Issuers, with a different validity period in each, can also
let one Issuer's validity period accept the other's retired key.

Step 7 of {{verify}} prevents all three: every key of a bundle MUST be
held in a Key Set of the Issuer named by the protected CWT Claims, and
step 9 considers only that Issuer's Key Sets. Since step 8 requires the
payload "iss" to equal the protected iss, the (iss, stream) used in step
10 is always that of an Issuer for which every key was authorized; a
receipt signed with another Issuer's key stops at step 7 and never reads
or updates that state. Verifiers MUST keep Key Sets and ordering state
per Issuer and MUST NOT pool keys of different Issuers into a single
trusted set.

Vectors N16 to N20 ({{vectors}}) cover attribution, the floor update, a
single envelope signed by another Issuer, the validity window of another
Issuer's Key Set, and an Issuer the Verifier does not trust at all. The
key's Issuer is the only defect of N16, N17, N18 and N20: a Verifier
without the Issuer binding of steps 7(c) and 9(a) returns "valid" for
N16, N18 and N20, and "valid" with ordering status "checked" for N17,
so it would advance A's head; M05 pairs the same defect with an unknown
key, which such a Verifier reports instead. Verifiers written to earlier versions of this procedure
accept N16 to N20 as valid.

Each vector evaluates one receipt against the state it gives. P8 gives
a floor for Issuer A only, and Issuer B's first receipt on the same
stream identifier is valid with ordering status "not_evaluated": A's
floor does not apply to B. P13 to P15 and N44 give a head for both
Issuers on one stream identifier. In P13, A's receipt n = 2 is valid
with ordering status "checked" against A's head. P14 gives the state
that recording P13 leaves under step 10 of {{verify}} (A's head
advanced to n = 2, B's head unchanged at n = 1), and B's receipt n = 2,
chained to B's own n = 1, is valid with ordering status "checked"
against it. In P15, a floor of 5 held for B does not make A's n = 2
stale. In N44, B's receipt n = 2 whose "prev" is the digest of A's head
is "chain_mismatch": a receipt is compared only with the head of its own
(iss, stream). Together they show that both Issuers' receipts are
accepted on the same stream identifier and that their heads are read and
advanced separately. P16 and P17 list one key in a Key Set of each of two
Issuers and accept a receipt of each; P18 is discussed in
{{verify-result}}.

## Equivocation and Truncation {#sec-truncation}

An Issuer can sign two different receipts for the same (stream, n) and show
each to a different party. Sequence floors detect this only for a Verifier
that sees both. Transparency registration and counterparty retention of
receipts make equivocation detectable. Deleting the tail of a stream is not
detectable from the chain; signed stream heads registered in a transparency
log bound it.

A Verifier that holds the head payload detects equivocation at the head
("sequence_equivocation") and on the next receipt of a forked branch
("chain_mismatch"). It cannot detect a fork whose first receipt it sees
after a gap: that receipt is reported with ordering "gap", is not used to
authorize, and does not advance the head; when the missing receipts
arrive, the fork is detected as "chain_mismatch" (vectors S01, S05, S06
and S13). A fork shown only to Verifiers that never see the other branch
is detectable only through transparency registration or counterparty
copies.

## Replay {#sec-replay}

A valid receipt presented again is detected by a stateful Verifier through
the Sequence Floor. Stateless Verifiers cannot detect replay: they report
ordering status "not_evaluated", and MUST NOT use a valid verdict with
ordering "not_evaluated" or "gap" alone to authorize a new payment. A
Verifier whose ordering state was restored from an older copy is
stateless for this purpose until it re-establishes its heads
({{sequence}}). A Verifier whose state cannot be read exactly reports
"state_unusable" rather than treating the receipt as the first of its
Stream; otherwise a corrupted head would turn every replay into a
"valid" receipt.

An "authority-change" receipt makes the change part of the Stream. A
Verifier following the Stream rejects a later receipt that cites the
superseded authority even if the revocation itself is withheld (vector
C02). Supersession across Streams, or across Issuers (for example an
authority revoked in one chain of evidence and used in another), is
not visible to a Verifier that holds only the state of the Stream it is
reading (vector C11); a presented status ("auth"."st") that shows the
revocation is the defence there.

## Evidence Reuse {#sec-evidence-reuse}

One settlement can be cited by two receipts, each claiming that it paid
for a different action; one AER-1 receipt can be wrapped at two Stream
positions, or by two Issuers. A Verifier holding the settlement and
AER-1 indexes detects both (steps 10f and 10g). A stateless Verifier
cannot: the procedure without state judges one bundle, and reuse is a
relation between bundles. It MUST NOT use a valid result with ordering
"not_evaluated" to accept a settlement as paying for this action.

The settlement index is keyed by the claimed (proto, network, ref) as
text. An Issuer that re-spells the same settlement (hexadecimal case,
an omitted "network") escapes the index unless the settlement octets
are presented, in which case step 12c rejects the re-spelling (vectors
Q26 to Q28). A Verifier that keeps a settlement index SHOULD therefore
require the settlement evidence octets to be presented with every
receipt that carries a "settlement" entry, and SHOULD treat a receipt
without them as not establishing payment.

## Independent Time {#sec-independent-time}

Revocation decisions need the time of the action, which "iat" does not
give: "iat" is asserted by the Issuer at signing and can be backdated
(vector U07). Step 13 uses only a time the Verifier obtained
independently, with a bound, and returns "time_not_established" when
the action cannot be placed clearly before or after the status. An
action in flight that settles just after a revocation is reported as
"time_not_established", not as "authority_revoked" (vector U08).

## Parsing {#sec-parsing}

Every CBOR item of an ACR Bundle, signed or not, is decoded under the
following profile. Verifiers MUST reject:

* indefinite-length items, at any level, including the outer array and
  the byte strings of an envelope;
* octets following the single data item (trailing bytes);
* floating-point values and simple values other than false, true and
  null;
* tags other than tag 18 on the elements of the bundle array (this
  excludes, for example, tag 55799, bignums, string references and
  shared references);
* map keys that are not integers or text strings, and duplicate keys;
* nesting deeper than 16 levels (the bundle array is level 1);
* declared lengths larger than the octets that remain, before any
  allocation.

Integers are the CBOR integers (major types 0 and 1), that is from -2^64
to 2^64 - 1. Implementations MUST represent them exactly: in particular,
an unsigned integer above 2^53 - 1 is legal (for "iat" or "n") and MUST
NOT be rounded. Integer and boolean values are distinct types: true is not
1. Text strings are compared as decoded, without removing a byte order
mark.

Deterministic encoding (protected headers and claims) is the core
deterministic encoding of {{Section 4.2.1 of RFC8949}}: shortest-form
heads and map keys sorted by the bytewise lexicographic order of their
encodings. This differs from the length-first ordering of RFC 7049
canonical CBOR, which some libraries still produce. Non-minimal heads,
unsorted keys and duplicate keys make an item non-deterministic
("non_deterministic_header" or "non_deterministic_claims"); the other
violations above make it "malformed" or "malformed_claims". In the
unprotected header, which has no determinism requirement, all of them
make the bundle "malformed".

For Ed25519, a pinned public key MUST be the canonical encoding of a
point of prime order: small-order and mixed-order points, including the
identity, are rejected. With the identity as public key, R = identity and
S = 0 satisfy the verification equation for every message. A signature
whose R is not torsion-free is invalid. Under these two rules the
cofactored and the cofactorless verification equations of {{RFC8032}}
give the same result, so implementations that use either agree.

The signature covers the protected header and payload octets exactly as
received; the deterministic-encoding checks exist so that two
implementations never disagree on which claims were signed.

## Signature Sizes and Denial of Service {#sec-dos}

SLH-DSA verification is more expensive than ML-DSA or Ed25519. Verifiers
SHOULD perform the structural steps (1-6) before any signature
verification. A bundle, or a renewal record, larger than 262144 octets
(256 KiB) MUST be rejected as "malformed" in step 1, before it is
decoded. Suite 1 bundles are about 14 KB and Suite 2 bundles about
36 KB, so the limit leaves room for COSE Receipts in the unprotected
header. The limit is part of the procedure, not a local choice, so that
two Verifiers never disagree on a large bundle; the class is "invalid"
because a bundle over the limit is outside this profile under every
policy (vectors N42 and N43 sit one octet over and exactly at the
limit). Renewal records carried in the "acr-renewals" parameter count
toward the limit; a holder whose chain of records grows large conveys
them alongside the bundle instead ({{sec-renewal}}), each record being
subject to the same limit.

## Randomness

ML-DSA and SLH-DSA support hedged signing. Deterministic signing is
acceptable but removes protection against some fault attacks; hedged
signing is RECOMMENDED for production.

# IANA Considerations {#iana}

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

and:

* Name: acr-renewals
* Label: TBD2 (requested from the range 256 to 65535)
* Value Type: array of bstr
* Value Registry: none
* Description: Renewal records of an Agentic Commerce Receipt bundle,
  carried in the unprotected header of its Primary Envelope
* Reference: this document, {{sec-renewal}}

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

IANA is also requested to register the media type
"application/acr-renewal+cbor" with the same template, except: Subtype
name: acr-renewal+cbor; Published specification: this document,
{{sec-renewal}}; Applications that use this media type: archives and
Verifiers of Agentic Commerce Receipts.

## ACR Binding Identifiers Registry

IANA is requested to create the "Agentic Commerce Receipt Binding
Identifiers" registry with the policy Specification Required. Each entry
has a binding-id (text string), a description, and a reference. Initial
contents are the binding-id values in {{tab-bindings}}, with this document
as reference; for "amep-mandate" (AMEP mandate, in "auth"; its status
records at "auth"."st") the reference is also {{AMEP}}, and the
description of "x402/2" is "x402 PaymentPayload (role authorization)
and SettlementResponse (role settlement)". The -00 value
"x402-payment-requirements" is not registered.

The value "authority-change" of "act"."type" is reserved by this
document; no registry exists for action types. No registration is
needed for the AER-1 extension key, which is a URI, or for the reason
codes, which are defined by {{tab-precedence}}.

## ACR Foundation Suites Registry

IANA is requested to create the "Agentic Commerce Receipt Foundation
Suites" registry with the policy Specification Required, listing named
suites (an identifier, an ordered list of COSE algorithm values, and a
reference). Initial entries:

* "suite-1": the ordered algorithm list ML-DSA-65 (-49),
  SLH-DSA-SHA2-128s (the value assigned by {{I-D.ietf-cose-sphincs-plus}},
  requested: -61), Ed25519 (-19); this document, {{tab-suite}}.
* "suite-2": the ordered algorithm list ML-DSA-87 (-50),
  SLH-DSA-SHA2-256s (no value assigned yet); this document,
  {{tab-suite2}}. Optional, high
  assurance. The second value requires a COSE algorithm registration for
  SLH-DSA-SHA2-256s, which does not exist yet; until then this entry
  cannot be used with a registered value.

Registration is informative; the suite carried in a receipt is always the
explicit algorithm list.

--- back

# Test Vectors {#vectors}

Two hundred and eighty-nine test vectors accompany this draft {{ACR-VECTORS}}. They were
generated with a JavaScript implementation using the @noble/post-quantum
0.6.1, @noble/curves 2.2.0 and @noble/hashes 2.2.0 libraries, and verified
by an independently written Python implementation with its own strict
CBOR decoder and I-JSON parser, dilithium-py, slh-dsa, hashlib and the
Python cryptography package. For every vector, both implementations
return the same six parts of the result ({{verify-result}}). Making
"pay"."role" mandatory changed the claims of 63 of the 109 vectors of
the previous version of this revision; they were regenerated, with the
same identifiers and expected results, and the list is part of the
vector file ("regenerated_with_pay_role"). Five more (N16, N17, N18,
N20 and M05), which stop at step 7(c) before the role is checked, were
regenerated in the same way so that the key's Issuer is their only
defect (N17 now holds the current P1 payload as its head); they are in
the same list.

In the vector file, kids and public keys are written in hexadecimal; a
kid is compared as octets, so upper and lower case are equivalent
(vector P11). Policy fields beyond the Key Sets, acceptable suites and
ordering state are: the acceptable digest algorithms (default SHA-256,
SHA-384, SHA-512), whether the ordering state is authoritative, the
evaluation time, distrust times per algorithm, a compromise time per Key
Set, and the Key Sets and suites of the Archive Authority; renewal
records are given in chain order. A vector without an evaluation time
("now") is evaluated at the fixed evaluation time 1797087600
(2026-12-12T15:00:00Z, the "iat" of P1), never at the time at which it
is run; a deployed Verifier uses the current time ({{verify}}). Apart
from F13 and F14, which pin that fixed time, a vector without "now"
gives no distrust or compromise time either (the generator checks
this). A "now" that is present is an integer as a floor written as a
JSON number is (a value that is an integer in \[0, 2^53 - 1\], so
1797087598.0 is the time 1797087598, G08); null is the same as absent
(G07); any other value (text, a boolean, 1.5, a negative number,
9007199254740992) is an error in the vector, never read as absent: the
configuration is refused and no result is given (G09 to G13). Such a
vector expects the verdict "CONFIG_REFUSED", with "-" in the other five
parts. A list of acceptable digest algorithms that is absent or null is
the default list; its members are compared by value (F11, F12).

A floor is written either as a JSON number with an integral value in
\[0, 2^53 - 1\] (so 1, 1.0, 1e0 and -0.0 are floors, F04 to F06, but
9007199254740992 is not, N39), or as a decimal string of ASCII digits,
without sign, leading zero, spaces, fraction or exponent, up to
2^64 - 1 (S16 to S22; "01", "+1", " 1" and "1.0" are not floors, F07
to F10). Anything else is a floor that the Verifier cannot read
exactly ("state_unusable"). A held head is hexadecimal text. Only the
JSON value false in "state_authoritative" marks the state as not
authoritative; any other value, or its absence, means authoritative.

State keys and positions join their components with "|": a Stream key
is iss|stream, a position iss|stream|n, a settlement key
iss|proto|network|ref (an absent "network" is the empty string), with
stream in hexadecimal and n in decimal; AER-1 index keys are "id:"
followed by the id, and "receipt:" followed by alg:hex of the receipt
digest. Before joining, every text component (iss, proto, network, ref
and the AER-1 id) is escaped: "%" is written "%25" and then "|" is
written "%7C", so that two different tuples never give the same key
(F26 to F28). An index value that is not text, or that is not the
receipt's position, is another position. The Independent Action Time
is { t, bound }, both written as a floor written as a JSON number is
(G01 to G06); anything else gives no Independent Action Time (F24,
F25, G05). The Presentation, when present, gives artifact
octets by position, the AER-1 Section 6 result, the positions whose
status was authenticated, and the Independent Action Time.

All keys are test keys whose seeds are derived from public labels
("ACR-TEST-VECTOR-SEED/..."); they MUST NOT be used for any other purpose.
Signatures in the vectors are deterministic so that the file can be
regenerated byte for byte. The Issuer has two Key Sets: epoch 1, valid
from 90 days before to 1 day after "iat" of P1, and epoch 2, valid from
then on with no end. A second Issuer, B
("https://other-operator.example/acr"), has one Key Set with no end; all
Key Sets carry the Issuer they belong to. Unless stated otherwise, the
Verifier holds only the epoch-1 Key Set of the first Issuer, A, accepts
only Suite 1, and holds no ordering state.

| ID | Case | Verdict | Class | Ordering |
|---|---|---|---|---|
| P1 | x402 purchase, Suite 1, first receipt of a stream | valid | valid | not_evaluated |
| P2 | AP2 checkout and payment mandates, n = 2 chained to P1, floor 1 and P1 payload held | valid | valid | checked |
| P3 | Suite with SLH-DSA-SHA2-128f under a private-use algorithm value (-65601), suite accepted | valid | valid | not_evaluated |
| P4 | Stateless Verifier: the P2 bundle (n = 2) with no ordering state | valid | valid | not_evaluated |
| P5 | Epoch-1 receipt (P1), Verifier holds the epoch-1 and epoch-2 Key Sets | valid | valid | not_evaluated |
| P6 | n = 3 receipt signed with epoch-2 keys, chained to P2 across the rotation, both Key Sets, floor 2 and P2 payload held | valid | valid | checked |
| P7 | Suite 2 (ML-DSA-87, SLH-DSA-SHA2-256s under private-use -65602), suite accepted | valid | valid | not_evaluated |
| N1 | outcome status altered in all envelopes | signature_invalid | invalid | not_evaluated |
| N2 | SLH-DSA envelope removed | suite_length_mismatch | invalid | not_evaluated |
| N3 | SLH-DSA and Ed25519 envelopes swapped | suite_order_mismatch | invalid | not_evaluated |
| N4 | P1 replayed to a Verifier with floor 1 | stale_sequence | invalid | checked |
| N5 | Ed25519 envelope validly signs a different payload | payload_mismatch | invalid | not_evaluated |
| N6 | Ed25519-only bundle, all signatures valid | suite_not_acceptable | invalid | not_evaluated |
| N7 | Suite 1 bundle signed by keys in no held Key Set | unknown_key | indeterminate | not_evaluated |
| N8 | n = 2 with a "prev" that does not match P1 | chain_mismatch | invalid | checked |
| N9 | content type changed in one protected header | header_mismatch | invalid | not_evaluated |
| N10 | the P6 claims (iat in epoch 2) signed with the retired epoch-1 keys, both Key Sets held | key_out_of_validity | invalid | not_evaluated |
| N11 | Epoch-1 receipt (P1), Verifier holds only the epoch-2 Key Set | unknown_key | indeterminate | not_evaluated |
| N12 | Suite 2 bundle (P7), Verifier accepts only Suite 1 | suite_not_acceptable | invalid | not_evaluated |
| N13 | Valid P1 bundle followed by one extra octet | malformed | invalid | not_evaluated |
| N14 | Extra octet inside the ML-DSA protected header | malformed | invalid | not_evaluated |
| N15 | Correctly signed payload with one extra octet after the claims map | malformed_claims | invalid | not_evaluated |
| P8 | Verifier trusts A and B; B signs its own receipt on the same stream identifier for which an A floor of 1 is held | valid | valid | not_evaluated |
| N16 | Keys of B sign the P1 claims, which declare iss A; Verifier trusts A and B | kna (see below) | invalid | not_evaluated |
| N17 | Keys of B sign n = 2 of A's stream with a correct "prev"; A floor 1 and P1 payload held | kna (see below) | invalid | not_evaluated |
| N18 | Ed25519 envelope signed by a key held only for B; other envelopes by A | kna (see below) | invalid | not_evaluated |
| N19 | Claims with "iat" in epoch 2 signed with A's retired epoch-1 keys, which the Verifier also holds under B with no end | key_out_of_validity | invalid | not_evaluated |
| N20 | Keys of B sign a receipt declaring A; Verifier holds only B's Key Set | kna (see below) | invalid | not_evaluated |
| N21 | 5-octet bundle 9a ffffffff (array declaring 2^32 - 1 elements, no content) | malformed | invalid | not_evaluated |
| N22 | Indefinite-length outer array around the P1 envelopes | malformed | invalid | not_evaluated |
| N23 | P1 bundle prefixed with tag 55799 | malformed | invalid | not_evaluated |
| N24 | Duplicate key in an unprotected header | malformed | invalid | not_evaluated |
| N25 | kid in the unprotected header of the Ed25519 envelope | malformed | invalid | not_evaluated |
| N26 | crit lists an unknown parameter, all signatures valid | malformed | invalid | not_evaluated |
| N27 | "v" = true instead of 1, all signatures valid | malformed_claims | invalid | not_evaluated |
| N28 | Pinned Ed25519 key is the identity point; universal signature R = identity, S = 0 | signature_invalid | invalid | not_evaluated |
| P9 | Extra header parameters 100 and -1, in bytewise order | valid | valid | not_evaluated |
| P10 | "iat" = 2^53 + 1, open-ended Key Set | valid | valid | not_evaluated |
| N29 | Header parameter nested 17 levels deep | malformed | invalid | not_evaluated |
| N30 | Protected header both non-deterministic and followed by an extra octet | malformed | invalid | not_evaluated |
| N31 | Claims both non-deterministic and followed by an extra octet, signed | malformed_claims | invalid | not_evaluated |
| N32 | One envelope with a different payload and a different content type | payload_mismatch | invalid | not_evaluated |
| N33 | Different payload in envelope 1, different content type in envelope 2 | payload_mismatch | invalid | not_evaluated |
| P11 | P1, Key Set kids written in upper-case hexadecimal | valid | valid | not_evaluated |
| N34 | Ed25519-only bundle; the policy lists the suite \[-19\] | suite_not_acceptable | invalid | not_evaluated |
| N35 | Suite \[-19, -49\] listed by the policy (classical Primary Envelope) | suite_not_acceptable | invalid | not_evaluated |
| N36 | n = 9 whose "prev" is the digest of the held head P1 (n = 1); floor 1 | chain_mismatch | invalid | checked |
{: #tab-vectors title="Test vectors"}

In {{tab-vectors}}, "kna" stands for the reason code
"key_not_authorized_for_issuer". The protection status of these
vectors is "intact" when the verdict is "valid" or a step-10 code, and
"not_evaluated" otherwise.

{{tab-vectors-2}} lists the vectors for reason-code precedence (M,
each with two defects; the check that decides is named first), sequence
(S), digest algorithms (D) and archival renewal (R). Unless stated
otherwise they use the default Verifier above; the R vectors use an
evaluation time of 800 days after "iat" of P1 and a trusted Archive
Authority with its own test keys.

| ID | Case | Verdict | Class | Ord. | Prot. |
|---|---|---|---|---|---|
| M01 | env1 not a COSE_Sign1 (1); env0 header non-deterministic (2b) | malformed | inv | n/e | n/e |
| M02 | env1 without acr-fs (2c) | malformed | inv | n/e | n/e |
| M03 | env1 content type (5b); env2 payload (5a) | hdr_mm | inv | n/e | n/e |
| M04 | env0 bad signature (7e); env2 unknown key (7b) | sig_inv | inv | n/e | n/e |
| M05 | env0 key of Issuer B (7c); env2 unknown key (7b) | kna | inv | n/e | n/e |
| M06 | env0 bad signature (7e); env1 unimplemented alg (7d) | sig_inv | inv | n/e | n/e |
| M23 | env1 unimplemented alg (7d) only | uns_alg | indet | n/e | n/e |
| M24 | env0 unknown key (7b); env2 bad signature (7e) | unk_key | indet | n/e | n/e |
| M07 | claims with extra octet (8a); env0 bad signature (7e) | sig_inv | inv | n/e | n/e |
| M08 | v = 2 (8a); claims non-deterministic (8b) | mf_claims | inv | n/e | n/e |
| M09 | claims non-deterministic (8b); n = 0 (8c) | ndc | inv | n/e | n/e |
| M10 | 15-octet stream (8c); claims iss differs (8d) | mf_claims | inv | n/e | n/e |
| M11 | claims iss differs (8d); iat outside Key Set (9a) | iss_mm | inv | n/e | n/e |
| M12 | iat outside Key Set (9a); n below floor (10) | kov | inv | n/e | n/e |
| M13 | n below floor; prev matches nothing held (10) | stale | inv | checked | intact |
| M14 | Ed25519-only suite (6); unknown key (7b) | sna | inv | n/e | n/e |
| M15 | two of three envelopes (4a), wrong order (4b) | slm | inv | n/e | n/e |
| M16 | digest alg -99 (8f) and SHA-1 (8e) | dana | inv | n/e | n/e |
| M17 | SHA-1 digest (8e); unknown keys (7b) | unk_key | indet | n/e | n/e |
| M18 | iat outside Key Set (9a); keys compromised (9b) | kov | inv | n/e | n/e |
| M19 | keys compromised, no renewal (9b); replay (10) | lapsed | indet | n/e | lapsed |
| M20 | claims without "out" (8c) | mf_claims | inv | n/e | n/e |
| M21 | unknown top-level claim "foo" (8c) | mf_claims | inv | n/e | n/e |
| M22 | CWT Claims without iss (7a); unknown keys (7b) | iss_mm | inv | n/e | n/e |
| S01 | floor 1 and P1 held; n = 3 | valid | valid | gap | intact |
| S02 | floor 1 only; n = 3 | valid | valid | gap | intact |
| S03 | floor 2 and P2 held; a different n = 2 | equiv | inv | checked | intact |
| S04 | floor 2 and P2 held; P2 again | stale | inv | checked | intact |
| S05 | floor 2 and P2 held; n = 3 chained to the other n = 2 | chain_mm | inv | checked | intact |
| S06 | floor 1 and P1 held; the forked n = 3 first | valid | valid | gap | intact |
| S07 | n = 0, stateless | mf_claims | inv | n/e | n/e |
| S08 | n = 1 with prev, stateless | mf_claims | inv | n/e | n/e |
| S09 | n = 2 without prev, stateless | mf_claims | inv | n/e | n/e |
| S10 | prev is SHA-384 of P1; floor 1 and P1 held | valid | valid | checked | intact |
| S11 | state restored from a backup, not authoritative; P2 | valid | valid | n/e | intact |
| S12 | floor 2 and P2 held; P1 | stale | inv | checked | intact |
| S13 | S01 resolved: P2 arrives, floor 1 and P1 held | valid | valid | checked | intact |
| D01 | every digest SHA-384 | valid | valid | n/e | intact |
| D02 | SHA-1 digest; the policy lists SHA-1 | dana | inv | n/e | n/e |
| D03 | SHA-256/64 digest | dana | inv | n/e | n/e |
| D04 | digest algorithm -99 | dau | indet | n/e | n/e |
| D05 | 31-octet SHA-256 value | mf_claims | inv | n/e | n/e |
| D06 | SHA-384 digest; the policy accepts only SHA-256 | dana | inv | n/e | n/e |
| D07 | digest algorithm rewritten in a signed receipt | sig_inv | inv | n/e | n/e |
| D08 | prev is SHA-1, stateless | dana | inv | n/e | n/e |
| D09 | prev labelled SHA-512/256 holding the SHA-256 value | chain_mm | inv | checked | intact |
| R01 | keys compromised at T0+400d, now T0+800d, no renewal | lapsed | indet | n/e | lapsed |
| R02 | R01 with a renewal at T0+10d | valid | valid | n/e | renewed |
| R03 | forgery with leaked keys + renewal after the leak | lapsed | indet | n/e | lapsed |
| R04 | forgery + renewal by an untrusted archive | lapsed | indet | n/e | lapsed |
| R05 | forgery + the P1 renewal transplanted | lapsed | indet | n/e | lapsed |
| R06 | forgery + late renewal with its time rewritten | lapsed | indet | n/e | lapsed |
| R07 | chain R1 + R2 (SHA-384); archive keys compromised later | valid | valid | n/e | renewed |
| R08 | R07 without R2 | lapsed | indet | n/e | lapsed |
| R09 | R07 with R2 made after R1 lapsed | lapsed | indet | n/e | lapsed |
| R10 | hash renewal: R1 SHA-384 distrusted, R2 SHA-512 | valid | valid | n/e | renewed |
| R11 | R10 without R2 | lapsed | indet | n/e | lapsed |
| R12 | P1 claims re-signed by the Issuer with epoch-2 keys | kov | inv | n/e | n/e |
| R13 | ML-DSA-65 distrusted only; no renewal | valid | valid | n/e | intact |
| R14 | all Suite 1 algorithms distrusted; R2 under Suite 2 | valid | valid | n/e | renewed |
| R15 | R14 without R2 | lapsed | indet | n/e | lapsed |
| R16 | R02 with floor 1 held (replay) | stale | inv | checked | renewed |
{: #tab-vectors-2 title="Test vectors for precedence, sequence, digests and renewal"}

The vectors of {{tab-vectors}} and {{tab-vectors-2}} also have
artifacts and authority status "not_evaluated". {{tab-vectors-3}}
lists the vectors added in this revision for exact sequence numbers
beyond 2^53 - 1 (S14 to S22, with floors written as decimal strings),
Verifier state that cannot be read exactly (N37 to N41), the bundle
size limit (N42, N43), the P1 example with its artifacts presented
(P12), and archival renewal (R17 to R20). {{tab-vectors-4}} lists the
vectors for the AER-1 profile (A), payment roles and settlements (Q),
authority status and Independent Action Time (U), authority changes
(C), comparison corner cases (K), and the precedence of the new reason
codes (M30 to M39). In the vectors of {{tab-vectors-4}} the Verifier
state (superseded sets, settlement and AER-1 indexes) and the
Presentation are given in the vector; the AER-1 receipts are taken from
the AER-1 conformance corpus (MIT licence), byte for byte.

| ID | Case | Verdict | Ord. | Prot. | Art. | Auth. |
|---|---|---|---|---|---|---|
| P12 | P1 with its referenced artifacts presented (act.params = PaymentRequirements, in/0 = request, pay/0 = PaymentPayload, pay/1 = SettlementResponse, out.result) | valid | - | int | chk | - |
| S14 | n = 2^53 - 1, replay at the floor: floor-only state F = n (JSON integer): compared exactly, stale_sequence | stale | chk | int | - | - |
| S15 | n = 2^53 - 1, floor-only state F = n - 1: the next record, valid, ordering checked | valid | chk | int | - | - |
| S16 | n = 2^53, replay at the floor: floor-only state F = n (decimal string): compared exactly, stale_sequence | stale | chk | int | - | - |
| S17 | n = 2^53, floor-only state F = n - 1: the next record, valid, ordering checked | valid | chk | int | - | - |
| S18 | n = 2^53 + 1, replay at the floor: floor-only state F = n (decimal string): compared exactly, stale_sequence | stale | chk | int | - | - |
| S19 | n = 2^53 + 1, floor-only state F = n - 1: the next record, valid, ordering checked | valid | chk | int | - | - |
| S20 | n = 2^64 - 1, replay at the floor: floor-only state F = n (decimal string): compared exactly, stale_sequence | stale | chk | int | - | - |
| S21 | n = 2^64 - 1, floor-only state F = n - 1: the next record, valid, ordering checked | valid | chk | int | - | - |
| S22 | n = 2^64 - 1 replayed to a Verifier holding that payload as the head (no floor): the floor is the head n, exact; stale_sequence | stale | chk | int | - | - |
| N37 | Verifier state: floor 1 and a held head that is not hexadecimal ("zz") | st_unus | - | int | - | - |
| N38 | Verifier state: no floor, held head = octets that are not an ACR payload | st_unus | - | int | - | - |
| N39 | Verifier state: floor written as the JSON number 9007199254740992 (beyond 2^53 - 1, not exact in every JSON implementation) | st_unus | - | int | - | - |
| N40 | Verifier state: floor 2 but the held head is P1 (n = 1): head and floor disagree, state_unusable | st_unus | - | int | - | - |
| N41 | Verifier state: floor 1.5 (not an integer) | st_unus | - | int | - | - |
| N42 | P1 with an unprotected "receipts" parameter making the bundle 262145 octets, one over the limit: malformed (step 1) | malformed | - | - | - | - |
| N43 | as N42 with one octet less: exactly 262144 octets, valid | valid | - | int | - | - |
| R17 | R02 whose renewal payload is NOT deterministically encoded (map members in reverse order), validly signed by the trusted archive: the record is not used | lapsed | - | lap | - | - |
| R18 | as R07, with a COSE Receipt attached to the unprotected header of R1 afterwards: "prior" is over signed cores, so the chain holds | valid | - | ren | - | - |
| R19 | the epoch-1 keys are in two Key Sets of A, compromised at T0+400d in one and never in the other; the earliest compromise time counts; no renewal | lapsed | - | lap | - | - |
| R20 | R02 whose renewal record carries CWT Claims with iss (the Archive Authority) and no sub | valid | - | ren | - | - |
{: #tab-vectors-3 title="Test vectors for exact state, Verifier state, size and renewal (this revision)"}

| ID | Case | Verdict | Ord. | Prot. | Art. | Auth. |
|---|---|---|---|---|---|---|
| A01 | AER-1 receipt with input_hash carried at the profile binding; octets presented; AER-1 Section 6 passed | valid | - | int | chk | - |
| A02 | same bundle, nothing presented (stateless, no artifacts) | valid | - | int | - | - |
| A03 | real-04 (no input_hash): act.params absent, as the profile requires | valid | - | int | chk | - |
| A04 | binding without "receipt" (levels O/S/M of the interop note) | mf_claims | - | - | - | - |
| A05 | receipt digest missing from out.receipts | mf_claims | - | - | - | - |
| A06 | binding "input" present but act.params differs | mf_claims | - | - | - | - |
| A07 | AER-1 has no input_hash but the Issuer fabricated act.params | mf_claims | - | - | - | - |
| A08 | swap: a different genuine AER-1 receipt presented under A01 | art_mm | - | int | - | - |
| A09 | same receipt re-serialized (compact) | art_mm | - | int | - | - |
| A10 | Issuer signed octets with a duplicate "provenance_class" member | art_mf | - | int | - | - |
| A11 | AER-1 Section 6 failed on the presented octets (input from the AER-1 verifier) | art_mf | - | int | - | - |
| A12 | Issuer bound an id different from the receipt id (octets digest matches) | art_inc | - | int | - | - |
| A13 | out.result differs from output_hash | art_inc | - | int | - | - |
| A14 | binding provenance class that the receipt does not state | art_inc | - | int | - | - |
| A15 | replay: same AER-1 receipt, same Issuer, same stream n=2 (head and index held) | aer1_repl | chk | int | - | - |
| A16 | replay: same AER-1 receipt, another stream (index held, no head for that stream) | aer1_repl | - | int | - | - |
| A17 | replay: same AER-1 receipt wrapped by Issuer B (index held) | aer1_repl | - | int | - | - |
| A18 | replay seen by a stateless Verifier | valid | - | int | - | - |
| A19 | a "reversed" receipt may reference the receipt it reverses | valid | chk | int | - | - |
| A20 | the indexed position itself (same iss, stream, n) is not a replay of the AER-1 receipt | valid | - | int | - | - |
| A21 | out.status "unknown": the Issuer makes no outcome statement; valid | valid | - | int | - | - |
| A22 | non-ASCII receipt (a tool name with an accented letter), octets presented | valid | - | int | chk | - |
| A23 | schema 0.3 receipt (receipt-03-live), created_at kept verbatim with milliseconds | valid | - | int | chk | - |
| A24 | binding with an unknown member (closed map) | mf_claims | - | - | - | - |
| A25 | AER-1 octets presented, Section 6 result not supplied | art_mf | - | int | - | - |
| Q01 | authorization + settlement (settles 0), all artifacts presented and coherent | valid | - | int | chk | - |
| Q02 | pay entry without "role" | mf_claims | - | - | - | - |
| Q03 | settlement without "settles" | mf_claims | - | - | - | - |
| Q04 | "settles" points at a settlement entry | mf_claims | - | - | - | - |
| Q05 | settlement without "ref" | mf_claims | - | - | - | - |
| Q06 | authorization carrying "settles" | mf_claims | - | - | - | - |
| Q07 | the same settlement twice in one receipt | mf_claims | - | - | - | - |
| Q08 | role confusion: "settlement" entry whose evidence is the PaymentPayload | art_inc | - | int | - | - |
| Q09 | role confusion: "authorization" entry whose evidence is the SettlementResponse | art_inc | - | int | - | - |
| Q10 | pay.ref differs from the transaction inside the settlement evidence | art_inc | - | int | - | - |
| Q11 | cover story (AMEP x1b): settled amount 150000, cited authorization 10000 | art_inc | - | int | - | - |
| Q12 | act.params (accepted requirements) differ from PaymentPayload.accepted | art_inc | - | int | - | - |
| Q13 | settlement network differs from pay.network | art_inc | - | int | - | - |
| Q14 | settlement says success:false, out.status "success" | art_inc | - | int | - | - |
| Q15 | settlement octets presented that do not match the signed digest | art_mm | - | int | - | - |
| Q16 | settlement JSON with a duplicate "amount" member (Issuer signed those octets) | art_mf | - | int | - | - |
| Q17 | settlement JSON with invalid UTF-8 | art_mf | - | int | - | - |
| Q18 | settlement JSON with a lone surrogate escape | art_mf | - | int | - | - |
| Q25 | settlement JSON with a lone LOW surrogate escape | art_mf | - | int | - | - |
| Q19 | settlement reuse (AMEP x3): the index holds this settlement at (pay, n=1) | stl_reused | chk | int | - | - |
| Q20 | same settlement cited by a "reversed" receipt | valid | chk | int | - | - |
| Q21 | the same settlement indexed for another Issuer only | valid | - | int | - | - |
| Q26 | RESIDUAL: same settlement, ref re-spelled in upper-case hex, settlement octets NOT presented: index misses it, valid | valid | chk | int | - | - |
| Q27 | same as Q26 with the settlement octets presented: ref != transaction, artifact_inconsistent | art_inc | chk | int | - | - |
| Q28 | RESIDUAL: same settlement with "network" omitted, octets NOT presented: index key differs, valid | valid | chk | int | - | - |
| Q22 | settlement reuse seen by a stateless Verifier | valid | - | int | - | - |
| Q23 | settlement index held but the state is not authoritative (restored from a copy) | valid | - | int | - | - |
| Q24 | authorization only, out.status "pending" | valid | - | int | chk | - |
| U01 | status active as of 110, independent action time 102 +- 4, authenticated | valid | - | int | chk | live |
| U02 | status required, receipt carries no "st" (AMEP x2b, stateless) | st_miss | - | int | chk | - |
| U03 | "st" present but the status artifact is not presented, status required | st_miss | - | int | - | - |
| U04 | status presented but not authenticated under its own protocol | st_miss | - | int | chk | - |
| U05 | status shows revoked at 150, action at 202 +- 4 | revoked | - | int | chk | - |
| U06 | status revoked at 150, no independent time, iat 200 (signing time, never action time) | time_ne | - | int | chk | - |
| U07 | AMEP x4b: revoked at 150, iat backdated to 140, no independent time | time_ne | - | int | chk | - |
| U08 | AMEP d2: revoked at 150, settled at 152 +- 4 | time_ne | - | int | chk | - |
| U09 | revoked at 150, action at 140 +- 4 (before the revocation) | valid | - | int | chk | live |
| U10 | status active as of 100, action at 202 +- 4: stale, authority_status_missing | st_miss | - | int | chk | - |
| U11 | status active as of 204, action at 202 +- 4 | time_ne | - | int | chk | - |
| U12 | status active, no independent time at all | time_ne | - | int | chk | - |
| U13 | forged st: "asof" in the claim (300) differs from the status artifact (110) | art_inc | - | int | - | - |
| U14 | forged st: the status is about another mandate (m-9) | art_inc | - | int | - | - |
| U15 | forged st: a fresher status substituted for the one the Issuer signed | art_mm | - | int | - | - |
| U16 | status shows revoked but is not authenticated: still authority_revoked (the Issuer committed to it) | revoked | - | int | chk | - |
| U17 | status not required and not presented | valid | - | int | - | - |
| U18 | the "st" artifact is not a status record | art_inc | - | int | - | - |
| U21 | status required but the receipt commits no funds (no "pay") | valid | - | int | - | - |
| U19 | "st" without "asof" | mf_claims | - | - | - | - |
| U20 | "st" with an unknown member | mf_claims | - | - | - | - |
| C01 | authority-change receipt (n=2): supersedes m-1, params = the revocation, auth = m-2 | valid | chk | int | - | - |
| C02 | AMEP x2b in the stream: n=3 cites the superseded m-1 | superseded | chk | int | - | - |
| C03 | n=3 cites the new authority m-2 | valid | chk | int | - | - |
| C04 | n=5 (gap) cites m-1 | superseded | gap | int | - | - |
| C05 | stateless Verifier, n=3 cites m-1 | valid | - | int | - | - |
| C06 | authority-change without "supersedes" | mf_claims | - | - | - | - |
| C07 | "supersedes" on an action that is not an authority change | mf_claims | - | - | - | - |
| C08 | authority-change carrying a payment | mf_claims | - | - | - | - |
| C09 | authority-change without params (the revocation) | mf_claims | - | - | - | - |
| C10 | superseded set held but state not authoritative | valid | - | int | - | - |
| C11 | another stream of the same Issuer cites m-1, no state for that stream | valid | - | int | - | - |
| K01 | role spelled "Settlement" | mf_claims | - | - | - | - |
| K02 | pay entry encoded with unsorted keys | ndc | - | - | - | - |
| K03 | near-miss ext key (no trailing slash): the AER-1 profile is not engaged; presented octets ignored | valid | - | int | - | - |
| K04 | payTo and authorization.to differ only in hex case | art_inc | - | int | - | - |
| K05 | settlement JSON with a UTF-8 byte order mark | art_mf | - | int | - | - |
| K06 | settled amount as the number 10000 against the string "10000" | art_inc | - | int | - | - |
| K07 | amounts 1e4 and 10000 (both numbers) | art_inc | - | int | - | - |
| K08 | duplicate member inside a nested AER-1 object (tool.name) | art_mf | - | int | - | - |
| M30 | stale (n = floor) and the AER-1 receipt indexed elsewhere | stale | chk | int | - | - |
| M31 | superseded authority and a reused settlement | superseded | chk | int | - | - |
| M32 | reused settlement and a mismatching artifact | stl_reused | - | int | - | - |
| M33 | pay/0 malformed-by-type and pay/1 mismatching | art_mm | - | int | - | - |
| M34 | incoherent payment and a revoked authority | art_inc | - | int | - | - |
| M35 | auth/0 has no status (required), auth/1 status revoked | revoked | - | int | chk | - |
| M36 | "st" digest with SHA-1 | dana | - | - | - | - |
| M37 | AER-1 binding malformed and CWT sub differs from the claims | mf_claims | - | - | - | - |
| M38 | key outside its validity and the AER-1 receipt replayed | kov | - | - | - | - |
| M39 | SHA-384 receipt digest in the AER-1 binding, octets presented | valid | - | int | chk | - |
{: #tab-vectors-4 title="Test vectors for AER-1, payments, authority status and changes (this revision)"}

{{tab-vectors-5}} lists the vectors that pin points a third,
independently written verifier had to interpret (F1 to F10, and the
configuration details K3 and K8): the form of a held head and of a
floor, the default digest list, the fixed evaluation time of the
vectors, the pairs compared in step 12(c), AER-1 "created_at", the
Independent Action Time, escaped state keys, statuses of an unknown
type, non-negative AMEP times, integer syntax in artifacts, and
presented positions that the receipt does not have. They are appended
after M39; no earlier vector changed.

| ID | Case | Verdict | Ord. | Prot. | Art. | Auth. |
|---|---|---|---|---|---|---|
| F01 | F1: held head = {"seq": {"n": 1}} (not a claim set), no floor; P2 | chain_mm | chk | int | - | - |
| F02 | F1: floor 1, held head = P1 with a non-minimal map head | st_unus | - | int | - | - |
| F03 | F1: floor 1, held head = P1 inside tag 55799 | st_unus | - | int | - | - |
| F04 | F2: floor 1.0; P2 | valid | chk | int | - | - |
| F05 | F2: floor -0.0; P1 | valid | chk | int | - | - |
| F06 | F2: floor 1e0; P2 | valid | chk | int | - | - |
| F07 | F2: floor "01" | st_unus | - | int | - | - |
| F08 | F2: floor "+1" | st_unus | - | int | - | - |
| F09 | F2: floor " 1" | st_unus | - | int | - | - |
| F10 | F2: floor "1.0" | st_unus | - | int | - | - |
| F11 | K8: acceptable digest list null (the default); P1 | valid | - | int | - | - |
| F12 | K8: acceptable digest list \[-16.0\]; P1 | valid | - | int | - | - |
| F13 | K3: no "now"; Key Set compromised at T0 - 1, no renewal | lapsed | - | lap | - | - |
| F14 | K3: no "now"; Key Set compromised at T0 + 1 | valid | - | int | - | - |
| F15 | F3: neither "accepted"."amount" nor "authorization"."value"; settlement without "amount" | valid | - | int | chk | - |
| F16 | F3: "accepted"."amount" without "authorization"."value" | art_inc | - | int | - | - |
| F17 | F3: settlement "amount", authorization without "value" | art_inc | - | int | - | - |
| F18 | F3: settlement "payer", authorization without "from" | valid | - | int | chk | - |
| F19 | F3: settlement without "amount", authorization with "value" | valid | - | int | chk | - |
| F20 | F4: AER-1 receipt with "created_at" and a different "timestamp"; binding = "created_at" | valid | - | int | chk | - |
| F21 | F4: same receipt; binding = "timestamp" | art_inc | - | int | - | - |
| F22 | F4: AER-1 binding with "out"."result" under SHA-384, octets not presented | valid | - | int | - | - |
| F23 | F4: same, octets presented | art_inc | - | int | - | - |
| F24 | F5: as U01 with t = 102.5 | time_ne | - | int | chk | - |
| F25 | F5: as U01 with b = -4 | time_ne | - | int | chk | - |
| F26 | F6: settlement "ref" with "\|"; index holds it (escaped key) elsewhere | stl_reused | - | int | - | - |
| F27 | F6: same; index holds the unescaped join | valid | - | int | - | - |
| F28 | F6: same; index holds another settlement with the same unescaped join | valid | - | int | - | - |
| F29 | F7: status presented for a binding other than "amep-mandate" | valid | - | int | chk | - |
| F30 | F7: same, the status policy requires that binding | st_missing | - | int | chk | - |
| F31 | F8: AMEP status with "revoked_at" -1 | art_inc | - | int | - | - |
| F32 | F9: "accepted"."amount" 10000.0, "authorization"."value" 10000 | art_inc | - | int | - | - |
| F33 | F9: "accepted"."amount" -0, "authorization"."value" 0 | valid | - | int | chk | - |
| F34 | F10: only positions the receipt does not have are presented | valid | - | int | - | - |
| F35 | F10: as Q01 plus pay/7 | valid | - | int | chk | - |
{: #tab-vectors-5 title="Test vectors for points of interpretation (F1 to F10, K3, K8)"}

{{tab-vectors-6}} lists two further points the third verifier
reported: how the Independent Action Time is written (F5b) and an
evaluation time ("now") that is present but is not an integer (K3b).
They reuse the bundles of U01, U05 and F13 and are appended after F35;
no earlier vector changed.

| ID | Case | Verdict | Ord. | Prot. | Art. | Auth. |
|---|---|---|---|---|---|---|
| G01 | F5b: as U01 with t = 102.0 | valid | - | int | chk | live |
| G02 | F5b: as U01 with t = 1e2 | valid | - | int | chk | live |
| G03 | F5b: as U05 with t = 300, b = 1e2 | revoked | - | int | chk | - |
| G04 | F5b: as U01 with b = -0.0 | valid | - | int | chk | live |
| G05 | F5b: as U01 with t = 2^53 (not a time) | time_ne | - | int | chk | - |
| G06 | F5b: as U01 with t = 2^53 - 1 | st_missing | - | int | chk | - |
| G07 | K3b: as F13 with "now" null (absent) | lapsed | - | lap | - | - |
| G08 | K3b: as F13 with "now" = 1797087598.0 (T0 - 2) | valid | - | int | - | - |
| G09 | K3b: as F13 with "now" = "1797087598" (text) | cfg_ref | | | | |
| G10 | K3b: as F13 with "now" = true | cfg_ref | | | | |
| G11 | K3b: as F13 with "now" = 1.5 | cfg_ref | | | | |
| G12 | K3b: as F13 with "now" = -1 | cfg_ref | | | | |
| G13 | K3b: as F13 with "now" = 2^53 | cfg_ref | | | | |
{: #tab-vectors-6 title="Test vectors for the Independent Action Time and evaluation time as written (F5b, K3b)"}

{{tab-vectors-7}} lists the vectors for two Issuers on one stream
identifier, for a key shared by two Issuers, and for a listed suite
without a post-quantum Primary Envelope ({{sec-cross-issuer}},
{{verify-result}}, {{semantics}}). The Verifier trusts A and B; "heads
A1, B1" means it holds a head (floor and payload) at n = 1 for A (P1)
and for B (the P8 payload) on the same stream identifier.

| ID | Case | Verdict | Class | Ord. |
|---|---|---|---|---|
| P13 | heads A1, B1; A's n = 2 (P2) | valid | valid | chk |
| P14 | state left by recording P13 (heads A2, B1); B's n = 2 chained to B's n = 1 | valid | valid | chk |
| P15 | head A1, B floor 5; A's n = 2 (P2) | valid | valid | chk |
| N44 | heads A1, B1; B's n = 2 whose "prev" is the digest of A's P1 | chain_mm | inv | chk |
| P16 | A's Ed25519 key also listed in B's Key Set; P1 (iss A) | valid | valid | - |
| P17 | as P16; B's receipt signed with B's post-quantum keys and the shared Ed25519 key | valid | valid | - |
| P18 | the N16 bundle; the Verifier also lists B's keys in a Key Set of A | valid | valid | - |
| P19 | acceptable suites: Ed25519 alone (ignored) and Suite 1; P1 | valid | valid | - |
{: #tab-vectors-7 title="Test vectors for two Issuers on one stream, shared keys and ignored suites"}

The protection status of these vectors is "intact"; artifacts and
authority are "not_evaluated".

Abbreviations in {{tab-vectors-3}} to {{tab-vectors-7}}, in addition
to those of {{tab-vectors-2}}: st_unus = state_unusable, superseded =
superseded_authority, stl_reused = settlement_reused, aer1_repl =
aer1_replayed, art_mm = artifact_mismatch, art_mf = artifact_malformed,
art_inc = artifact_inconsistent, revoked = authority_revoked,
st_missing = authority_status_missing, time_ne = time_not_established,
Art. = artifacts status, Auth. = authority status, chk = checked,
int = intact, ren = renewed, lap = lapsed, "-" = not_evaluated,
cfg_ref = CONFIG_REFUSED (the configuration is refused; no other part
of the result is given, written "-" in the vector file). The
class of each other verdict is the one of {{tab-precedence}}.

Abbreviations in {{tab-vectors-2}}: chain_mm = chain_mismatch, dana =
digest_alg_not_acceptable, dau = digest_alg_unsupported, equiv =
sequence_equivocation, hdr_mm = header_mismatch, iss_mm =
issuer_mismatch, kna = key_not_authorized_for_issuer, kov =
key_out_of_validity, lapsed = protection_lapsed, mf_claims =
malformed_claims, ndc = non_deterministic_claims, sig_inv =
signature_invalid, slm = suite_length_mismatch, sna =
suite_not_acceptable, stale = stale_sequence, unk_key = unknown_key,
uns_alg = unsupported_alg, inv = invalid, indet = indeterminate, n/e =
not_evaluated.

The P1 payload in diagnostic notation:

~~~ cbor-diag
{
  "v": 1,
  "in": [[-16, h'7c7d1f89822577cd239819f4429b795d
                 0458529fc9772c3c1df434f26f48da94']],
  "act": {
    "type": "purchase",
    "params": [-16, h'9a6ccc8129fedb8978c8cbee94f196c3
                      0609146057ff15f765f7b87a4d2378a0'],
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
    "role": "authorization",
    "proto": "x402/2",
    "network": "eip155:8453",
    "evidence": [-16, h'41f0e3c6330924c993ce8a9b2bcb6498
                        7a359801f19b84adc9a87b3bb4a7ac07']
  }, {
    "ref": "0x11111111111111111111111111111111"
           "11111111111111111111111111111111",
    "role": "settlement",
    "proto": "x402/2",
    "network": "eip155:8453",
    "settles": 0,
    "evidence": [-16, h'bc805b2683f0209b5eb85fbe2e9eab55
                        0af2e93cdbc50eeebfc34a3b3a7ebb10']
  }],
  "seq": {"n": 1, "stream": h'2ebe15782fe07624b0b29ae16c23f988'},
  "sub": {"id": "urn:example:agent:shopper-01"},
  "model": {
    "id": "example-llm",
    "ver": "2026-11",
    "root": [-16, h'1fa4f085d849799b461c7f990aeddf1c
                    5e8ca1d0410564c044f665def74c769b']
  }
}
~~~

(Adjacent text strings are concatenated, per {{Appendix G.4 of RFC8610}}.)

The encoded P1 payload is 671 octets with SHA-256
134d3a5b104fad522c854309af397387dd806ab776112768e64ba0cd0f6d25b1.
The P1 bundle is 13694 octets with SHA-256
9b656085a6d756ce821dc823f22e112c15c0e92460ea09c48bc93139506239a7.
It differs from the P1 of -00 in the SLH-DSA-SHA2-128s algorithm value
(-61 instead of -51) and in the claims: the x402 PaymentRequirements
moved from "auth" to "act"."params", and "pay" carries the
PaymentPayload ("authorization") and the SettlementResponse
("settlement") with their roles. The P1 artifacts are in the vector
file; vector P12 presents them.

The protected header of the P1 Primary Envelope:

~~~ cbor-diag
{
  1: -49,
  3: "application/acr+cbor",
  4: h'be045316ccea66b664c8e44784fbe174
       7e610ca0fa7f5ad8fc531355001d8b7d',
  15: {1: "https://operator.example/acr",
       2: "urn:example:agent:shopper-01"},
  "acr-fs": [[-49, -61, -19], 0]
}
~~~

# Implementation Status

This section is to be removed before publication as an RFC, following
RFC 7942.

* Reference implementations (JavaScript generator and verifier, a
  JavaScript runner that re-verifies the published vector file, and a
  Python verifier) of this draft exist alongside the test vectors. For
  the -01 vectors both verifiers agree on all six parts of the result
  for all two hundred and eighty-nine vectors, and on 23532 mutated
  bundles derived from the valid vectors (bit flips, truncation, appended
  octets, envelope reordering, removal and duplication, signature and
  payload transplants, and re-signing of whole bundles or single
  envelopes with the keys of the other test Issuer). Neither verifier
  accepts any mutation that changes a signed part, except re-signings
  in which every key is one that the vector's own configuration lists
  for the claimed Issuer (from P17 and P18), which are valid by design
  and expected as such; the 205 accepted
  mutations only alter the unprotected header padding of vector N43
  and leave every protected header, payload and signature intact. Giving a Verifier the ordering state of the
  other Issuer for the same stream identifier changes no result.
  Verifiers without the Issuer binding of step 7 accept the re-signed
  bundles.
  The mutation run found that an earlier Python verifier accepted
  octets after the bundle; vectors N13 to N15 now cover that case. A
  differential red team of about 12,000 further cases (targeted, deep
  nesting and three fuzzing rounds) found that earlier verifiers built on
  general-purpose CBOR libraries could be crashed by 5 octets (N21) or
  made to disagree on a valid receipt (N22 to N24, N27, P9, P10), and that
  the cofactored and cofactorless Ed25519 equations disagree for
  mixed-order keys (N28); both verifiers now use the strict decoder of
  {{sec-parsing}} and agree on every case. Both were written by the same
  author, using disjoint cryptographic libraries and separately written
  CBOR decoders.
  The sequence, digest-algorithm, precedence and renewal vectors (M, S, D
  and R) were first written, with two further verifiers, as a proposal
  for this revision; the verifiers of this draft return the same result
  on all 62 of them, and the verifiers of the previous revision fail 27 of
  the 109 vectors. A third differential run of 24,825 cases (the earlier
  red team, a peer corpus, and the rules of this revision for sequence
  gaps, tags and closed maps) finds no crash, no disagreement between the
  two verifiers and no accepted attack. After the AER-1 and AMEP
  additions, the same run on a corpus regenerated with payment roles
  (24,825 cases) and on the previous corpus (15,015 cases) again finds
  none.
* The AER-1 profile, payment roles, authority status and authority
  changes ({{sec-aer1}}, {{authority-status}}) were first written, with
  two further verifiers, as a proposal for this revision driven by an
  interoperability run with the AMEP project {{AMEP}} and the AER-1
  conformance corpus. The verifiers of this draft return the proposal's
  expected result on all of its vectors (A, Q, U, C, K and M30 to M39 in
  {{vectors}}). Re-run with the AMEP evaluators unmodified, the 27 ACR
  receipts of the AMEP scenarios give the expected result in both
  verifiers, and all 24 combined ACR and AMEP rows the expected
  outcome; every valid fixture of the AER-1 conformance corpus that can
  be wrapped (23) verifies, and every invalid one (33) is rejected as
  "artifact_malformed". Disabling any one of the new checks in a copy of
  either verifier makes at least one vector fail. The verifiers of the
  previous version of this revision return "valid" on 7 of the 88 new
  negative vectors, which close maps such as "pay" reject outright.
* A third verifier, written in Rust from the text of this draft
  without porting the reference implementations, returned the expected
  result on the 109 vectors of the previous version of this revision;
  the eight points where it had to interpret the text (the post-quantum
  algorithm list, the octets covered by "prior", the default evaluation
  time, a key held in several Key Sets, determinism of renewal payloads,
  the "sub" of a renewal record, the bundle size limit, and a digest
  list without SHA-256) are now specified, with vectors where they
  apply (R17 to R20, N42, N43). Updated from the text with the AER-1
  and AMEP additions, it returns the expected result on the 233
  vectors before F01, and agrees with both reference verifiers on all
  six parts of the result for 43,809 differential cases. The ten
  further points it reported (F1 to F10: the form of a held head and of
  a floor, the pairs of step 12(c), AER-1 "created_at" and digest
  algorithms, the Independent Action Time, the state configuration and
  index keys, statuses of an unknown type, non-negative AMEP times,
  integer syntax in artifacts, and presented positions the receipt does
  not have) and two configuration details (the evaluation time of test
  vectors and the form of the digest list) are now written in the text,
  with vectors F01 to F35. In every case the two reference verifiers
  already behaved alike, except four that the text now decides and both
  were changed to follow: the Independent Action Time is a pair of
  non-negative integers, text components of state keys are escaped
  (a "|" in a settlement "ref" could make two settlements collide), a
  null digest list is the default list and members are compared by
  value, and vectors without "now" use a fixed evaluation time. Updated
  from the text for those four, the Rust verifier returns the expected
  result on all 268 of those vectors. It then reported two more points:
  how t and b are written (an integral JSON number, as for floors;
  the reference verifiers and the Rust verifier already agreed, now
  pinned by G01 to G06), and an evaluation time "now" that is present
  but not an integer, which the reference verifiers read as absent or
  used as given and now refuse as a configuration error (G07 to G13).
  Updated from the text for that point as well, the Rust verifier
  returns the expected result on all 281 vectors with each of its three
  backends, and agrees with both reference verifiers on all six parts of
  the result for 34,857 differential cases. Unchanged, it also returns
  the expected result on the vectors added or regenerated after that
  (P13 to P19, N44, and N16, N17, N18, N20 and M05), 289 in all, with
  no divergence from the reference verifiers.
* An independent verifier written by Nicholas Michael Kornoelje from
  the text of this draft, without the reference implementations,
  returns the expected result on all 281 vectors of this revision
  before P13 to P19 and N44 were added; run with the verification logic
  of the previous revision, it accepts N16 to N20 ({{sec-cross-issuer}}).
* FractalAI has operated, since December 2026, a production service that
  issues payment receipts signed with ML-DSA-65, SLH-DSA-SHA2-128f and
  Ed25519 over the same canonical bytes. That deployment predates this
  draft and does NOT yet use the format defined here: it uses a JSON
  canonical form, SLH-DSA-SHA2-128f with a non-empty FIPS 205 context
  string, and no COSE envelope. Migration to this profile is planned.
  The cryptographic implementations used are open-source libraries, not
  CMVP-validated modules.

# Open Issues {#open-issues}

* Integer claim keys instead of text keys (smaller, less readable).
* Whether SLH-DSA-SHA2-128s (registered path, smaller, slower to sign) or
  the "f" variant (faster signing, larger, not yet registered for COSE)
  should be in the default suite.
* Whether the claim set should be aligned with, or replaced by, one of the
  existing agent record drafts (including {{I-D.zambo-aer1}} and
  {{I-D.dogru-cedulon-core}}), keeping only the multi-foundation signature
  layer, the verification result and the commerce bindings. This is to be
  decided on the working group's consolidation path, on verified
  evidence. A field-by-field mapping that states, for each mapped field,
  which party signs it would be reflected here.
* kid derivation: SHA-256 over the raw public key octets (current, see
  the kid definition in {{cose}}) versus a digest over the canonical
  SubjectPublicKeyInfo DER encoding, as in {{I-D.dogru-cedulon-pq-hybrid}},
  which also binds the algorithm identifier and would let kid values agree
  across drafts. Comments are invited on the list.
* Whether receipts should carry an explicit key epoch identifier in the
  protected header, in addition to the kid, so that a Verifier can
  distinguish "key not yet known" from "wrong key" without holding every
  Key Set.
* Registration of a COSE algorithm value for SLH-DSA-SHA2-256s, needed
  for Suite 2 ({{tab-suite2}}).
* Whether binding identifiers should be URIs.
* Signed stream heads: dedicated structure versus a receipt with a reserved
  action type.
* Archival renewal: the renewal record of {{sec-renewal}} (a COSE
  format and a new header parameter) versus a reference to Evidence
  Records {{RFC4998}} only, which is shorter but has no COSE encoding.
* Intended status (Standards Track versus Informational or Experimental).

# Acknowledgments
{:numbered="false"}

This draft builds on the SCITT architecture and on the PQ agentic
delegation work of Raghuvar Karthik Durga, whose test vectors were
contributed by the author. The -01 revision incorporates list feedback
from Xinghua Zhao (separating "invalid" from "could not tell", key epochs,
per-claim checkability, and the carriage of the outcome in AP2 and x402
bindings), Emek Can Dogru (kid encoding and the Cedulon drafts), and
Brennan Zambo and Justin Dobson (AER-1 and the convergence path). The
AER-1 profile, payment roles and authority status come from an
interoperability run with the AMEP project and the AER-1 conformance
corpus.
Nicholas Michael Kornoelje found, in an independent evaluation of -00,
that the verification procedure did not bind keys to the Issuer a receipt
claims ({{sec-cross-issuer}}), and raised the questions on sequence
continuity, digest algorithm selection, reason-code precedence and
archival signature renewal that are answered in {{sequence}},
{{digests}}, {{verify-result}} and {{sec-renewal}}.
