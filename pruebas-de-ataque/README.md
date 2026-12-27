# Pruebas de ataque

## Método

1. **Un atacante que no construyó la pieza.** Cada ronda la hace un revisor distinto del constructor, con herramientas propias (por ejemplo, su propia copia de los esquemas oficiales y de los validadores).
2. **Sabotaje.** Se rompe el código a propósito (una línea a la vez) para comprobar que las pruebas lo detectan. Una suite que sigue en verde después de un sabotaje es un hallazgo.
3. **Suite completa**, no una parte, en varias versiones del entorno.
4. **Veredicto por ronda:** GO o NO-GO, con hallazgos por severidad (crítica, alta, media, baja).
5. **Se corrige y se vuelve a atacar** hasta que una ronda da GO.
6. **Se publica todo**, incluidos los NO-GO.

## Índice de rondas

| Experimento | Ronda | Fecha | Veredicto | Resumen |
|---|---|---|---|---|
| E1 Escáner v1.6.0 | 1 a 9 | nov–dic 2026 | **GO** en la ronda 9 | Publicado el 7-dic-2026. |
| E6 CycloneDX 1.7 | 1 | 8-dic-2026 | **NO-GO** (estrecho) | Se cumple: 1.6 idéntica byte a byte, validez contra el esquema oficial 1.7, entrada que falla cerrada. Falla: el campo nuevo `algorithmFamily` etiquetaba mal algunos casos (Keccak como SHA-3; variantes de ronda 3 de Kyber, Dilithium y SPHINCS+ como ML-KEM, ML-DSA y SLH-DSA; nombres de curva sueltos). Corrección en curso. |
| E6 CycloneDX 1.7 | 2 | 9-dic-2026 | **NO-GO** (estrecho) | Cerrado todo lo de la ronda 1. Nuevo: X25519 de Rust etiquetado como Diffie-Hellman de campo finito; «DSA» deducido de textos que no lo son (ML-DSA, EC-DSA, la ley europea DSA); nombres compuestos y variantes borrador con familia post-cuántica pura. |
| E6 CycloneDX 1.7 | 3 | 9-dic-2026 | **GO** | Cerrado lo de la ronda 2. La 1.6 sigue idéntica byte a byte; 129/129 salidas válidas contra el esquema oficial 1.7.2; 200/200 pruebas en Node 20 y 22. Abierto, bajo: algunos casos inequívocos quedan sin familia (se omite, nunca se afirma algo falso). |
| E5 ML-DSA-87 | 1 | 8-dic-2026 | **GO dormido · NO-GO para activar** | Sin semilla, no cambia nada (comprobado byte a byte). Con semilla, la firma es correcta y la verificó una implementación Rust independiente. Falla: nuestro verificador aún no comprueba la firma 87, y un error de configuración podía apagar otra firma existente. Falta un vector de respuesta conocida (KAT). Corrección en curso. |
| E5 ML-DSA-87 | 2 | 9-dic-2026 | **GO apagado · activar condicionado** | Las correcciones de la ronda 1 aguantan (comprobadas con código propio del atacante; vector de respuesta conocida recalculado en Python y Rust). Nuevo: si se borra la firma 87 de un recibo, el verificador seguía diciendo «válido» aunque se hubiera fijado la llave 87. Corrección en curso: con la llave fijada, la firma pasa a ser obligatoria. |
| E5 ML-DSA-87 | 3 | 9-dic-2026 | **GO** (apagado y para activar con semilla) | Cerrado lo de la ronda 2: con la llave 87 fijada, su firma es obligatoria. Bajos corregidos: una fecha de corte en milisegundos o muy en el futuro no exime a nadie; una llave fijada vacía o mal escrita es error de configuración, no apaga la obligación. Fusionado apagado el 10-dic-2026. |
| Textos de servicio en producción | 1 (hallazgo lateral) | 8-dic-2026 | **Corregido en producción** el 9-dic-2026 (prueba de punta a punta GO) | Algunas descripciones decían que la firma la hacía nuestro nodo Rust, cuando la hace `@noble/post-quantum`, y una decía «Dilithium-2» donde la firma es ML-DSA-65. Texto corregido. |
| E16 Estrés Aave | 1 a 8 | 20–24-dic-2026 | Varias **NO-GO**; informes: se publicarán más adelante | NO-GO en varias rondas; corregido, entre otras cosas: validación de cada evento de los RPC y contraste de tramos vacíos, cada cadena aislada, verificador que exige la clave de producción por defecto, parser estricto y descarga del informe completo con control de ritmo. En producción el 24-dic-2026. |
| E16 Entrada del laboratorio | 1 (independiente) | 26-dic-2026 | **NO-GO** → corregido | La cifra de escenarios no salía de los datos firmados (37 frente a `scenarios=33`); el script no comparaba el `seq` y el `prev` firmados con la línea de ancla (un operador con la clave podía romper la cadena sin que se notara); faltaban frescura, testigo vacío y verificación completa de todos los días; líneas de FALLO que decían «VERIFICADO»; faltaban SHA256SUMS, licencia y la versión en inglés completa. Los 13 ataques, más cuatro pruebas nuevas (clave duplicada y escape innecesario en los bytes servidos; 404 y 429 repetidos → «no se pudo comprobar»), se repitieron contra el script corregido: todos fallan como deben. |
| E16 Entrada del laboratorio | 2 (independiente) | 27-dic-2026 (UTC) | **NO-GO** → corregido | 0 críticos, 0 altos, 3 medios y 7 bajos. Ningún «REPRODUCIDO» falso en el modo normal ni con `--completo`. En `--prerregistro`: C3 daba CUMPLE sin líneas del periodo en el testigo; un error de red se imprimía como NO-GO; un informe que aún no tocaba contaba como fallo; el cierre decía «REPRODUCIDO» con criterios pendientes. Además, las opciones mal escritas se ignoraban y los `.ots` figuraban en `SHA256SUMS`. |
| E16 Entrada del laboratorio | 3 (independiente) | 27-dic-2026 (UTC) | **NO-GO** → corregido | 0 críticos, 0 altos, 1 medio y 8 bajos. Medio: C1 daba CUMPLE aunque los informes se hubieran generado todos el último día (la hora firmada no se miraba). Bajos: `--hoy` futuro con anclas futuras daba CUMPLE por adelantado; C2 no miraba lo firmado; otra página en lugar de `anclas.txt` parecía una reescritura; un resumen malicioso pasaba un NO-GO por error de red; `--hoy` pasado fallaba; textos y pasos de publicación incompletos; el hallazgo abierto del servicio no se decía. |
| E16 Entrada del laboratorio | 4 (independiente) | 27-dic-2026 (UTC) | **GO** | 0 críticos, 0 altos, 0 medios y 2 bajos, ambos de texto: cómo se contaba el hallazgo abierto del servicio, y que «independiente» podía leerse como auditoría externa. Los 9 hallazgos de la ronda 3, cerrados. Después del GO solo cambiaron textos. |

