# Recibos post-cuánticos verificables para el comercio entre agentes (ACR)
# Post-Quantum Verifiable Receipts for Agentic Commerce (ACR)

Internet-Draft: **draft-romo-scitt-agentic-commerce-receipts-00**. Es un perfil SCITT (COSE) / A SCITT (COSE) profile.

## Español

**Qué es.** Los agentes de IA ya compran, venden y pagan en nombre de personas y empresas. Los protocolos de comercio agéntico (AP2, x402, Visa Intelligent Commerce, Mastercard Agent Pay, ACP) **autorizan** esas acciones, pero no dejan un **recibo** verificable de lo que el agente hizo realmente. Ese recibo tendría que poder comprobarse años después, sin conexión y frente a computadores cuánticos. Este borrador define ese recibo y **se compone con** esos protocolos; no los reemplaza.

- Cada recibo lleva firmas sobre los mismos bytes con fundamentos matemáticos independientes: ML-DSA-65 (FIPS 204, retículos), SLH-DSA (FIPS 205, hash) y, opcionalmente, Ed25519 (clásica).
- Se puede registrar en un servicio de transparencia SCITT.

**Archivos**

| Archivo | Qué es |
|---|---|
| `draft-romo-scitt-agentic-commerce-receipts-00.md` | Fuente (kramdown-rfc) |
| `.xml` / `.txt` / `.html` | Versiones compiladas (xml2rfc v3; idnits: 0 errores) |
| `vectors/vectors.json` | 12 vectores de prueba: 3 válidos y 9 inválidos, cada uno con su motivo |
| `vectors/acr.mjs`, `vectors/gen.mjs` | Implementación de referencia en JavaScript (@noble) y el generador |
| `vectors/verify_acr.py` | Verificador independiente en Python |

**Reprodúcelo**

```
cd vectors
npm i && node gen.mjs                     # regenera los vectores; deben salir idénticos byte a byte
pip install -r requirements.txt
python verify_acr.py vectors.json         # → 12/12 vectors match the expected verdict
```

Las llaves de los vectores son **solo de prueba**: sus semillas se derivan de etiquetas públicas (`ACR-TEST-VECTOR-SEED/...`). No las uses para nada más.

**Estado.** Es un borrador individual, sin adopción por ningún grupo de trabajo del IETF. Los comentarios son bienvenidos en un issue de este repo o en la lista scitt@ietf.org.

Un recibo de producción real con firma triple (del sistema de FractalAI, anterior a este formato) está en [`experimentos/E4-recibo-real`](../../experimentos/E4-recibo-real/).

## English

**What it is.** AI agents already buy, sell and pay on behalf of people and organizations. Agentic commerce protocols (AP2, x402, Visa Intelligent Commerce, Mastercard Agent Pay, ACP) **authorize** those actions, but they do not leave a verifiable **receipt** of what the agent actually did. That receipt should be checkable years later, offline, and against quantum computers. This draft defines that receipt and **composes with** those protocols; it does not replace them.

- Each receipt carries signatures over the same bytes on independent mathematical foundations: ML-DSA-65 (FIPS 204, lattice), SLH-DSA (FIPS 205, hash-based) and, optionally, Ed25519 (classical).
- It can be registered with a SCITT Transparency Service.

**Files**

| File | What it is |
|---|---|
| `draft-romo-scitt-agentic-commerce-receipts-00.md` | Source (kramdown-rfc) |
| `.xml` / `.txt` / `.html` | Built versions (xml2rfc v3; idnits: 0 errors) |
| `vectors/vectors.json` | 12 test vectors: 3 valid and 9 invalid, each with its reason |
| `vectors/acr.mjs`, `vectors/gen.mjs` | JavaScript reference implementation (@noble) and the generator |
| `vectors/verify_acr.py` | Independent Python verifier |

**Reproduce it**

```
cd vectors
npm i && node gen.mjs                     # regenerates the vectors; they must come out byte-identical
pip install -r requirements.txt
python verify_acr.py vectors.json         # → 12/12 vectors match the expected verdict
```

The keys in the vectors are **test keys only**: their seeds are derived from public labels (`ACR-TEST-VECTOR-SEED/...`). Do not use them for anything else.

**Status.** This is an individual draft, not adopted by any IETF working group. Comments are welcome as an issue in this repo or on the scitt@ietf.org list.

A real production triple-signed receipt (from FractalAI's system, which predates this format) is in [`experimentos/E4-recibo-real`](../../experimentos/E4-recibo-real/).
