# Recibos post-cuánticos verificables para el comercio entre agentes (ACR)
# Post-Quantum Verifiable Receipts for Agentic Commerce (ACR)

Internet-Draft: **draft-romo-scitt-agentic-commerce-receipts-01** (actual / current). La -00 se conserva en esta carpeta / -00 is kept in this folder. Es un perfil SCITT (COSE) / A SCITT (COSE) profile.

Cambios de la -01 / Changes in -01: [`CHANGELOG.md`](CHANGELOG.md). Aviso de seguridad sobre los verificadores de la -00 / Security advisory on the -00 verifiers: [Security advisories](../../security/advisories).

## Español

**Qué es.** Los agentes de IA ya compran, venden y pagan en nombre de personas y empresas. Los protocolos de comercio agéntico (AP2, x402, Visa Intelligent Commerce, Mastercard Agent Pay, ACP) **autorizan** esas acciones, pero no dejan un **recibo** verificable de lo que el agente hizo realmente. Ese recibo tendría que poder comprobarse años después, sin conexión y frente a computadores cuánticos. Este borrador define ese recibo y **se compone con** esos protocolos; no los reemplaza.

- Cada recibo lleva firmas sobre los mismos bytes con fundamentos matemáticos independientes: ML-DSA-65 (FIPS 204, retículos), SLH-DSA (FIPS 205, hash) y, opcionalmente, Ed25519 (clásica). Toda suite aceptable lleva un algoritmo post-cuántico en su primer sobre.
- El resultado de la verificación tiene seis partes: veredicto, clase (valid / invalid / indeterminate), orden, protección, artefactos y autoridad.
- Se puede registrar en un servicio de transparencia SCITT.

**Archivos**

| Archivo | Qué es |
|---|---|
| `draft-romo-scitt-agentic-commerce-receipts-01.md` | Fuente de la -01 (kramdown-rfc) |
| `draft-romo-scitt-agentic-commerce-receipts-01.xml` / `.txt` / `.html` | Versiones compiladas (xml2rfc v3; idnits: 0 errores) |
| `draft-romo-scitt-agentic-commerce-receipts-00.*` | La -00, sin cambios |
| `vectors/vectors.json` | 289 vectores de prueba de la -01, cada uno con su resultado esperado de seis partes |
| `vectors/acr.mjs` | Implementación de referencia en JavaScript (@noble) |
| `vectors/verify_acr.mjs` | Ejecuta `acr.mjs` sobre `vectors.json`, leyendo la política y la presentación del JSON |
| `vectors/verify_acr.py` | Verificador independiente en Python (decodificador CBOR estricto propio, otras bibliotecas criptográficas) |
| `vectors/p1-*.cbor`, `vectors/p1-payload-sha256.txt` | El recibo de ejemplo P1 y sus huellas |
| `vectors/inputs-aer1/` | Cuatro archivos del corpus de conformidad AER-1 v1.6.2 (licencia MIT, byte a byte) que usan los vectores A |

**Reprodúcelo**

```
cd vectors
npm i && node verify_acr.mjs vectors.json      # → 289/289 vectors match ...
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python verify_acr.py vectors.json    # → 289/289 vectors match ...
```

El verificador en Python necesita Python 3.10 o posterior enlazado con OpenSSL (usa SHA-512/256). sha256 de `vectors.json`: `a7c18a42f88becfc42f14bd2f0cbbaf8f317fdcb572923b2b3e0e3acb981c25c`.

Las llaves de los vectores son **solo de prueba**: sus semillas se derivan de etiquetas públicas (`ACR-TEST-VECTOR-SEED/...`). No las uses para nada más.

**Estado.** Es un borrador individual, sin adopción por ningún grupo de trabajo del IETF. Los comentarios son bienvenidos en un issue de este repo o en la lista scitt@ietf.org. Si mantienes un verificador, córrelo contra `vectors.json` y cuéntanos dónde coincide y dónde no.

Un recibo de producción real con firma triple (del sistema de FractalAI, anterior a este formato) está en [`experimentos/E4-recibo-real`](../../experimentos/E4-recibo-real/).

## English

**What it is.** AI agents already buy, sell and pay on behalf of people and organizations. Agentic commerce protocols (AP2, x402, Visa Intelligent Commerce, Mastercard Agent Pay, ACP) **authorize** those actions, but they do not leave a verifiable **receipt** of what the agent actually did. That receipt should be checkable years later, offline, and against quantum computers. This draft defines that receipt and **composes with** those protocols; it does not replace them.

- Each receipt carries signatures over the same bytes on independent mathematical foundations: ML-DSA-65 (FIPS 204, lattice), SLH-DSA (FIPS 205, hash-based) and, optionally, Ed25519 (classical). Every acceptable suite has a post-quantum algorithm in its first envelope.
- The verification result has six parts: verdict, class (valid / invalid / indeterminate), ordering, protection, artifacts and authority.
- It can be registered with a SCITT Transparency Service.

**Files**

| File | What it is |
|---|---|
| `draft-romo-scitt-agentic-commerce-receipts-01.md` | -01 source (kramdown-rfc) |
| `draft-romo-scitt-agentic-commerce-receipts-01.xml` / `.txt` / `.html` | Built versions (xml2rfc v3; idnits: 0 errors) |
| `draft-romo-scitt-agentic-commerce-receipts-00.*` | -00, unchanged |
| `vectors/vectors.json` | 289 -01 test vectors, each with its expected six-part result |
| `vectors/acr.mjs` | JavaScript reference implementation (@noble) |
| `vectors/verify_acr.mjs` | Runs `acr.mjs` over `vectors.json`, reading the policy and presentation from the JSON |
| `vectors/verify_acr.py` | Independent Python verifier (its own strict CBOR decoder, different cryptographic libraries) |
| `vectors/p1-*.cbor`, `vectors/p1-payload-sha256.txt` | The example receipt P1 and its digests |
| `vectors/inputs-aer1/` | Four files of the AER-1 conformance corpus v1.6.2 (MIT licence, byte for byte) used by the A vectors |

**Reproduce it**

```
cd vectors
npm i && node verify_acr.mjs vectors.json      # → 289/289 vectors match ...
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python verify_acr.py vectors.json    # → 289/289 vectors match ...
```

The Python verifier needs Python 3.10 or later linked against OpenSSL (it uses SHA-512/256). sha256 of `vectors.json`: `a7c18a42f88becfc42f14bd2f0cbbaf8f317fdcb572923b2b3e0e3acb981c25c`.

The keys in the vectors are **test keys only**: their seeds are derived from public labels (`ACR-TEST-VECTOR-SEED/...`). Do not use them for anything else.

**Status.** This is an individual draft, not adopted by any IETF working group. Comments are welcome as an issue in this repo or on the scitt@ietf.org list. If you maintain a verifier, run it against `vectors.json` and tell us where it agrees and where it does not.

A real production triple-signed receipt (from FractalAI's system, which predates this format) is in [`experimentos/E4-recibo-real`](../../experimentos/E4-recibo-real/).
