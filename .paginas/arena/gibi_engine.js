/* ---------- 🦠 GIBI: A Jornada de Zé (Pato) ---------- */
const CH={
 ze:{n:"Zé",c:"#ff9db5",acc:""},zem:{n:"Zé mutado",c:"#c084fc",acc:"",spk:1},
 dna:{n:"DNA",c:"#ffd6e0",acc:"🧬"},carc:{n:"Carcinógeno",c:"#555b66",acc:"☠️",spk:1},
 gf:{n:"Fator de crescimento",c:"#9be37a",acc:"✉️"},ras:{n:"RAS",c:"#4fa3ff",acc:"🏎️"},gap:{n:"GAP",c:"#bfc5cf",acc:"🛑"},
 myc:{n:"MYC",c:"#ffb347",acc:"📢"},her2:{n:"HER2",c:"#7dd3fc",acc:"📡"},
 p53:{n:"p53",c:"#3d6bd6",acc:"👮"},rb:{n:"RB",c:"#e07b39",acc:"🚪"},apc:{n:"APC",c:"#6bbf59",acc:"🗑️"},bcat:{n:"β-catenina",c:"#ffd34d",acc:"📦"},
 bcl2:{n:"bcl-2",c:"#9ca3af",acc:"🛡️"},bax:{n:"BAX",c:"#ef4444",acc:"💣"},mito:{n:"Mitocôndria",c:"#fb923c",acc:"🔋"},
 cd8:{n:"T CD8",c:"#2a9d8f",acc:"🚓"},cd4:{n:"T CD4",c:"#38bdf8",acc:"📣"},nk:{n:"NK",c:"#e76f51",acc:"🔍"},tum:{n:"Tumor",c:"#7b2cbf",acc:"🎭",spk:1},
 pem:{n:"Pembrolizumabe",c:"#f4a261",acc:"🧤"},tgf:{n:"TGF-β",c:"#64748b",acc:"💤"},
 plaq:{n:"Plaquetas",c:"#f28482",acc:"🕶️"},ecad:{n:"E-caderina",c:"#a3c4f3",acc:"🧴"},mmp:{n:"MMP-9",c:"#ef476f",acc:"✂️"},cd44:{n:"CD44",c:"#06d6a0",acc:"🧲"},
 sent:{n:"Linfonodo sentinela",c:"#a7f3d0",acc:"🏰"},pato:{n:"Patologista",c:"#f1f5f9",acc:"🔬"},
 tnf:{n:"TNF",c:"#d62828",acc:"🔥"},acth:{n:"ACTH ectópico",c:"#facc15",acc:"💊"},pthrp:{n:"PTHrP",c:"#fde68a",acc:"🦴"},
 uv:{n:"Raio UV",c:"#fde047",acc:"☀️",spk:1},vir:{n:"Vírus",c:"#a3e635",acc:"🦠",spk:1}};
