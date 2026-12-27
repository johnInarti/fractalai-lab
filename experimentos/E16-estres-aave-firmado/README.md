# E16 · Prueba de estrés diaria y firmada de Aave V3, comprobable desde fuera

*English below.*

**Estado:** **En producción** desde el 24-dic-2026: un informe diario hacia las 00:15 UTC, cadena desde seq 1. Según
nuestros registros internos, hubo 8 rondas de ataque antes de producción; sus informes se publicarán más adelante. La
entrada en el laboratorio tuvo además cuatro rondas de ataque independientes: NO-GO en las tres primeras, corregido, y
**GO en la cuarta** (ver «Pruebas de ataque»). «Independiente» significa aquí un agente de IA que no participó en los
arreglos, del mismo operador. No es una auditoría externa. **Hay un hallazgo abierto en el servicio** (ver «Hallazgos
abiertos»). Hay un prerregistro de 14 días seguidos (27-dic-2026 → 9-ene-2027), sellado antes de empezar y **en curso**:
el informe del día 1 ya está anclado; el resultado se publicará al cerrar. Validaciones independientes de terceros:
**0**.

Publicado en esta carpeta el **2026-12-27**. La huella del prerregistro se publicó antes, el 26-dic-2026,
en el commit `f4e86f2`, con sellos de OpenTimestamps (ver «Sello»).

## Qué es

Cada día, el servicio lee las mayores posiciones de Aave V3 (mercado principal) en 6 cadenas: Ethereum, Optimism,
Polygon, Base, Arbitrum y Avalanche. Después calcula qué pasaría en **33 escenarios**. Esa cifra es la que firma el propio
informe (`scenarios=33` en su canónico).

Los escenarios son de dos tipos: de mercado y de oráculo, sobre USDe, weETH, wstETH, rsETH, ETH, BTC, USDC y USDT. El
cálculo modela el **oráculo de Aave**, que es el precio con el que Aave liquida. Un desanclaje de mercado del USDe o de un
LST no llega a ese oráculo, y el informe lo dice. Su gemelo «de oráculo» mide qué pasaría si se moviera el precio del
oráculo.

Cada informe se firma con ML-DSA-65 (FIPS 204), y cada uno firma su `seq` y el `receipt_id` del anterior. Además, cada día
se añade una línea a `anclas.txt` con el formato `fecha seq receipt_id prev_receipt_id`. La clave de producción está
**anclada en el código del verificador**: sha256 de la clave pública
`fb353a83bdfb97376606ef19086f1018e1a874eb1dd2c7686154ec8a4a91139b`, la misma clave `active` (kid `86c139c960bb274c`)
del directorio de claves. Ninguna variable de entorno la cambia. Un informe firmado con otra clave, o con una semilla
pública o de prueba, falla siempre.

**No es** una predicción ni un consejo. Es un cálculo reproducible sobre una foto de la cadena, con supuestos
publicados.

## Qué aporta este repositorio: un testigo fuera de nuestro servidor

`anclas.txt` vive en nuestro servidor, y quien controle el servidor podría reescribirlo.
[`anclas/anclas.txt`](anclas/anclas.txt) es una copia con historial git público: si un informe servido no cuadra con una
línea guardada aquí, se cambió después. El dueño del repositorio podría reescribir su historial, así que es un testigo
más, no una prueba absoluta.

## Reproducción (un comando)

Hace falta Node 20.19 o posterior. `npm ci` descarga las dependencias del registro de npm, fijadas por hash en
`package-lock.json`. Después, `reproducir.mjs` usa la red solo para leer el API público.

```sh
cd experimentos/E16-estres-aave-firmado && shasum -a 256 -c SHA256SUMS && npm ci && node reproducir.mjs --completo
```

`reproducir.mjs` no confía en el servidor. Cada comprobación sale como OK o FALLO, y una línea de FALLO nunca dice
«VERIFICADO».

- **T Testigo:** `anclas/anclas.txt` no puede estar vacío, y todas sus líneas siguen idénticas, byte a byte y en orden,
  en el servidor.
- **A Cadena:** cada línea del servidor tiene formato estricto, sin espacios de más. Las líneas forman una cadena
  continua: seq 1 sin prev, después seq +1 y `prev` = `receipt_id` anterior. Un día sin informe es un FALLO aparte.
