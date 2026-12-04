import sys, re, json
S = sys.argv[1]
NOISE = {'INSTITUTO AOCP', 'ÁREA LIVRE', 'PRM - ACESSO DIRETO', 'Exame Nacional de Residência', 'Exame Nacional de Residência EBSERH',
         'EXAME NACIONAL DE RESIDÊNCIA', 'PROGRAMA DE RESIDÊNCIA COM ACESSO DIRETO - TODOS OS', 'PROGRAMAS', 'Enamed 2026', 'Enamed 2025', 'ENAMED 2025', 'CADERNO 01',
         'PRM - ACESSO DIRETO - TODAS AS ÁREAS', 'Residência Médica', 'FGV Conhecimento', 'Acesso Direto', 'Tipo 1', 'Tipo 1 – Branca', 'Tipo 1 - Branca'}
AREA_HDR = {'Clínica Médica': 'cm', 'Cirurgia Geral': 'cir', 'Cirurgia': 'cir', 'Pediatria': 'ped', 'Ginecologia e Obstetrícia': 'go', 'Obstetrícia e Ginecologia': 'go',
            'Medicina Preventiva e Social': 'prev', 'Medicina de Família e Comunidade': 'prev', 'Saúde Coletiva': 'prev', 'Medicina Preventiva': 'prev'}
ALT = re.compile(r'^\(([A-E])\)\s*(.*)$')
def parse(year, nalt):
    L = [l.rstrip() for l in open(f'{S}/enare/cols/{year}.txt')]
    enamed = year >= 2025
    qs = {}; cur = None; exp = 1; area = None; img = False
    def nxt(i):
        for j in range(i + 1, min(i + 6, len(L))):
            t = L[j].strip()
            if t and t not in NOISE: return t
        return ''
    start = L.index('=====PAGE 2') if year <= 2023 else 0
    for i, raw in enumerate(L):
        if i < start: continue
        t = raw.strip()
        if cur and cur['n'] == 100 and cur['last'] == chr(64 + nalt) and (t.startswith('=====') or t.startswith('-----') or t.startswith('QUESTIONÁRIO') or re.search(r'Tipo 0?\d – .*Página', t)): break
        if re.search(r'Tipo 0?\d – .*Página', t): continue
        if not t or t in NOISE or t.startswith('=====') or t.startswith('-----'): continue
        if t in AREA_HDR: area = AREA_HDR[t]; continue
        m = re.fullmatch(r'QUESTÃO (\d+)(?: ANULADA)?', t) if enamed else (re.fullmatch(r'(\d{1,3})', t))
        if m and int(m.group(1)) == exp and (enamed or (nxt(i) and not ALT.match(nxt(i)) and not re.fullmatch(r'\d+', nxt(i)))):
            if exp == 101: break
            cur = {'n': exp, 'enun': [], 'alts': {}, 'last': None, 'area_hint': area, 'img': False}
            qs[exp] = cur; exp += 1; continue
        if exp > 100 and cur and cur['last'] == chr(64 + nalt) and re.fullmatch(r'\d{1,3}', t) and t == '1': break
        if cur is None: continue
        if t.startswith('[[IMG'): cur['img'] = True; continue
        if re.fullmatch(r'\d{1,2}', t) and not cur['alts'] and False: continue
        m = ALT.match(t)
        nextL = chr(65 + len(cur['alts']))
        if m and m.group(1) == nextL and len(cur['alts']) < nalt:
            cur['alts'][nextL] = [m.group(2)]; cur['last'] = nextL; continue
        if cur['last']: cur['alts'][cur['last']].append(t)
        else: cur['enun'].append(t)
    out = []
    for n, q in sorted(qs.items()):
        def join(ls):
            s = ''
            for l in ls:
                if s.endswith('-') and l[:1].islower(): s = s[:-1] + '\u00ad' + l
                else: s = (s + ' ' + l) if s else l
            return re.sub(r'\s+', ' ', s).strip()
        alts = {k: join(v) for k, v in q['alts'].items()}
        # retira número de página solto no fim da última alternativa
        last = chr(64 + nalt)
        if last in alts: alts[last] = re.sub(r'(\s\d{1,2})+$', '', alts[last])
        out.append({'n': n, 'enunciado': join(q['enun']), 'alternativas': alts, 'area_hint': q['area_hint'], 'img': q['img']})
    return out
gab = json.load(open(f'{S}/enare/gabaritos.json'))
allq = {}
for y in range(2020, 2027):
    nalt = 4 if y >= 2025 else 5
    qs = parse(y, nalt)
    bad = [q['n'] for q in qs if len(q['alternativas']) != nalt or not q['enunciado']]
    for q in qs: q['gabarito'] = gab[str(y)][str(q['n'])]
    print(y, 'questões', len(qs), 'incompletas', bad, 'img', [q['n'] for q in qs if q['img']])
    allq[y] = qs
# resolve hifens de quebra de linha usando o vocabulário do próprio corpus
from collections import Counter
voc = Counter()
for qs in allq.values():
    for q in qs:
        for t in [q['enunciado'], *q['alternativas'].values()]:
            voc.update(w.lower() for w in re.findall(r'[\wÀ-ÿ]+(?:-[\wÀ-ÿ]+)*', t.replace('\u00ad', ' ')))
CLIT = {'se','lo','la','los','las','me','te','nos','lhe','lhes','o','a','os','as','ia','ão'}
def fix(t):
    def rep(m):
        a, b = m.group(1), m.group(2)
        if voc[(a + '-' + b).lower()] > 0: return a + '-' + b
        if voc[(a + b).lower()] > 0: return a + b
        return a + '-' + b if b.lower() in CLIT else a + b
    return re.sub(r'([\wÀ-ÿ]+)\u00ad([\wÀ-ÿ]+)', rep, t).replace('\u00ad', '-')
for qs in allq.values():
    for q in qs:
        q['enunciado'] = fix(q['enunciado']); q['alternativas'] = {k: fix(v) for k, v in q['alternativas'].items()}
json.dump(allq, open(f'{S}/enare/raw.json', 'w'), ensure_ascii=False, indent=1)
