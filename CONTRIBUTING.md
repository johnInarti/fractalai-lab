# Contributing / Cómo contribuir

[English](#english) · [Español](#español)

---

## English

The most valuable contribution is **breaking something**. The second most valuable is **reproducing
something** we claim, on a machine we do not control. Both count, both get public credit.

### Where the work lives

| Repository | What you contribute there | License of your contribution |
|---|---|---|
| `fractalai-lab` (this repo) | Experiment proposals, red-team reports, reproduction reports, index evaluations, round reports, docs | CC BY 4.0 |
| [`pqc-readiness-action`](https://github.com/johnInarti/pqc-readiness-action) | Scanner fixes, false-positive fixes, national profiles, tests | Apache-2.0 |
| [`pqc-agentic-delegation-vectors`](https://github.com/johnInarti/pqc-agentic-delegation-vectors) | Independent verifiers in new languages, new conformance cases | Apache-2.0 |
| [`x402-payto-manifest-vectors`](https://github.com/johnInarti/x402-payto-manifest-vectors) | Independent verifiers, vectors for open ambiguities | Apache-2.0 |
| [`fractal-learner`](https://github.com/johnInarti/fractal-learner) | Re-execution reports (E8), determinism attacks | MIT |

This file is the contribution guide for all five. Issues labeled `good first issue` are the place to start.

### Start in 10 minutes

1. Pick an issue labeled [`good first issue`](https://github.com/johnInarti/fractalai-lab/labels/good%20first%20issue)
   (or any issue in the repos above). Comment "I'll take this" so two people don't duplicate it. If you go
   quiet for 14 days the issue is freed again; no hard feelings.
2. The fastest real contribution: reproduce **E8**. Install Rust, clone
   [`fractal-learner`](https://github.com/johnInarti/fractal-learner), run the one command in its README
   (~3 minutes) and file the "Re-execution report" form, **whether it matches or not**. Today the count of
   independent reproductions is **zero**. Yours would be the first.
3. Ask anything in Discussions (once enabled) or in the issue itself. Spanish or English.

### How experiments work

Every experiment has an ID (E1, E2, …), a row in [`experimentos/REGISTRO.md`](experimentos/REGISTRO.md) and
one of four states: **Designed → Under red-team → In production / Published**.

1. **Propose** with the "Experiment proposal" template: the claim, how anyone can verify it without asking
   us, what would prove it wrong, and the artifact (repo, vectors, binary).
2. A maintainer assigns an ID and the state **Designed**.
3. Nothing moves to **Published** until it passes red-team rounds with a **GO** verdict.

### How red-team rounds work

The method is in [`pruebas-de-ataque/README.md`](pruebas-de-ataque/README.md). In short:

- **The attacker did not build the piece.** If you wrote the code, you can't red-team it in that round.
- **Sabotage:** break the code on purpose, one line at a time; a test suite that stays green after a sabotage is a finding.
- **Full suite**, not a subset, on more than one runtime version where it applies.
- **Verdict per round:** GO or NO-GO, with findings by severity (critical, high, medium, low).
- **Everything is published**, NO-GO verdicts included.

You can run a round on your own: open a "Red-team finding" issue per finding, or one issue that summarizes a
full round. If the finding could harm someone when published, follow [`SECURITY.md`](SECURITY.md) instead.

### How credit is given

- Your name (or handle, or "anonymous" if you prefer) goes in **the round report**, in the **"External credit" section
  of the registry** for that experiment, and in [`CONTRIBUTORS.md`](CONTRIBUTORS.md), with a link to your
  issue or PR.
- For test vectors and Internet-Draft work, substantive contributors are named in the **Acknowledgments**
  section of the draft and in the vectors' README. Co-authorship of an Internet-Draft is decided case by case
  on substance (text you wrote that stays in the draft), not on volume; we say that up front so nobody is
  surprised.
- Reproduction reports count **whether they match or not**. A mismatch is the most valuable report.
- We never take a finding and fix it silently. If your issue led to a change, the commit or PR links to it.

### Sign-off (DCO)

Every commit in a pull request must carry a `Signed-off-by` line, certifying the
[Developer Certificate of Origin 1.1](https://developercertificate.org/):

```sh
git commit -s -m "scanner: do not match X448 inside hex literals"
```

Use a real name or a stable public handle. We do not require a CLA.

### Pull requests

- One topic per PR. Link the issue (`Fixes #12`).
- **Tests first:** a bug fix comes with a test that fails before the fix and passes after it. For the
  scanner, run `node test/suite.mjs` (Node 20 and 22) and say so in the PR.
- **No silent output changes.** The scanner's golden outputs (`test/golden/`) must stay byte-identical unless
  the PR explains why they change.
- **Quotes need sources.** Anything in a national profile or the deprecation calendar needs a verbatim quote,
  section, page and https URL of the official document, plus the date you read it.
- Keep dependencies at zero where the project has zero (the scanner uses only Node built-ins on purpose).

### Review expectations

- First response on an issue or PR within **5 business days**. Review of a ready PR within **10 business days**.
  The lab is run by one founder today; if we miss these, ping the thread.
- Review is about evidence: "what input shows this?" is the most common review comment. It is not personal.
- We may decline a PR that is correct but out of scope. We will say why.

### What we do NOT accept

- Attacks on production services (FractalAI's or anyone else's), or findings obtained that way.
- Unverifiable claims: performance, security or compliance statements without an input someone else can run.
- Words like "compliant", "certified", "quantum-proof" or "CNSA 2.0 compliant" applied to our artifacts.
  We don't claim them and we don't accept text that does.
- Code without tests, or tests that only exercise the happy path of a verifier.
- New runtime dependencies in the scanner.
- Generated text submitted without the contributor having checked it. If you used an AI tool, that's fine;
  say so in the PR and make sure every quote and number was verified by you against its source.
- Anything about tokens, prices, trading or investment. This repository has none of that, on purpose.
- Mass-opened issues or PRs (for example, one per file found by a tool) and contributions made only to
  inflate counts for a program or event.

### Conduct

This project follows the [Contributor Covenant 2.1](CODE_OF_CONDUCT.md). Reports to
**helloinvestor@fractalai.net.co**, subject "Conduct".

---

## Español

La contribución más valiosa es **romper algo**. La segunda, **reproducir algo** que afirmamos, en una máquina
que no controlamos. Las dos cuentan y las dos reciben crédito público.

### Dónde vive el trabajo

Ver la tabla de arriba: este repositorio recibe propuestas de experimentos, informes de ataque, reportes de
reproducción y evaluaciones del índice (licencia CC BY 4.0). El código va a `pqc-readiness-action`,
`pqc-agentic-delegation-vectors`, `x402-payto-manifest-vectors` (Apache-2.0) y `fractal-learner` (MIT). Esta
guía vale para los cinco.

### Empezar en 10 minutos

1. Elija un *issue* con la etiqueta `good first issue` y comente «Lo tomo» para que nadie lo duplique. Si pasan
   14 días sin movimiento, el *issue* vuelve a quedar libre.
2. La contribución real más rápida: reproducir **E8**. Instale Rust, clone `fractal-learner`, corra el comando
   de su README (~3 minutos) y llene el formulario «Reporte de re-ejecución», **coincida o no**. Hoy hay
   **cero** reproducciones independientes: la suya sería la primera.
3. Pregunte lo que quiera en Discussions (cuando esté activo) o en el propio *issue*, en español o inglés.

### Cómo funcionan los experimentos

Cada experimento tiene un ID (E1, E2…), una fila en el [registro](experimentos/REGISTRO.md) y un estado:
**Diseñado → En pruebas de ataque → En producción / Publicado**. Se propone con la plantilla «Propuesta de
experimento»: la afirmación, cómo verificarla sin pedirnos nada, qué la refutaría y el artefacto. Nada pasa a
**Publicado** sin una ronda de ataque con veredicto **GO**.

### Cómo funcionan las rondas de ataque

El método está en [`pruebas-de-ataque/README.md`](pruebas-de-ataque/README.md): ataca quien no construyó la
pieza; se sabotea el código línea a línea y una suite que sigue verde es un hallazgo; suite completa; veredicto
GO o NO-GO con severidades; se publica todo, también los NO-GO. Puede hacer una ronda por su cuenta y abrir un
*issue* «Hallazgo de ataque». Si publicarlo puede dañar a alguien, siga [`SECURITY.md`](SECURITY.md).

### Cómo se da el crédito

- Su nombre (o usuario, o «anónimo» si lo prefiere) va en **el informe de la ronda**, en la **sección
  «Crédito externo» del registro** y en [`CONTRIBUTORS.md`](CONTRIBUTORS.md), con enlace a su *issue* o PR.
- En vectores y borradores IETF, quien aporte de forma sustantiva aparece en **Agradecimientos** del borrador
  y en el README de los vectores. La coautoría de un borrador se decide caso por caso según texto aportado que
  permanezca en el borrador; lo decimos desde el principio para que nadie se sorprenda.
- Los reportes de reproducción cuentan **coincidan o no**; el que no coincide es el más valioso.
- Nunca tomamos un hallazgo para corregirlo en silencio: el cambio enlaza su *issue*.

### Firma (DCO)

Cada commit de un PR lleva `Signed-off-by` (`git commit -s`), que certifica el
[Developer Certificate of Origin 1.1](https://developercertificate.org/). No pedimos CLA.

### Pull requests y revisión

Un tema por PR, enlazado a su *issue*; toda corrección trae una prueba que falla antes y pasa después; las
salidas *golden* del escáner no cambian sin explicación; toda cita de una guía nacional lleva texto literal,
sección, página, URL https y fecha de lectura; cero dependencias nuevas en el escáner. Respondemos un *issue*
o PR en **5 días hábiles** y revisamos un PR listo en **10 días hábiles**. Hoy el laboratorio lo lleva un
fundador: si nos pasamos, escriba en el hilo.

### Lo que NO aceptamos

Ataques a servicios en producción; afirmaciones no verificables; las palabras «cumple», «certificado»,
«a prueba de cuánticos» o «cumple CNSA 2.0» aplicadas a nuestros artefactos; código sin pruebas; dependencias
nuevas en el escáner; texto generado que el contribuidor no verificó (usar IA está bien si lo dice y comprobó
cada cita y cifra); nada sobre tokens, precios, trading o inversión; *issues* o PR masivos o hechos solo para
inflar conteos de un programa o evento.

### Conducta

Seguimos el [Contributor Covenant 2.1](CODE_OF_CONDUCT.md). Reportes a **helloinvestor@fractalai.net.co**,
asunto «Conducta».
