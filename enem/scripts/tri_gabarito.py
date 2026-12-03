#!/usr/bin/env python3
"""Lê os gabaritos oficiais (PDF do caderno azul) e casa cada questão com o
item correspondente nos microdados do INEP (ITENS_PROVA_<ano>.csv), trazendo
os parâmetros TRI oficiais: a (discriminação), b (dificuldade), c (acerto ao acaso)
e a habilidade da Matriz de Referência.

Saída: tri.json = { "<ano>-<num>[-ing|-esp]": {g, a, b, c, h, item, anulada} }
"""
import csv, glob, json, logging, os, re, sys
from collections import defaultdict
import pypdf
logging.disable(logging.CRITICAL)

def parse_gab(path):
    t = " ".join(p.extract_text() for p in pypdf.PdfReader(path).pages)
    t = re.sub(r"[Aa]nulad[oa]", "X", t)
    out = {}
    for n, a, b in re.findall(r"\b0?([1-5])\s+([A-EX])\s+([A-EX])\b", t):
        out.setdefault(f"{n}-ing", a); out.setdefault(f"{n}-esp", b)
    for n, g in re.findall(r"\b(\d{1,3})\s+([A-EX])\b", t):
        n = int(n)
        if 6 <= n <= 180: out.setdefault(str(n), g)
    return out

AREA_OF = lambda n: "LC" if n <= 45 else "CH" if n <= 90 else "CN" if n <= 135 else "MT"

def main(src_pdf, src_itens, out):
    res = {}
    for gp in sorted(glob.glob(os.path.join(src_pdf, "*GB*.pdf"))):
        ano = int(os.path.basename(gp)[:4])
        gab = parse_gab(gp)
        itens_path = os.path.join(src_itens, f"ITENS_PROVA_{ano}.csv")
        provas = defaultdict(dict)
        if os.path.exists(itens_path):
            with open(itens_path, encoding="latin-1") as fh:
                for r in csv.DictReader(fh, delimiter=";"):
                    if (r.get("TX_COR") or "").upper() != "AZUL": continue
                    pos = int(r["CO_POSICAO"])
                    lg = r.get("TP_LINGUA", "")
                    key = f"{pos}-{'ing' if lg=='0' else 'esp'}" if pos <= 5 and lg in ("0", "1") else str(pos)
                    provas[r["CO_PROVA"]][key] = r
        # escolhe, por área, o caderno azul cujo gabarito bate com o PDF
        best = {}
        for cod, items in provas.items():
            areas = {AREA_OF(int(k.split("-")[0])) for k in items}
            for ar in areas:
                ks = [k for k in items if AREA_OF(int(k.split("-")[0])) == ar and k in gab]
                hit = sum(1 for k in ks if gab[k] in ("X", items[k]["TX_GABARITO"]) )
                if ks and hit / len(ks) > best.get(ar, (0, None))[0]:
                    best[ar] = (hit / len(ks), cod)
        for k, g in gab.items():
            n = int(k.split("-")[0]); ar = AREA_OF(n)
            qid = f"{ano}-{n}" + (f"-{k.split('-')[1]}" if "-" in k else "")
            d = {"g": g}
            if ar in best:
                r = provas[best[ar][1]].get(k)
                if r:
                    f = lambda x: round(float(x), 4) if x not in ("", None) else None
                    d.update(a=f(r["NU_PARAM_A"]), b=f(r["NU_PARAM_B"]), c=f(r["NU_PARAM_C"]),
                             h=int(r["CO_HABILIDADE"]) if r["CO_HABILIDADE"] else None,
                             item=r["CO_ITEM"], aban=r.get("IN_ITEM_ABAN") == "1")
            res[qid] = d
        print(ano, os.path.basename(gp), len(gab), "questões; casamento TRI:",
              {ar: f"{v[0]:.0%} prova {v[1]}" for ar, v in sorted(best.items())})
    json.dump(res, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
    print("total", len(res), "com TRI:", sum(1 for v in res.values() if v.get("b") is not None))

if __name__ == "__main__":
    main(*sys.argv[1:4])
