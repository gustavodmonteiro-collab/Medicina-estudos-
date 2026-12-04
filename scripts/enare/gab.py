import sys, re, json
S = sys.argv[1]  # pasta de trabalho com enare/pdf, enare/txt e enare/cols
HEAD = {2020:'ACESSO DIRETO - PROVA 1', 2021:'ACESSO DIRETO - PROVA 1', 2022:'TODAS AS ÁREAS - PROVA 1',
        2023:'TODOS OS PROGRAMAS - PROVA 1', 2024:'Acesso Direto - TIPO 1'}
def grid(path, head):
    L = open(path).read().split('\n')
    i = next(k for k, l in enumerate(L) if head in l)
    out = {}; rows = [l for l in L[i+1:] if l.strip()][:10]
    for a, b in zip(rows[0::2], rows[1::2]):
        nums = a.split(); ans = b.split()
        assert len(nums) == len(ans) == 20, (a, b)
        for n, x in zip(nums, ans): out[int(n)] = None if x in ('X', '*') else x
    return out
def pairs(path):
    t = open(path).read()
    t = re.sub(r'Anulada\s*\n\s*(\d+)\s+Administrati-', r'\1 Anulada', t)  # 2025 Q10
    out = {}
    for n, x in re.findall(r'(?<!\S)(\d{1,3})\s+(Anulada|Excluída\*?|[A-D]\*?)(?!\S)', t):
        n = int(n)
        if 1 <= n <= 100 and n not in out: out[n] = None if x[0] in 'AE' and len(x) > 2 else x[0]
    return out
res = {}
for y in range(2020, 2027):
    p = f'{S}/enare/txt/{y}-gab.layout.txt'
    g = grid(p, HEAD[y]) if y in HEAD else pairs(p)
    res[y] = g
    print(y, len(g), 'anuladas:', [n for n, v in g.items() if v is None])
json.dump(res, open(f'{S}/enare/gabaritos.json', 'w'))
