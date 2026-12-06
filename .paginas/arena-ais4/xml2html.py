"""Converte a apostila (XML do Claude Docs) em seções HTML para a aba Apostila."""
import json, re, sys, html
import xml.etree.ElementTree as ET
x = open(sys.argv[1], encoding="utf-8").read()
root = ET.fromstring(x)
E = html.escape

def inl(el):
    out = ""
    for c in el:
        tag = c.tag
        if tag == "text":
            s = E(c.text or "") + "".join(inl_child(k) for k in c)
            out += s
        elif tag == "date":
            out += E(c.get("value", ""))
        elif tag == "link":
            out += f'<a href="{E(c.get("href") or c.get("url") or "#")}">{inl(c) or E(c.text or "")}</a>'
        else:
            out += inl_child(c)
    return out

def inl_child(c):
    inner = E(c.text or "") + "".join(inl_child(k) for k in c) + ""
    if c.tag == "bold": inner = f"<b>{inner}</b>"
    elif c.tag == "italic": inner = f"<i>{inner}</i>"
    elif c.tag == "link": inner = f'<a href="{E(c.get("href") or c.get("url") or "#")}">{inner}</a>'
    return inner + E(c.tail or "")

def blk(el):
    t = el.tag
    if t == "paragraph":
        h = el.get("heading")
        body = inl(el).strip()
        if not body: return ""
        if h: return f"<h{int(h)+1}>{body}</h{int(h)+1}>"
        return f"<p>{body}</p>"
    if t == "table":
        rows = []
        for r in el:
            cells = "".join(
                (f"<th>{''.join(blk(p) for p in c)}</th>" if c.get("header") == "true" else f"<td>{''.join(blk(p) for p in c)}</td>")
                for c in r)
            rows.append(f"<tr>{cells}</tr>")
        return '<div class="atab"><table>' + "".join(rows) + "</table></div>"
    if t == "list":
        tg = "ol" if el.get("kind") == "ordered" else "ul"
        items = []
        for li in el:
            kids = list(li)
            if li.get("toggle") == "true" and kids:
                items.append(f"<li class=\"tg\"><details><summary>{inl(kids[0])}</summary>{''.join(blk(k) for k in kids[1:])}</details></li>")
            else:
                items.append("<li>" + "".join(blk(k) for k in kids) + "</li>")
        return f"<{tg}>" + "".join(items) + f"</{tg}>"
    return "".join(blk(k) for k in el)

secs, cur = [], None
for el in root:
    if el.tag == "paragraph" and el.get("heading") == "1":
        continue  # título do documento
    if el.tag == "paragraph" and el.get("heading") == "2":
        cur = {"h": inl(el).strip(), "html": ""}
        secs.append(cur); continue
    if cur is None:
        continue  # linha de data e autoria
    cur["html"] += blk(el)
# o simulado já está nas questões da Arena
secs = [s for s in secs if not s["h"].startswith("8.")]
for i, s in enumerate(secs):
    s["id"] = "s%d" % i
    s["html"] = re.sub(r"<p>\s*</p>", "", s["html"])
open(sys.argv[2], "w", encoding="utf-8").write(
    "/* ---------- 📘 APOSTILA (texto da apostila de revisão, baseada nos slides) ---------- */\nconst APOST="
    + json.dumps(secs, ensure_ascii=False) + ";\n")
print([s["h"] for s in secs], sum(len(s["html"]) for s in secs))
