# Security policy / Política de seguridad

## English

### Scope

This policy covers the public FractalAI lab artifacts:

- this repository (`johnInarti/fractalai-lab`);
- [`johnInarti/pqc-readiness-action`](https://github.com/johnInarti/pqc-readiness-action) (the PQC scanner);
- [`johnInarti/pqc-agentic-delegation-vectors`](https://github.com/johnInarti/pqc-agentic-delegation-vectors);
- [`johnInarti/x402-payto-manifest-vectors`](https://github.com/johnInarti/x402-payto-manifest-vectors);
- [`johnInarti/fractal-learner`](https://github.com/johnInarti/fractal-learner).

### How to report

1. Use **Security → Report a vulnerability** on the affected repository (GitHub private vulnerability
   reporting), or email **helloinvestor@fractalai.net.co** with the subject "Security".
2. Include: the artifact and version or commit, the input, what you expected, what you got, and why it
   matters (for example: "the verifier says VALID for a receipt whose ML-DSA-65 signature was removed").
3. **Do not publish** until we agree a date. We acknowledge within **5 business days** and aim to agree a
   disclosure date within 30 days. If we go silent for 30 days, you may publish.

### Public issue or private report?

| Finding | Where |
|---|---|
| A verifier accepts something it must reject (signature, downgrade, rollback, key binding) | **Private** report |
| A way to make the scanner execute code, exfiltrate data or hang a CI runner | **Private** report |
| A false positive or false negative in the scanner | Public issue (red-team template) |
| A wrong vector, a typo in a quote, a non-reproducible result | Public issue |

When in doubt, report privately. We would rather move a report to public than the reverse.

### Rules of engagement (safe harbor)

- Test **only public artifacts and local copies**. Do not attack FractalAI production services
  (`fractalai.net.co` and its APIs) or any third party's systems. Findings obtained that way are not accepted.
- Do not access, modify or keep data that is not yours. Do not run denial-of-service tests.
- If you follow these rules in good faith, we will not pursue or support legal action against you for
  the research, and we will say so publicly if asked.

### Credit

With your permission, we credit you by name (or handle) in the round report, in the experiment registry
and in [`CONTRIBUTORS.md`](CONTRIBUTORS.md). **There is no bug bounty and no payment.**

## Español

**Alcance:** este repositorio y los cuatro repositorios públicos listados arriba.

**Cómo reportar:** use **Security → Report a vulnerability** del repositorio afectado (reporte privado de
GitHub), o escriba a **helloinvestor@fractalai.net.co** con el asunto «Seguridad». Incluya artefacto y
versión, entrada, resultado esperado, resultado obtenido y por qué importa. **No lo publique** hasta que
acordemos una fecha: respondemos en un máximo de **5 días hábiles** y buscamos acordar la fecha en 30 días;
si pasan 30 días sin respuesta, puede publicarlo.

**¿Issue público o reporte privado?** Si un verificador acepta algo que debe rechazar, o el escáner puede
ejecutar código, filtrar datos o colgar un runner: **privado**. Falsos positivos o negativos del escáner,
vectores erróneos o resultados que no se reproducen: *issue* público. En caso de duda, privado.

**Reglas:** pruebe solo artefactos públicos y copias locales. No ataque los servicios en producción de
FractalAI ni de terceros, ni haga pruebas de denegación de servicio. Si sigue estas reglas de buena fe, no
emprenderemos ni apoyaremos acciones legales contra usted por la investigación.

**Crédito:** con su permiso, su nombre aparece en el informe de la ronda, en el registro y en
[`CONTRIBUTORS.md`](CONTRIBUTORS.md). **No hay programa de recompensas ni pagos.**
