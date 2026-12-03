"""Extrai os cadernos "ENEM por Objetos de Conhecimento" (apostas 2026).

Uso: python3 extract_apostas.py <pdf> <CH|CN> <saida_dir>
Gera <saida_dir>/apostas-<area>.json (questões + comentários) e
<saida_dir>/img/<area>-<n>.webp (recorte de cada questão, juntando páginas).
"""
import io, json, os, re, sys
import fitz
from PIL import Image

DPI = 150
X0, X1 = 55, 541          # margens úteis do conteúdo
TOP, BOT = 32, 806        # cabeçalho e rodapé corridos
LET = "ABCDE"


def toc_pages(doc):
    t = {name: p for _, name, p in doc.get_toc()}
    return t["Questões"] - 1, t["Gabarito"] - 1, t["Comentários"] - 1, t["Contracapa"] - 1


def lines_of(page):
    out = []
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            x0, y0, x1, y1 = b["bbox"]
            if y1 > TOP and y0 < BOT and x0 < 545:
                out.append(dict(y0=y0, y1=y1, x0=x0, x1=x1, kind="img", text="", spans=[]))
            continue
        for l in b["lines"]:
            x0, y0, x1, y1 = l["bbox"]
            if y1 < TOP or y0 > BOT or x0 > 560:
                continue
            txt = "".join(s["text"] for s in l["spans"])
            if not txt.strip():
                continue
            out.append(dict(y0=y0, y1=y1, x0=x0, x1=x1, kind="txt", text=txt.strip(), spans=l["spans"], block=id(b)))
    for d in page.get_drawings():
        r = d["rect"]
        if r.width >= 460 or r.height < 3 or r.y1 < TOP or r.y0 > BOT or r.x0 > 545:
            continue
        out.append(dict(y0=r.y0, y1=r.y1, x0=r.x0, x1=r.x1, kind="draw", text="", spans=[]))
    out.sort(key=lambda e: (round((e["y0"] + e["y1"]) / 6), e["x0"]))
    return out


def spaced(t):
    return re.sub(r"\s+", "", t)


def extract_questions(doc, p0, p1):
    qs, cur, obj = [], None, None
    for pn in range(p0, p1):
        page = doc[pn]
        for e in lines_of(page):
            t = e["text"]
            st = spaced(t)
            if e["kind"] == "txt" and st.startswith("OBJETODECONHECIMENTO"):
                cur = None
                m = re.search(r"·(.+)$", t)
                obj = dict(disc=spaced(m.group(1)).capitalize() if m else None, nome=[], eixo=None, sub=None, box=True)
                continue
            m = re.match(r"^QUESTÃO\s*(\d+)$", t) if e["kind"] == "txt" else None
            if m:
                o = obj or {}
                nome = " ".join(o.get("nome", [])).strip()
                cur = dict(n=int(m.group(1)), disc=o.get("disc"), obj=nome, eixo=o.get("eixo"), sub=o.get("sub"),
                           segs=[], lines=[], els=[])
                if obj is not None:
                    obj["box"] = False
                qs.append(cur)
                cur["start"] = (pn, e["y1"] + 5)
                continue
            if cur is None:
                if obj is not None and obj.get("box") and e["kind"] == "txt":
                    size = e["spans"][0]["size"]
                    if t.startswith("Subtópico:"):
                        obj["sub"] = t.split(":", 1)[1].strip()
                    elif size > 10:
                        obj["nome"].append(t)
                    else:
                        obj["eixo"] = (obj["eixo"] + " " + t) if obj["eixo"] else t
                continue
            if e["kind"] == "txt" and "VER COMENTÁRIO" in t:
                continue
            spn, sy = cur["start"]
            if pn == spn and e["y0"] < sy - 3:
                continue
            if cur["segs"] and cur["segs"][-1][0] == pn:
                s = cur["segs"][-1]
                s[2] = max(s[2], e["y1"])
            else:
                top = sy if pn == spn else TOP
                cur["segs"].append([pn, min(top, e["y0"] - 2), e["y1"]])
            cur["els"].append((pn, e))
            if e["kind"] == "txt":
                cur["lines"].append(e)
    return qs


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def line_html(e):
    """Texto de uma linha com negrito, itálico, sobrescrito e subscrito."""
    spans = [s for s in e["spans"] if s["text"]]
    base = max(spans, key=lambda s: len(s["text"].strip()))
    by, bsz = base["origin"][1], base["size"]
    out = ""
    for s in spans:
        t = esc(s["text"])
        if not t.strip():
            out += t; continue
        bold, ital = s["flags"] & 16 or "Bold" in s["font"] or "Black" in s["font"], s["flags"] & 2 or "Italic" in s["font"]
        if s["size"] < bsz * 0.85 and s is not base:
            t = f"<sup>{t}</sup>" if s["origin"][1] < by - 0.5 else f"<sub>{t}</sub>" if s["origin"][1] > by + 0.5 else t
        if bold and not (base is s and len(spans) == 1 and bsz > 9.5 and not e["text"].isupper()):
            t = f"<b>{t}</b>"
        if ital:
            t = f"<i>{t}</i>"
        out += t
    return out.replace("</b><b>", "").replace("</i><i>", "").replace("</sup><sup>", "").replace("</sub><sub>", "")


