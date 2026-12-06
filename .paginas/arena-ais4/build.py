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


# ---------- aba Apostila ----------
rep('const AUTO_MENU=["home","room",', 'const AUTO_MENU=["apost","home","room",')
rep('<button class="atlbtn" id="vtest">', '<button class="atlbtn" id="apo"><span style="font-size:2rem">📘</span><span><b>Apostila</b><span>O texto da apostila de revisão, feita a partir dos slides do módulo, por seção. Leia aqui e treine nas salas.</span></span></button>\n      <button class="atlbtn" id="vtest">')
rep('$("#rol").onclick=startRoulette;', '$("#rol").onclick=startRoulette;$("#apo").onclick=()=>go({v:"apost"});')
rep('${srPanel(a)}', '<button class="simbtn" id="apogo" style="--acc:var(--${a})"><span class="ic">📘</span><span><b>Apostila desta sala</b><span>As seções da apostila que esta sala cobra</span></span></button>\n    ${srPanel(a)}')
rep('const gb=$("#gibi");', 'const ag=$("#apogo");if(ag)ag.onclick=()=>go({v:"apost",a});const gb=$("#gibi");')
rep('  if(view.v==="atlas")return renderAtlasIndex();', '  if(view.v==="apost")return renderApost();\n  if(view.v==="atlas")return renderAtlasIndex();')
rep('/* ---------- 🎯 simulado no formato de cada prova ---------- */', r"""/* ---------- 📘 aba Apostila ---------- */
const APOROOM={seg:["s1"],ras:["s2","s5","s6","s9"],ges:["s3","s4","s9"],pol:["s6","s7","s9"],ext:["s0"]};
function renderApost(){const a=view.a,app=$("#app");S.ar=S.ar||{};const only=a?APOROOM[a]:null;const L=only?APOST.filter(x=>only.includes(x.id)):APOST;
  app.innerHTML=topbar(a?AREAS[a].nome:"Mapa")+`<div class="apo" style="--acc:var(--${a||"ras"})"><h2 style="margin:.3rem 0 .2rem">📘 Apostila${a?" · "+esc(AREAS[a].nome):""}</h2>
   <p class="hint">${a?"Só as seções que esta sala cobra.":"Apostila de revisão da APM-2, feita a partir dos slides do módulo."} Toque no título para abrir; ✓ marca o que você já abriu.${a==="ext"?" Esta sala usa literatura: a apostila só traz os ganchos mínimos (tabela \"Fora desta apostila\").":""}</p>
   <div class="apoix">${L.map(x=>`<button data-go="${x.id}">${esc(x.h)}${S.ar[x.id]?" ✓":""}</button>`).join("")}</div>
   ${L.map((x,j)=>`<details class="rs" id="ap-${x.id}" data-id="${x.id}" ${L.length===1||j===0?"open":""}><summary><span>${esc(x.h)}${S.ar[x.id]?" ✓":""}</span></summary><div class="rb2 apob">${x.html}</div></details>`).join("")}
   <div class="row">${a?`<button class="btn" id="apoq">▶ Questões desta sala</button>`:`<button class="btn ghost" id="apoall">Voltar ao mapa</button>`}</div>
   ${a?`<div class="row"><button class="btn ghost" id="apoall">Apostila inteira</button></div>`:""}</div>`;
  $("#bk").onclick=()=>go(a?{v:"room",a}:{v:"home"});
  const q=$("#apoq");if(q)q.onclick=()=>startMix(a);const al=$("#apoall");if(al)al.onclick=()=>go(a?{v:"apost"}:{v:"home"});
  const mk=d=>{if(!S.ar[d.dataset.id]){S.ar[d.dataset.id]=1;save();}};
  app.querySelectorAll("details.rs").forEach(d=>{if(d.open)mk(d);d.addEventListener("toggle",()=>{if(d.open)mk(d);});});
  app.querySelectorAll(".apoix button").forEach(b=>b.onclick=()=>{const d=document.getElementById("ap-"+b.dataset.go);d.open=true;d.scrollIntoView({behavior:"smooth",block:"start"});});
  app.querySelectorAll(".apob a").forEach(x=>{x.target="_blank";x.rel="noopener";});}

/* ---------- 🎯 simulado no formato de cada prova ---------- */""")
rep("</style>", """.apoix{display:flex;flex-wrap:wrap;gap:.35rem;margin:.4rem 0 .8rem}.apoix button{border:1.5px solid var(--acc);background:var(--panel);color:inherit;border-radius:99px;padding:.3rem .7rem;font:inherit;font-size:.85rem;cursor:pointer;text-align:left}
.apob h3{font-size:1.05rem;margin:1rem 0 .3rem}.apob h4{font-size:.98rem;margin:.8rem 0 .2rem}.apob p{margin:.45rem 0;line-height:1.5}.apob ul,.apob ol{padding-left:1.2rem;margin:.3rem 0}.apob li{margin:.2rem 0}.apob li.tg{list-style:none;margin-left:-1.2rem}
.atab{overflow-x:auto;margin:.5rem 0}.atab table{border-collapse:collapse;width:100%;font-size:.88rem}.atab th,.atab td{border:1px solid var(--line);padding:.35rem .5rem;vertical-align:top;text-align:left}.atab th{background:var(--chip)}.atab p{margin:0}
.apob a{color:var(--acc);overflow-wrap:anywhere}
</style>""")

data = "\n".join(open(f, encoding="utf-8").read() for f in sorted(glob.glob(os.path.join(HERE, "d*.js"))))
open(os.path.join(OUT, "data.js"), "w", encoding="utf-8").write(data)
open(os.path.join(OUT, "tpl.html"), "w", encoding="utf-8").write(t)
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(t.replace("{{DATA}}", data))
print("ok", len(t.replace("{{DATA}}", data)))
