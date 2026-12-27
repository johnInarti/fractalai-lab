# Registro de experimentos

Cada fila dice qué existe, en qué estado está y cómo comprobarlo uno mismo. Un experimento solo pasa a **Publicado** después de rondas de pruebas de ataque con veredicto GO.

**Estados:** Publicado · En producción · En pruebas de ataque · Diseñado.

Actualizado: 27 de diciembre de 2026.

| # | Experimento | Estado | Artefacto público | Cómo verificarlo |
|---|---|---|---|---|
| E1 | Escáner PQC con inventario CycloneDX 1.6 (CBOM), contrastado con CNSA 2.0, BSI y ANSSI | **Publicado** v1.8.0 (22-dic-2026); la v1.6.0 (7-dic-2026) salió tras 9 rondas de ataque | [pqc-readiness-action](https://github.com/johnInarti/pqc-readiness-action) | Correrlo en su propio CI; no sube código a ninguna parte. |
| E2 | Vectores de prueba híbridos Ed25519 + ML-DSA-65 para el borrador IETF de delegación agéntica | **Publicado**; el Apéndice A del borrador -02 remite a ellos | [pqc-agentic-delegation-vectors](https://github.com/johnInarti/pqc-agentic-delegation-vectors) | Verificadores independientes incluidos (uno en Rust). |
| E3 | Vectores del manifiesto de pago x402 firmado, con piso de secuencia (Ed25519 y ML-DSA-65) | **Publicado** | [x402-payto-manifest-vectors](https://github.com/johnInarti/x402-payto-manifest-vectors) | Verificadores de referencia en Node y Python. |
| E4 | Recibos con firma triple: ML-DSA-65 + SLH-DSA-SHA2-128f + Ed25519 | **En producción** desde el 8-dic-2026; recibo real publicado (pago de prueba propio de 0,02 USDC en Base, 12-dic-2026) | [E4-recibo-real](E4-recibo-real/) | `npm i && npm run verificar`: verificador sin conexión, solo @noble, 11/11. Las llaves SLH-DSA y Ed25519 aún no están en el directorio firmado. |
| E5 | ML-DSA-87 (nivel 5) junto a ML-DSA-65, sin reemplazarlo | **GO en la ronda 3 de ataque**; fusionado apagado el 10-dic-2026 (sin semilla no cambia nada); encenderlo es una decisión aparte | — | Ver [pruebas de ataque](../pruebas-de-ataque/README.md). |
| E6 | Salida CycloneDX 1.7 del escáner (la 1.6 sigue idéntica byte a byte) | **GO en la ronda 3 de ataque** (9-dic-2026); pendiente de publicar en una versión del escáner | — | Ver [pruebas de ataque](../pruebas-de-ataque/README.md). |
| E7 | Anclaje público de las llaves de firma | **Diseñado** | — | — |
| E8 | Entrenamiento determinista: re-ejecutar y obtener el mismo hash | **Publicado**; reproducciones independientes de terceros: **0** | [fractal-learner](https://github.com/johnInarti/fractal-learner) | Re-ejecutarlo y comparar el hash de la trayectoria. |
| E9 | Registro público de transparencia post-cuántica (A, B y C del README) | **Diseñado** | — | — |
| E10 | Rotación fractal de Walsh–Hadamard para cuantizar un LLM (Qwen 0,8B), con pre-registro y control de sabotaje | **Medido** 17-dic-2026: ayuda en INT3 y ternario; **no** baja de 4 bits (1 de 3 reglas). Validaciones independientes: **0** | [E10-hadamard-fractal](E10-hadamard-fractal/) | Tres comandos `uv run`; coincidencia = ±0,02 nats y mismos veredictos. Reto abierto: 3 bits ≤ NF4 + 0,03. |
| E13 | Alerta de algoritmo bajo revisión: SQIsign, PRISM, MIKE y SCALLOP como `en-revision` en el escáner (artículo hexagonmath 2612.05516v1, sin revisión humana, condicionado a GRH), con pre-registro y recibo ML-DSA-65 firmado con clave de PRUEBA | **Publicado** en el escáner v1.8.0 (22-dic-2026): **CUMPLE 7/7**; ronda 1 de ataque NO-GO (corregida), ronda 2 GO | [E13-alerta-isogenias](E13-alerta-isogenias/) · [v1.8.0](https://github.com/johnInarti/pqc-readiness-action/releases/tag/v1.8.0) | Suite 200/200; correr el escáner sobre su repo. El recibo solo prueba coherencia interna (clave de prueba, hora autodeclarada); `npm run verificar-firma`. |
| E16 | Prueba de estrés diaria y firmada de Aave V3 (6 cadenas, 33 escenarios firmados, oráculo de Aave), encadenada y con testigo en este repo | **En producción** desde el 24-dic-2026; 8 rondas de ataque antes de producción (informes: más adelante); la entrada del laboratorio tuvo cuatro rondas de un agente de IA del mismo operador, no una auditoría externa (NO-GO en las tres primeras, corregido; GO en la cuarta). Que sepamos, sigue abierto un hallazgo de gravedad media en el servicio, de disponibilidad. No afecta a los datos, las firmas ni la cadena. Daremos los detalles cuando esté corregido. No afirmamos que no queden otros. Prerregistro de 14 días (27-dic → 9-ene) sellado con OpenTimestamps el 26-dic (commit `f4e86f2`), **en curso**. Validaciones independientes: **0** | [E16-estres-aave-firmado](E16-estres-aave-firmado/) | `npm ci && node reproducir.mjs --completo` (lee el API público; comprueba testigo, cadena, frescura y que lo firmado = la línea) → «E16 REPRODUCIDO». `--prerregistro` evalúa C1–C4. |

Los números E11 y E12 están reservados; por eso la tabla salta de E10 a E13.

## Crédito externo / External credit

Quién, fuera de FractalAI, revisó, atacó o reprodujo cada experimento. Una reproducción cuenta coincida o no.
Ver también [`CONTRIBUTORS.md`](../CONTRIBUTORS.md).

Who, outside FractalAI, reviewed, attacked or reproduced each experiment. A reproduction counts whether it
matched or not. See also [`CONTRIBUTORS.md`](../CONTRIBUTORS.md).

| # | Persona / Person | Qué hizo / What | Resultado / Result | Evidencia / Evidence |
|---|---|---|---|---|
| — | Nadie todavía / Nobody yet | — | — | — |

## Lo que no afirmamos

- Que nuestra criptografía sea un módulo validado (CMVP). No lo es.
- Cumplimiento CNSA 2.0. Ofrecemos ML-DSA-65 en producción; ML-DSA-87 está en pruebas.
- Que alguien externo haya reproducido E8. Nadie lo ha hecho todavía; nuestras propias ejecuciones no cuentan.
