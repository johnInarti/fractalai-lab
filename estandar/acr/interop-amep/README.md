# ACR → AMEP interoperability run: published hashes / hashes publicados

**EN.** This folder publishes only hashes, not data. It lets anyone check, later,
that the 24 AMEP packets and the expected outcomes FractalAI sent to the AMEP
author (Staford Titus Selvaraj) are the same files used in the run reported in
draft-romo-scitt-agentic-commerce-receipts-01 (Implementation Status).

- `expected_nuevo.json` (expected outcomes, written before the run):
  `4f2c63b3d510e2c830eb136ac604cccdae0ab460098b08b913538b76a7d26192`
- Delivered archive `staford-amep-24.tar.gz`:
  `2edb7cd54fcc8746878f5d422265712240891666ff62433a987aca114921c547`
- `SHA256SUMS`: sha256 of every file inside the archive.

Honest limit: the expected outcomes were hashed on 2026-12-13 22:30:35 UTC and the
run started 2026-12-14 04:34 UTC, but those are local file times. This commit is
the first public record of the hash; it proves the files have not changed since
this commit, not when they were written. The packets come from our adapter
(FractalAI code); nothing here is an AMEP conformance claim.

**ES.** Esta carpeta publica solo hashes, no datos. Sirve para que cualquiera
compruebe después que los 24 paquetes AMEP y los resultados esperados que
FractalAI envió al autor de AMEP son los mismos de la corrida citada en la -01.
Límite honesto: las horas del 13 y 14-dic son locales; este commit es el primer
registro público del hash y prueba que no han cambiado desde aquí, no cuándo se
escribieron. Los paquetes salen de nuestro adaptador; no se afirma conformidad
con AMEP.