- **F Frescura:** el último informe anclado es de hoy o de ayer (UTC). Con `--hoy AAAA-MM-DD` se
  comprueba a fecha de un día pasado: solo se evalúan las anclas hasta ese día. Una fecha futura se rechaza (código 3), y
  un ancla con fecha posterior al reloj de tu equipo es un FALLO.
- **R Resumen firmado de cada día:** se lee con un parser JSON estricto y se verifica con la clave anclada. Lo **firmado**
  tiene que coincidir con la línea de ancla: fecha, `seq`, `prev_receipt_id` y `receipt_id` del informe (= sha256 del
  canónico firmado). Si el operador, que tiene la clave, firma un `prev` y ancla otro, falla.
- **D Día:** la fecha UTC de `generated_at`, firmada en el informe, tiene que ser la del informe. Un informe hecho otro
  día para rellenar un hueco es un FALLO y no cuenta para C1. La hora que muestra el resumen tiene que ser la misma.
- **C `--completo`:** descarga el informe completo de **todos** los días anclados y lo verifica entero. Su sha256 tiene
  que ser el que firma el resumen, y su `receipt_id` el de la línea. Hay una pausa de 13 s entre descargas, porque el API
  admite 5 por minuto.
- **P `--prerregistro`:** evalúa C1–C4 del prerregistro y da CUMPLE, NO CUMPLE, NO-GO o PENDIENTE. Para C4 descarga los
  informes completos de los días 1, 7 y 14 del periodo. Ningún criterio da CUMPLE antes de que acabe el periodo; un
  incumplimiento definitivo sí sale antes. Cómo se mide cada día está en
  [`ACLARACION-MEDICION.md`](ACLARACION-MEDICION.md), añadida con el periodo ya empezado. C3 solo da CUMPLE si
  `anclas/anclas.txt` contiene todas las líneas del periodo; si faltan, dice SIN MEDIR. Mientras quede algo pendiente,
  la última línea dice «prerregistro sin cerrar», no «E16 REPRODUCIDO».

Códigos de salida: 0 todo bien · 1 algún FALLO (con `--prerregistro`, también algún NO CUMPLE o NO-GO) · 2 sin fallos,
pero con algo del prerregistro pendiente o sin medir · 3 opción mal escrita o `--hoy` futuro · 4 no se pudo comprobar
(error de red: 404, 429 repetidos, sin conexión, u otra página en lugar de `anclas.txt`). Un error de red nunca se presenta
como veredicto: el criterio dice SIN COMPROBAR. El resumen se verifica sobre los **bytes tal como se sirven**, sin
re-serializar: una clave duplicada, un número no mínimo o un escape innecesario son FALLO.

**Resultado al preparar esta versión (27-dic-2026, UTC):** «E16 REPRODUCIDO». Los 4 resúmenes (24 al 27-dic) verifican,
coinciden con su línea y se generaron en su día, y los 4 informes completos verifican enteros. El del 26-dic ocupa 20
894 559 bytes, o 1 655 324 comprimido con brotli, según su resumen firmado.

`ops/midas-estres/verificar.mjs` y `frontend/lib/midas-stress/canonical.mjs` son copias idénticas de los de producción
(build `c631624b1`). Sus sha256 están en [`SHA256SUMS`](SHA256SUMS). Licencia del código: Apache-2.0 ([`LICENSE`](LICENSE)).

## Sello del prerregistro

[`PREREGISTRO.md`](PREREGISTRO.md) es el texto vinculante. La traducción al inglés,
[`PREREGISTRO.en.md`](PREREGISTRO.en.md), **no es vinculante**. Su sha256 se publicó el 26-dic-2026 (commit
`f4e86f2`) en [`PREREGISTRO.sha256`](PREREGISTRO.sha256), con dos sellos de OpenTimestamps
(`PREREGISTRO.md.ots-calendar-b` y `PREREGISTRO.md.ots-calendar-finney`). Para comprobarlo:

```sh
shasum -a 256 -c PREREGISTRO.sha256          # debe dar: PREREGISTRO.md: OK (0278e158…388926)
cp PREREGISTRO.md.ots-calendar-b PREREGISTRO.md.ots && ots verify PREREGISTRO.md.ots   # cliente: pip install opentimestamps-client
```

