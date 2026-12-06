"""Gera a Arena AIS-4 a partir do modelo da Arena M3 e dos arquivos de dados d*.js."""
import glob, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]  # tpl.html da Arena M3
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)
t = open(SRC, encoding="utf-8").read()


def rep(old, new, count=1, regex=False):
    global t
    n = len(re.findall(old, t, flags=re.S)) if regex else t.count(old)
    if n != count:
        raise SystemExit(f"esperava {count} ocorrência(s), achei {n}: {old[:80]!r}")
    t = re.sub(old, new, t, flags=re.S) if regex else t.replace(old, new)


SW = 'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'
ICON = "const ICON={\n" + ",\n".join([
    f"seg:'<svg {SW}><path d=\"M24 5 9 11v12c0 9 6 16 15 20 9-4 15-11 15-20V11Z\" fill=\"currentColor\" fill-opacity=\".18\"/><path d=\"m17 24 5 5 9-10\"/></svg>'",
    f"ras:'<svg {SW}><circle cx=\"24\" cy=\"12\" r=\"5\" fill=\"currentColor\" fill-opacity=\".18\"/><circle cx=\"11\" cy=\"35\" r=\"5\"/><circle cx=\"37\" cy=\"35\" r=\"5\"/><path d=\"M21 16 14 31M27 16l7 15M16 35h16\"/></svg>'",
    f"ges:'<svg {SW}><rect x=\"7\" y=\"7\" width=\"15\" height=\"15\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".18\"/><rect x=\"26\" y=\"7\" width=\"15\" height=\"15\" rx=\"3\"/><rect x=\"7\" y=\"26\" width=\"15\" height=\"15\" rx=\"3\"/><rect x=\"26\" y=\"26\" width=\"15\" height=\"15\" rx=\"3\" fill=\"currentColor\" fill-opacity=\".18\"/></svg>'",
    f"pol:'<svg {SW}><path d=\"M6 18 24 7l18 11Z\" fill=\"currentColor\" fill-opacity=\".18\"/><path d=\"M10 22v14M19 22v14M29 22v14M38 22v14M6 41h36\"/></svg>'",
    f"ext:'<svg {SW}><path d=\"M24 12c-4-3-10-4-17-3v29c7-1 13 0 17 3 4-3 10-4 17-3V9c-7-1-13 0-17 3Z\" fill=\"currentColor\" fill-opacity=\".18\"/><path d=\"M24 12v29\"/></svg>'",
]) + "};\n"
rep(r"const ICON=\{.*?\};\n(?=const GAMES)", ICON.replace("\\", "\\\\"), regex=True)
rep('const ORDER=["par","mic","imu","pat"];', 'const ORDER=["seg","ras","ges","pol","ext"];')

# cores: as salas da M3 viram as da AIS-4 e entra a quinta
for old, new in (("--par", "--ges"), ("--mic", "--pol"), ("--imu", "--ras"), ("--pat", "--seg")):
    t = t.replace(old, new)
rep("--seg:#d9474f;", "--seg:#d9474f; --ext:#b26a00;")
rep("--seg:#ff7a80;", "--seg:#ff7a80; --ext:#f0b54a;", count=2)
rep('room||"imu"', 'room||"ras"')

# identidade e armazenamento separados da M3
rep("<title>Arena M3</title>", "<title>Arena AIS-4</title>")
rep("Arena M3<small>Provas antigas como jogo</small>", "Arena AIS‑4<small>APM-2 · revisão como jogo</small>")
rep('"arena-m3"', '"arena-ais4"', count=2)
rep('"arena-m3-"', '"arena-ais4-"')
rep('+"/arena")', '+"/arena-ais4")')

