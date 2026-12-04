import json, re, sys
S = sys.argv[1]
d = json.load(open(f'{S}/enare/classified.json'))
out = []; anul = []; img = []
FX = [('a s s o ciados', 'associados'), ('O a t e n d i m ento', 'O atendimento'), ('ﬁ', 'fi'), ('ﬂ', 'fl')]
def fx(t):
    for a, b in FX: t = t.replace(a, b)
    t = re.sub(r'[-]', '•', t)
    return re.sub(r'\s+', ' ', t).strip()
for q in d:
    if q['gabarito'] is None: anul.append(f"{q['ano']}-{q['n']}"); continue
    if q['img']: img.append(f"{q['ano']}-{q['n']}"); continue
    alts = {k: fx(v) for k, v in q['alternativas'].items()}
    out.append({'instituicao': 'ENAMED' if q['ano'] >= 2025 else 'ENARE', 'ano': q['ano'], 'area': q['area'], 'tema': q['tema'],
                'subtema': f"Questão {q['n']}", 'enunciado': fx(q['enunciado']), 'alternativas': alts, 'gabarito': q['gabarito']})
json.dump({'fonte': 'Provas oficiais: ENARE/EBSERH 2020/21 a 2024/25 (acesso direto, caderno tipo 1) e ENAMED/INEP 2025 e 2026 (caderno 1). Gabaritos definitivos.',
           'questoes': out}, open(f'{S}/enare/enare-oficial.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'anuladas:', len(anul), 'com imagem:', len(img), img)
