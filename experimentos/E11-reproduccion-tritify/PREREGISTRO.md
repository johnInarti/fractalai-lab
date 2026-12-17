# Pre-registro: reproducción independiente de tritify (Pelloran) en ARM (17-dic-2026)

Escrito ANTES de ejecutar nada. No se toca después; las desviaciones van en INFORME.md.

## Qué se reproduce
Repositorio público pelloran-inc/tritify (Apache-2.0), en el commit de main que exista al clonar. El SHA completo se anota en el informe.
Huellas publicadas en su REPRODUCE.md (las compararemos carácter a carácter):

| ID | Esperada (SHA-256) | Comando |
|---|---|---|
| A1 | de67ba758bd0d1fb574fa64d7ff326e9d17f536d7725659228bebddcc6478bfa | cargo run --release -p kt-demo |
| A2 | 781285bb99bcd9cb5233f708466676db41e717b6971ce70508b57ed291478352 | cargo run --release -p kt-runtime --example runtime_probe |
| A3 | 8109ebad0a2883838a9d133351ce421f676e8d66dbcaffc5cde000272b748d03 | cargo run --release -p kt-convert --example verify_repro -- --synthetic |
| B1 | d0f296c46277f1d078562135fe80847feb8497e33cc05be13fee1466d73e5c65 | … --example generate_backends -- <qwen> 32 |
| B2 | d0f296c4… (contra la referencia que trae el repo) | … --example verify_repro -- <qwen> --check crates/04-ingest/kt-convert/references/qwen2.5-0.5b-instruct.repro.json |
| B3 | 98166930a8af7026667db5d4ada8d3aae05527f4a25949c8dc27bbb26346558d | (impresa por el mismo comando que B2) |
| B4 | 69b33985232a40d733cce739e78e61834c68726785d0edefde8a7520f1d8e334 | cargo run --release -p kt-convert -- <qwen> |
| B5 | 6c139feb57ed595215cf1b1ef72f760d89789a5041efd946de0f550d6f891d4b | … --example verify_lm_e2e -- <qwen> 512 |

<qwen> = Qwen/Qwen2.5-0.5B-Instruct en la revisión 7ae557604adf67be50417f59c2c2f167def9a775.
OLMoE (7B) y SAM quedan fuera de esta ronda por tiempo y disco.

## Entorno
- Máquina virtual Linux aarch64 (colima, perfil «tritify», vz) en una Mac Apple Silicon, sin acceso a la carpeta personal (solo una carpeta compartida vacía).
- Contenedor con la versión de Rust que fije su rust-toolchain.toml (1.90.0).
- Solo backends de CPU: en la VM no hay GPU Metal. Es una limitación declarada, no un fallo de ellos.

## Criterio
- COINCIDE: la huella impresa es idéntica, carácter a carácter, a la publicada.
- NO COINCIDE: cualquier diferencia. Se registra tal cual, con la salida completa.
- NO EJECUTABLE: falla de compilación o de entorno. Se registra y NO cuenta como «no coincide».
- Cada línea por backend debe llevar la misma huella (es su propia regla).

## Qué haremos con el resultado
- Si no coincide algo, se avisa primero en privado al autor (acuerdo con la terminal d1d86d), antes de publicar nada.
- El recibo se firma con ML-DSA-65 sobre el informe canónico (huellas + commit + entorno).