Mientras el calendario no haya anclado el sello en un bloque de Bitcoin, `ots verify` dice «pending». Después,
`ots upgrade PREREGISTRO.md.ots` completa la prueba y la hora queda acotada por ese bloque. Los `.ots` **no** están en
`SHA256SUMS`, porque `ots upgrade` los cambia legítimamente. Su integridad no depende de una suma: la comprueba
`ots verify` contra Bitcoin.

## Pruebas de ataque

- **Antes de producción (20 al 24-dic-2026, según nuestros registros):** 8 rondas, con NO-GO en varias.
  Lo corregido incluye: validar cada evento leído de los RPC y contrastar los tramos vacíos con otro RPC; aislar cada
  cadena (si una falla, el informe dice «no disponible hoy», firmado); que el verificador exija la clave de producción
  por defecto; un parser estricto; y servir el informe completo solo por una ruta con control de ritmo. Los informes de
  cada ronda se publicarán más adelante en `pruebas-de-ataque/`.
- **Esta entrada (26-dic-2026), ronda independiente 1: NO-GO, corregido.**
  - La cifra de escenarios no salía de los datos firmados.
  - El script no comparaba el `seq` y el `prev` firmados con la línea de ancla, así que un operador con la clave podía
    romper la cadena sin que se notara.
  - Faltaban la frescura, el testigo vacío y la verificación completa de todos los días.
  - Algunas líneas de FALLO decían «VERIFICADO».
  - Faltaban el SHA256SUMS de la carpeta, la licencia y la versión completa en inglés.
  - El script re-serializaba el resumen antes de verificarlo, así que una clave duplicada pasaba. Ahora se verifican
    los bytes tal como se sirven.
  - Un error de red (404, 429 repetidos) terminaba sin veredicto. Ahora dice «no se pudo comprobar» y sale con código 4.
  - Todo está corregido. Los 13 ataques se repiten contra el script nuevo y fallan como deben, igual que cuatro pruebas
    nuevas: clave duplicada y escape innecesario en los bytes servidos (FALLO), y 404 o 429 repetidos («no se pudo
    comprobar»).
- **Esta entrada (27-dic-2026, UTC), ronda independiente 2: NO-GO, corregido.** Ningún ataque logró un «REPRODUCIDO»
  falso en el modo normal ni con `--completo`. Los fallos estaban en `--prerregistro` y en los textos:
  - C3 daba CUMPLE aunque el testigo no tuviera ninguna línea del periodo, y podía darlo antes de tiempo.
  - Un error de red en un resumen se imprimía como «C1: NO-GO».
  - Los días 1, 7 y 14, antes de la hora de publicación, un informe que aún no tocaba contaba como FALLO.
  - Una opción mal escrita se ignoraba, y el script cerraba con «E16 REPRODUCIDO» con criterios pendientes.
  - Los `.ots` figuraban en `SHA256SUMS`, en contra de lo que dice este README.
- **Esta entrada (27-dic-2026, UTC), ronda independiente 3: NO-GO, corregido.** De nuevo, ningún dato alterado dio
  «REPRODUCIDO» en el modo normal ni con `--completo`. Los fallos:
  - C1 daba CUMPLE aunque los 14 informes se hubieran generado todos el último día. La hora firmada lo delataba y el
    script no la miraba.
  - Si el servidor tenía anclas con fecha futura, un `--hoy` futuro daba CUMPLE por adelantado. Este README decía lo
    contrario.
  - C2 daba CUMPLE con un `prev` firmado que no encadenaba, o sin haber podido leer los resúmenes.
  - Otra página servida en lugar de `anclas.txt` se presentaba como una reescritura, y un resumen malicioso podía hacer
    pasar un NO-GO por un error de red.
  - `--hoy` con una fecha pasada fallaba siempre que hubiera anclas posteriores.
  - Este README no decía que `npm ci` usa la red ni qué versión de Node hace falta, y no decía que hay un hallazgo abierto.
- **Esta entrada (27-dic-2026, UTC), ronda independiente 4: GO.** 0 críticos, 0 altos, 0 medios y 2 bajos de texto: cómo se
  contaba el hallazgo abierto, y que «independiente» podía leerse como auditoría externa. Después del GO solo cambiamos
  textos; `reproducir.mjs` es el mismo que se revisó.

