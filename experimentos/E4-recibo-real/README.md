# E4 — Un recibo real con tres firmas, verificable sin conexión
# E4 — A real triple-signed receipt, verifiable offline

**Estado / Status:** BORRADOR, sin publicar (espera OK de John) / DRAFT, unpublished (awaiting John's OK).

## Español

El 12 de diciembre de 2026 pagamos **0,02 USDC** en Base a nuestro propio endpoint `/api/x402/sign`.
**Lo pagó nuestra propia billetera de pruebas** (`0x9ddd…9B06`) a nuestra tesorería (`0xC137…ef4f`): no es un cliente, es una prueba de extremo a extremo con dinero real.

- Transacción: `0xc230f67da2a984e388aff2f36c56e2e8b69db892bd30f8911679ff188a70a757` (Base, bloque 69 346 663, estado 1).
- El servidor devolvió un recibo con **tres firmas sobre los mismos bytes**, cada una con una base matemática distinta:
  - ML-DSA-65 (FIPS 204), basada en retículos.
  - SLH-DSA-SHA2-128f (FIPS 205), basada en funciones hash.
  - Ed25519 (RFC 8032), de curva elíptica y clásica.
- El recibo está ligado al pago: `sha256(JCS(settlement))` → `payment_sha256` → `output_hash`, y `output_hash` está firmado.

### Verifícalo tú mismo

```
npm i @noble/post-quantum@0.6.1 @noble/curves@2.2.0
node verificar.mjs first-settlement.json receipt-key.json
```

`verificar.mjs` no importa ningún código de FractalAI; solo usa @noble. Resultado: **11/11 OK, VÁLIDO**. Además, comprueba que al alterar un solo campo del canónico el recibo se rechaza.

### Lo que NO afirmamos

- Las llaves SLH-DSA y Ed25519 **todavía no están** en el directorio de llaves firmado por épocas (`/.well-known/fractalai-key-directory`, época 5). Solo la ML-DSA-65 (kid `86c139c960bb274c`, activa) está ahí. Fija las otras dos por un canal aparte.
- Las implementaciones son de código abierto (@noble), no módulos validados FIPS 140-3 (CMVP).
- Una firma prueba quién firmó estos bytes. No prueba que el contenido sea verdadero.
- Es un pago nuestro a nosotros mismos y no cuenta como ingreso ni como tracción.

### Archivos

| Archivo | Qué es |
|---|---|
| `first-settlement.json` | La respuesta HTTP 200 completa del servidor |
| `receipt-key.json` | `/api/x402/receipt-key` descargado el 12-dic-2026 |
| `key-directory.json` | El directorio de llaves firmado por épocas (época 5) |
| `verificar.mjs` | Verificador independiente sin conexión |

## English

On 12 December 2026 we paid **0.02 USDC** on Base to our own `/api/x402/sign` endpoint.
**It was paid by our own test wallet** (`0x9ddd…9B06`) to our treasury (`0xC137…ef4f`): this is not a customer, it is an end-to-end test with real money.

- Transaction: `0xc230f67da2a984e388aff2f36c56e2e8b69db892bd30f8911679ff188a70a757` (Base, block 69,346,663, status 1).
- The server returned a receipt with **three signatures over the same bytes**, each on a different mathematical foundation:
  - ML-DSA-65 (FIPS 204), lattice-based.
  - SLH-DSA-SHA2-128f (FIPS 205), hash-based.
  - Ed25519 (RFC 8032), classical elliptic curve.
- The receipt is bound to the payment: `sha256(JCS(settlement))` → `payment_sha256` → `output_hash`, and `output_hash` is signed.

### Verify it yourself

```
npm i @noble/post-quantum@0.6.1 @noble/curves@2.2.0
node verificar.mjs first-settlement.json receipt-key.json
```

`verificar.mjs` imports no FractalAI code; it uses @noble only. Result: **11/11 OK, VALID**. It also checks that changing a single field of the canonical makes the receipt fail.

### What we do NOT claim

- The SLH-DSA and Ed25519 keys are **not yet** in the epoch-signed key directory (`/.well-known/fractalai-key-directory`, epoch 5). Only the ML-DSA-65 key (kid `86c139c960bb274c`, active) is there. Pin the other two out of band.
- The implementations are open source (@noble), not FIPS 140-3 (CMVP) validated modules.
- A signature proves who signed these bytes. It does not prove the content is true.
- This is a self-payment and counts as neither revenue nor traction.
