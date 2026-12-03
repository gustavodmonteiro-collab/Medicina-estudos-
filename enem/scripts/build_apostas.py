"""Monta os dados da aba Apostas 2026.

Uso: python3 build_apostas.py <dir_com_apostas-CH.json_e_img/>
Gera data/apostas.json e data/img-apostas-CH.json / img-apostas-CN.json.
Liga cada aposta às questões reais do ENEM (2018–2025) mais parecidas no tema,
por semelhança de vocabulário (TF-IDF) dentro da mesma área.
"""
import base64, json, math, os, re, sys, unicodedata
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AREA = {"CH": "H", "CN": "N"}
STOP = set("""a o e é de da do das dos em no na nos nas um uma uns umas por para com sem que se ao aos à às ou como
mais menos muito pela pelo pelas pelos sua seu suas seus sobre entre também já foi são ser ter tem isso esse essa
este esta esses essas estes estas não sim quando onde qual quais cada mesmo mesma outro outra outros outras ele ela
eles elas lhe seja sendo pode podem forma texto acordo considerando partir apresentado apresentada descrito descrita
situação questão alternativa caso maior menor maiores menores ano anos dia dias tempo apenas ainda após durante
fato processo relação parte meio sido está estão havia fazer feito modo tipo tipos""".split())


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return [w for w in re.findall(r"[a-z]{4,}", s) if w not in STOP]


def main(src):
    Q = json.load(open(os.path.join(ROOT, "data", "questoes.json")))["questoes"]
    real = [q for q in Q if q["a"] in AREA.values() and q.get("g") != "X" and q["y"] <= 2025]
    docs = {q["id"]: Counter(norm(q.get("t", ""))) for q in real}
    df = Counter()
    for c in docs.values():
        df.update(c.keys())
    N = len(docs)
    idf = {w: math.log(N / (1 + n)) for w, n in df.items()}

    def vec(c):
        v = {w: (1 + math.log(n)) * idf.get(w, math.log(N)) for w, n in c.items()}
        z = math.sqrt(sum(x * x for x in v.values())) or 1
        return {w: x / z for w, x in v.items()}

    rv = {k: vec(c) for k, c in docs.items()}
    area_of = {q["id"]: q["a"] for q in real}

    out = []
    for ar in ("CH", "CN"):
        items = json.load(open(os.path.join(src, f"apostas-{ar}.json")))
        pack, figpack = {}, {}
        for it in items:
            topic = " ".join(filter(None, [it["obj"], it.get("sub"), it.get("tema")]))
            body = it["t"] + " " + " ".join(it["alts"]) + " " + ((it.get("exp") or {}).get("resolucao") or "")
            c = Counter(norm(body))
            for w in norm(topic):
                c[w] += 3        # o nome do objeto de conhecimento pesa mais
            v = vec(c)
            sc = sorted(((sum(x * rv[k].get(w, 0) for w, x in v.items()), k) for k in rv if area_of[k] == AREA[ar]),
                        reverse=True)
            rel = [k for s, k in sc[:3] if s >= 0.07]
            with open(os.path.join(src, "img", it["id"] + ".webp"), "rb") as f:
                pack[it["id"]] = "data:image/webp;base64," + base64.b64encode(f.read()).decode()
            for fid in it.get("figs", []):
                with open(os.path.join(src, "img", fid + ".webp"), "rb") as f:
                    figpack[fid] = "data:image/webp;base64," + base64.b64encode(f.read()).decode()
            out.append(dict(id=it["id"], ar=ar, a=AREA[ar], n=it["n"], disc=it["disc"], obj=it["obj"], eixo=it["eixo"],
                            sub=it["sub"], g=it["g"], w=it["w"], h=it["h"], t=it["t"][:400], html=it["html"], x=it["exp"], rel=rel))
        json.dump(pack, open(os.path.join(ROOT, "data", f"img-apostas-{ar}.json"), "w"), separators=(",", ":"))
        json.dump(figpack, open(os.path.join(ROOT, "data", f"img-apostas-{ar}-fig.json"), "w"), separators=(",", ":"))
    json.dump(dict(fonte="Curso Edcley Teixeira · ENEM por Objetos de Conhecimento · Apostas 2026", questoes=out),
              open(os.path.join(ROOT, "data", "apostas.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "apostas;", sum(1 for q in out if q["rel"]), "com questões reais relacionadas")


if __name__ == "__main__":
    main(sys.argv[1])
