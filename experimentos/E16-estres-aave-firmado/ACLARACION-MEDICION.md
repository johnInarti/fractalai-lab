# E16 · Aclaración sobre cómo se mide el prerregistro

*English below.*

**Fecha:** 27-dic-2026 (UTC). **Se añadió con el periodo ya empezado**, después de publicarse el informe del día 1 y antes
del día 2. La fecha la declaramos nosotros; la que se puede comprobar es la del commit que publica este fichero.

[`PREREGISTRO.md`](PREREGISTRO.md) no cambia: sigue siendo el texto vinculante, con el sha256 sellado `0278e158…388926`.
Esta aclaración no cambia hipótesis, umbrales ni periodo. Solo hace la medición más estricta.

**Por qué.** Una ronda de ataque, hecha por un agente de IA del mismo operador (no es una auditoría externa), mostró que
`reproducir.mjs` daba C1 por cumplido aunque los 14 informes se hubieran generado todos el último día. H1 dice que el servicio «publica cada día un informe nuevo», con días en UTC.

**Cómo se mide desde ahora:**

- **C1.** Un día cuenta solo si la fecha UTC de `generated_at`, firmada en el informe, es la del propio informe. Un
  informe generado otro día se trata como un día sin informe: NO CUMPLE, no NO-GO.
- **C2.** El `prev` se mira en lo firmado, además de en la línea de ancla. Si el informe anclado firma un `prev` que no
  encadena, es NO-GO. Si algún resumen no se pudo leer, no da CUMPLE.
- **C1 a C4.** Ninguno da CUMPLE antes de que acabe el periodo. Un incumplimiento definitivo puede salir antes.

**Lo que ya se sabía al escribir esto.** El resultado del día 1: su informe firma `generated_at` = 2026-12-27 00:22:18 UTC y
cumple la regla. De los días 2 a 14 no existía ninguno.

**Límite.** `generated_at` lo declara el operador. Esta regla detecta un relleno tardío con la hora verdadera, no una hora
falsa.

---

# E16 · Clarification on how the pre-registration is measured

**Date:** 27-Dec-2026 (UTC). **Added after the period had started**, after the day 1 report was published and before day 2.
We declare this date ourselves; the one you can check is that of the commit that publishes this file.

[`PREREGISTRO.md`](PREREGISTRO.md) does not change: it is still the binding text, with the sealed sha256 `0278e158…388926`.
This clarification changes no hypothesis, threshold or period. It only makes the measurement stricter.

**Why.** An attack round, run by an AI agent of the same operator (not an external audit), showed that `reproducir.mjs`
passed C1 even if all 14 reports had been generated on the last day. H1 says that the service "publishes a new report every day", with days in UTC.

**How it is measured from now on:**

- **C1.** A day only counts if the UTC date of `generated_at`, signed in the report, is the report's own date. A report
  generated on another day is treated as a day without a report: FAIL, not NO-GO.
- **C2.** `prev` is checked in the signed data as well as in the anchor line. If the anchored report signs a `prev` that does
  not chain, it is a NO-GO. If any summary could not be read, it does not pass.
- **C1 to C4.** None passes before the period is over. A definitive failure may show earlier.

**What was already known when writing this.** The day 1 result: its report signs `generated_at` = 2026-12-27 00:22:18 UTC and
meets the rule. None of the reports for days 2 to 14 existed.

**Limit.** `generated_at` is declared by the operator. This rule detects a late fill with the true time, not a false time.
