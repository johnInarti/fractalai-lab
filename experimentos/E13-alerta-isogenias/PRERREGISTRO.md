# E13 — alerta de algoritmo bajo revisión · PRE-REGISTRO

Escrito ANTES de tocar el detector y antes de ejecutar nada del tratamiento. Su sha256 se calcula y se guarda en `PRERREGISTRO.sha256` en cuanto se cierra este archivo; cualquier cambio posterior lo invalida.

- Diseño de origen: `~/fractal-artefactos/laboratorio-sqisign-claude-2026-12-21/INFORME.md` §4 (allí se llamaba «E12»; se renombra E13 porque E12 ya es FKV en `lab-e12-prep`).
- Escáner: `pqc-readiness-action`, base `c9d528a` (main local, v1.6.0 + perfil NCA, suite de 151 comprobaciones). Clon aislado en `e13-alerta-algoritmos/repo`, rama `e13/aviso-isogenias`, sin remoto (se quitó `origin`), sin push.
- Anuncio de referencia: 2026-12-21T22:00Z (pqc-forum, Steve Weis/Anthropic; artículo hexagonmath 2612.05516v1).
- Mecanismo reutilizado: el tercer estado `en-revision` («under review») ya existente para FN-DSA (`UNDER_REVIEW` en scan.mjs). No suma a `findings`, no mueve la insignia, no entra en la línea base ni en las puertas.

## Tratamiento previsto

Añadir a `UNDER_REVIEW` cuatro entradas (`sqisign`, `prism`, `mike`, `scallop`), cada una con aviso en inglés y español, citando el artículo como **sin revisión humana**, **condicionado a GRH** (salvo el resultado clásico sobre SCALLOP, Teorema F) y **no práctico** (≈2^42 cúbits lógicos). Prohibido decir «roto», «broken», «primero», «único», «a prueba de cuántica», «certificado».

Regla de contexto criptográfico (fijada ahora):
- **SQIsign**: el nombre basta (no es palabra común): `sqisign`, `SQI-sign`, `SQIsignHD`, `OQS_SIG_alg_sqisign_*`, `pqcrypto-sqisign`.
- **PRISM**: nunca a secas. Solo con sufijo de esquema (`PRISM_sign`, `prism-id`, `PRISM_keygen`, `PrismSignature`…) o con una palabra de isogenias en la misma línea (`isogen*`, `supersingular`, `SQIsign`).
- **MIKE**: nunca «mike/Mike» a secas, y nunca por co-ocurrencia con «Mike» en minúsculas/capitalizado (nombre de persona). Solo `RigorousMIKE`, `⊗-MIKE`/`tensor_mike`, `mike_kem`/`MIKE-KEM`/`PKE`, o `MIKE` en MAYÚSCULAS con palabra de isogenias en la línea.
- **SCALLOP**: nunca a secas. Solo `SCALLOP-HD`, `PEARL-SCALLOP`, o con `isogen*`/`supersingular`/`CSIDH`/`group action` en la línea.
- OIDs: no conozco ningún OID verificado para estos esquemas; **no se añade ninguno** (adivinar OID es peor que omitirlo).

## Corpus (fijados ahora)

