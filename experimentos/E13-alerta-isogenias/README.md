# E13 — Alerta de algoritmo bajo revisión: SQIsign, PRISM, MIKE y SCALLOP / Under-review algorithm alert: SQIsign, PRISM, MIKE and SCALLOP

**Veredicto / Verdict: CUMPLE 7/7 · MET 7/7** (22-dic-2026 / 22 Dec 2026). Publicado en el escáner como / Shipped in the scanner as [**pqc-readiness-action v1.8.0**](https://github.com/johnInarti/pqc-readiness-action/releases/tag/v1.8.0) (commit [`8bafa22`](https://github.com/johnInarti/pqc-readiness-action/commit/8bafa22fbde552b361642dd9ec440be3cb57c8e3)).

## Qué se midió

El 21-dic-2026 a las 22:00Z se discutió en [pqc-forum](https://groups.google.com/a/list.nist.gov/g/pqc-forum/c/CZmm6jeGy64) el artículo [hexagonmath 2612.05516v1](https://hexagonmath.org/pdf/2612.05516v1). Afirma un algoritmo cuántico subexponencial para el problema del anillo de endomorfismos supersingular que, **si se cumple GRH** (Rankin–Selberg), dejaría los parámetros de 3.ª ronda de SQIsign por debajo de su categoría NIST (unas 2^73 puertas sobre 2^42 cúbits lógicos para la categoría 1: no es práctico). Nombra PRISM y tensor-MIKE entre los afectados y afirma una inversión clásica polinómica de la acción de grupo de SCALLOP (Teorema F; no CSIDH). La página del artículo dice que está generado mayoritariamente por IA y que **ningún humano lo ha revisado**. NIST no se ha pronunciado.

La pregunta de E13: ¿puede un escáner de inventario criptográfico avisar de eso en horas, sin falsos positivos sobre palabras comunes («Mike», «prism», «scallop») y sin mover ningún recuento, insignia, línea base ni puerta? Las cuatro familias pasan al tercer estado del escáner, `en-revision` («under review»), el mismo de FN-DSA / Falcon: un aviso SARIF de nivel `note` que no cuenta como hallazgo. Ningún esquema se llama «roto».

## Pre-registro

- [PRERREGISTRO.md](PRERREGISTRO.md), sha256 **`5e73aae34049a11dff6b6635c60678674fc396d188f4e1607e49fb8a1f8ef819`**, fijado a las 2026-12-22T05:10:46Z, antes de tocar el detector ([PRERREGISTRO.sha256](PRERREGISTRO.sha256)).
- Corpus sintéticos publicados: [corpus/positivo.tsv](corpus/positivo.tsv) (24 líneas) y [corpus/negativo-sintetico.tsv](corpus/negativo-sintetico.tsv) (24 líneas); sus hashes están en el pre-registro.
- **No se publican** los dos índices de líneas reales (`corpus-negativo-lineas.txt`, 54 líneas, y `corpus-negativo-arbol.txt`, 95 líneas): salen de un repositorio privado de FractalAI (`fractal-ai@904d30c24`). Sus hashes sí están en `PRERREGISTRO.sha256`, así que `shasum -c` dirá que faltan.

## Resultados frente a los criterios (en el commit publicado `8bafa22`)

| # | Criterio | Umbral | Resultado | ¿Cumple? |
|---|---|---|---|---|
| C1 | Falsos positivos de mike/prism/scallop sin contexto (24 sintéticos + 54 + 95 líneas reales + escaneo completo del árbol) | 0 | **0**. Las únicas detecciones en el corpus real son de SQIsign y nombran el esquema: verdaderos positivos según la regla fijada | Sí |
| C2 | Aciertos en el positivo sintético | ≥23/24 | **24/24** | Sí |
| C3 | Suite completa del escáner, 0 fallos | 0 fallos | **200/200** en Node 20.20.2, 22.23.1, 24.18.0 y 26.5.0; salida idéntica (sha256 `97fb1e02…e99a`, en [VERIFICACION.md](https://github.com/johnInarti/pqc-readiness-action/blob/v1.8.0/VERIFICACION.md)) | Sí |
| C4 | Hallazgos, insignia y línea base sin cambios en `fractal-ai@904d30c24` | idénticos | findings 856 → 856; insignia idéntica byte a byte; línea base, informe y SARIF idénticos salvo la cadena de versión; el CBOM solo añade `crypto/under-review/sqisign` con 0 ocurrencias en código | Sí |
| C5 | Sabotaje: detector anulado y detector sobreancho deben hacer fallar la suite | ambos detectados | (a) anulado: 3 FAIL, salida 1; (b) sobreancho: 2 FAIL, salida 1 (medido en el commit original del experimento) | Sí |
| C6 | Recibo ML-DSA-65: verifica sin red; todo cambio de 1 bit se rechaza | 100 % | Recibo final, barrido exhaustivo: canónico 17 592/17 592, firma 26 472/26 472 y contexto 312/312 cambios de 1 bit rechazados (la clave pública, 15 616/15 616, se barrió en el recibo original) | Sí |
| C7 | Del anuncio al aviso funcionando en local | ≤48 h | **7 h 22 min** (commit con la suite en verde a las 05:22:08Z del 22-dic) | Sí |

Desviaciones declaradas: el pre-registro fijaba como base la v1.6.0 + perfil NCA (151 comprobaciones). Como la v1.7.0 se publicó antes, el cambio se rebasó sobre ella (192 → 200 comprobaciones). El pre-registro cita `prism-id` como sufijo de PRISM; la segunda ronda de ataque lo quitó porque `prism_id` es un nombre de columna corriente. C2 siguió en 24/24.

## Pruebas de ataque

**Ronda 1: NO-GO.** Un red team independiente encontró:
- **Sustitución de clave (ALTA):** el verificador del recibo aceptaba cualquier clave. Cualquiera podía fabricar un recibo «válido» con su propia clave, una fecha retrasada y 0 hallazgos. Arreglo: el verificador exige la huella de la clave del emisor (`--clave-esperada`, los 64 hex completos) y no corre sin ella.
- **ReDoS (MEDIA):** las reglas de PRISM, MIKE y SCALLOP releían la línea por cada candidato. Un archivo de 2 MB pasaba de 0 s a unos 157 s. Arreglo: la palabra de contexto se evalúa una vez por línea, en tiempo lineal.
- **Hora autodeclarada (MEDIA):** `signed_at_utc` lo escribe el propio firmante. No se puede arreglar sin un sello de tiempo de terceros, así que ahora se dice dentro de lo firmado, en el verificador y aquí.
- También, de severidad baja: claves JSON duplicadas (ahora se rechazan), contexto FIPS 204 vacío (ahora es el tipo del recibo), `libsqisign` sin detectar (ahora se detecta) y falsos positivos por contexto en la línea.

**Ronda 2: GO**, con 0 hallazgos críticos, altos o medios y 4 bajos, todos corregidos antes de publicar:
1. falsos positivos residuales (`SQI-signal`, `prism_id`, `scallops`);
2. el verificador no avisaba si la clave «esperada» venía de la misma carpeta que el recibo (ahora avisa; también rechaza prefijos y huellas repetidas);
3. faltaba `package.json` con lockfile (`npm ci --ignore-scripts` reproduce las dependencias byte a byte);
4. comandos viejos en el informe.

**Antes de publicar** se repitieron todos los scripts de ataque de las dos rondas sobre el commit publicado y el recibo final. Todos los recibos forjados se rechazan: clave del atacante, degradación de contexto, claves duplicadas, recuentos falsos, base64 con basura, `__proto__`, prefijo de huella, huella duplicada. Los 13 archivos patológicos tardan ≤0,23 s cada uno; 20 000 archivos tardan 7,3 s, como en la v1.7.0. Los 25 casos de falso positivo/negativo de la ronda 2 dan lo esperado.

Límites que siguen:
- La palabra de contexto se lee en toda la línea. Un `PRISM` o un `MIKE` ajenos, en una línea que diga «isogeny» o «supersingular», se marcan (solo como aviso).
- Un falsificador con su propia clave obtiene VÁLIDO si se le da *su* huella: por eso la huella tiene que venir de otro canal.
- Nombres en camelCase con un prefijo de letra (`createSqisignSigner`) no se detectan.

## Recibo — firmado con una clave de PRUEBA

[recibo/recibo.json](recibo/recibo.json) es una firma ML-DSA-65 (FIPS 204, contexto `fractalai.e13.advisory-state-receipt.v1`) sobre la forma canónica JCS de: commit `8bafa22` y sha256 de `scan.mjs` (`1750acbe…a307`), sha256 de los cuatro avisos, sha256 y recuentos del CBOM de `fractal-ai@904d30c24` (856 hallazgos) y sha256 del pre-registro.

> **Clave de PRUEBA.** Huella sha256 de la clave pública: `73f6a7618f6388fe375058fa974d443731292c4f0c882e6a098a907bf14a7a2f`. Es una clave generada solo para E13. No es de producción ni de tesorería, y no se había publicado antes en ningún canal independiente. Esta huella viaja por el mismo canal que el recibo, así que **el recibo solo prueba coherencia interna**. **No prueba quién lo firmó ni cuándo:** `signed_at_utc` lo declara el firmante y no hay sello de tiempo de terceros.

El CBOM firmado **no se publica**, porque lista rutas de archivo de un repositorio privado. Sin él, un tercero no puede correr `verificar.mjs`, que contrasta el recibo con el CBOM. Sí puede comprobar la firma:

```sh
cd recibo && npm ci --ignore-scripts && npm run verificar-firma   # → FIRMA VÁLIDA + sha256 de la clave
```

Lo firmado es la cadena `canonical` del recibo.

---

## What was measured

On 21 Dec 2026 at 22:00Z, [pqc-forum](https://groups.google.com/a/list.nist.gov/g/pqc-forum/c/CZmm6jeGy64) discussed the paper [hexagonmath 2612.05516v1](https://hexagonmath.org/pdf/2612.05516v1). It claims a subexponential quantum algorithm for the supersingular endomorphism ring problem. **If GRH holds** (Rankin–Selberg), that algorithm would put round-3 SQIsign parameters below their NIST category (about 2^73 gates on 2^42 logical qubits for category 1: not practical). The paper also names PRISM and tensor-MIKE among the affected schemes, and claims a classical polynomial-time inversion of the SCALLOP group action (Theorem F; not CSIDH). The paper page says it is primarily AI-generated and **not checked by any human**. NIST has not ruled.

E13 asks whether a crypto-inventory scanner can flag this within hours, without false positives on ordinary words ("Mike", "prism", "scallop") and without moving any count, badge, baseline or gate. The four families join FN-DSA / Falcon in the scanner's third status, `en-revision` (under review): a SARIF `note` that is not counted as a finding. No scheme is called broken.

## Pre-registration

- [PRERREGISTRO.md](PRERREGISTRO.md) (Spanish), sha256 **`5e73aae34049a11dff6b6635c60678674fc396d188f4e1607e49fb8a1f8ef819`**, fixed at 2026-12-22T05:10:46Z, before the detector was touched ([PRERREGISTRO.sha256](PRERREGISTRO.sha256)).
- The synthetic corpora are published: [corpus/positivo.tsv](corpus/positivo.tsv) (24 lines) and [corpus/negativo-sintetico.tsv](corpus/negativo-sintetico.tsv) (24 lines). Their hashes are in the pre-registration.
- The two real-line indexes (54 and 95 lines) are **not published**, because they come from a private FractalAI repository. Their hashes are in `PRERREGISTRO.sha256`, so `shasum -c` will report them missing.

## Results vs criteria (on the published commit `8bafa22`)

| # | Criterion | Threshold | Result | Met? |
|---|---|---|---|---|
| C1 | False positives on bare mike/prism/scallop (24 synthetic + 54 + 95 real lines + full tree scan) | 0 | **0**. The only real-corpus detections are SQIsign lines that name the scheme: true positives under the pre-fixed rule | Yes |
| C2 | Hits on the synthetic positive corpus | ≥23/24 | **24/24** | Yes |
| C3 | Full scanner suite | 0 failures | **200/200** on Node 20.20.2, 22.23.1, 24.18.0 and 26.5.0; identical output (sha256 `97fb1e02…e99a`, see [VERIFICACION.md](https://github.com/johnInarti/pqc-readiness-action/blob/v1.8.0/VERIFICACION.md)) | Yes |
| C4 | Findings, badge and baseline unchanged on `fractal-ai@904d30c24` | identical | findings 856 → 856; badge byte-identical; baseline, report and SARIF identical apart from the version string; the CBOM only adds `crypto/under-review/sqisign` with 0 code occurrences | Yes |
| C5 | Sabotage: a nulled and an over-broad detector must both fail the suite | both caught | (a) nulled: 3 FAIL, exit 1; (b) over-broad: 2 FAIL, exit 1 (measured on the experiment's original commit) | Yes |
| C6 | ML-DSA-65 receipt verifies offline; every 1-bit change is rejected | 100 % | Final receipt, exhaustive sweep: canonical 17,592/17,592, signature 26,472/26,472 and context 312/312 one-bit changes rejected (the public key, 15,616/15,616, was swept on the original receipt) | Yes |
| C7 | Announcement to working advisory (local) | ≤48 h | **7 h 22 min** (green-suite commit at 05:22:08Z on 22 Dec) | Yes |

Declared deviations:
- The pre-registration fixed v1.6.0 + the NCA profile (151 checks) as the base. v1.7.0 was released first, so the change was rebased onto it (192 → 200 checks).
- The pre-registration lists `prism-id` as a PRISM suffix. The second attack round removed it, because `prism_id` is an ordinary column name. C2 stayed at 24/24.

## Attack testing

**Round 1: NO-GO.** An independent red team found:
- **Key substitution (HIGH).** The receipt verifier accepted any key, so anyone could produce a "valid" receipt with their own key, a back-dated time and 0 findings. Fix: the verifier now requires the issuer key fingerprint (`--clave-esperada`, all 64 hex characters) and refuses to run without it.
- **ReDoS (MEDIUM).** The PRISM, MIKE and SCALLOP rules re-read the line for every candidate token, so a 2 MB file went from 0 s to about 157 s. Fix: the context word is tested once per line, in linear time.
- **Self-declared time (MEDIUM).** The signer writes `signed_at_utc` itself. This cannot be fixed without a third-party timestamp, so it is now stated inside the signed payload, in the verifier and here.
- Also, all low severity: duplicate JSON keys (now rejected), an empty FIPS 204 context (now the receipt type), `libsqisign` missed (now detected), and false positives from line-wide context.

**Round 2: GO.** It found no critical, high or medium issues, and 4 low ones, all fixed before release:
1. residual false positives (`SQI-signal`, `prism_id`, `scallops`);
2. no warning when the "expected" key came from the receipt's own folder (it now warns, and it also rejects fingerprint prefixes and repeated fingerprints);
3. no `package.json` or lockfile (`npm ci --ignore-scripts` now reproduces the dependencies byte for byte);
4. stale commands in the report.

**Before release**, every attack script from both rounds was re-run on the published commit and the final receipt:
- All forged receipts are rejected: attacker key, context downgrade, duplicate keys, false counts, base64 junk, `__proto__`, fingerprint prefix and duplicate fingerprint.
- Each of the 13 pathological files scans in ≤0.23 s. 20,000 files take 7.3 s, as with v1.7.0.
- All 25 false-positive/false-negative cases from round 2 come out as expected.

Remaining limits:
- The context word is read on the whole line, so an unrelated `PRISM` or upper-case `MIKE` on a line that also says "isogeny" or "supersingular" is flagged (as a note only).
- A forger with their own key gets VALID if given *their* fingerprint. That is why the fingerprint must come from another channel.
- camelCase names with a letter prefix (`createSqisignSigner`) are not detected.

## Receipt — signed with a TEST key

[recibo/recibo.json](recibo/recibo.json) is an ML-DSA-65 signature (FIPS 204, context `fractalai.e13.advisory-state-receipt.v1`) over the JCS canonical form of:
- scanner commit `8bafa22` and the sha256 of `scan.mjs` (`1750acbe…a307`);
- the sha256 of the four advisories;
- the sha256 and counts of the `fractal-ai@904d30c24` CBOM (856 findings);
- the sha256 of the pre-registration.

> **TEST key.** Public key sha256 fingerprint: `73f6a7618f6388fe375058fa974d443731292c4f0c882e6a098a907bf14a7a2f`. It was generated for E13 only and is neither a production key nor a treasury key. It was not published on any independent channel beforehand. This fingerprint travels on the same channel as the receipt, so **the receipt proves internal consistency only**. **It does not prove who signed it or when:** the signer states `signed_at_utc` itself, and there is no third-party timestamp.

The signed CBOM is **not published**, because it lists file paths from a private repository. Without it, a third party cannot run `verificar.mjs`, which checks the receipt against the CBOM. They can still check the signature:

```sh
cd recibo && npm ci --ignore-scripts && npm run verificar-firma   # → SIGNATURE VALID + key sha256
```

The signed content is the receipt's `canonical` string.
