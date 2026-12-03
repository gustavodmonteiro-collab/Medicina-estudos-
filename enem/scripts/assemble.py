#!/usr/bin/env python3
"""Monta os dados do app a partir de:
  extract.json  (recortes + texto das provas oficiais)
  tri.json      (gabarito oficial + parâmetros TRI dos microdados)
  content/explicacoes/*.json  (explicações escritas para cada questão)
Gera também data/busca.json (texto completo + alternativas, para a aba Buscar).
  content/formulas.json       (ala de fórmulas)
Gera: data/questoes.json, data/img-<ano>-d<dia>.json, data/formulas.json

Uso: python3 assemble.py <extract.json> <pasta_imgs> <tri.json>
"""
import base64, glob, json, os, re, sys
from collections import defaultdict
sys.path.insert(0, os.path.dirname(__file__))
from build_data import classify

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AREA = lambda n: "L" if n <= 45 else "H" if n <= 90 else "N" if n <= 135 else "M"

def norm(t):
    import unicodedata
    t = unicodedata.normalize("NFD", t.lower())
    return "".join(c for c in t if unicodedata.category(c) != "Mn")

def main(extract, imgdir, trifile):
    ext = json.load(open(extract, encoding="utf-8"))
    tri = json.load(open(trifile))
    exp = {}
    for f in sorted(glob.glob(os.path.join(ROOT, "content", "explicacoes", "*.json"))):
        exp.update(json.load(open(f, encoding="utf-8")))
    forms = json.load(open(os.path.join(ROOT, "content", "formulas.json"), encoding="utf-8"))

    qs, packs, busca = [], defaultdict(dict), {}
    for q in ext:
        k = q["id"]; t = tri.get(k, {}); a = AREA(q["n"])
        lg = {"ing": "ingles", "esp": "espanhol"}.get(q.get("lg"))
        full = q["text"] + " " + " ".join(q["alts"])
        e = exp.get(k)
        item = {"id": k, "y": q["y"], "n": q["n"], "d": q["d"], "a": a,
                "s": (e or {}).get("materia") or classify(a, lg, full),
                "w": q["w"], "h": q["h"], "g": t.get("g"),
                "t": re.sub(r"\s+", " ", full)[:600]}
        if lg: item["lg"] = lg
        if t.get("b") is not None:
            item["tri"] = [t["a"], t["b"], t["c"], t.get("h")]
        if e: item["x"] = 1
        busca[k] = re.sub(r"\s+", " ", full).strip()
        qs.append(item)
        packs[f"{q['y']}-d{q['d']}"][k] = "data:image/webp;base64," + base64.b64encode(open(os.path.join(imgdir, k + ".webp"), "rb").read()).decode()

    # recorrência das fórmulas: questões marcadas nas explicações + detecção por termos
    byid = {q["id"]: q for q in qs}
    for f in forms:
        tagged = {k for k, e in exp.items() if f["id"] in (e.get("formulas") or [])}
        pats = [re.compile(p) for p in f.get("detect", [])]
        det = set()
        if pats:
            for q in ext:
                if AREA(q["n"]) not in f["areas"]: continue
                txt = norm(q["text"] + " " + " ".join(q["alts"]))
                if any(p.search(txt) for p in pats): det.add(q["id"])
        ids = sorted(tagged | det, key=lambda x: (-int(x[:4]), int(x.split("-")[1])))
        f["qs"] = ids; f["n"] = len(ids); f["conf"] = len(tagged)
        f.pop("detect", None)
    ys = sorted({q["y"] for q in qs}); nanos = len(ys)
    for f in forms:
        anos = len({x[:4] for x in f["qs"]})
        f["anos"] = anos
        f["nivel"] = "Altíssima" if f["n"] >= 2.5 * nanos else "Alta" if f["n"] >= 1.2 * nanos else "Média" if f["n"] >= 0.5 * nanos else "Baixa"

    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    for old in glob.glob(os.path.join(ROOT, "data", "img-[0-9]*.json")): os.remove(old)
    json.dump({"fonte": "Provas e gabaritos oficiais do ENEM (INEP), caderno azul; parâmetros TRI dos microdados do INEP",
               "total": len(qs), "questoes": qs}, open(os.path.join(ROOT, "data", "questoes.json"), "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))
    for k, m in packs.items():
        json.dump(m, open(os.path.join(ROOT, "data", f"img-{k}.json"), "w"), separators=(",", ":"))
    json.dump(busca, open(os.path.join(ROOT, "data", "busca.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(exp, open(os.path.join(ROOT, "data", "explicacoes.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(forms, open(os.path.join(ROOT, "data", "formulas.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(qs), "questões;", sum(1 for q in qs if "tri" in q), "com TRI;", len(exp), "explicadas;", len(forms), "fórmulas")

if __name__ == "__main__":
    main(*sys.argv[1:4])
