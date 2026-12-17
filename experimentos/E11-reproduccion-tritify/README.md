# E11 — Reproducción independiente de tritify / Independent reproduction of tritify

**Veredicto / Verdict: COINCIDE 8/8 · MATCH 8/8**, carácter a carácter / character for character.

Reproducimos en Linux aarch64 las huellas publicadas en el `REPRODUCE.md` de [pelloran-inc/tritify](https://github.com/pelloran-inc/tritify), en el commit `db52e0c3`. tritify es un motor de inferencia de Pelloran con aritmética entera exacta.
We reproduced, on Linux aarch64, the hashes published in the `REPRODUCE.md` of [pelloran-inc/tritify](https://github.com/pelloran-inc/tritify) at commit `db52e0c3`. tritify is Pelloran's exact-integer inference engine.

- Informe / Report: [INFORME.md](INFORME.md) · [INFORME.en.md](INFORME.en.md)
- Reglas fijadas antes de correr / Pre-registered rules: [PREREGISTRO.md](PREREGISTRO.md)
- Salidas completas / Full outputs: [salidas/](salidas/)
- Recibo con firma triple / Triple-signature receipt (ML-DSA-65 + SLH-DSA-SHA2-128f + Ed25519): [recibo.json](recibo.json) sobre/over [informe.canonico.json](informe.canonico.json), con las llaves públicas del laboratorio / with the lab public keys [llaves-lab-v1.json](llaves-lab-v1.json).

```sh
npm i && npm run verificar   # → RECIBO VÁLIDO (3/3)
```

**Validez / Validity.** El recibo solo es válido si las tres firmas verifican. Cambiar un byte del informe invalida las tres.
The receipt is valid only if all three signatures verify. Changing one byte of the report invalidates all three.

**Lo que no afirmamos / What we do not claim**
- Solo probamos los backends de CPU; no hubo GPU.
- No probamos OLMoE, SAM ni la corrida distribuida de GLM-4.5-Air.
- No tenemos relación comercial con Pelloran.

- CPU backends only; no GPU was tested.
- We did not test OLMoE, SAM or the distributed GLM-4.5-Air run.
- We have no commercial relationship with Pelloran.
