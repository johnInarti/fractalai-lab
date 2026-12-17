"""Rotación fractal de Walsh–Hadamard + cuantización. Ver PREREGISTRO.md. Reanudable (parciales.jsonl).

  $PY medir.py            # mide lo que falte y escribe results.json
  $PY medir.py --prueba   # comprobaciones de la rotación (sin modelo)
"""
import argparse, json, math, os, sys, time
import torch

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import comun as C  # noqa: E402

G = 128
CLIPS = [1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6]


def hadamard(n, dev):
    """Sylvester: H_1 = [1], H_{2k} = H_2 ⊗ H_k. Normalizada (ortogonal)."""
    assert n & (n - 1) == 0
    H = torch.ones(1, 1, dtype=torch.float32, device=dev)
    h2 = torch.tensor([[1.0, 1.0], [1.0, -1.0]], device=dev)
    while H.shape[0] < n:
        H = torch.kron(h2, H)
    return H / math.sqrt(n)


def bloque_max(inn):
    b = 1
    while inn % (b * 2) == 0:
        b *= 2
    return b


def signos(inn, dev, semilla=0):
    g = torch.Generator().manual_seed(semilla * 1_000_003 + inn)
    return (torch.randint(0, 2, (inn,), generator=g).float() * 2 - 1).to(dev)