def figures(els):
    """Agrupa imagens e desenhos próximos em regiões de figura, por página."""
    regs = []
    for pn, e in els:
        if e["kind"] == "txt":
            continue
        if e["kind"] == "draw" and (e["x1"] - e["x0"]) < 14 and (e["y1"] - e["y0"]) < 14:
            continue          # bolinhas das alternativas
        r = [pn, e["x0"], e["y0"], e["x1"], e["y1"]]
        merged = True
        while merged:
            merged = False
            for o in regs:
                if o[0] == r[0] and o[1] - 8 <= r[3] and r[1] <= o[3] + 8 and o[2] - 8 <= r[4] and r[2] <= o[4] + 8:
                    regs.remove(o)
                    r = [pn, min(o[1], r[1]), min(o[2], r[2]), max(o[3], r[3]), max(o[4], r[4])]
                    merged = True
                    break
        regs.append(r)
    return [r for r in regs if (r[3] - r[1]) > 30 and (r[4] - r[2]) > 20]


def build_html(doc, q, iid, outdir):
    regs = figures(q["els"])
    inside = lambda pn, e: next((k for k, r in enumerate(regs) if r[0] == pn and r[1] - 3 <= (e["x0"] + e["x1"]) / 2 <= r[3] + 3
                                  and r[2] - 3 <= (e["y0"] + e["y1"]) / 2 <= r[4] + 3), None)
    items = []          # (pn, y, kind, payload)
    for k, r in enumerate(regs):
        items.append((r[0], r[2], "fig", k))
    for pn, e in q["els"]:
        if e["kind"] == "txt" and inside(pn, e) is None:
            items.append((pn, (e["y0"] + e["y1"]) / 2, "txt", e))
    # a letra da alternativa vem antes do texto da mesma linha
    texts = [(pn, y, p) for pn, y, k, p in items if k == "txt"]
    for idx, (pn, y, k, p) in enumerate(items):
        if k == "txt" and len(p["text"]) == 1 and p["text"] in LET and p["x0"] < 70:
            near = [y2 for pn2, y2, p2 in texts if pn2 == pn and p2["x0"] > 75 and abs(y2 - y) < 4]
            if near:
                items[idx] = (pn, min(near) - 0.01, k, p)
    items.sort(key=lambda x: (x[0], x[1]))
    figs, html, para, alts, cur_alt, last = [], [], [], {}, None, None

    def flush():
        nonlocal para
        if para:
            cls, parts = para[0], para[1:]
            parts = [re.sub(r"(\w)-$", "\\1-\u200b", x) for x in parts]
            html.append(f'<p class="{cls}">' + " ".join(parts).replace("\u200b ", "") + "</p>" if cls else "<p>" + " ".join(parts).replace("\u200b ", "") + "</p>")
        para = []

    for pn, y, kind, p in items:
        if kind == "fig":
            flush(); cur_alt = None
            r = regs[p]
            pix = doc[pn].get_pixmap(dpi=200, clip=fitz.Rect(r[1] - 2, r[2] - 2, r[3] + 2, r[4] + 2))
            im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
            fid = f"{iid}.f{len(figs)}"
            im.save(os.path.join(outdir, "img", fid + ".webp"), "WEBP", quality=70, method=6)
            figs.append(fid)
            wpt = r[3] - r[1]
            html.append(f'<figure data-fig="{fid}" data-w="{im.width}" data-h="{im.height}" style="max-width:{min(100, round(wpt / 4.73))}%"></figure>')
            last = None
            continue
        e, t = p, p["text"]
        size = e["spans"][0]["size"]
        if len(t) == 1 and t in LET and size < 8.5 and e["x0"] < 70:
            flush(); cur_alt = t; alts[t] = ""; last = e; continue
        if cur_alt and e["x0"] > 75:
            alts[cur_alt] = (alts[cur_alt] + " " + line_html(e)).strip(); last = e; continue
        cur_alt = None
        h = line_html(e)
        cls = "src" if size < 8.3 else "note" if size < 9.6 and not t.isupper() else "h" if t.isupper() and size < 9.6 else ""
        newp = (not para or last is None or cls != para[0] or e["x0"] > 72 or e["y0"] - last["y1"] > 4.5
                or (e["y0"] < last["y0"] and pn == pn) and False)
        if cls == "h":
            flush(); html.append(f"<h4>{h}</h4>"); last = e; continue
        if newp and not (para and last is not None and e["y0"] < last["y0"] - 100 and not re.search(r"[.:!?”)]$", para[-1])):
            flush(); para = [cls]
        para.append(h)
        last = e
    flush()
    if alts:
        html.append('<ol class="alts">' + "".join(f'<li data-l="{L}">{alts.get(L, "")}</li>' for L in LET) + "</ol>")
    return "".join(html), figs


