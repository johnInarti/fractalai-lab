#!/bin/bash
# Se ejecuta DENTRO del contenedor. Escribe todo en /out.
set -u
exec > >(tee -a /out/salida.log) 2>&1
echo "== inicio $(date -u +%FT%TZ) $(uname -m)"
export CARGO_TARGET_DIR=/trabajo/target
cd /out/tritify || exit 1; git config --global --add safe.directory /out/tritify; echo "COMMIT $(git rev-parse HEAD)"; cat rust-toolchain.toml
export CARGO_NET_RETRY=10 CARGO_HTTP_MULTIPLEXING=false
for i in 1 2 3 4 5; do cargo fetch && break; echo "reintento cargo fetch $i"; sleep 10; done
rustup show active-toolchain || true
cargo --version; rustc --version; nproc
corre(){ id=$1; shift; echo "== $id $(date -u +%T): $*"; ( time "$@" ) 2>&1 | tee /out/$id.txt | tail -40; echo "== fin $id rc=${PIPESTATUS[0]}"; }
corre A1 cargo run --release -p kt-demo
corre A2 cargo run --release -p kt-runtime --example runtime_probe
corre A3 cargo run --release -p kt-convert --example verify_repro -- --synthetic
Q=/out/qwen
sha256sum $Q/* | tee /out/qwen-sha256.txt
corre B1 cargo run --release -p kt-convert --example generate_backends -- $Q 32
corre B2 cargo run --release -p kt-convert --example verify_repro -- $Q --check crates/04-ingest/kt-convert/references/qwen2.5-0.5b-instruct.repro.json
corre B4 cargo run --release -p kt-convert -- $Q
corre B5 cargo run --release -p kt-convert --example verify_lm_e2e -- $Q 512
echo "== terminado $(date -u +%FT%TZ)"
