"""Descarga wikitext-2-raw-v1 (test) en la revisión fija y lo deja como lo midió FractalAI.
Downloads wikitext-2-raw-v1 (test) and writes it exactly as FractalAI measured it."""
import hashlib, os
import pyarrow.parquet as pq
from huggingface_hub import hf_hub_download

AQUI = os.path.dirname(os.path.abspath(__file__))
p = hf_hub_download("Salesforce/wikitext", "wikitext-2-raw-v1/test-00000-of-00001.parquet", repo_type="dataset")
texto = "".join(pq.read_table(p).column("text").to_pylist())
os.makedirs(os.path.join(AQUI, "datos"), exist_ok=True)
dest = os.path.join(AQUI, "datos", "wikitext-2-raw-v1-test.txt")
open(dest, "w", encoding="utf-8").write(texto)
h = hashlib.sha256(open(dest, "rb").read()).hexdigest()
print(dest, h)
esperado = open(os.path.join(AQUI, "SHA256-wikitext.txt")).read().split()[0]
print("OK: idéntico al corpus medido / identical to the measured corpus" if h == esperado
      else "AVISO / WARNING: sha256 distinto al medido / differs from the measured corpus")