const MOUTH={happy:"M-12 8 Q0 18 12 8",sad:"M-12 14 Q0 4 12 14",angry:"M-12 12 L12 12",wow:"M-5 10 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0",sleep:"M-8 11 L8 11",evil:"M-14 6 Q0 20 14 6 Q0 12 -14 6"};
function charSVG(id,mood){const c=CH[id]||CH.ze;mood=mood||"happy";
  const body=c.spk?`<polygon points="${Array.from({length:16},(_,i)=>{const r=i%2?34:44,a=i*Math.PI/8;return (r*Math.cos(a)).toFixed(1)+","+(r*Math.sin(a)).toFixed(1);}).join(" ")}" fill="${c.c}" stroke="#0002" stroke-width="2"/>`
    :`<circle r="40" fill="${c.c}" stroke="#0002" stroke-width="2"/><circle cx="14" cy="-12" r="9" fill="#ffffff55"/>`;
  const brow=mood==="angry"||mood==="evil"?`<path d="M-20 -18 L-6 -12 M20 -18 L6 -12" stroke="#222" stroke-width="3" stroke-linecap="round"/>`:"";
  const eyes=mood==="sleep"?`<path d="M-17 -6 h10 M7 -6 h10" stroke="#222" stroke-width="3" stroke-linecap="round"/>`
    :`<ellipse cx="-12" cy="-6" rx="5" ry="${mood==="wow"?7:6}" fill="#222"/><ellipse cx="12" cy="-6" rx="5" ry="${mood==="wow"?7:6}" fill="#222"/><circle cx="-10" cy="-8" r="1.6" fill="#fff"/><circle cx="14" cy="-8" r="1.6" fill="#fff"/>`;
  const tear=mood==="sad"?`<path d="M-14 2 q-3 6 0 8 q3 -2 0 -8" fill="#60a5fa"/>`:"";
  return `<svg viewBox="-50 -62 100 112" class="chs" role="img" aria-label="${esc(c.n)}"><g>${body}${brow}${eyes}${tear}<path d="${MOUTH[mood]||MOUTH.happy}" stroke="#222" stroke-width="3" fill="${mood==="wow"||mood==="evil"?"#7f1d1d":"none"}" stroke-linecap="round"/>
    ${c.acc?`<text x="0" y="-38" text-anchor="middle" font-size="28">${c.acc}</text>`:""}</g><text x="0" y="48" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">${esc(c.n)}</text></svg>`;}
function panelHTML(P){
  const cast=(P.cast||[]).map(([id,mood,say],k)=>`<div class="pc">${say?`<div class="bub ${k%2?"r":""}">${md(say)}</div>`:`<div class="bub empty"></div>`}${charSVG(id,mood)}</div>`).join("");
  return `<div class="panel">${P.narr?`<div class="narr">${md(P.narr)}</div>`:""}
    ${P.img?`<img class="pimg2" src="img/${P.img}" alt="">`:""}${P.atlas&&ATLAS[P.atlas]?`<div class="atl">${atlasPic(P.atlas,false)}</div>`:""}
    ${cast?`<div class="cast">${cast}</div>`:""}</div>`;}
function gibiList(){const a="pat";S.ep=S.ep||{};
  return GIBI.map((E,i)=>{const done=S.ep[E.id];return `<button class="epcard ${done?"done":""}" data-ep="${i}"><span class="epn">${i+1}</span><span><b>${esc(E.t)}</b><span>${esc(E.topic)}</span></span><span class="eps">${done?"✓":"▶"}</span></button>`;}).join("");}
function renderGibi(){const app=$("#app");S.ep=S.ep||{};S.fig=S.fig||{};
  const nfig=Object.keys(S.fig).length,tot=GIBI.reduce((s,E)=>s+E.cards.length,0);
  app.innerHTML=topbar(AREAS.pat.nome)+`<div style="--acc:var(--pat)"><h2 style="margin:.3rem 0 .2rem">🦠 A Jornada de Zé</h2>
   <p class="hint">Gibi de Patologia: a célula Zé vira câncer, e os genes, as células de defesa e o patologista viram personagens. Toque para passar os quadrinhos, decida o que acontece e ganhe figurinhas com o que cai na prova.</p>
   <button class="factbtn" id="album">📒 Álbum de figurinhas · ${nfig}/${tot}</button>
   <div class="eplist">${gibiList()}</div>${GIBI.length<9?`<p class="hint">Novos episódios chegando: imunologia tumoral, metástase, patologista, sintomas e carcinógenos.</p>`:""}</div>`;
  $("#bk").onclick=()=>go({v:"room",a:"pat"});$("#album").onclick=()=>go({v:"album"});
  app.querySelectorAll(".epcard").forEach(b=>b.onclick=()=>{view={v:"ep",i:+b.dataset.ep,k:0};render();window.scrollTo({top:0});});}