def crop(doc, segs):
    parts = []
    for pn, y0, y1 in segs:
        clip = fitz.Rect(X0, max(y0 - 2, TOP), X1, min(y1 + 4, BOT))
        pix = doc[pn].get_pixmap(dpi=DPI, clip=clip)
        parts.append(Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB"))
    w = max(p.width for p in parts)
    h = sum(p.height for p in parts)
    img = Image.new("RGB", (w, h), (245, 241, 231))
    y = 0
    for p in parts:
        img.paste(p, (0, y)); y += p.height
    return img


def split_alts(lines):
    stem, alts, cur = [], {}, None
    for e in lines:
        t = e["text"]
        if len(t) == 1 and t in LET and e["spans"][0]["size"] < 8.5 and e["x0"] < 70:
            cur = t; alts[cur] = ""; continue
        if cur and e["x0"] > 75:
            alts[cur] = (alts[cur] + " " + t).strip()
        else:
            cur = None if cur and e["x0"] <= 75 and alts.get(cur) else cur
            stem.append(t)
    return " ".join(stem), [alts.get(L, "") for L in LET]


SUPMAP = str.maketrans("0123456789+-−", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻")


def span_text(s):
    t = s["text"]
    if s["flags"] & 1 and t.strip():
        return "<sup>" + t + "</sup>"
    return t


def extract_comments(doc, p0, p1):
    com, cur, para, last_y = {}, None, [], None

    def flush():
        if cur is not None and para:
            cur["paras"].append(" ".join(para).strip())
        para.clear()

    for pn in range(p0, p1):
        for b in doc[pn].get_text("dict")["blocks"]:
            if b["type"] != 0:
                continue
            for l in b["lines"]:
                x0, y0, x1, y1 = l["bbox"]
                if y1 < TOP or y0 > BOT or x0 > 560:
                    continue
                raw = "".join(s["text"] for s in l["spans"]).strip()
                if not raw or "VOLTAR À QUESTÃO" in raw:
                    continue
                st = spaced(raw)
                m = re.match(r"^QUESTÃO(\d+)$", st)
                if m:
                    flush()
                    cur = com.setdefault(int(m.group(1)), dict(g=None, tema=None, paras=[]))
                    last_y = None
                    continue
                if cur is None or st in ("COMENTÁRIOS", "Resoluçãocomentada") or st.startswith("Questões1a"):
                    continue
                m = re.match(r"^GABARITO([A-E]|ANULADA)$", st)
                if m:
                    cur["g"] = m.group(1)[0] if m.group(1) != "ANULADA" else "X"
                    continue
                if cur["g"] and cur["tema"] is None and l["spans"][0]["size"] < 9:
                    cur["tema"] = raw
                    continue
                txt = "".join(span_text(s) for s in l["spans"])
                txt = re.sub(r"</sup><sup>", "", txt)
                # novo parágrafo quando há espaço vertical maior que o entrelinhas normal
                if last_y is not None and (y0 - last_y > 6 or y0 < last_y - 50) \
                        and re.search(r"[.!?:)\]”\"]$", para[-1] if para else "."):
                    flush()
                para.append(txt.strip())
                last_y = y1
    flush()
    return com


SENT = re.compile(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÀÇ])")
REF = re.compile(r"\b(?:alternativas?|letras?|opç(?:ão|ões))\s+((?:[A-E](?:\s*,\s*|\s+e\s+|\s+ou\s+)?)+)")


FINAL = re.compile(r"(resposta (correta )?é a (alternativa|letra)|gabarito é|o que (afirma|diz|indica|propõe|descreve) a (alternativa|letra) [A-E]|portanto, a alternativa [A-E]\.?$)", re.I)
REF2 = re.compile(r"\b[ea]\s+a\s+([A-E])\b(?=\s+(?:porque|por|que|erra|confunde|troca|inverte|ignora|atribui|,))")


def letters(s):
    ls = []
    for grp in REF.findall(s):
        ls += re.findall(r"[A-E]", grp)
    m = re.match(r"^(?:A|Já a)\s+([A-E])(?:\s*,\s*a\s+([A-E]))*(?:\s+e\s+a\s+([A-E]))?\s+[a-zà-ú]", s)
    if m:
        ls += [x for x in m.groups() if x]
    if ls:
        ls += REF2.findall(s)
    return list(dict.fromkeys(ls))


def structure(c):
    """Divide o comentário: resposta direta, resolução e alternativa por alternativa."""
    paras = [p for p in c["paras"] if p]
    g = c["g"]
    alts = {L: [] for L in LET}
    keep, plain_last = [], []
    for k, p in enumerate(paras):
        rest = []
        for s in SENT.split(p):
            if FINAL.search(s):
                continue
            ls = letters(s)
            if ls:
                for L in ls:
                    alts[L].append(s)
            else:
                rest.append(s)
        if rest:
            keep.append(" ".join(rest))
            plain_last = rest
    concl = plain_last[-1] if plain_last else ""
    out = {L: " ".join(v) for L, v in alts.items() if v and L != g}
    if g in LET:
        out[g] = "**Correta.** " + (" ".join(alts[g]) if alts[g] else concl)
    return dict(direta=concl, resolucao="\n\n".join(keep), alts=out)


def main(pdf, area, outdir):
    doc = fitz.open(pdf)
    pq, pg, pc, pend = toc_pages(doc)
    qs = extract_questions(doc, pq, pg)
    com = extract_comments(doc, pc, pend)
    os.makedirs(os.path.join(outdir, "img"), exist_ok=True)
    res = []
    for q in qs:
        img = crop(doc, q["segs"])
        iid = f"{area}-{q['n']}"
        img.save(os.path.join(outdir, "img", iid + ".webp"), "WEBP", quality=60, method=6)
        stem, alts = split_alts(q["lines"])
        html, figs = build_html(doc, q, iid, outdir)
        c = com.get(q["n"], dict(g=None, tema=None, paras=[]))
        res.append(dict(id=iid, n=q["n"], disc=q["disc"] or ("Humanas" if area == "CH" else None), obj=q["obj"],
                        eixo=q["eixo"], sub=q["sub"], g=c["g"], tema=c["tema"], w=img.width, h=img.height,
                        t=stem[:600], alts=alts, html=html, figs=figs, exp=structure(c) if c["paras"] else None))
    json.dump(res, open(os.path.join(outdir, f"apostas-{area}.json"), "w"), ensure_ascii=False, indent=0)
    miss = [q["n"] for q in res if not q["g"]]
    print(area, len(res), "questões; sem gabarito:", miss[:20], "; sem alt:",
          [q["n"] for q in res if not all(q["alts"])][:20])


if __name__ == "__main__":
    main(*sys.argv[1:4])
