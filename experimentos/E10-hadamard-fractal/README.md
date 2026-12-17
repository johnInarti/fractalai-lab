# E10 — Rotación fractal de Walsh–Hadamard para cuantizar un LLM / Fractal Walsh–Hadamard rotation for LLM quantization

[Español](#español) · [English](#english)

**Estado / Status:** medido el 17-dic-2026 con pre-registro · **Validaciones independientes / Independent validations: 0**

---

## Español

### La pregunta
¿Sirve lo fractal para hacer modelos de IA más livianos? Medimos cuatro veces que los pesos de un LLM **no** son autosimilares: se comportan como una matriz barajada. Por eso probamos otra idea. En vez de *representar* los pesos con un fractal, los *rotamos* con una matriz fractal: la de Hadamard de Sylvester, H₂ₙ = H₂ ⊗ Hₙ.

Esa matriz tiene cuatro propiedades útiles:
- es autosimilar por construcción;
- sus entradas son ±1;
- se calcula con aritmética entera exacta;
- se aplica en O(n log n).

Con signos aleatorios D se cumple W·x = (W·D·H)(Hᵀ·D·x). La salida no cambia, y los pesos rotados quedan sin valores atípicos.

### Qué hicimos
- **Reglas fijadas antes de medir:** [`PREREGISTRO.md`](PREREGISTRO.md), sha256 `236ece55…5d6f`. El archivo no se tocó después.
- **Modelo:** Qwen3.5-0.8B-Base, revisión fija `dc7cdfe2`. Se tocan las 186 capas lineales.
- **Corpus:** wikitext-2 (público) y un corpus de control privado.
- **Métrica:** NLL por token.
- **Control de sabotaje:** rotar sin deshacer la rotación. Debe destrozar el modelo, y lo destrozó (+12 nats). Así sabemos que la medición detecta un error.

### Resultado (wikitext-2, Δ frente a f32 = 2,7226 nats; menos es mejor)

| Método | Bits por peso | Sin rotar | Rotado (fractal) |
|---|---|---|---|
| NF4 | 4,125 | +0,091 | +0,091 |
| NF3 | 3,125 | +0,508 | +0,555 |
| INT3 | 3,125 | +1,059 | **+0,765** |
| Ternario | 1,71 | +9,60 | **+7,30** |

- **R1, «la rotación ayuda»:** se cumple en INT3 y en ternario. No se cumple en NF4 ni en NF3.
- **R2, «3 bits con la calidad de 4»:** no se cumple.
- **R3, «ternario sin reentrenar a menos de 1 nat»:** no se cumple.

**Lectura honesta.** La rotación fractal hace su trabajo: vuelve gaussianos los pesos. Pero la tabla NormalFloat ya está hecha para pesos gaussianos. Con redondeo al valor más cercano, la rotación sola **no** rompe la barrera de 4 bits. Para bajar de ahí, la literatura añade tres cosas que aquí no están:
- redondeo con la Hessiana (GPTQ/LDLQ);
- códigos vectoriales (rejilla E8, trellis);
- entrenar con la estructura desde el principio.

Ese es nuestro siguiente experimento.

### Hágase validador de E10
Un experimento no vale porque lo digamos nosotros, sino porque otro lo repite en una máquina que no controlamos. **Cuenta coincida o no.**

```sh
git clone https://github.com/johnInarti/fractalai-lab && cd fractalai-lab/experimentos/E10-hadamard-fractal
uv run --no-project --with pyarrow --with huggingface_hub python -I preparar_wikitext.py   # debe decir «OK: idéntico»
uv run --no-project --with torch --with transformers --with huggingface_hub python -I medir.py --prueba
uv run --no-project --with torch --with transformers --with huggingface_hub python -I medir.py
```

- Descarga unos 1,6 GB (el modelo) y usa 6 GB de RAM.
- En una Mac M1 tarda unas 3 horas. En una GPU, minutos.
- Sin el corpus privado, mide solo wikitext. Es lo esperado.

**Criterio de coincidencia.** Es coma flotante, así que no exigimos bit a bit:
- `referencia_f32` entre 2,7176 y 2,7276 (±0,005);
- cada Δref a ±0,02 de nuestra tabla;
- los mismos veredictos R1 a R3 sobre wikitext.

Deje el resultado en el formulario [Reporte de reproducción](https://github.com/johnInarti/fractalai-lab/issues/new/choose) y adjunte su `results.json`. Su nombre entra en el [registro](../REGISTRO.md) y en [`CONTRIBUTORS.md`](../../CONTRIBUTORS.md).

### Reto abierto
Bajar a **3,125 bits por peso** con una NLL en wikitext de **2,8435 o menos** (NF4 + 0,03), sin reentrenar, con este mismo arnés. Nosotros no lo logramos.

Ideas que la literatura sugiere: LDLQ, E8, varias semillas de signos, rotación aprendida (SpinQuant). Abra una «Propuesta de experimento» **antes** de medir, con sus reglas. Si gana, el resultado lleva su nombre.

### Lo que no afirmamos
- Una sola semilla de signos, un modelo y un corpus público. No generaliza sin más.
- La rotación no es idea nuestra: viene de QuaRot, QuIP# y SpinQuant. Lo nuestro es la medición con reglas previas y el sabotaje.

---

## English

### The question
Can fractals make AI models lighter? We measured four times that LLM weights are **not** self-similar: they behave like a shuffled matrix. So we tested a different idea. Instead of *representing* weights with a fractal, we *rotate* them with a fractal matrix: Sylvester's Hadamard, H₂ₙ = H₂ ⊗ Hₙ.

That matrix has four useful properties:
- it is self-similar by construction;
- its entries are ±1;
- it is computed with exact integer arithmetic;
- it applies in O(n log n).

With random signs D, W·x = (W·D·H)(Hᵀ·D·x) holds. The output does not change, and the rotated weights have no outliers.

### What we did
- **Rules fixed before measuring:** [`PREREGISTRO.md`](PREREGISTRO.md), sha256 `236ece55…5d6f`. The file was never edited afterwards.
- **Model:** Qwen3.5-0.8B-Base at pinned revision `dc7cdfe2`. All 186 linear layers are touched.
- **Corpora:** wikitext-2 (public) and a private control corpus.
- **Metric:** NLL per token.
- **Sabotage control:** rotate without undoing the rotation. It must wreck the model, and it did (+12 nats). That shows the measurement catches an error.

### Result (wikitext-2, Δ vs f32 = 2.7226 nats; lower is better)

| Method | Bits per weight | Plain | Rotated (fractal) |
|---|---|---|---|
| NF4 | 4.125 | +0.091 | +0.091 |
| NF3 | 3.125 | +0.508 | +0.555 |
| INT3 | 3.125 | +1.059 | **+0.765** |
| Ternary | 1.71 | +9.60 | **+7.30** |

- **R1, "rotation helps":** holds for INT3 and ternary. It does not hold for NF4 or NF3.
- **R2, "3 bits at 4-bit quality":** fails.
- **R3, "ternary without retraining under 1 nat":** fails.

**Honest reading.** The fractal rotation does its job: it makes the weights Gaussian. But a NormalFloat table is already built for Gaussian weights. With round-to-nearest, rotation alone does **not** break the 4-bit barrier. To go lower, the literature adds three things that are not here:
- Hessian-aware rounding (GPTQ/LDLQ);
- vector codes (E8 lattice, trellis);
- training with the structure from the start.

That is our next experiment.

### Become an E10 validator
An experiment does not count because we say so. It counts because someone else repeats it on a machine we don't control. **It counts whether it matches or not.**

```sh
git clone https://github.com/johnInarti/fractalai-lab && cd fractalai-lab/experimentos/E10-hadamard-fractal
uv run --no-project --with pyarrow --with huggingface_hub python -I preparar_wikitext.py   # must print "OK: identical"
uv run --no-project --with torch --with transformers --with huggingface_hub python -I medir.py --prueba
uv run --no-project --with torch --with transformers --with huggingface_hub python -I medir.py
```

- It downloads about 1.6 GB (the model) and uses 6 GB of RAM.
- It takes about 3 hours on an M1 Mac, and minutes on a GPU.
- Without the private corpus it measures wikitext only. That is expected.

**Match criterion.** This is floating point, so we do not require bit-for-bit equality:
- `referencia_f32` between 2.7176 and 2.7276 (±0.005);
- every Δref within ±0.02 of our table;
- the same R1 to R3 verdicts on wikitext.

File the [Reproduction report](https://github.com/johnInarti/fractalai-lab/issues/new/choose) and attach your `results.json`. Your name goes into the [registry](../REGISTRO.md) and [`CONTRIBUTORS.md`](../../CONTRIBUTORS.md).

### Open challenge
Reach **3.125 bits per weight** with a wikitext NLL of **2.8435 or less** (NF4 + 0.03), without retraining, on this same harness. We did not manage it.

Ideas the literature suggests: LDLQ, E8, several sign seeds, a learned rotation (SpinQuant). Open an "Experiment proposal" **before** measuring, with your rules. If you win, the result carries your name.

### What we do not claim
- One sign seed, one model and one public corpus. It does not generalize on its own.
- The rotation is not our idea: it comes from QuaRot, QuIP# and SpinQuant. Our part is measuring with prior rules plus the sabotage control.