function renderEp(){const app=$("#app"),E=GIBI[view.i],P=E.panels[view.k],n=E.panels.length;
  const last=view.k===n-1;
  let body="";
  if(P.choice){body=`<div class="panel"><div class="narr">❓ <b>Você decide:</b> ${md(P.choice)}</div><div class="opts" id="eo">${P.opts.map((o,j)=>`<button data-j="${j}"><span class="L">${"ABCD"[j]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="eres"></div></div>`;}
  else body=panelHTML(P);
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--pat)"><div class="ptitle"><h3>Ep. ${view.i+1} · ${esc(E.t)}</h3><span class="k">${view.k+1}/${n}</span></div>
   <div class="progress">${E.panels.map((_,j)=>`<i class="${j<view.k?"on":j===view.k?"cur":""}"></i>`).join("")}</div>${body}
   <div class="row" id="enav"><button class="btn ghost" id="eprev" ${view.k?"":"disabled"}>◀ Voltar</button><button class="btn" id="enext" ${P.choice?"disabled":""}>${last?"🏁 Terminar":"Próximo ▶"}</button></div></div>`;
  $("#bk").onclick=()=>go({v:"gibi"});
  $("#eprev").onclick=()=>{view.k--;render();};
  $("#enext").onclick=()=>{if(last)return finishEp();view.k++;render();window.scrollTo({top:0});};
  if(P.choice)app.querySelectorAll("#eo button").forEach(b=>b.onclick=()=>{const j=+b.dataset.j,ok=j===P.a;
    app.querySelectorAll("#eo button").forEach(x=>{x.disabled=true;if(+x.dataset.j===P.a)x.classList.add("ok");else if(x===b)x.classList.add("bad");});
    $("#eres").innerHTML=(ok?panelHTML(P.okp||{narr:"✅ "+P.ok}):panelHTML(P.badp||{narr:"❌ "+P.bad}))+(ok||!P.okp?"":`<div class="fb ok"><b>Certo era:</b> ${md(P.ok)}</div>`);
    if(ok)gain(5);$("#enext").disabled=false;});}
function finishEp(){const E=GIBI[view.i];S.ep[E.id]=1;S.fig=S.fig||{};E.cards.forEach(c=>S.fig[c[0]+":"+E.id]=1);gain(15);save();
  const app=$("#app");
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--pat)"><div class="result"><div class="big">🏁</div><p><b>Episódio ${view.i+1} concluído!</b> Figurinhas novas:</p></div>
   <div class="figs">${E.cards.map(([id,fact])=>`<div class="fig">${charSVG(id,"happy")}<p>${md(fact)}</p></div>`).join("")}</div>
   ${view.i+1<GIBI.length?`<div class="row"><button class="btn" id="enx">▶ Próximo episódio</button></div>`:""}
   <div class="row"><button class="btn ghost" id="eq">▶ Questões de prova: ${esc(E.topic)}</button></div><div class="row"><button class="btn ghost" id="el">Episódios</button></div></div>`;
  $("#bk").onclick=()=>go({v:"gibi"});const nx=$("#enx");if(nx)nx.onclick=()=>{view={v:"ep",i:view.i+1,k:0};render();window.scrollTo({top:0});};
  $("#eq").onclick=()=>startTopic("pat",E.topic);$("#el").onclick=()=>go({v:"gibi"});}
function renderAlbum(){const app=$("#app");S.fig=S.fig||{};
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--pat)"><h2 style="margin:.3rem 0 .2rem">📒 Álbum de figurinhas</h2><p class="hint">Toque numa figurinha para ver o que cai na prova. As cinzas você ganha terminando o episódio.</p>
   ${GIBI.map((E,i)=>`<h3 style="margin:1rem 0 .3rem">Ep. ${i+1} · ${esc(E.t)}</h3><div class="figs">${E.cards.map(([id,fact])=>{const got=S.fig[id+":"+E.id];
     return `<button class="fig ${got?"":"lock"}" ${got?"":"disabled"}>${charSVG(id,got?"happy":"sleep")}<p class="back">${got?md(fact):"🔒 Termine o episódio"}</p></button>`;}).join("")}</div>`).join("")}</div>`;
  $("#bk").onclick=()=>go({v:"gibi"});app.querySelectorAll(".fig:not(.lock)").forEach(f=>f.onclick=()=>f.classList.toggle("flip"));}
