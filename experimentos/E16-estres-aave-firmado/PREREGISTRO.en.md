> **Non-binding translation.** The binding text is [`PREREGISTRO.md`](PREREGISTRO.md), sealed: its sha256
> `0278e158ac6f3ebf1511a98fa90d4780bca94137c981131a9f9805c585388926` was published with OpenTimestamps seals before the
> start (commit `f4e86f2`). If this translation and the Spanish text differ, the Spanish text prevails.

# PRE-REGISTRATION — E16 "daily signed Aave V3 stress test": 14 consecutive days, checkable from the outside

Written on 2026-12-26, before the 2026-12-27 report (the service publishes every day around 00:15 UTC). No result of
the period exists at the time of writing. The sha256 of this file is published next to it; changing it afterwards = a new
version of the experiment.

## Hypotheses

H1. For 14 consecutive days, from **2026-12-27 to 2027-01-09** (UTC), the service publishes a new report every day whose
summary verifies against the production key pinned in the verifier (ML-DSA-65, public key sha256
`fb353a83bdfb97376606ef19086f1018e1a874eb1dd2c7686154ec8a4a91139b`).

H2. The chain is neither broken nor rewritten: each report signs its `seq` and the previous report's `receipt_id`, and no
already published anchor line changes.

## Criteria

| # | Pass | NO-GO (any one is enough) |
|---|---|---|
| C1 Publication | 14/14 days with an anchor line and a VERIFIED summary (`reproducir.mjs` green) | a served summary that does not verify against the pinned key |
| C2 Continuity | seq 4…17, each `prev` = the previous day's `receipt_id`, consecutive days | an already published anchor line changes, or a `prev` that does not chain |
| C3 Witness | the lines copied into this repository's `anclas/anclas.txt` are still identical on the server at the end of the period | any difference |
| C4 Full report | the full reports of 3 days (the 1st, 7th and 14th of the period) verify end to end and their `receipt_id` = their anchor line | one that does not verify |

A day without a report (gap) is a **FAIL** of C1, not a NO-GO, as long as the service marks it as late (`stale`) and the
chain stays free of rewrites. It is published as is, with its cause if known.

## How it is measured

`node reproducir.mjs --completo`, from a machine outside the server, at least once at the end of the period, plus copying
the new lines into the public repository's `anclas/anclas.txt` (with commit date) as they appear. Informative (no
threshold): publication time of each report and number of positions and chains read.

## What is not claimed

- That the scenarios predict what will happen, or that they are advice of any kind. It is a reproducible computation on a
  chain snapshot, with published assumptions.
- That a git copy is absolute proof: the repository owner could rewrite its history. It is one more witness, outside the
  server.
- CMVP validation of the implementations (@noble, open source).
