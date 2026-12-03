#!/usr/bin/env python3
"""Para provas cujo PDF tem o texto embaralhado (ex.: 2021), refaz o texto com OCR
(Tesseract, português) a partir do recorte da questão.
Uso: python3 ocr_fix.py <extract.json> <pasta_imgs>
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

COMUNS = set("de a o que e do da em um para é com não uma os no se na por mais as dos como mas ao ele das à seu sua ou the of and to in is".split())

def garbled(t):
    w = re.findall(r"[A-Za-zÀ-ÿ]+", t.lower())
    if len(w) < 8: return False
    return sum(1 for x in w if x in COMUNS) / len(w) < 0.08

def ocr(path):
    from PIL import Image
    import tempfile
    with tempfile.NamedTemporaryFile(suffix=".png") as tmp:
        Image.open(path).convert("L").save(tmp.name)
        env = dict(os.environ, OMP_THREAD_LIMIT="1")
        r = subprocess.run(["tesseract", tmp.name, "-", "-l", "por", "--psm", "4"], capture_output=True, text=True, env=env, timeout=300)
    return r.stdout

def split_alts(t):
    lines = t.splitlines(); body, alts, cur = [], {}, None
    for ln in lines:
        m = re.match(r"^\s*[\(\[©®@O0]?\s*([A-E])[\)\]]?\s+(.*)", ln)
        if m and (cur is None and m.group(1) == "A" or cur and ord(m.group(1)) == ord(cur) + 1):
            cur = m.group(1); alts[cur] = m.group(2).strip(); continue
        if cur: alts[cur] += " " + ln.strip()
        else: body.append(ln)
    return "\n".join(body).strip(), [alts.get(L, "").strip() for L in "ABCDE"]

def main(js, imgdir):
    qs = json.load(open(js, encoding="utf-8"))
    alvo = [q for q in qs if garbled(q["text"] + " " + " ".join(q["alts"]))]
    print("questões com texto embaralhado:", len(alvo))
    with ThreadPoolExecutor(4) as ex:
        res = list(ex.map(lambda q: ocr(os.path.join(imgdir, q["id"] + ".webp")), alvo))
    for q, t in zip(alvo, res):
        t = re.sub(r"^QUEST[ÃA]O\s*\d+.*\n", "", t.strip(), flags=re.I)
        q["text"], alts = split_alts(t)
        q["alts"] = alts; q["ocr"] = True
    json.dump(qs, open(js, "w", encoding="utf-8"), ensure_ascii=False)

if __name__ == "__main__":
    main(*sys.argv[1:3])
