# PRERREGISTRO — E16 «prueba de estrés diaria y firmada de Aave V3»: 14 días seguidos, comprobables desde fuera

Escrito el 2026-12-26, antes del informe del 2026-12-27 (el servicio publica cada día hacia las 00:15 UTC). Ningún
resultado del periodo existe al escribir esto. El sha256 de este fichero se publica junto a él; cambiarlo después =
nueva versión del experimento.

## Hipótesis

H1. Durante 14 días seguidos, del **2026-12-27 al 2027-01-09** (UTC), el servicio publica cada día un informe nuevo
cuyo resumen verifica con la clave de producción anclada en el verificador (ML-DSA-65, sha256 de la clave pública
`fb353a83bdfb97376606ef19086f1018e1a874eb1dd2c7686154ec8a4a91139b`).

H2. La cadena no se rompe ni se reescribe: cada informe firma su `seq` y el `receipt_id` del anterior, y ninguna línea de
ancla ya publicada cambia.

## Criterios

| # | Éxito | NO-GO (cualquiera basta) |
|---|---|---|
| C1 Publicación | 14/14 días con línea de ancla y resumen VERIFICADO (`reproducir.mjs` en verde) | un resumen servido que no verifica con la clave anclada |
| C2 Continuidad | seq 4…17, cada `prev` = `receipt_id` del día anterior, días consecutivos | una línea de ancla ya publicada que cambia, o un `prev` que no encadena |
| C3 Testigo | las líneas copiadas a `anclas/anclas.txt` de este repositorio siguen idénticas en el servidor al final del periodo | cualquier diferencia |
| C4 Informe completo | el informe completo de 3 días (el 1.º, el 7.º y el 14.º del periodo) verifica entero y su `receipt_id` = su línea de ancla | uno que no verifique |

Un día sin informe (hueco) es **NO CUMPLE** de C1, no NO-GO, siempre que el servicio lo marque como atrasado
(`stale`) y la cadena siga sin reescrituras. Se publica tal cual, con su causa si se conoce.

## Cómo se mide

`node reproducir.mjs --completo`, desde una máquina fuera del servidor, al menos una vez al final del periodo, y la copia
de las líneas nuevas en `anclas/anclas.txt` del repositorio público (con fecha de commit) a medida que aparecen. Informativo
(sin umbral): hora de publicación de cada informe y número de posiciones y cadenas leídas.

## Lo que no se afirma

- Que los escenarios predigan lo que va a pasar, ni que sean consejo de nada. Es un cálculo reproducible sobre una foto
  de la cadena, con supuestos publicados.
- Que una copia en git sea una prueba absoluta: el dueño del repositorio podría reescribir su historial. Es un testigo
  más, fuera del servidor.
- Validación CMVP de las implementaciones (@noble, código abierto).