## Hallazgos abiertos

Que sepamos, sigue abierto un hallazgo de gravedad media en el servicio, de disponibilidad. No afecta a los datos, las
firmas ni la cadena. Daremos los detalles cuando esté corregido. No afirmamos que no queden otros.

## Límites

- Una cadena puede faltar un día; el informe la firma como «no disponible hoy». Las posiciones salen de un registro
  acumulado de prestatarios, con una cota inferior por cadena.
- La liquidación se calcula según la llamada inicial de un liquidador en Aave 3.5, sin rondas sucesivas. No se modelan
  cascadas, deslizamiento, profundidad de mercado, ni la liquidez o el gas de los liquidadores.
- `generated_at` lo declara y lo firma el operador. El script detecta un informe hecho otro día si la hora firmada es la
  verdadera, no si el operador miente. El servicio admite generar el informe de un día pasado, así que ese caso es posible.
- C3 comprueba que las líneas copiadas siguen iguales, no cuándo se copiaron. Si se copian todas juntas al final, también
  da CUMPLE. La fecha de cada copia hay que mirarla en los commits de `anclas/anclas.txt`.
- La clave de firma vive en el servidor del servicio. El testigo git y el ancla del servidor tienen el mismo
  operador: es independencia débil.
- Las implementaciones criptográficas son @noble (código abierto) y **no** tienen certificación CMVP.

---

# E16 · Daily signed Aave V3 stress test, checkable from the outside

**Status:** **In production** since 24-Dec-2026: one report per day around 00:15 UTC, chain starting at seq 1. According
to our internal records, there were 8 attack rounds before production; their reports will be published later. The lab
entry also went through four independent attack rounds: NO-GO in the first three, fixed, and **GO in the fourth** (see
"Attack rounds"). "Independent" here means an AI agent that took no part in the fixes, run by the same operator. It is
not an external audit. **One finding is still open in the service** (see "Open findings"). There is a 14-day
pre-registration (27-Dec-2026 → 9-Jan-2027), sealed before the start and **in progress**: the day 1 report is already
anchored; the result will be published when it closes. Independent third-party validations: **0**.

Published in this folder on **2026-12-27** (publication date). The pre-registration fingerprint was
published earlier, on 26-Dec-2026, in commit `f4e86f2`, with OpenTimestamps seals (see "Seal").

## What it is

Every day the service reads the largest Aave V3 (main market) positions on 6 chains: Ethereum, Optimism, Polygon, Base,
Arbitrum and Avalanche. It then computes what would happen in **33 scenarios**. That number is the one signed by the
report itself (`scenarios=33` in its canonical form).

The scenarios are of two kinds, market and oracle, over USDe, weETH, wstETH, rsETH, ETH, BTC, USDC and USDT. The
computation models **Aave's oracle**, the price Aave liquidates against. A market depeg of USDe or of an LST does not
reach that oracle, and the report says so. Its "oracle" twin measures what would happen if the oracle price moved.

Each report is signed with ML-DSA-65 (FIPS 204), and each one signs its own `seq` and the previous `receipt_id`. Each day
a line is also appended to `anclas.txt`, in the format `date seq receipt_id prev_receipt_id`. The production key is
**pinned in the verifier code**: public key sha256 `fb353a83bdfb97376606ef19086f1018e1a874eb1dd2c7686154ec8a4a91139b`,
the same `active` key (kid `86c139c960bb274c`) as in the key directory. No environment variable changes it. A report
signed with any other key, or with a public or test seed, always fails.

It is **not** a prediction or advice. It is a reproducible computation on a chain snapshot, with published assumptions.

## What this repository adds: a witness outside our server

`anclas.txt` lives on our server, and whoever controls the server could rewrite it.
[`anclas/anclas.txt`](anclas/anclas.txt) is a copy with public git history: if a served report disagrees with a line
kept here, it was changed afterwards. The repository owner could rewrite its history, so this is one more witness, not
absolute proof.

## Reproduce (one command)

You need Node 20.19 or later. `npm ci` downloads the dependencies from the npm registry, pinned by hash in
`package-lock.json`. After that, `reproducir.mjs` uses the network only to read the public API.

```sh
cd experimentos/E16-estres-aave-firmado && shasum -a 256 -c SHA256SUMS && npm ci && node reproducir.mjs --completo
```

