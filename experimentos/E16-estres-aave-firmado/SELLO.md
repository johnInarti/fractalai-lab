# E16 — sello del prerregistro / preregistration seal

ES: Aquí se publica SOLO la huella SHA-256 del prerregistro de E16 (14 días, desde el 27-dic-2026 00:15 UTC), sellada en OpenTimestamps antes de empezar. El texto del prerregistro, el verificador y los datos se publicarán en esta carpeta más adelante; cualquiera podrá comprobar que `sha256(PREREGISTRO.md)` coincide con esta huella y con los sellos `.ots` (calendarios públicos de OpenTimestamps, anclados en Bitcoin).

EN: This publishes ONLY the SHA-256 fingerprint of the E16 preregistration (14 days, starting 2026-12-27 00:15 UTC), sealed with OpenTimestamps before the start. The preregistration text, the verifier and the data will be published in this folder later; anyone can check that `sha256(PREREGISTRO.md)` matches this fingerprint and the `.ots` seals (public OpenTimestamps calendars, anchored in Bitcoin).

Comprobar / check: `shasum -a 256 -c PREREGISTRO.sha256` · `ots verify PREREGISTRO.md.ots-calendar-b` (renombrar a `PREREGISTRO.md.ots` / rename to `PREREGISTRO.md.ots`).
