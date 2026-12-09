# FractalAI PQC Lab

**Post-quantum proof of digital trust.** An open lab where organizations in Latin America and the United States can start their post-quantum migration with evidence, not promises.

[Español](README.md)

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
| [`CONTRIBUIR.md`](CONTRIBUIR.md) | How to review or attack an experiment. |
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