**Sobre E16.** «Independiente» significa aquí un agente de IA que no participó en los arreglos, del mismo operador. No es una auditoría externa. Que sepamos, sigue abierto un hallazgo de gravedad media en el servicio, de disponibilidad. No afecta a los datos, las firmas ni la cadena. Daremos los detalles cuando esté corregido. No afirmamos que no queden otros.

Los informes completos de cada ronda se publicarán en esta carpeta cuando la ronda siguiente cierre los hallazgos.

## E16 in English

"Independent" here means an AI agent that took no part in the fixes, run by the same operator. It is not an external audit. As far as we know, one medium-severity finding is still open in the service, about availability. It does not affect the data, the signatures or the chain. We will give the details once it is fixed. We do not claim that no others remain.

| Experiment | Round | Date | Verdict | Summary |
|---|---|---|---|---|
| E16 Aave stress test | 1–8 | 20–24 Dec 2026 | Several **NO-GO**; reports: to be published later | RPC event validation, per-chain isolation, production key required by default, strict parser, paced full-report download. In production 24-Dec-2026. |
| E16 Lab entry | 1 (independent) | 26 Dec 2026 | **NO-GO** → fixed | Scenario count not taken from signed data; signed `seq`/`prev` not compared with the anchor line (an operator holding the key could break the chain unnoticed); freshness, empty witness and full verification of every day missing; failure lines saying "VERIFICADO". All 13 attacks, plus four new tests (duplicate key and unnecessary escape in the served bytes; 404 and repeated 429 → "could not check"), re-run against the fixed script fail as they should. |
| E16 Lab entry | 2 (independent) | 27 Dec 2026 (UTC) | **NO-GO** → fixed | 0 critical, 0 high, 3 medium and 7 low. No false "REPRODUCIDO" in normal mode or with `--completo`. In `--prerregistro`: C3 passed with no line of the period in the witness; a network error was printed as NO-GO; a report not due yet counted as a failure; the closing line said "REPRODUCIDO" with criteria pending. Also, mistyped options were ignored and the `.ots` files were listed in `SHA256SUMS`. |
| E16 Lab entry | 3 (independent) | 27 Dec 2026 (UTC) | **NO-GO** → fixed | 0 critical, 0 high, 1 medium and 8 low. Medium: C1 passed even if all the reports had been generated on the last day (the signed time was not checked). Low: a future `--hoy` with future anchors passed ahead of time; C2 did not look at the signed data; another page instead of `anclas.txt` looked like a rewrite; a malicious summary passed a NO-GO off as a network error; a past `--hoy` failed; incomplete texts and publication steps; the open service finding was not stated. |
| E16 Lab entry | 4 (independent) | 27 Dec 2026 (UTC) | **GO** | 0 critical, 0 high, 0 medium and 2 low, both about wording: how the open service finding was described, and that "independent" could be read as an external audit. The 9 findings of round 3 are closed. After the GO only texts changed. |

Round reports will be published in this folder later.