- Positivo sintético: `corpus/positivo.tsv`, 24 líneas (10 SQIsign, 5 PRISM, 5 MIKE, 4 SCALLOP), sha256 `2ccdf747919bce530ebd8711ad31ce8ad702a072c891c9d5f62aae7ad9595d9c`.
- Negativo sintético difícil: `corpus/negativo-sintetico.tsv`, 24 líneas (Mike persona/fonético, prismjs, Prisma, Atala PRISM, Blue Prism, programa PRISM, scallopy, CSS scallop, `prism_signal`, `mike_kemp`, «Mike … isogeny» en prosa), sha256 `8ab15b1e2ec5612f051e876e4c64279d6521a9ba79763580fefd740d7b96fc91`.
- Negativo real (solo lectura): repo `fractal-ai`, commit `904d30c24727c8184e7ae5e052f90ae05d5b6453`.
  - Índice de líneas `git grep -I -n -i -E 'mike|prism|scallop|sqi[-_ ]?sign|isogen' 904d30c24`: 54 líneas (45 mike, 6 prism, 0 scallop, 1 sqisign, 2 isogen), sha256 `c186d086a707ebb061fb5d4df7ac7ac48b89cfe94d125e8282382e3b45157730`.
  - Índice del árbol de trabajo (seguidos + no seguidos no ignorados, excluyendo `*.env*`): `corpus-negativo-arbol.txt`, 95 líneas.
  - Escaneo completo del árbol del commit (`git archive 904d30c24`) antes y después.
- Regla de etiquetado del corpus real (fijada ahora): una línea es positiva verdadera solo si nombra SQIsign, o nombra PRISM/MIKE/SCALLOP como esquema criptográfico (junto a isogenias/supersingular/firma/KEM). Todo lo demás (personas, Prisma, prismjs, Atala PRISM, Blue Prism, Prism402, geometría 3D, mariscos) es negativo.

## Criterios de éxito (todos obligatorios)

| # | Criterio | Umbral | Predicción |
|---|---|---|---|
| C1 | Falsos positivos sobre «mike»/«prism»/«scallop» sin contexto: corpus negativo sintético (24) + líneas reales (54 del commit y 95 del árbol, cada línea escrita como archivo de código) + escaneo completo del árbol del commit | **0** | 0 |
| C2 | Aciertos en el corpus positivo sintético: cada línea detectada como `en-revision` bajo el id correcto y con ≥1 ocurrencia en código | **≥95 % (≥23/24)** | 24/24 |
| C3 | Suite completa del escáner (`node test/suite.mjs`, Node v20.20.2) antes: 151 ok, salida 0; después: las 151 originales siguen «ok» con el mismo título + nuevas comprobaciones, 0 FAIL, salida 0. Además en Node 22.23.1 y 24.18.0 después | 0 fallos | 151 → 151 + nuevas, 0 FAIL |
| C4 | Hallazgos, insignia y línea base sin cambios: escaneo del árbol de `904d30c24` antes/después; `findings`, componentes vulnerables, `occurrences_total`, insignia y línea base idénticos (ignorando sello de tiempo y número de serie) | idénticos | idénticos; solo pueden aparecer componentes `crypto/under-review/*` |
| C5 | Sabotaje: (a) detector anulado (regex que nunca casa) → las nuevas pruebas de detección FALLAN; (b) detector sobreancho (`prism`/`mike` a secas) → la prueba de negativos FALLA. Salida ≠0 en ambos | ambos detectados | ambos fallan |
| C6 | Recibo ML-DSA-65 (clave de PRUEBA generada para E13, nunca la de tesorería) sobre JCS de {sha256 del CBOM, ids y sha256 de los avisos, commit del escáner, hora}: verifica sin red; el 100 % de los cambios de 1 bit en el canónico se rechazan (barrido exhaustivo); muestra de cambios de 1 bit en la firma rechazados | 100 % | 100 % |
| C7 | Tiempo anuncio (2026-12-21T22:00Z) → aviso funcionando en local (commit con suite verde) | ≤48 h | ~8–10 h |

**NO-GO:** cualquier falso positivo de C1, o cualquier cambio en C4.

## Lo que NO se afirma

Que SQIsign/PRISM/MIKE/SCALLOP estén «rotos en la práctica». El estado citado es: según un artículo generado mayoritariamente por IA y sin revisión humana, condicionado a GRH (Rankin–Selberg), los parámetros de 3.ª ronda de SQIsign quedan por debajo de su categoría; el mismo artículo afirma una inversión clásica polinómica de la acción de grupo de SCALLOP. NIST no se ha pronunciado.
