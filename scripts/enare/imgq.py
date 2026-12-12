# Localiza, para cada questão com imagem, a página e a caixa da figura
import sys, json, re, pdfplumber
S = sys.argv[1]
raw = json.load(open(f'{S}/enare/raw.json'))
alvo = {}
for y, qs in raw.items():
    for q in qs:
        if q['img'] and q['gabarito']: alvo.setdefault(int(y), []).append(q['n'])
res = []
for y, ns in sorted(alvo.items()):
    pdf = pdfplumber.open(f'{S}/enare/pdf/{y}-prova.pdf')
    lim = 34 if y <= 2021 else len(pdf.pages)
    for n in ns:
        pat = re.compile(rf'^QUESTÃO {n}\b' if y >= 2025 else rf'^{n}$')
        for pi in range(1 if y <= 2023 else 0, lim):
            p = pdf.pages[pi]
            words = p.extract_words(keep_blank_chars=True, x_tolerance=1.5)
            lines = {}
            for w in words: lines.setdefault(round(w['top']), []).append(w)
            hits = []
            for top, ws in lines.items():
                ws.sort(key=lambda w: w['x0'])
                txt = ' '.join(w['text'] for w in ws)
                for w in ws:
                    if pat.match(w['text'].strip()) or (y >= 2025 and pat.match(txt[txt.find('QUEST'):] if 'QUEST' in txt else '')):
                        hits.append((w['x0'], w['top']))
            if hits:
                ims = [dict(x0=round(i['x0']), top=round(i['top']), x1=round(i['x1']), bottom=round(i['bottom'])) for i in p.images if i['width'] > 60 and i['height'] >= 80]
                if ims:
                    res.append(dict(ano=y, n=n, page=pi, hit=[round(h[0]) for h in hits][:3], hit_top=[round(h[1]) for h in hits][:3], imgs=ims, w=round(p.width), h=round(p.height)))
                    break
print(json.dumps(res, indent=0))
json.dump(res, open(f'{S}/enare/imgq.json', 'w'))
