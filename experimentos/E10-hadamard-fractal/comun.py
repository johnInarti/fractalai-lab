"""Piezas comunes: rutas, corpus, tablas de niveles y cuantizador de 4 bits por tabla.

Todo método de 4 bits se expresa igual: una TABLA de niveles normalizados (el mayor |nivel| = 1),
una escala por grupo = max|w| del grupo (guardada en fp16), y redondeo al nivel más cercano
(empate → nivel de índice menor, como `quantize_to_phi` del Rust, que usa `<` estricto).
"""
import hashlib, json, math, os
import torch

AQUI = os.path.dirname(os.path.abspath(__file__))
DATOS = os.path.join(AQUI, "datos")
MODELO_REPO, MODELO_REV = "Qwen/Qwen3.5-0.8B-Base", "dc7cdfe2ee4154fa7e30f5b51ca41bfa40174e68"


def _ruta_modelo():
    # Descarga (o reutiliza) exactamente la revisión medida; nunca «la última».
    from huggingface_hub import snapshot_download
    return snapshot_download(MODELO_REPO, revision=MODELO_REV)


MODELO = os.environ.get("E10_MODELO") or None  # se resuelve en el primer uso (ver medir.py)
MODELO_ID = "Qwen/Qwen3.5-0.8B-Base@dc7cdfe2ee4154fa7e30f5b51ca41bfa40174e68"
CORPUS = {
    # Control (FANE v1): corpus PRIVADO de FractalAI; si no está, se mide solo wikitext.
    "control": os.path.join(DATOS, "fane-v1-control.jsonl"),
    # wikitext-2-raw-v1 test (parquet de Salesforce/wikitext, filas unidas con "" — ya traen sus "\n").
    # Prepárelo con: python preparar_wikitext.py
    "wikitext": os.path.join(DATOS, "wikitext-2-raw-v1-test.txt"),
}
CORPUS = {k: v for k, v in CORPUS.items() if os.path.exists(v)}
VENTANA = 1024
MAX_VENTANAS = 60  # 60 × 1024 = 61 440 tokens por corpus como máximo
GRUPO = 128
PHI = (1 + 5 ** 0.5) / 2


def sha256_fichero(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def texto_corpus(nombre):
    p = CORPUS[nombre]
    if nombre == "control":
        partes = []
        for l in open(p, encoding="utf-8"):
            if l.strip():
                e = json.loads(l)
                partes.append(e["prompt"] + e["objetivo"])
        return "\n\n".join(partes)
    return open(p, encoding="utf-8").read()


def ventanas(tok, nombre, max_ventanas=MAX_VENTANAS):
    ids = tok(texto_corpus(nombre), add_special_tokens=False)["input_ids"]
    n = min(len(ids) // VENTANA, max_ventanas)
    return torch.tensor(ids[: n * VENTANA], dtype=torch.long).view(n, VENTANA), len(ids)


# ---------------------------------------------------------------- tablas de niveles
# Tabla del repo: blockchain/vm/src/neural_engine/tensor.rs:24-41 (literal, con sus redondeos).
PHI_REPO = [-4.236, -2.618, -1.618, -1.000, -0.618, -0.382, 0.000, 0.382, 0.618, 1.000,
            1.618, 2.618, 4.236, 6.854, 11.090, 17.944]
# NF4 de QLoRA (bitsandbytes), los 16 valores estándar.
NF4 = [-1.0, -0.6961928009986877, -0.5250730514526367, -0.39491748809814453, -0.28444138169288635,
       -0.18477343022823334, -0.09105003625154495, 0.0, 0.07958029955625534, 0.16093020141124725,
       0.24611230194568634, 0.33791524171829224, 0.44070982933044434, 0.5626170039176941,
       0.7229568362236023, 1.0]


def tabla_int4():
    # INT4 simétrico: q = round(x/(absmax/7)) en [-8, 7]; con absmax → 7 el -8 nunca se usa.
    return [k / 7 for k in range(-7, 8)]


def tabla_phi_sym():
    # e) 15 niveles: 0 y ±φ^-k, k = 0..6 (±1, ±0,618, ±0,382, ±0,236, ±0,146, ±0,090, ±0,056).
    pos = [PHI ** -k for k in range(7)]
    return sorted([-x for x in pos] + [0.0] + pos)


def tabla_phi_geo(a):
    # f1) 15 niveles: 0 y ±φ^(-a·k), k = 0..6. a = 1 es e).
    pos = [PHI ** (-a * k) for k in range(7)]
    return sorted([-x for x in pos] + [0.0] + pos)


def _comp(a, k, n):
    # compansión de base φ: (φ^(a·k) − 1)/(φ^(a·n) − 1); a → 0 tiende a k/n (INT4).
    return (PHI ** (a * k) - 1) / (PHI ** (a * n) - 1)


def tabla_phi_comp(a):
    # f2) 15 niveles: ±(φ^(a·k) − 1)/(φ^(7a) − 1), k = 0..7 (0 compartido).
    pos = [_comp(a, k, 7) for k in range(1, 8)]
    return sorted([-x for x in pos] + [0.0] + pos)


def tabla_phi_nf(a):
    # g) «phi-NF», 16 niveles con la disposición de NF4: 8 positivos (k=1..8 de 8) y 7 negativos (k=1..7 de 7).
    pos = [_comp(a, k, 8) for k in range(1, 9)]
    neg = [-_comp(a, k, 7) for k in range(1, 8)]
    return sorted(neg + [0.0] + pos)


def normalizar(tabla):
    m = max(abs(x) for x in tabla)
    return [x / m for x in tabla]


# ---------------------------------------------------------------- cuantizador
def cuantizar(w, tabla, grupo=GRUPO, factor_escala=1.0):
    """Cuantiza-descuantiza w [out, in] con la tabla (se normaliza a max|nivel| = 1).

    grupo = None → una escala por canal de salida (fila de nn.Linear), como `quantize_per_column` del Rust
    (allí la matriz es [in, out] y la «columna» es el canal de salida).
    factor_escala ≠ 1 es el SABOTAJE: se descuantiza con la escala multiplicada.
    """
    niv = torch.tensor(normalizar(tabla), dtype=torch.float32, device=w.device)
    assert torch.all(niv[1:] > niv[:-1]) and len(niv) <= 16
    fronteras = (niv[1:] + niv[:-1]) / 2
    out, inn = w.shape
    g = inn if grupo is None else grupo
    assert inn % g == 0
    x = w.float().reshape(out, inn // g, g)
    s = x.abs().amax(dim=-1, keepdim=True).clamp_min(1e-10).half().float()  # escala fp16 por grupo
    idx = torch.bucketize((x / s).contiguous(), fronteras, right=False)  # empate → índice menor
    return (niv[idx] * s * factor_escala).reshape(out, inn).to(w.dtype)


def bits_por_peso(grupo, inn):
    g = inn if grupo is None else grupo
    return 4 + 16 / g


def capas_lineales(modelo):
    # Las 186 nn.Linear de la torre de texto; lm_head está atado a la incrustación y no se toca.
    return [(n, m) for n, m in modelo.named_modules()
            if isinstance(m, torch.nn.Linear) and n != "lm_head"]
