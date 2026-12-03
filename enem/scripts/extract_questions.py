#!/usr/bin/env python3
"""Recorta cada questão das provas oficiais (PDF do INEP, caderno azul) como imagem
fiel ao original, e extrai o texto (para busca e para as explicações).

Uso: python3 extract_questions.py <pasta_pdfs> <pasta_saida_imgs> <saida.json>
PDFs esperados: <ano>_PV_impresso_D1_CD1.pdf e <ano>_PV_impresso_D2_CD7.pdf
"""
import glob, io, json, os, re, sys, unicodedata
import pymupdf as fitz
from PIL import Image

HDR = re.compile(r"^QUEST[ÃA]O0?(\d{1,3})$", re.I)
SECTION = re.compile(r"^(LINGUAGENS,?C|CI[ÊE]NCIASDANATUREZA|CI[ÊE]NCIASHUMANAS|MATEM[ÁA]TICAESUAS|QUEST[ÕO]ESDE\d)", re.I)
STOP = re.compile(r"(PROPOSTADEREDA[ÇC][ÃA]O|INSTRU[ÇC][ÕO]ESPARAAREDA|^RASCUNHO|FOLHADERASCUNHO)", re.I)
DPI = 160

def nospace(t): return re.sub(r"\s+", "", t)

def page_elems(page):
    W, H = page.rect.width, page.rect.height
    els = []
    d = page.get_text("dict")
    for b in d["blocks"]:
        if b["type"] == 1:
            els.append({"k": "img", "r": fitz.Rect(b["bbox"]), "t": ""}); continue
        for l in b.get("lines", []):
            t = "".join(s["text"] for s in l["spans"])
            if not t.strip(): continue
            alt = None
            sp = [s for s in l["spans"] if s["text"].strip()]
            if sp and "Bundesbahn" in sp[0]["font"] and sp[0]["text"].strip() in list("ABCDE"):
                alt = sp[0]["text"].strip()
            els.append({"k": "txt", "r": fitz.Rect(l["bbox"]), "t": t, "alt": alt})
    for dr in page.get_drawings():
        r = dr["rect"]
        if r.width > W * 0.9 or r.height > H * 0.8: continue
        if r.height < 2 and r.width > 60: continue  # filetes/linhas separadoras
        els.append({"k": "drw", "r": r, "t": ""})
    # cabeçalho e rodapé
    top = 0
    for e in els:
        if e["k"] == "txt" and HDR.match(nospace(e["t"])) or SECTION.match(nospace(e["t"])):
            top = top or 0
    hdr_cut, ftr_cut = 70, H - 38
    els = [e for e in els if e["r"].y1 > hdr_cut and e["r"].y0 < ftr_cut and not re.search(r"ENEM20\d\dENEM", nospace(e["t"]))]
    return els

def columns(page, els):
    W = page.rect.width
    mid = W / 2
    txt = [e for e in els if e["k"] == "txt" and e["r"].width > 40]
    cross = sum(1 for e in txt if e["r"].x0 < mid - 20 and e["r"].x1 > mid + 20)
    single = txt and cross / len(txt) > 0.3
    for e in els:
        e["col"] = 0 if single else (0 if (e["r"].x0 + e["r"].x1) / 2 < mid else 1)
    return single, mid