`reproducir.mjs` does not trust the server. Every check prints OK or FALLO (failure), and a failure line never says
"VERIFICADO".

- **T Witness:** `anclas/anclas.txt` must not be empty, and all its lines must still be on the server, byte for byte and
  in order.
- **A Chain:** every server line has a strict format, with no extra spaces. The lines form a continuous chain: seq 1
  with no prev, then seq +1 and `prev` = previous `receipt_id`. A missing day is a separate failure.
- **F Freshness:** the last anchored report is from today or yesterday (UTC). `--hoy YYYY-MM-DD` checks
  as of a past day: only the anchors up to that day are evaluated. A future date is rejected (code 3), and an anchor dated
  after your machine's clock is a failure.
- **R Each day's signed summary:** read with a strict JSON parser and verified against the pinned key. What is
  **signed** must match the anchor line: date, `seq`, `prev_receipt_id` and the report `receipt_id` (= sha256 of the
  signed canonical form). If the operator, who holds the key, signs one `prev` and anchors another, the check fails.
- **D Day:** the UTC date of `generated_at`, signed in the report, must be the report's date. A report made on another day
  to fill a gap is a failure and does not count for C1. The time shown in the summary must be the same one.
- **C `--completo`:** downloads the full report for **every** anchored day and verifies it end to end. Its sha256 must
  be the one signed in the summary, and its `receipt_id` the one in the line. There is a 13 s pause between downloads,
  because the API allows 5 per minute.
- **P `--prerregistro`:** evaluates C1–C4 of the pre-registration and returns PASS (CUMPLE), FAIL (NO CUMPLE), NO-GO or
  PENDING (PENDIENTE). For C4 it downloads the full reports for days 1, 7 and 14 of the period. No criterion passes
  before the period is over; a definitive failure does show earlier. How each day is measured is in
  [`ACLARACION-MEDICION.md`](ACLARACION-MEDICION.md), added after the period had started. C3 only passes if
  `anclas/anclas.txt` holds every line of the period; if any is missing it prints NOT MEASURED (SIN MEDIR). While
  anything is pending, the last line says the pre-registration is not closed ("prerregistro sin cerrar"), not "E16
  REPRODUCIDO".

Exit codes: 0 all good · 1 some failure (with `--prerregistro`, also any FAIL or NO-GO) · 2 no failures, but part of the
pre-registration is pending or not measured · 3 mistyped option or future `--hoy` · 4 could not check (network error:
404, repeated 429, offline, or another page instead of `anclas.txt`). A network error is never shown as a verdict: the
criterion prints NOT CHECKED (SIN COMPROBAR). The summary is verified on the **bytes exactly as served**, without
re-serializing: a duplicate key, a non-minimal number or an unnecessary escape is a failure.

**Result when preparing this version (27-Dec-2026, UTC):** "E16 REPRODUCIDO". The 4 summaries (24 to 27 Dec) verify,
match their lines and were generated on their day, and the 4 full reports verify end to end. The 26-Dec report is
20,894,559 bytes, or 1,655,324 brotli-compressed, according to its signed summary.

`ops/midas-estres/verificar.mjs` and `frontend/lib/midas-stress/canonical.mjs` are identical copies of the production
files (build `c631624b1`). Their sha256 are in [`SHA256SUMS`](SHA256SUMS). Code licence: Apache-2.0 ([`LICENSE`](LICENSE)).

## Pre-registration seal

[`PREREGISTRO.md`](PREREGISTRO.md) is the binding text. The English translation,
[`PREREGISTRO.en.md`](PREREGISTRO.en.md), is **not binding**. Its sha256 was published on 26-Dec-2026 (commit `f4e86f2`)
in [`PREREGISTRO.sha256`](PREREGISTRO.sha256), with two OpenTimestamps seals. To check:

```sh
shasum -a 256 -c PREREGISTRO.sha256          # must print: PREREGISTRO.md: OK (0278e158…388926)
cp PREREGISTRO.md.ots-calendar-b PREREGISTRO.md.ots && ots verify PREREGISTRO.md.ots   # client: pip install opentimestamps-client
```

