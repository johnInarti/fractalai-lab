# FractalAI PQC Lab

**Post-quantum proof of digital trust.** An open lab where organizations in Latin America and the United States can start their post-quantum migration with evidence, not promises.

[Español](README.md)

> ## Join the lab
>
> **We need people who will try to break our post-quantum work, and people who will reproduce it on machines we don't control.**
>
> **What you get**
> - **Public credit**: your name in the round report, in the [experiment registry](experimentos/REGISTRO.md) and in [`CONTRIBUTORS.md`](CONTRIBUTORS.md), linked to your evidence. NO-GO findings get credit too.
> - **Acknowledgments in standards work**: substantive contributors to test vectors and Internet-Drafts are named in the draft's Acknowledgments and in the vectors' README.
> - **Real PQC experience**: ML-DSA (FIPS 204), SLH-DSA (FIPS 205), CycloneDX CBOM, IETF conformance vectors, deterministic training. Real artifacts, cited in a real IETF draft.
>
> **Start in 10 minutes**
> 1. Install Rust, clone [`fractal-learner`](https://github.com/johnInarti/fractal-learner) and run the one command in its README (~3 min).
> 2. File the "Re-execution report", **whether the hash matches or not**. Independent reproductions so far: **0**. Yours would be the first.
> 3. Then pick a [`good first issue`](https://github.com/johnInarti/fractalai-lab/labels/good%20first%20issue). Read [`CONTRIBUTING.md`](CONTRIBUTING.md). Spanish or English welcome.
>
> No tokens, no payments, no bug bounty. Just credit and work that has to hold up for decades.

## How this lab works

1. **Proof first.** Every experiment is published with its real status, its artifacts and a way to verify it without asking us for anything.
2. **Then, attack.** Nothing is declared ready until it passes red-team rounds. We publish **NO-GO** verdicts too.
3. **Then, the invitation.** Anyone who wants to review, attack or use the work can do so here, in the open.

No tokens, no crypto-asset sales, no prices in this repository.

## What's here

| Folder | Contents |
|---|---|
| [`experimentos/`](experimentos/REGISTRO.md) | Experiment registry: status, public artifact, how to verify. |
| [`pruebas-de-ataque/`](pruebas-de-ataque/README.md) | Red-team method and round index with verdicts. |
| [`estandar/acr/`](estandar/acr/README.md) | Internet-Draft "Post-Quantum Verifiable Receipts for Agentic Commerce", with test vectors and verifiers (JS and Python). |
| [`estandar/delivery-receipt/`](estandar/delivery-receipt/README.md) | Conformance kit for verifiers of x402 delivery receipts, in any language: 25 published runs and 60 for version 2 (24 by Frijolito), which is a proposal. |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to contribute, how credit works, DCO sign-off, what we don't accept. |
| [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) | Code of conduct (Contributor Covenant 2.1). |
| [`CONTRIBUTORS.md`](CONTRIBUTORS.md) | Who contributed, with evidence. |
| [`SECURITY.md`](SECURITY.md) | Responsible disclosure. |

## Honest status, today

- We sign evidence with **ML-DSA-65** (FIPS 204, NIST level 3). Production receipts also carry **SLH-DSA-SHA2-128f** (FIPS 205) and **Ed25519**: three independent signatures.
- **ML-DSA-87** and **CycloneDX 1.7** output are **under red-team testing**. Neither is ready.
- Our crypto library (`@noble/post-quantum`) is **not a CMVP-validated module**, so we do not claim CNSA 2.0 compliance.
- Our signing keys are **not yet anchored** in a public log.
- The team is **one founder**. No customers, published case studies or certifications yet.

## Where it's going

A **public post-quantum transparency registry** (SCITT-style, RFC 9943, with COSE receipts, RFC 9942, and COSE ML-DSA, RFC 9964) for:

- **A. Crypto posture verifiable over time:** a dated, signed CBOM that proves you were protected on a given date.
- **B. Post-quantum identity and delegation for AI agents:** agent payment and decision signatures that must hold for decades.
- **C. Evidence that survives decades:** re-sealing long-lived records with dual post-quantum signatures.

Today this is **design**. It will be built in the open, here.

## Join

Community (free) · Reviewer (public credit for a round you reviewed) · Pioneer (small cohort: full diagnosis with signed evidence and 6 weeks of support, at no cost, in exchange for an anonymized case) · Ally (integrators, revenue share per project) · Founding partner (technical council seat; annual contribution agreed with each partner, invoiced).

Contact: **helloinvestor@fractalai.net.co**, subject "PQC Lab", or open an issue.

---

Text under [CC BY 4.0](LICENSE). John Romo, CEO, FractalAI and KPITAPP.