def rotar(w, bloque, deshacer=False):
    """W [out, in] → W·D·Hblk (deshacer=False) o W·Hblkᵀ·D (deshacer=True). Hblk = diag por bloques de H_bloque."""
    out, inn = w.shape
    H = hadamard(bloque, w.device)
    D = signos(inn, w.device)
    x = w.float()
    if not deshacer:
        x = x * D
        x = (x.reshape(out, inn // bloque, bloque) @ H).reshape(out, inn)
    else:
        x = (x.reshape(out, inn // bloque, bloque) @ H.T).reshape(out, inn)
        x = x * D
    return x


def tabla_nf(k):
    """NormalFloat de k bits (construcción de QLoRA): 2^(k-1) positivos, 2^(k-1)-1 negativos y el 0."""
    n = 2 ** k
    off = 1 - 0.5 * (1 / (2 * n) + 1 / (2 * n - 2))
    q = lambda p: float(torch.special.ndtri(torch.tensor(p, dtype=torch.float64)))
    pos = [q(off - (off - 0.5) * i / (n // 2)) for i in range(n // 2)]
    neg = [-q(off - (off - 0.5) * i / (n // 2 - 1)) for i in range(n // 2 - 1)]
    t = sorted(set(pos + neg + [0.0]))
    m = max(abs(x) for x in t)
    return [x / m for x in t]


TABLAS = {"nf4": C.NF4, "nf3": tabla_nf(3), "int3": [k / 3 for k in range(-3, 4)], "tern": [-1.0, 0.0, 1.0]}
BITS = {"nf4": 4, "nf3": 3, "int3": 3, "tern": math.log2(3)}


def cuantizar_clip(w, tabla):
    """Q por grupos de 128 con escala fp16 = c·max|w|, c elegido por grupo (mínimo ECM) entre CLIPS."""
    niv = torch.tensor(C.normalizar(tabla), dtype=torch.float32, device=w.device)
    front = (niv[1:] + niv[:-1]) / 2
    out, inn = w.shape
    x = w.float().reshape(out, inn // G, G)
    amax = x.abs().amax(dim=-1, keepdim=True).clamp_min(1e-10)
    mejor, mejor_e = None, None
    for c in CLIPS:
        s = (amax * c).half().float()
        q = niv[torch.bucketize((x / s).clamp(-1, 1).contiguous(), front)] * s
        e = ((q - x) ** 2).sum(-1, keepdim=True)
        if mejor is None:
            mejor, mejor_e = q, e
        else:
            m = e < mejor_e
            mejor = torch.where(m, q, mejor)
            mejor_e = torch.where(m, e, mejor_e)
    return mejor.reshape(out, inn)


def metodo(w, nombre):
    if nombre == "referencia_f32":
        return w
    partes = nombre.split("_")
    fmt = partes[-1]
    if partes[0] == "plain":
        return cuantizar_clip(w, TABLAS[fmt]).to(w.dtype)
    bloque = bloque_max(w.shape[1]) if partes[1] == "big" else G
    r = rotar(w, bloque)
    q = cuantizar_clip(r, TABLAS[fmt])
    if partes[0] == "SABOTAJE":
        return q.to(w.dtype)  # rotada y NO deshecha
    return rotar(q, bloque, deshacer=True).to(w.dtype)


METODOS = ["referencia_f32", "plain_nf4", "had_nf4", "plain_nf3", "had_nf3", "had_big_nf3",
           "plain_int3", "had_int3", "plain_tern", "had_tern", "had_big_tern", "SABOTAJE_had_nf4"]


def prueba():
    dev = "cpu"
    H = hadamard(128, dev)
    assert torch.allclose(H @ H.T, torch.eye(128), atol=1e-6)
    assert torch.allclose((H * math.sqrt(128)).abs(), torch.ones(128, 128), atol=1e-6)  # entradas ±1/√n
    w = torch.randn(64, 3584)
    for b in (128, bloque_max(3584)):
        assert torch.allclose(rotar(rotar(w, b), b, deshacer=True), w, atol=1e-5), b
        x = torch.randn(3584)
        # W·x = (W D H)(Hᵀ D x)
        xr = (((x * signos(3584, dev)).reshape(-1, b)) @ hadamard(b, dev)).reshape(-1)
        assert torch.allclose(w @ x, rotar(w, b) @ xr, atol=1e-3)
    print("bloque_max(3584) =", bloque_max(3584), " nf3 =", [round(v, 4) for v in TABLAS["nf3"]])
    # incoherencia: el pico relativo por grupo debe bajar tras rotar un peso con atípicos
    w2 = torch.randn(64, 1024); w2[:, 7] *= 40
    pico = lambda m: (m.reshape(64, -1, G).abs().amax(-1) / m.reshape(64, -1, G).pow(2).mean(-1).sqrt()).mean()
    print("pico/rms sin rotar %.2f, rotado %.2f" % (pico(w2), pico(rotar(w2, G))))
    print("prueba OK")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--prueba", action="store_true")
    ap.add_argument("--solo-informe", action="store_true")
    a = ap.parse_args()
    if a.prueba:
        return prueba()
    from transformers import AutoModelForCausalLM, AutoTokenizer
    PARC = os.path.join(AQUI, "parciales.jsonl")
    hechos = {}
    if os.path.exists(PARC):
        for l in open(PARC):
            r = json.loads(l); hechos[(r["metodo"], r["corpus"])] = r
    dev = "mps" if torch.backends.mps.is_available() else "cpu"
    C.MODELO = C.MODELO or C._ruta_modelo()
    assert C.CORPUS, "falta datos/wikitext-2-raw-v1-test.txt: corra preparar_wikitext.py"
    tok = AutoTokenizer.from_pretrained(C.MODELO)
    datos = {c: C.ventanas(tok, c) for c in C.CORPUS}
    if not a.solo_informe:
        modelo = AutoModelForCausalLM.from_pretrained(C.MODELO, dtype=torch.float32).to(dev).eval()
        capas = C.capas_lineales(modelo)
        assert len(capas) == 186
        orig = [m.weight.data.clone() for _, m in capas]

        @torch.no_grad()
        def nll(x):
            res = []
            for i in range(x.shape[0]):
                ids = x[i:i + 1].to(dev)
                h = modelo.model(input_ids=ids).last_hidden_state[0, :-1]
                y = ids[0, 1:]
                t = 0.0
                for j in range(0, h.shape[0], 256):
                    t += float(torch.nn.functional.cross_entropy(modelo.lm_head(h[j:j + 256]).float(), y[j:j + 256], reduction="sum"))
                res.append(t / y.shape[0])
            return res

        for nombre in METODOS:
            if all((nombre, c) in hechos for c in C.CORPUS):
                continue
            t0 = time.time()
            with torch.no_grad():
                for (_, m), w0 in zip(capas, orig):
                    m.weight.data.copy_(metodo(w0, nombre))
            tq = time.time() - t0
            for c, (x, _) in datos.items():
                if (nombre, c) in hechos:
                    continue
                t1 = time.time(); pv = nll(x)
                r = {"metodo": nombre, "corpus": c, "nll": sum(pv) / len(pv), "nll_por_ventana": pv,
                     "segundos": time.time() - t1, "segundos_cuantizar": tq, "carga": os.getloadavg()}
                hechos[(nombre, c)] = r
                open(PARC, "a").write(json.dumps(r) + "\n")
                print(f"{nombre:18s} {c:9s} NLL {r['nll']:.4f} ({r['segundos']:.0f}s, carga {r['carga'][0]:.1f})", file=sys.stderr, flush=True)
        with torch.no_grad():
            for (_, m), w0 in zip(capas, orig):
                m.weight.data.copy_(w0)

    def boot(a_, b_=None, n=10000):
        g = torch.Generator().manual_seed(0)
        A = torch.tensor(a_, dtype=torch.float64)
        D = A if b_ is None else A - torch.tensor(b_, dtype=torch.float64)
        m = D[torch.randint(0, len(D), (n, len(D)), generator=g)].mean(1)
        return {"media": float(D.mean()), "ic95": [float(m.quantile(0.025)), float(m.quantile(0.975))]}

    H = lambda k, c: hechos[(k, c)]["nll_por_ventana"]
    nl = lambda k, c: hechos[(k, c)]["nll"]
    cs = list(C.CORPUS)
    res = {"preregistro_sha256": C.sha256_fichero(os.path.join(AQUI, "PREREGISTRO.md")), "modelo": C.MODELO_ID,
           "bits_por_peso": {f: BITS[f] + 16 / G for f in BITS}, "metodos": {}, "reglas": {}}
    for k in METODOS:
        res["metodos"][k] = {c: {"nll": nl(k, c), "menos_ref": nl(k, c) - nl("referencia_f32", c)} for c in cs}
    r1 = {}
    for f in ("nf4", "nf3", "int3", "tern"):
        d = {c: boot(H(f"had_{f}", c), H(f"plain_{f}", c)) for c in cs}
        r1[f] = {"delta": d, "cumple": all(d[c]["ic95"][1] < 0 for c in cs)}
    res["reglas"]["R1_rotacion_ayuda"] = r1
    r2 = {k: all(nl(k, c) <= nl("plain_nf4", c) + 0.03 for c in cs) for k in ("had_nf3", "had_int3", "had_big_nf3")}
    res["reglas"]["R2_tres_bits_igual_a_nf4"] = {"por_metodo": r2, "cumple": any(r2.values())}
    r3 = {k: all(nl(k, c) - nl("referencia_f32", c) < 1.0 for c in cs) for k in ("had_tern", "had_big_tern")}
    res["reglas"]["R3_ternario_sin_reentrenar"] = {"por_metodo": r3, "cumple": any(r3.values())}
    res["reglas"]["control_sabotaje"] = all(nl("SABOTAJE_had_nf4", c) - nl("had_nf4", c) > 1.0 for c in cs)
    json.dump(res, open(os.path.join(AQUI, "results.json"), "w"), indent=1)
    print(f"{'método':18s} {'bits':>5s} " + " ".join(f"{c:>20s}" for c in cs))
    for k in METODOS:
        f = k.split("_")[-1]
        b = f"{BITS[f] + 16 / G:.3f}" if f in BITS else "32"
        print(f"{k:18s} {b:>5s} " + " ".join(f"{nl(k, c):8.4f} (Δref {nl(k, c) - nl('referencia_f32', c):+.3f})" for c in cs))
    print(json.dumps(res["reglas"], indent=1))


if __name__ == "__main__":
    main()
