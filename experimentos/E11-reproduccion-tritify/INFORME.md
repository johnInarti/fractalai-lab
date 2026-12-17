# Reproducción independiente de tritify (Pelloran) — 17-dic-2026

**Veredicto: COINCIDE 8/8, carácter a carácter.** Pre-registro escrito antes de correr (sha256 0f6933c3…d17f).

- Objeto: pelloran-inc/tritify @ db52e0c3d5cc3fbd1771fe7fa8f595a4b1266ae5 (Apache-2.0), REPRODUCE.md.
- Modelo: Qwen/Qwen2.5-0.5B-Instruct @ 7ae55760 (sha256 de cada archivo en qwen-sha256.txt).
- Entorno: Mac Apple Silicon → VM colima (vz, Linux aarch64, 6 vCPU) → contenedor rust:1.90.0. Backends portable y neon; sin GPU.

| ID | Qué | Huella | ¿Coincide? |
|---|---|---|---|
| A1 | GEMM ternario 64×768×768 | de67ba75… | Sí |
| A2 | Sonda de backends | 781285bb… (portable, neon) | Sí |
| A3 | Decodificador sintético, 4 backends | 8109ebad… | Sí |
| B1 | Qwen, petición fija, 4 backends | d0f296c4… («The capital of France is Paris.») | Sí |
| B2 | Igual, contra su referencia escrita en ARM | d0f296c4… | Sí |
| B3 | Huella del embedding de entrada | 98166930… | Sí |
| B4 | Conversión de Qwen + fidelidad | 69b33985… (32/32 argmax = float) | Sí |
| B5 | Qwen 512 tokens, 1 hilo = multihilo | 6c139feb… (509/512 argmax = float) | Sí |

## Observaciones útiles para los autores (no son fallos)
1. En Linux aarch64 dentro de VM, el backend `neon` fue MÁS LENTO que `portable` (13,2 ms frente a 7,6 ms por llamada en la sonda; 7,4 s frente a ~4,3 s en B2). El selector `auto` eligió `portable`, así que se comporta bien.
2. El modelo transformado ocupa ~1,15 GiB empaquetado (20 bits/peso) frente a 942 MiB en BF16: la exactitud entera cuesta memoria. Ahí puede encajar la compresión ternaria/estructurada (nuestro FKV).
3. Multihilo 1,91× con 6 núcleos (B5).

## Desviaciones del pre-registro
- B3 aparece en la salida de B1, no de B2 (misma huella).
- La 1.ª vuelta (23:04Z) no fue ejecutable por un corte TLS al clonar dentro de la VM; no produjo ninguna huella.

## Recibo (firma triple, como E4)
- informe.canonico.json (sha256 1177bab85221447452082de1888897f1c9b39e6fd343f148b1432f9ad36b7eff)
- recibo.json: ML-DSA-65 + SLH-DSA-SHA2-128f + Ed25519, contexto «fractalai-lab/recibo/v1». Solo es válido si las TRES verifican.
- llaves-lab-v1.json: llaves públicas del Laboratorio, versión 1.
- Verificar: `npm i && npm run verificar` → RECIBO VÁLIDO (3/3). Sabotaje probado: cambiar 1 byte invalida las tres.
