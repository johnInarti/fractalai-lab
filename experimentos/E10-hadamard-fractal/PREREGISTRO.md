# Pre-registro — «Rotación fractal de Walsh–Hadamard + cuantización» (17-dic-2026)

Escrito ANTES de medir. No se toca después; las desviaciones van en INFORME.md.

## Hipótesis
Los pesos de un LLM NO son autosimilares (medido 28-nov: reconstrucción fractal = matriz barajada).
La forma matemáticamente correcta de usar lo fractal no es REPRESENTAR los pesos con un fractal,
sino ROTARLOS con una matriz fractal: la de Hadamard de Sylvester, H_{2n} = H_2 ⊗ H_n (autosimilar por
construcción, entradas ±1, aritmética entera exacta, aplicable en O(n log n)). Con signos aleatorios D,
W·x = (W D H)(Hᵀ D x): la salida es idéntica en aritmética exacta y los pesos rotados son «incoherentes»
(sin valores atípicos), lo que debería permitir menos bits con la misma calidad (QuaRot, QuIP#, SpinQuant).

## Montaje (igual que research/quant-phi)
Qwen3.5-0.8B-Base @dc7cdfe2, 186 nn.Linear, corpus control FANE v1 (37 ventanas) y wikitext-2 test (60),
ventana 1024, MPS, NLL media por token. Simulación: Ŵ = Q(W·D·H)·Hᵀ·D (equivale a servir con la entrada rotada).
Bloques de Hadamard de 128 alineados con el grupo de 128 (H_2^{⊗7}); variante «big» con el mayor bloque
potencia de 2 que divide la dimensión de entrada. D: signos aleatorios fijos (semilla 0).
Todos los métodos, rotados y sin rotar, usan la MISMA búsqueda de recorte por grupo (c ∈ {1,0.95,…,0.6}, mínimo ECM).
Bits/peso = b + 16/128 (escala fp16 por grupo). La rotación no añade bits (D por semilla, H fija).

Métodos: plain/had × {nf4, nf3, int3, tern}; had_big × {nf3, tern}; sabotaje = had_nf4 SIN deshacer la rotación.

## Reglas de victoria
- R1 (la rotación ayuda): para cada formato, had − plain < 0 con IC95 bootstrap emparejado por ventana que excluye 0, en LOS DOS corpus.
- R2 (ruptura de bits): algún método de 3 bits rotado (had_nf3, had_int3, had_big_nf3) queda ≤ plain_nf4 + 0,03 nats en LOS DOS corpus → misma calidad con ~24 % menos bits.
- R3 (ternario sin reentrenar): had_tern o had_big_tern con NLL − referencia < 1,0 nats en los dos corpus.
- Control: el sabotaje debe empeorar mucho (> +1 nat). Si no, el experimento no vale.
