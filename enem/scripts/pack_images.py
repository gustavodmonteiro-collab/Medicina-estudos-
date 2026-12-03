#!/usr/bin/env python3
"""Compacta as imagens das questões (WebP, até 960px) em pacotes por ano:
enem/data/img-<ano>.json = {"<caminho original>": "data:image/webp;base64,..."}.
Assim o app funciona sem depender de servidor externo de imagens.

Uso: python3 pack_images.py <enem-api/public> <questoes.json> <pasta_saida>
"""
import base64, io, json, os, re, sys
from collections import defaultdict
from PIL import Image

src, qfile, out = sys.argv[1:4]
d = json.load(open(qfile, encoding="utf-8"))
urls = set()
for q in d["questoes"]:
    for t in [q["c"], q["i"]] + [a[0] for a in q["o"]]:
        urls.update(re.findall(r"https://enem\.dev/[^)\s\"]+", t))
    urls.update(a[1] for a in q["o"] if a[1])

packs = defaultdict(dict)
for u in sorted(urls):
    rel = u.replace("https://enem.dev/", "")
    path = os.path.join(src, rel)
    ext = os.path.splitext(rel)[1].lower()
    raw = open(path, "rb").read()
    if ext == ".svg":
        uri = "data:image/svg+xml;base64," + base64.b64encode(raw).decode()
    else:
        try:
            im = Image.open(io.BytesIO(raw))
            im.load()
        except Exception:
            print("ignorada:", rel); continue
        if im.mode in ("P", "LA", "1", "I;16", "I"):
            im = im.convert("RGBA")
        elif im.mode not in ("RGB", "RGBA", "L"):
            im = im.convert("RGB")
        if im.width > 960:
            im = im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=72, method=6)
        uri = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    packs[rel.split("/")[0]][rel] = uri

tot = 0
for year, m in sorted(packs.items()):
    p = os.path.join(out, f"img-{year}.json")
    with open(p, "w") as fh:
        json.dump(m, fh, separators=(",", ":"))
    sz = os.path.getsize(p); tot += sz
    print(year, len(m), f"{sz/1e6:.1f} MB")
print(f"total {tot/1e6:.1f} MB")
