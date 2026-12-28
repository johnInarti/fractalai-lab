# [index] FiloSottile/age: T3 PQ in production

Issue template: "Index evaluation / Evaluación para el índice", filed as a working-tree draft for issue #4.

## owner/repo

FiloSottile/age

## Full 40-char commit SHA and commit date

`27282b6f4feedd127d810e21e119d1ca61fcbadb` (2026-12-01, committer date `2026-12-01T14:59:55+01:00`, default branch `main`).

## Proposed tier

T3 PQ in production / PQ en producción

What PQ: KEM only (ML-KEM-768 inside the `MLKEM768X25519` and `MLKEM768P256` HPKE hybrids). No post-quantum signature path was found in production code.

## Confidence

high / alta

## Evidence: 3 permalinks at that SHA, with the quoted line

1. https://github.com/FiloSottile/age/blob/27282b6f4feedd127d810e21e119d1ca61fcbadb/pq.go#L115
   Quoted line: `	k, err := hpke.MLKEM768X25519().GenerateKey()`
2. https://github.com/FiloSottile/age/blob/27282b6f4feedd127d810e21e119d1ca61fcbadb/cmd/age-keygen/keygen.go#L70
   Quoted line: `	flag.BoolVar(&pqFlag, "pq", true, "generate a post-quantum key pair")`
3. https://github.com/FiloSottile/age/blob/27282b6f4feedd127d810e21e119d1ca61fcbadb/tag/tag.go#L108
   Quoted line: `	k, err := hpke.MLKEM768P256().NewPublicKey(publicKey)`

Each line was checked against `https://raw.githubusercontent.com/FiloSottile/age/27282b6f4feedd127d810e21e119d1ca61fcbadb/<path>` on 2026-12-28 and matched verbatim.

Supporting lines in the same files (not additional permalinks): `pq.go:82` sets stanza `Type: "mlkem768x25519"`; `pq.go:36` and `pq.go:106` parse the hybrid HPKE public and private keys; `cmd/age-keygen/keygen.go:138` calls `age.GenerateHybridIdentity()` in the default `pq` branch; `parse.go:61` and `parse.go:133` route `AGE-SECRET-KEY-PQ-1` identities and `age1pq1` recipients to the hybrid types.

## Is the PQ path default, stable, experimental or test-only? How do you know?

Default and stable, so T3 condition (b) and condition (c) apply.

- `cmd/age-keygen/keygen.go:70` registers `-pq` with default value `true`, and the usage text at lines 25-31 describes `-pq=false` as opting out to classic X25519. The default branch at line 138 calls `age.GenerateHybridIdentity()`, which invokes `hpke.MLKEM768X25519().GenerateKey()` (evidence 1).
- `pq.go` and `tag/tag.go` are ordinary production files in the root `age` package and the `tag` package, with no build tags or feature flags. `tag/tag.go:108` provides a second hybrid KEM (`MLKEM768P256`) for tagged recipients.
- No experimental flag gates the hybrid path. The optional `extra/age-plugin-pq` and `extra/age-plugin-tagpq` binaries are documented in `README.md:233` as an alternative for older versions and other implementations, not as the main path for native PQ keys.
- `README.md:233` states "Support for post-quantum keys is built into age v1.3.0 and later", and `README.md:241` states age v1.4.0 warns about legacy non-PQ keys with a stated intent to block encrypting to them in future versions.
- NIST-standardized component: ML-KEM (FIPS 203) via `filippo.io/hpke` v0.4.0 (`go.mod:10`) and Go standard library `crypto/mlkem` (`tag/tag.go:18`), combined with X25519 or P-256. Tag and signature paths (`agessh`, classic `tag` P-256) remain classical; this evaluation makes no claim about signatures or about what the program negotiates on the wire outside age's own format.

## What you could NOT verify

- No Go toolchain is installed in the evaluation environment, so the code was not compiled or tested and no `age-keygen` binary was run; the default-path conclusion comes from reading the source at the pinned SHA.
- The implementations inside the `filippo.io/hpke` v0.4.0 and `golang.org/x/crypto` dependencies and in the Go `crypto/mlkem` standard library package were not audited. This evaluation describes age's own call sites, not correctness or side-channel properties of the underlying KEM.
- Released binaries, version tags, runtime behavior, deployment configuration and hardware-key plugin behavior (`extra/age-plugin-tagpq`) were not checked; only the default branch at the pinned SHA.
- A second evaluator who did not see this answer has not yet re-evaluated the same SHA, so per `indice/METODO.md` step 7 this tier is a proposal until independently confirmed.
- Static reading does not prove absence of other PQ code, nor does it establish compliance, certification or quantum safety.

## Scanner command and summary (optional)

`git clone --depth 1 https://github.com/FiloSottile/age.git` (HEAD `27282b6f4feedd127d810e21e119d1ca61fcbadb`), then from `pqc-readiness-action` v1.6.0 (`44473d036cdebf57df252e3d8eb0b74eaf7b0fd7`):

```sh
PQC_TIMEOUT_MS=420000 node scan.mjs --path=/tmp/opencode/eval/FiloSottile_age --output=age-cbom.json --report=age-report.md
```

Summary: 80 files read; scanner listed "Already quantum-resistant: ML-KEM (FIPS 203) - 59 occurrence(s)" as a candidate inventory, alongside classical material (X25519, RSA, ECDH, EdDSA, ECDSA). The scanner proposes candidates only; the tier above rests on the three hand-read and URL-verified lines.

## Public credit?

No, anonymous / No, anónimo

## Notes on scope and disclosure

- Neutral language about the project: this describes code at one commit, not the maintainers or the project's overall security posture.
- No issue was opened on `FiloSottile/age`.
- AI disclosure (per `CONTRIBUTING.md`): an AI tool assisted in preparing this draft. Every quoted line, file path, line number and URL was checked by hand against `raw.githubusercontent.com` at the pinned SHA before submission.