# quinta sala ocupa a linha inteira
rep("</style>", ".room[data-a=\"ext\"]{grid-column:1/-1;min-height:120px}\n</style>")
# início: sem atlas de figuras
rep(r'<button class="atlbtn" id="atl">.*?</button>\s*', "", regex=True)
rep('$("#atl").onclick=()=>go({v:"atlas"});', "")
rep(r'<p class="note">Tudo nos jogos vem das provas antigas.*?</p>',
    '<p class="note">Tudo vem da apostila de revisão da APM-2 (slides do módulo, CAB 28, Kemper et al. 2026, PNAB 2017 e DCN 2025): cada item mostra de qual seção saiu. A sala <b>Sem slide</b> usa literatura clássica, porque não veio material da disciplina; confira no caderno. Uma sala fica 100% quando você acerta cada item pelo menos uma vez.</p>', regex=True)

# textos que falavam de "provas antigas"
rep('lig:{n:"Ligações",i:"🔗",d:"Pares do que já caiu nas provas"}', 'lig:{n:"Ligações",i:"🔗",d:"Pares que costumam cair"}')
rep('d:"Frase de prova com uma palavra errada: ache e conserte"', 'd:"Frase com uma palavra errada: ache e conserte"')
rep(r'vf:\{n:"Deslize V ou F",i:"👆",d:"[^"]*"\}', 'vf:{n:"Deslize V ou F",i:"👆",d:"Afirmativas da apostila: direita = verdadeira · esquerda = falsa"}', regex=True)
rep('GAMES.prova={n:"Prova antiga",i:"📝",d:"Questões reais das provas antigas, com o porquê de cada alternativa"};',
    'GAMES.prova={n:"Questões",i:"📝",d:"No estilo da prova, com o porquê de cada alternativa"};')
rep("Caiu em:", "Fonte:", count=2)
rep("este assunto caiu ${conceptFreq(run.a,TOP[run.a].map[i])}×", "${conceptFreq(run.a,TOP[run.a].map[i])} questões neste conceito")
rep("mais cobrado:", "mais questões:")
rep("As questões que mais caíram vêm primeiro", "Os conceitos com mais questões vêm primeiro")
rep("Fatos das provas antigas, do mais cobrado ao menos cobrado em cada assunto.", "Fatos da apostila, do conceito com mais questões ao com menos.")
rep(r"const SIMFMT=\{.*?\};", 'const SIMFMT={seg:"10 questões de qualidade e segurança do paciente",ras:"10 questões de RAS, PTS, matriciamento e classificação de risco",ges:"10 questões de gestão de pessoas, SWOT e GUT",pol:"10 questões de PNAB, DCN, economia, financiamento e auditoria",ext:"10 questões dos temas sem slide (literatura)"};', regex=True)
rep(r"const NOSHUF=\{.*?\};", "const NOSHUF={};", regex=True)

# tutor (Claude) com o contexto da AIS-4
rep(r"const ASKREF=\{.*?\};", 'const ASKREF={seg:"slides de Segurança do Paciente na APS, OMS (ICPS), Portarias 529, 1.377 e 2.095/2013",ras:"PNAB 2017, CAB 28, Kemper et al. (APS em Revista, 2026) e Campos e Domitti (2007)",ges:"slides da Profa. Denise (gestão de pessoas, SWOT e GUT) e PGTES",pol:"PNAB 2017, DCN (Res. CNE/CES 3/2025), LC 141/2012 e Lei 8.689/1993",ext:"Matus (PES), Manual da ONA, Tratado de MFC, Pichon-Rivière, PNPIC e Campos (Método Paideia)"};', regex=True)
rep("(UFC Sobral, módulo 3)", "(Sobral, módulo Atenção Integral em Saúde 4: gestão, qualidade e segurança na APS)")
rep("(UFC Sobral, módulo 3: Parasitologia, Microbiologia, Imunologia e Patologia)", "(Sobral, módulo Atenção Integral em Saúde 4: gestão, qualidade e segurança na APS)")

data = "\n".join(open(f, encoding="utf-8").read() for f in sorted(glob.glob(os.path.join(HERE, "d*.js"))))
open(os.path.join(OUT, "data.js"), "w", encoding="utf-8").write(data)
open(os.path.join(OUT, "tpl.html"), "w", encoding="utf-8").write(t)
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(t.replace("{{DATA}}", data))
print("ok", len(t.replace("{{DATA}}", data)))