Until the calendar anchors the seal in a Bitcoin block, `ots verify` says "pending". After that,
`ots upgrade PREREGISTRO.md.ots` completes the proof, and the time is bounded by that block. The `.ots` files are **not**
in `SHA256SUMS`, because `ots upgrade` changes them legitimately. Their integrity does not depend on a checksum: `ots
verify` checks it against Bitcoin.

## Attack rounds

- **Before production (20–24 Dec 2026, according to our records):** 8 rounds, NO-GO in several. The
  fixes include: validating every event read from the RPCs and cross-checking empty ranges with another RPC; isolating
  each chain (if one fails, the report says "not available today", signed); requiring the production key by default in
  the verifier; a strict parser; and serving the full report only through a rate-paced route. Round reports will be
  published later in `pruebas-de-ataque/`.
- **This entry (26-Dec-2026), independent round 1: NO-GO, fixed.**
  - The scenario count did not come from the signed data.
  - The script did not compare the signed `seq` and `prev` with the anchor line, so an operator holding the key could
    break the chain unnoticed.
  - Freshness, the empty-witness case and full verification of every day were missing.
  - Some failure lines said "VERIFICADO".
  - The folder SHA256SUMS, the licence and the complete English version were missing.
  - The script re-serialized the summary before verifying it, so a duplicate key passed. The bytes are now verified
    exactly as served.
  - A network error (404, repeated 429) ended with no verdict. It now says "could not check" and exits with code 4.
  - All fixed. The 13 attacks are re-run against the new script and fail as they should, as do four new tests: duplicate
    key and unnecessary escape in the served bytes (failure), and 404 or repeated 429 ("could not check").
- **This entry (27-Dec-2026, UTC), independent round 2: NO-GO, fixed.** No attack obtained a false "REPRODUCIDO" in normal
  mode or with `--completo`. The failures were in `--prerregistro` and in the texts:
  - C3 passed even if the witness held no line of the period, and it could pass ahead of time.
  - A network error on a summary was printed as "C1: NO-GO".
  - On days 1, 7 and 14, before publication time, a report that was not due yet counted as a failure.
  - A mistyped option was ignored, and the script closed with "E16 REPRODUCIDO" while criteria were pending.
  - The `.ots` files were listed in `SHA256SUMS`, contrary to what this README says.
- **This entry (27-Dec-2026, UTC), independent round 3: NO-GO, fixed.** Again, no altered data obtained "REPRODUCIDO" in
  normal mode or with `--completo`. The failures:
  - C1 passed even if all 14 reports had been generated on the last day. The signed time gave it away and the script did
    not look at it.
  - If the server held anchors dated in the future, a future `--hoy` passed ahead of time. This README said the opposite.
  - C2 passed with a signed `prev` that did not chain, or without having been able to read the summaries.
  - Another page served instead of `anclas.txt` was reported as a rewrite, and a malicious summary could make a NO-GO look
    like a network error.
  - `--hoy` with a past date always failed if there were later anchors.
  - This README did not say that `npm ci` uses the network or which Node version is needed, and did not say that a finding
    is open.
- **This entry (27-Dec-2026, UTC), independent round 4: GO.** 0 critical, 0 high, 0 medium and 2 low, both about wording: how
  the open finding was described, and that "independent" could be read as an external audit. After the GO we only changed
  texts; `reproducir.mjs` is the same one that was reviewed.

## Open findings

As far as we know, one medium-severity finding is still open in the service, about availability. It does not affect the
data, the signatures or the chain. We will give the details once it is fixed. We do not claim that no others remain.

## Limits

- A chain can be missing on a given day; the report signs it as "not available today". Positions come from an
  accumulated borrower registry, with a lower bound per chain.
- Liquidation is computed following a liquidator's initial call in Aave 3.5, with no successive rounds. Cascades,
  slippage, market depth, and liquidator liquidity or gas are not modelled.
- `generated_at` is declared and signed by the operator. The script detects a report made on another day if the signed time
  is true, not if the operator lies. The service can generate the report of a past day, so that case is possible.
- C3 checks that the copied lines are still the same, not when they were copied. If they are all copied together at the
  end, it also passes. The date of each copy has to be checked in the commits of `anclas/anclas.txt`.
- The signing key lives on the service's server. The git witness and the server anchor share the same operator: this is weak
  independence.
- The cryptographic implementations are @noble (open source) and are **not** CMVP-certified.
