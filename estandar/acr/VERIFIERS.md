# ACR verifiers / Verificadores de ACR

## English

Implementations of draft-romo-scitt-agentic-commerce-receipts that we know
of, and what they were checked against. Independent implementations are the
best evidence that the text is precise enough: if you write one, open an
issue with a link and your result on `vectors/vectors.json`, and we will add
a row.

| Verifier | Language | Written from | Result on the -01 vectors |
|---|---|---|---|
| `vectors/verify_acr.mjs` (reference) | JavaScript | the draft, by the author | 289/289 |
| `vectors/verify_acr.py` (reference) | Python | the draft, by the author, separate CBOR decoder and crypto libraries | 289/289 |
| Rust verifier (aws-lc-rs, RustCrypto, wasm32 backends) | Rust | the text, without porting the references | 289/289, no divergence from the references |
| Independent verifiers by other parties | — | the text | see "Implementation Status" in the -01 draft |

Security issues: see [SECURITY.md](../../SECURITY.md) and the advisory
GHSA-q3jx-5c8x-mwvf.

## Español

Implementaciones del borrador draft-romo-scitt-agentic-commerce-receipts que
conocemos y contra qué se comprobaron. Las implementaciones independientes
son la mejor prueba de que el texto es preciso: si escribes una, abre un
issue con el enlace y tu resultado sobre `vectors/vectors.json` y añadimos
una fila.

| Verificador | Lenguaje | Escrito a partir de | Resultado con los vectores de la -01 |
|---|---|---|---|
| `vectors/verify_acr.mjs` (referencia) | JavaScript | el borrador, por el autor | 289/289 |
| `vectors/verify_acr.py` (referencia) | Python | el borrador, por el autor, con decodificador CBOR y bibliotecas criptográficas distintas | 289/289 |
| Verificador en Rust (aws-lc-rs, RustCrypto, wasm32) | Rust | el texto, sin portar las referencias | 289/289, sin divergencias con las referencias |
| Verificadores independientes de terceros | — | el texto | ver «Implementation Status» en el borrador -01 |

Fallos de seguridad: ver [SECURITY.md](../../SECURITY.md) y el aviso
GHSA-q3jx-5c8x-mwvf.
