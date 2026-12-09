# Laboratorio PQC de FractalAI

**La prueba post-cuántica de la confianza digital.** Un laboratorio abierto para que las organizaciones de América Latina y Estados Unidos empiecen su migración post-cuántica con evidencia, no con promesas.

[English](README.en.md)

## Cómo funciona este laboratorio

1. **Primero la prueba.** Cada experimento se publica con su estado real, sus artefactos y la forma de verificarlo sin pedirnos nada.
2. **Después, el ataque.** Ningún experimento se declara listo hasta pasar rondas de pruebas de ataque (red team). Publicamos también los veredictos **NO-GO**.
3. **Luego, la invitación.** Quien quiera revisar, atacar o usar el trabajo puede hacerlo aquí, en abierto.

No hay tokens, no hay venta de criptoactivos y no hay precios en este repositorio.

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| [`experimentos/`](experimentos/REGISTRO.md) | Registro de experimentos: estado, artefacto público y cómo verificarlo. |
| [`pruebas-de-ataque/`](pruebas-de-ataque/README.md) | Método de red team y el índice de rondas con su veredicto. |
| [`CONTRIBUIR.md`](CONTRIBUIR.md) | Cómo revisar o atacar un experimento y cómo reportar un hallazgo. |
| [`SECURITY.md`](SECURITY.md) | Divulgación responsable. |

## Estado honesto, hoy

- Firmamos evidencia con **ML-DSA-65** (FIPS 204, nivel 3 de NIST). Los recibos en producción llevan además **SLH-DSA-SHA2-128f** (FIPS 205) y **Ed25519**: tres firmas independientes.
- **ML-DSA-87** y la salida **CycloneDX 1.7** están **en pruebas de ataque**. Ninguno está listo.
- La biblioteca criptográfica que usamos (`@noble/post-quantum`) **no es un módulo validado CMVP**. Por eso no afirmamos cumplimiento CNSA 2.0.
- Nuestras llaves de firma **todavía no están ancladas** en un registro público.
- El equipo es **un fundador**. No tenemos clientes, casos publicados ni certificaciones.

## Hacia dónde va

Un **registro público de transparencia post-cuántica** (en la línea de SCITT, RFC 9943, con recibos COSE, RFC 9942, y firmas ML-DSA en COSE, RFC 9964) para tres cosas:

- **A. Postura criptográfica verificable en el tiempo.** Un inventario criptográfico (CBOM) fechado y firmado que permite demostrar que se estaba protegido en una fecha dada.
- **B. Identidad y delegación post-cuántica para agentes de IA.** Firmas de pagos y decisiones de agentes que deben valer durante décadas.
- **C. Evidencia que sobrevive décadas.** Volver a sellar registros de vida larga con doble firma post-cuántica.

Hoy esto es **diseño**. Se construirá en abierto, en este repositorio.

## Participar

| Nivel | Qué recibe | Qué aporta |
|---|---|---|
| **Comunidad** (gratis) | Escáner abierto, guías y vectores de prueba. | Uso y comentarios, si quiere. |
| **Revisor** | Crédito público en el informe de la ronda que revisó. | Una revisión o un ataque a un experimento concreto. |
| **Pionero** (cohorte pequeña) | Diagnóstico completo con evidencia firmada y 6 semanas de acompañamiento, sin costo. | Un caso anonimizado y retroalimentación honesta. |
| **Aliado** (integradores) | Uso de la metodología y de la firma de evidencia en sus proyectos. | Reparto de ingresos acordado por proyecto. |
| **Socio fundador** | Silla en el consejo técnico y coautoría de guías. | Contribución anual acordada con cada socio, con factura. |

Contacto: **helloinvestor@fractalai.net.co**, asunto «Laboratorio PQC». O abra un *issue* en este repositorio.

## Trabajo público relacionado

- Escáner PQC (GitHub Action, Apache-2.0): [johnInarti/pqc-readiness-action](https://github.com/johnInarti/pqc-readiness-action)
- Vectores del borrador IETF de delegación agéntica post-cuántica: [johnInarti/pqc-agentic-delegation-vectors](https://github.com/johnInarti/pqc-agentic-delegation-vectors)
- Vectores del manifiesto de pago x402: [johnInarti/x402-payto-manifest-vectors](https://github.com/johnInarti/x402-payto-manifest-vectors)
- Entrenamiento determinista reproducible: [johnInarti/fractal-learner](https://github.com/johnInarti/fractal-learner)
- Página del laboratorio: https://fractalai.net.co/lab

---

Textos bajo [CC BY 4.0](LICENSE). John Romo, CEO de FractalAI y KPITAPP.
