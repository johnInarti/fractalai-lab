# Independent reproduction of tritify (Pelloran) — 17 Dec 2026

**Verdict: MATCH 8/8, character for character.** The rules were pre-registered before running (sha256 0f6933c3…d17f).

- Subject: pelloran-inc/tritify @ db52e0c3d5cc3fbd1771fe7fa8f595a4b1266ae5 (Apache-2.0), REPRODUCE.md.
- Model: Qwen/Qwen2.5-0.5B-Instruct @ 7ae55760. The sha256 of every file is in qwen-sha256.txt.
- Environment: Apple Silicon Mac → colima VM (vz, Linux aarch64, 6 vCPU) → rust:1.90.0 container. Backends: portable and neon. No GPU.

| ID | What | Hash | Match? |
|---|---|---|---|
| A1 | Ternary GEMM 64×768×768 | de67ba75… | Yes |
| A2 | Backend probe | 781285bb… (portable, neon) | Yes |
| A3 | Synthetic decoder, 4 backends | 8109ebad… | Yes |
| B1 | Qwen, fixed request, 4 backends | d0f296c4… ("The capital of France is Paris.") | Yes |
| B2 | Same, against your ARM-written reference | d0f296c4… | Yes |
| B3 | Input embedding hash | 98166930… | Yes |
| B4 | Qwen conversion + fidelity | 69b33985… (32/32 argmax = float) | Yes |
| B5 | Qwen, 512 tokens, 1 thread = multithread | 6c139feb… (509/512 argmax = float) | Yes |

## Observations for the authors (none of these is a bug)
1. On Linux aarch64 inside the VM, the `neon` backend was SLOWER than `portable`:
   - probe: 13.2 ms vs 7.6 ms per call;
   - B2: 7.4 s vs ~4.3 s.

   `auto` picked `portable`, so it behaves correctly.
2. The transformed model is ~1.15 GiB packed (20 bit/weight), against 942 MiB in BF16.
3. Multithreading gave 1.91× on 6 cores (B5).

## Deviations from the pre-registration
- B3 is printed by B1, not by B2. The hash is the same.
- The first attempt (23:04Z) could not run: a TLS reset during `git clone` inside the VM. Source and model were then fetched on the host and run only inside the VM. That attempt produced no hashes.

## Receipt (triple signature)
- `informe.canonico.json`: sha256 1177bab85221447452082de1888897f1c9b39e6fd343f148b1432f9ad36b7eff.
- `recibo.json`: three signatures over the canonical bytes, with context "fractalai-lab/recibo/v1":
  - ML-DSA-65 (FIPS 204);
  - SLH-DSA-SHA2-128f (FIPS 205);
  - Ed25519.

  **The receipt is valid only if all three signatures verify.**
- `llaves-lab-v1.json`: the FractalAI Lab public keys, v1.
- To verify, run `npm i @noble/post-quantum@0.6.1 @noble/curves@2.2.0 && node verificar3.mjs informe.canonico.json recibo.json llaves-lab-v1.json`. Expected output: `RECIBO VÁLIDO (3/3)`.
- Changing one byte of the report invalidates all three signatures.
