# Global Post-Quantum Readiness Index — Method (draft v0.1)

*Status: draft, open for review. No results are published yet. Español abajo.*

## English

### The one question

> **Does this project's own source code, on its default branch at a pinned commit, contain
> NIST-standardized post-quantum algorithms in production code paths?**

It does not answer whether a project is "secure", CNSA 2.0 compliant, FIPS-validated, or what it negotiates
on the network at run time. Tiers are called "readiness in own code", never "quantum safety".

### Tiers, not counts

Raw occurrence counts are never published as a score: they measure repository size (test vectors, data
tables), not readiness. A tier is decided by hand, from evidence at a pinned SHA.

| Tier | Name | Decision rule (all conditions) |
|---|---|---|
| **T3** | PQ in production | (a) ML-KEM (FIPS 203), ML-DSA (FIPS 204), SLH-DSA (FIPS 205), or a hybrid containing one (e.g. X25519MLKEM768), is implemented or invoked in production code; (b) built and shipped in the default/stable configuration (not behind an experimental flag, a disabled build option, a preview module, or only in an example/branch); (c) for applications/protocols: the PQ path is the default **or** a documented, supported, stable option. |
| **T2** | PQ present, not on the main path | PQ in production code but behind an experimental flag or disabled build option, in a module marked unstable, in a draft protocol, or only in a secondary subsystem while the main path is classical. |
| **T1** | No PQ in own code | No PQ in production paths (only tests/docs/vectors/comments) **and** at least one hand-confirmed line of classical asymmetric crypto (RSA, ECDSA, EdDSA, ECDH, X25519, DH) in production code. |
| **N/A** | Not applicable | The project implements or invokes no asymmetric cryptography of its own in production. Neither merit nor demerit. |
| **Unclassified** | — | The evidence does not decide. **Never guess.** Unclassified projects are never named in headlines. |

- **T3 is not "quantum-resistant"**: most T3 projects have PQ key exchange but no PQ signatures. The "what PQ"
  column says exactly what (KEM / signature / both).
- **T3 is not CNSA 2.0**: CNSA 2.0 requires ML-KEM-1024 and ML-DSA-87; the most deployed TLS hybrid uses ML-KEM-768.
- **FN-DSA (Falcon)** is a draft (FIPS 206) and **sntrup761x25519** is not NIST-standardized: noted, but on
  their own they give at most T2.

### What counts as production code

Excluded from tier evidence (still inventoried): tests and test material (`test/ tests/ spec/ fixtures/
testdata/ vectors/ kat/ wycheproof/ fuzz/ bench*/`, `*_test.go`, `*.test.ts`, …); docs and prose (`docs/`,
`*.md`, `*.rst`, `*.txt`); examples (`examples/ samples/ demo/`); CI and dev tooling (`.github/ ci/ scripts/
tools/ contrib/`); vendored code (`vendor/ third_party/ node_modules/`) unless it is built and shipped and
checked by hand; data and manifests (a declared dependency is weak evidence, never enough for T3); comments.

### Procedure per project

1. `git clone --depth 1` of the default branch; record the **full SHA** and commit date.
2. Run [`pqc-readiness-action`](https://github.com/johnInarti/pqc-readiness-action) **v1.6.0**:
   `node scan.mjs --path=<clone> --output=cbom.json --report=report.md` (set `PQC_TIMEOUT_MS=420000` for large repos).
   The scanner only **proposes candidates**; it has known false positives (see the open `scanner` issues).
3. Search for PQ names and hybrids (`ML-KEM`, `MLKEM`, `ML-DSA`, `SLH-DSA`, `X25519MLKEM768`, `mlkem768x25519`,
   `X-Wing`, …) because the v1.6.0 CBOM does not record locations for resistant algorithms.
4. **Read the candidate lines by hand** and apply the tier table. For T3/T2, read the code that registers or
   negotiates the algorithm to decide default vs. experimental.
5. **Verify every citation**: fetch `https://raw.githubusercontent.com/<repo>/<sha>/<path>` and compare the cited
   line. A citation that does not match is withdrawn.
6. File an "Index evaluation" issue: SHA, tier, rule applied, 1–3 permalinks, and what could NOT be verified.
7. A **second evaluator** who did not see the first one's answer re-evaluates the same SHA. Disagreements are
   resolved in the open, in the issue. Only tiers agreed by two evaluators are published.

### Confidence

**High**: direct, unambiguous evidence. **Medium**: the tier is clear but a maintainer could reasonably argue a
nuance. If confidence would be low, the project is **unclassified**.

### What it does NOT measure

What is negotiated on the wire (a Go ≥ 1.24 program gets X25519MLKEM768 in TLS by default without one line of its
own; same for recent OpenSSL, rustls or the JDK depending on version and config); deployment config, HSMs, KMS;
correctness or side-channel resistance of PQ implementations; compliance; private projects, forks, non-default
branches. "Not found" in a static scan does not prove absence.

### Fairness to maintainers

- Describe code, not people. No ranking language ("laggard", "fails").
- Before publication, maintainers of every named project get the evidence and a reasonable window to correct
  facts, through the channel their own repository asks for. We do not open issues on their repositories about
  the index.
- Corrections are applied and logged publicly.

---

## Español

### La pregunta

> **¿El código fuente propio de este proyecto, en su rama por defecto y en un commit fijo, contiene
> algoritmos post-cuánticos estandarizados por NIST en rutas de código de producción?**

No dice si el proyecto es «seguro», si cumple CNSA 2.0, si está validado FIPS ni qué negocia en la red. Los
niveles se llaman «preparación en código propio», nunca «seguridad cuántica».

### Niveles, no conteos

Los conteos brutos nunca se publican como puntuación: miden el tamaño del repositorio, no su preparación. El
nivel se decide a mano, con evidencia en un SHA fijo. **T3** PQ en producción (ML-KEM, ML-DSA, SLH-DSA o un
híbrido que los contenga, en la configuración por defecto o estable); **T2** PQ presente pero no en la ruta
principal (bandera experimental, opción desactivada, módulo inestable, borrador o subsistema secundario);
**T1** sin PQ en código propio y con al menos una línea clásica confirmada a mano; **N/A** sin criptografía
asimétrica propia; **sin clasificar** cuando la evidencia no decide. **Nunca se adivina.** T3 no significa
«resistente a la computación cuántica» ni CNSA 2.0. FN-DSA (borrador) y sntrup761x25519 (no NIST) dan como
mucho T2.

### Procedimiento

Clon superficial con SHA completo; escáner v1.6.0 como generador de **candidatos** (tiene falsos positivos
conocidos); búsqueda de nombres PQ e híbridos; **lectura manual**; verificación de cada cita contra
`raw.githubusercontent.com` en ese SHA; *issue* «Evaluación para el índice»; y un **segundo evaluador** que no
vio la primera respuesta. Solo se publica lo que dos evaluadores acuerdan.

### Qué no mide y trato justo

No mide lo que se negocia en la red, la configuración de despliegue, HSM o KMS, la calidad de las
implementaciones ni el cumplimiento. Describimos código, no personas; los mantenedores de cada proyecto nombrado
reciben la evidencia antes de publicar, por el canal que su propio repositorio pide, y las correcciones se
registran en público. No abrimos *issues* en sus repositorios sobre el índice.
