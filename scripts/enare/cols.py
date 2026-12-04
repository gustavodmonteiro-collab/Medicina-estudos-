# Extrai texto por coluna (esquerda depois direita) de cada página, decodificando (cid:N) quando há mapa
import sys, json, re, pdfplumber
pdf_path, out = sys.argv[1], sys.argv[2]
fmap = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
base = fmap.get('/HDAVJE+Calibri-Light', {})
ital = fmap.get('/ZMZZBU+Calibri-LightItalic', {})
EXTRA = {'415':'ti','304':'fí','417':'tí','414':'tf','332':'ft','1046':'₂'}
cidre = re.compile(r'\(cid:(\d+)\)')
def dec(ch):
    t = ch['text']; m = cidre.fullmatch(t)
    if not m: return t
    g = m.group(1)
    src = ital if 'Italic' in ch['fontname'] else base
    return src.get(g) or EXTRA.get(g) or '⁇'
def lines_of(chars, imgs):
    sizes = sorted(c['size'] for c in chars) or [10]
    med = sizes[len(sizes)//2]
    big = [c for c in chars if c['size'] >= 0.75 * med]
    small = [c for c in chars if c['size'] < 0.75 * med]
    big.sort(key=lambda c: (round(c['top']), c['x0']))
    rows = []
    for c in big:
        if rows and abs(rows[-1][0] - c['top']) < 3: rows[-1][1].append(c)
        else: rows.append([c['top'], [c]])
    for c in small:
        def ov(r):
            rt = min(x['top'] for x in r[1]); rb = max(x['bottom'] for x in r[1])
            return min(rb, c['bottom']) - max(rt, c['top'])
        best = max(rows, key=ov, default=None)
        if best and ov(best) > 0: best[1].append(c)
        else: rows.append([c['top'], [c]])
    for im in imgs: rows.append([im['top'], [], f"[[IMG {round(im['width'])}x{round(im['height'])}]]"])
    rows.sort(key=lambda r: r[0])
    res = []
    for r in rows:
        if len(r) == 3: res.append(r[2]); continue
        top, cs = r
        cs.sort(key=lambda c: c['x0']); s = ''; prev = None
        for c in cs:
            t = dec(c)
            if prev is not None and c['x0'] - prev['x1'] > 0.18 * c['size'] and not s.endswith(' ') and t != ' ': s += ' '
            s += t; prev = c
        res.append(re.sub(r'\s+', ' ', s).strip())
    return res
with pdfplumber.open(pdf_path) as pdf, open(out, 'w') as f:
    for i, p in enumerate(pdf.pages[:int(sys.argv[4]) if len(sys.argv) > 4 else None]):
        mid = p.width / 2
        ch = [c for c in p.chars if c['text'].strip() or c['text'] == ' ']
        left = [c for c in ch if c['x1'] <= mid + 2]
        right = [c for c in ch if c['x1'] > mid + 2]
        f.write(f'\n=====PAGE {i+1}\n')
        ims = [im for im in p.images if im['width'] > 60 and im['height'] >= 80]
        for l in lines_of(left, [im for im in ims if im['x0'] < mid - 20]): f.write(l + '\n')
        f.write('-----COL2\n')
        for l in lines_of(right, [im for im in ims if im['x0'] >= mid - 20]): f.write(l + '\n')