def process(pdf, day):
    doc = fitz.open(pdf)
    stream = []  # (page, col, elem)
    colbox = {}
    for pn in range(1, len(doc)):
        p = doc[pn]
        els = page_elems(p)
        single, mid = columns(p, els)
        W = p.rect.width
        for c in ([0] if single else [0, 1]):
            ce = sorted([e for e in els if e["col"] == c], key=lambda e: (round((e["r"].y0 + e["r"].y1) / 6), e["r"].x0))
            if not ce: continue
            x0 = 18 if (single or c == 0) else mid + 2
            x1 = W - 18 if (single or c == 1) else mid - 2
            colbox[(pn, c)] = (x0, x1)
            for e in ce: stream.append((pn, c, e))
    qs, cur, stopped = [], None, False
    for pn, c, e in stream:
        nt = nospace(e["t"])
        m = HDR.match(nt) if e["k"] == "txt" else None
        if e["k"] == "txt" and STOP.search(nt):
            cur = None  # redação / rascunho: ignora até a próxima questão
            continue
        if m:
            cur = {"n": int(m.group(1)), "parts": [], "text": [], "alts": {}, "lastalt": None}
            qs.append(cur); cur["parts"].append([pn, c, e["r"].y0, e["r"].y1]); continue
        if cur is None: continue
        if e["k"] == "txt" and SECTION.match(nt):
            continue
        part = cur["parts"][-1]
        if part[0] != pn or part[1] != c:
            cur["parts"].append([pn, c, e["r"].y0, e["r"].y1]); part = cur["parts"][-1]
        else:
            part[2] = min(part[2], e["r"].y0); part[3] = max(part[3], e["r"].y1)
        if e["k"] == "txt":
            if e.get("alt"):
                cur["lastalt"] = e["alt"]
                cur["alts"][e["alt"]] = e["t"].split("\t", 1)[-1].strip() if "\t" in e["t"] else e["t"].strip()[1:].strip()
            elif cur["lastalt"]:
                cur["alts"][cur["lastalt"]] += " " + e["t"].strip()
            else:
                cur["text"].append(e["t"].strip())
    # renderiza
    out = []
    for q in qs:
        imgs = []
        for pn, c, y0, y1 in q["parts"]:
            x0, x1 = colbox[(pn, c)]
            clip = fitz.Rect(x0, max(0, y0 - 3), x1, y1 + 4)
            if clip.height < 6: continue
            pix = doc[pn].get_pixmap(dpi=DPI, clip=clip)
            im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
            imgs.append(im)
        if not imgs: continue
        wmax = max(i.width for i in imgs)
        tot = sum(i.height for i in imgs)
        canvas = Image.new("RGB", (wmax, tot), "white")
        y = 0
        for i in imgs: canvas.paste(i, (0, y)); y += i.height
        out.append({"n": q["n"], "img": canvas, "text": "\n".join(q["text"]), "alts": [q["alts"].get(L, "") for L in "ABCDE"], "nparts": len(imgs)})
    # dia 1: questões 1–5 aparecem duas vezes (inglês, depois espanhol)
    seen = {}
    for q in out:
        if day == 1 and q["n"] <= 5:
            q["lg"] = "ing" if q["n"] not in seen else "esp"; seen[q["n"]] = 1
    return out

def main(src, imgdir, outjson):
    os.makedirs(imgdir, exist_ok=True)
    allq = []
    for pdf in sorted(glob.glob(os.path.join(src, "*_PV_impresso_D*_CD*.pdf"))):
        ano = int(os.path.basename(pdf)[:4]); day = 1 if "_D1_" in pdf else 2
        qs = process(pdf, day)
        nums = [q["n"] for q in qs]
        esperado = list(range(1, 6)) * 2 + list(range(6, 91)) if day == 1 else list(range(91, 181))
        falt = sorted(set(esperado) - set(nums))
        print(ano, "dia", day, len(qs), "questões", "faltando:", falt[:20], "alts incompletas:", sum(1 for q in qs if sum(1 for a in q["alts"] if a) < 5))
        for q in qs:
            qid = f"{ano}-{q['n']}" + (f"-{q['lg']}" if q.get("lg") else "")
            fn = f"{qid}.webp"
            q["img"].save(os.path.join(imgdir, fn), "WEBP", quality=58, method=6)
            allq.append({"id": qid, "y": ano, "n": q["n"], "d": day, "lg": q.get("lg"), "w": q["img"].width, "h": q["img"].height,
                         "text": q["text"], "alts": q["alts"]})
    json.dump(allq, open(outjson, "w", encoding="utf-8"), ensure_ascii=False)
    print("total", len(allq))

if __name__ == "__main__":
    main(*sys.argv[1:4])
