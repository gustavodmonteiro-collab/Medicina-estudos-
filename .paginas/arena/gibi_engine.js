/* ---------- 🦠 GIBI v2: A Jornada de M.Zoi (Pato) e Os Guardiões (Imuno) ---------- */
const CH={
 ze:{n:"M.Zoi",c:"#ff9db5",b:"Só divido quando mandam!"},zem:{n:"M.Zoi mutado",c:"#c084fc",spk:1,b:"Somos todos clones de uma célula só!"},
 dna:{n:"DNA",c:"#ffd6e0",acc:"🧬"},carc:{n:"Carcinógeno",c:"#555b66",acc:"☠️",spk:1,b:"Dano NÃO letal: o pior tipo!"},
 gf:{n:"Fator de crescimento",c:"#9be37a",acc:"✉️",b:"Eu não mudo: só grito mais alto!"},ras:{n:"RAS",c:"#4fa3ff",acc:"🏎️",b:"Tô preso no GTP!"},gap:{n:"GAP",c:"#bfc5cf",acc:"🛑",b:"Desliga, RAS!"},
 myc:{n:"MYC",c:"#ffb347",acc:"📢",b:"Burkitt é comigo!"},her2:{n:"HER2",c:"#7dd3fc",acc:"📡",b:"Amplificado na mama!"},
 p53:{n:"p53",c:"#3d6bd6",acc:"👮",b:"Ou conserta, ou morre!"},rb:{n:"RB",c:"#e07b39",acc:"🚪",b:"Daqui pra fase S você não passa!"},apc:{n:"APC",c:"#6bbf59",acc:"🗑️",b:"Lixo pra fora, β-catenina!"},bcat:{n:"β-catenina",c:"#ffd34d",acc:"📦",b:"Sem APC eu ligo c-MYC e ciclina D1!"},
 bcl2:{n:"bcl-2",c:"#9ca3af",acc:"🛡️",b:"Ninguém morre no meu turno!"},bax:{n:"BAX",c:"#ef4444",acc:"💣",b:"Eu abro a mitocôndria!"},mito:{n:"Mitocôndria",c:"#fb923c",acc:"🔋",b:"Citocromo c guardado aqui!"},
 cd8:{n:"T CD8",c:"#2a9d8f",acc:"🚓",b:"Documento no MHC I, por favor!"},cd4:{n:"T CD4",c:"#38bdf8",acc:"📣",b:"IFN-γ pro macrófago, IL-2 pra NK!"},nk:{n:"NK",c:"#e76f51",acc:"🔍",b:"Sem MHC I? Te pego!"},tum:{n:"Tumor",c:"#7b2cbf",acc:"🎭",spk:1,b:"Meu PD-L1 te desliga!"},
 pem:{n:"Pembrolizumabe",c:"#f4a261",acc:"🧤",b:"Anti-PD-1: tira a máscara!"},tgf:{n:"TGF-β",c:"#64748b",acc:"💤",b:"Durmam todos!"},
 plaq:{n:"Plaquetas",c:"#f28482",acc:"🕶️",b:"Fica no meio da gente!"},ecad:{n:"E-caderina",c:"#a3c4f3",acc:"🧴",b:"Sem mim, ninguém fica grudado!"},mmp:{n:"MMP-9",c:"#ef476f",acc:"✂️",b:"Corto o colágeno IV!"},cd44:{n:"CD44",c:"#06d6a0",acc:"🧲",b:"Grudo no hialuronato!"},
 mb:{n:"Membrana basal",c:"#fde68a",acc:"🧱"},sent:{n:"Linfonodo sentinela",c:"#a7f3d0",acc:"🏰",b:"Sou o primeiro da fila da linfa!"},pato:{n:"Patologista",c:"#f1f5f9",acc:"🔬",b:"Estádio manda mais que grau!"},
 tnf:{n:"TNF",c:"#d62828",acc:"🔥",b:"Caquexia NÃO é paraneoplásica!"},acth:{n:"ACTH ectópico",c:"#facc15",acc:"💊",b:"Pequenas células me fabricam!"},pthrp:{n:"PTHrP",c:"#fde68a",acc:"🦴",b:"O escamoso me fabrica!"},
 uv:{n:"Raio UV",c:"#fde047",acc:"☀️",spk:1,b:"Dímero de pirimidina!"},vir:{n:"Vírus",c:"#a3e635",acc:"🦠",spk:1,b:"EBV é de DNA, viu?"},
 /* Imuno */
 hiv:{n:"HIV",c:"#dc2626",acc:"👑",spk:1,b:"Meu RNA vira DNA!"},gp120:{n:"gp120",c:"#f59e0b",acc:"🔑",b:"Encaixo no CD4!"},ccr5:{n:"CCR5",c:"#a78bfa",acc:"🚪",b:"Sem mim, ele não entra (no começo)!"},
 d32:{n:"Δ32",c:"#94a3b8",acc:"🔒",b:"Dois de mim = MAIOR resistência!"},dc:{n:"Dendrítica",c:"#f9a8d4",acc:"🚕",b:"Levo o vírus ao linfonodo pelo DC-SIGN!"},
 tr:{n:"Transcriptase reversa",c:"#60a5fa",acc:"✏️",b:"Copio RNA em DNA... e erro muito!"},int:{n:"Integrase",c:"#34d399",acc:"🧩",b:"Colo o DNA viral: provírus!"},prot:{n:"Protease",c:"#f472b6",acc:"✂️",b:"Sem mim, o vírion nasce imaturo!"},
 tarv:{n:"TARV",c:"#22c55e",acc:"💊",b:"Dois anti-TR + um anti-integrase!"},elisa:{n:"ELISA",c:"#e879f9",acc:"🧪",b:"Eu sou a triagem!"},wb:{n:"Western blot",c:"#c4b5fd",acc:"📊",b:"Eu confirmo!"},
 mae:{n:"Mãe",c:"#fecdd3",acc:"🤰",b:"No parto o risco é maior!"},bebe:{n:"Bebê",c:"#fde2e4",acc:"🍼",b:"Leite materno não: fórmula!"},tb:{n:"Tuberculose",c:"#a16207",acc:"🫁",spk:1,b:"HIV é meu maior aliado!"},
 enx:{n:"Rim do doador",c:"#fca5a5",acc:"🫘",b:"Sou estrangeiro neste corpo!"},apcd:{n:"APC do doador",c:"#86efac",acc:"🧳",b:"Levo o MHC INTACTO: via direta!"},apcr:{n:"APC do receptor",c:"#fdba74",acc:"🏠",b:"Eu processo o MHC: via indireta!"},
 ln:{n:"Linfonodo",c:"#bbf7d0",acc:"🏰"},mhc:{n:"MHC (HLA)",c:"#fef08a",acc:"🪪",b:"Polimórfico: a maior barreira!"},acp:{n:"Anticorpo pré-formado",c:"#fb7185",acc:"🔱",b:"Hiperaguda: trombose em minutos!"},
 gem:{n:"Gêmeo idêntico",c:"#ff9db5",acc:"👯",b:"Iso: rejeição zero!"},dech:{n:"Linfócito do doador",c:"#0ea5e9",acc:"⚔️",b:"DECH: eu ataco o receptor!"},
 neut:{n:"Neutrófilo sem NADPH",c:"#e2e8f0",acc:"🧯",b:"Engulo, mas não mato!"},lad:{n:"Neutrófilo sem CD18",c:"#cbd5e1",acc:"🧲",b:"Não saio do vaso: sem pus!"},ched:{n:"Chédiak",c:"#f8fafc",acc:"⚪",b:"Grânulos gigantes e cabelo prateado!"},
 bolha:{n:"Menino da bolha",c:"#bae6fd",acc:"🫧",b:"SCID: sem B e sem T!"},timo:{n:"Timo ausente",c:"#fde68a",acc:"❓",b:"DiGeorge: sem timo, sem paratireoide!"},linb:{n:"Linfócito B",c:"#93c5fd",acc:"🔁",b:"Sem CD40L, fico só no IgM!"},
 comp:{n:"Complemento",c:"#fda4af",acc:"💥",b:"Sem C5–C9, a Neisseria volta!"},stud:{n:"Residente",c:"#fcd34d",acc:"🩺"}};
const MOUTH={happy:"M-12 8 Q0 18 12 8",sad:"M-12 14 Q0 4 12 14",angry:"M-12 12 L12 12",wow:"M-5 10 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0",sleep:"M-8 11 L8 11",evil:"M-14 6 Q0 20 14 6 Q0 12 -14 6"};
const RNAME=()=>S.nome?"Dr(a). "+S.nome:"Residente";
const tx=s=>md(String(s||"").replace(/\{R\}/g,RNAME()));
function charSVG(id,mood,cls){const c=CH[id]||CH.ze;mood=mood||"happy";
  if(c.img)return `<div class="chimg ${cls||""}"><img src="img/${c.img}" alt="${esc(c.n)}"><span>${esc(c.n)}</span></div>`;
  const body=c.spk?`<polygon points="${Array.from({length:16},(_,i)=>{const r=i%2?34:44,a=i*Math.PI/8;return (r*Math.cos(a)).toFixed(1)+","+(r*Math.sin(a)).toFixed(1);}).join(" ")}" fill="${c.c}" stroke="#0002" stroke-width="2"/>`
    :`<circle r="40" fill="${c.c}" stroke="#0002" stroke-width="2"/><circle cx="14" cy="-12" r="9" fill="#ffffff55"/>`;
  const brow=mood==="angry"||mood==="evil"?`<path d="M-20 -18 L-6 -12 M20 -18 L6 -12" stroke="#222" stroke-width="3" stroke-linecap="round"/>`:"";
  const eyes=mood==="sleep"?`<path d="M-17 -6 h10 M7 -6 h10" stroke="#222" stroke-width="3" stroke-linecap="round"/>`
    :`<ellipse cx="-12" cy="-6" rx="5" ry="${mood==="wow"?7:6}" fill="#222"/><ellipse cx="12" cy="-6" rx="5" ry="${mood==="wow"?7:6}" fill="#222"/><circle cx="-10" cy="-8" r="1.6" fill="#fff"/><circle cx="14" cy="-8" r="1.6" fill="#fff"/>`;
  const tear=mood==="sad"?`<path d="M-14 2 q-3 6 0 8 q3 -2 0 -8" fill="#60a5fa"/>`:"";
  return `<svg viewBox="-60 -62 120 112" class="chs ${cls||""}" role="img" aria-label="${esc(c.n)}"><g>${body}${brow}${eyes}${tear}<path d="${MOUTH[mood]||MOUTH.happy}" stroke="#222" stroke-width="3" fill="${mood==="wow"||mood==="evil"?"#7f1d1d":"none"}" stroke-linecap="round"/>
    ${c.acc?`<text x="0" y="-38" text-anchor="middle" font-size="28">${c.acc}</text>`:""}</g><text x="0" y="48" text-anchor="middle" font-size="${Math.min(11,Math.round(150/Math.max(1,c.n.length)*1.05))}" font-weight="800" fill="currentColor">${esc(c.n)}</text></svg>`;}
function panelHTML(P){
  const cast=(P.cast||[]).map(([id,mood,say],k)=>`<div class="pc">${say?`<div class="bub ${k%2?"r":""}">${tx(say)}</div>`:`<div class="bub empty"></div>`}${charSVG(id,mood)}</div>`).join("");
  return `<div class="panel">${P.narr?`<div class="narr">${tx(P.narr)}</div>`:""}
    ${P.img?`<img class="pimg2" src="img/${P.img}" alt="">`:""}${P.atlas&&ATLAS[P.atlas]?`<div class="atl">${atlasPic(P.atlas,false)}</div>`:""}
    ${cast?`<div class="cast">${cast}</div>`:""}</div>`;}
function speakText(P){if(!P)return "";const parts=[];if(P.recap)parts.push(P.recap.q);if(P.narr)parts.push(P.narr);if(P.choice)parts.push(P.choice);if(P.act)parts.push(P.act);
  (P.cast||[]).forEach(([id,,say])=>{if(say)parts.push((CH[id]||{}).n+": "+say);});return parts.join(". ").replace(/\{R\}/g,RNAME()).replace(/\*\*/g,"");}
let ttsNs=null;(async()=>{try{const u=window.claude?.use;if(u)ttsNs=await u("tts");}catch(e){}})();
function GL(){return GIBIS[view.room||"pat"];}
function starsOf(E){return (S.epStar||{})[E.id]||0;}
function gibiHome(room){view={v:"gibi",room};render();window.scrollTo({top:0});}
function renderGibi(){const room=view.room||"pat",L=GIBIS[room],app=$("#app");S.ep=S.ep||{};S.fig=S.fig||{};
  const tot=L.reduce((s,E)=>s+E.cards.length,0),got=L.reduce((s,E)=>s+E.cards.filter(c=>S.fig[c[0]+":"+E.id]).length,0),shiny=L.reduce((s,E)=>s+E.cards.filter(c=>S.fig[c[0]+":"+E.id]===2).length,0);
  const T=room==="pat"?"🦠 A Jornada de M.Zoi":"🛡️ Os Guardiões";
  app.innerHTML=topbar(AREAS[room].nome)+`<div style="--acc:var(--${room})"><h2 style="margin:.3rem 0 .2rem">${T}</h2>
   <p class="hint">${room==="pat"?"A célula M.Zoi vira câncer; genes, células de defesa e o patologista viram personagens.":"O HIV sequestra o CD4, um rim estrangeiro chega ao corpo e crianças nascem com um poder faltando."} Você é <b>${esc(RNAME())}</b>, o(a) residente que acompanha o caso.</p>
   <div class="namebox"><input id="rname" maxlength="24" placeholder="Seu nome de residente" value="${esc(S.nome||"")}"><button id="rsave">Salvar nome</button></div>
   <div class="gbtns"><button class="factbtn" id="album">📒 Álbum · ${got}/${tot}${shiny?` · ✨${shiny}`:""}</button><button class="factbtn" id="quem">🗣️ Quem disse isso?</button>${typeof BOSS!=="undefined"&&BOSS[room]?`<button class="factbtn boss" id="boss">👑 Chefão: ${esc(BOSS[room].n)}</button>`:""}</div>
   <div class="eplist">${L.map((E,i)=>{const st=starsOf(E);return `<button class="epcard ${S.ep[E.id]?"done":""}" data-ep="${i}"><span class="epn">${i+1}</span><span><b>${esc(E.t)}</b><span>${esc(E.topic)}</span></span><span class="eps">${S.ep[E.id]?"⭐".repeat(st)+"☆".repeat(3-st):"▶"}</span></button>`;}).join("")}</div></div>`;
  $("#bk").onclick=()=>go({v:"room",a:room});$("#album").onclick=()=>{view={v:"album",room};render();};$("#quem").onclick=()=>{view={v:"quem",room};render();};
  const bb=$("#boss");if(bb)bb.onclick=()=>{view={v:"boss",room};render();window.scrollTo({top:0});};
  $("#rsave").onclick=()=>{S.nome=$("#rname").value.trim().slice(0,24);save();render();};
  app.querySelectorAll(".epcard").forEach(b=>b.onclick=()=>{view={v:"ep",room,i:+b.dataset.ep,k:-1,first:{}};render();window.scrollTo({top:0});});}
function renderEp(){const app=$("#app"),L=GL(),E=L[view.i];
  if(view.k===-1&&!E.recap)view.k=0;
  const P=view.k===-1?{recapP:1,...E.recap}:E.panels[view.k],n=E.panels.length;const last=view.k===n-1;
  let body="";
  if(view.k===-1)body=`<div class="panel"><div class="narr">⏪ <b>No episódio anterior...</b> ${tx(E.recap.q)}</div><div class="opts" id="eo">${E.recap.opts.map((o,j)=>`<button data-j="${j}"><span class="L">${"ABCD"[j]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="eres"></div></div>`;
  else if(P.choice)body=`<div class="panel"><div class="narr">❓ <b>Você decide:</b> ${tx(P.choice)}</div><div class="opts" id="eo">${P.opts.map((o,j)=>`<button data-j="${j}"><span class="L">${"ABCD"[j]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="eres"></div></div>`;
  else if(P.act)body=`<div class="panel"><div class="narr">👆 <b>Sua vez:</b> ${tx(P.act)}</div><div class="actz"><div class="drag" id="dtool">${charSVG(P.tool,"angry")}</div><div class="arrowz">➜</div><div class="drop" id="dtgt">${charSVG(P.target,P.tmood||"evil")}</div></div><p class="hint" style="text-align:center">Arraste ou toque nele e depois no alvo.</p><div id="eres"></div></div>`;
  else body=panelHTML(P);
  const needs=view.k===-1||P.choice||P.act;
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--${view.room})"><div class="ptitle"><h3>Ep. ${view.i+1} · ${esc(E.t)}</h3><span class="k">${view.k<0?"⏪":view.k+1+"/"+n}</span></div>
   <div class="progress">${E.panels.map((_,j)=>`<i class="${j<view.k?"on":j===view.k?"cur":""}"></i>`).join("")}</div>${body}
   ${ttsNs?`<div class="row"><button class="btn ghost" id="say">🔊 Ouvir este quadrinho</button></div>`:""}
   <div class="row"><button class="btn ghost" id="eprev" ${view.k>(E.recap?-1:0)?"":"disabled"}>◀ Voltar</button><button class="btn" id="enext" ${needs?"disabled":""}>${last?"🏁 Terminar":"Próximo ▶"}</button></div></div>`;
  $("#bk").onclick=()=>gibiHome(view.room);
  $("#eprev").onclick=()=>{view.k--;render();};
  $("#enext").onclick=()=>{if(last)return finishEp();view.k++;render();window.scrollTo({top:0});};
  const sb=$("#say");if(sb)sb.onclick=()=>{ttsNs.speak(speakText(view.k===-1?{recap:E.recap}:P),{language:"pt-BR"}).catch(()=>{});};
  const opts=view.k===-1?E.recap:P;
  if(view.k===-1||P.choice)app.querySelectorAll("#eo button").forEach(b=>b.onclick=()=>{const j=+b.dataset.j,ok=j===opts.a;
    app.querySelectorAll("#eo button").forEach(x=>{x.disabled=true;if(+x.dataset.j===opts.a)x.classList.add("ok");else if(x===b)x.classList.add("bad");});
    if(view.k>=0&&!(view.k in view.first))view.first[view.k]=ok;
    $("#eres").innerHTML=ok?panelHTML(opts.okp||{narr:"✅ "+opts.ok}):panelHTML(opts.badp||{narr:"❌ "+(opts.bad||opts.ok)});
    if(ok)gain(5);$("#enext").disabled=false;});
  if(P&&P.act){const tool=$("#dtool"),tgt=$("#dtgt");let armed=false,ox=0,oy=0,drag=false;
    const success=()=>{tool.style.transform="";tool.classList.add("used");tgt.classList.add("hit");$("#eres").innerHTML=panelHTML({narr:"✅ "+P.done,cast:P.after||[]});gain(5);$("#enext").disabled=false;};
    tool.onclick=()=>{armed=true;tool.classList.add("armed");};
    tgt.onclick=()=>{if(armed&&!tgt.classList.contains("hit"))success();};
    tool.addEventListener("pointerdown",e=>{drag=true;ox=e.clientX;oy=e.clientY;tool.setPointerCapture(e.pointerId);});
    tool.addEventListener("pointermove",e=>{if(!drag)return;tool.style.transform=`translate(${e.clientX-ox}px,${e.clientY-oy}px)`;});
    tool.addEventListener("pointerup",e=>{if(!drag)return;drag=false;const r=tgt.getBoundingClientRect();
      if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom&&!tgt.classList.contains("hit"))success();else tool.style.transform="";});}}
function finishEp(){const L=GL(),E=L[view.i];const ks=Object.keys(view.first||{});const right=ks.filter(k=>view.first[k]).length;
  const st=!ks.length?3:right===ks.length?3:right*2>=ks.length?2:1;
  S.ep=S.ep||{};S.ep[E.id]=1;S.epStar=S.epStar||{};S.epStar[E.id]=Math.max(S.epStar[E.id]||0,st);S.fig=S.fig||{};
  E.cards.forEach(c=>{const k=c[0]+":"+E.id;S.fig[k]=Math.max(S.fig[k]||0,st===3?2:1);});gain(10+st*5);save();
  const app=$("#app");
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--${view.room})"><div class="result"><div class="big">${"⭐".repeat(st)}${"☆".repeat(3-st)}</div><p><b>Episódio ${view.i+1} concluído!</b> ${st===3?"Tudo de primeira: figurinhas ✨ brilhantes!":"Refaça acertando tudo de primeira para ganhar as figurinhas ✨ brilhantes."}</p></div>
   <div class="figs">${E.cards.map(([id,fact])=>`<div class="fig ${st===3?"shiny":""}">${charSVG(id,"happy")}${CH[id]&&CH[id].b?`<p class="bord">“${esc(CH[id].b)}”</p>`:""}<p>${md(fact)}</p></div>`).join("")}</div>
   ${E.hook?`<div class="panel"><div class="narr">⏩ <b>No próximo episódio...</b> ${tx(E.hook)}</div></div>`:""}
   ${view.i+1<L.length?`<div class="row"><button class="btn" id="enx">▶ Próximo episódio</button></div>`:`<div class="row"><button class="btn" id="eboss">👑 Enfrentar o chefão</button></div>`}
   <div class="row"><button class="btn ghost" id="eq">▶ Questões de prova: ${esc(E.topic)}</button></div><div class="row"><button class="btn ghost" id="er">🔁 Refazer episódio</button><button class="btn ghost" id="el">Episódios</button></div></div>`;
  $("#bk").onclick=()=>gibiHome(view.room);const nx=$("#enx");if(nx)nx.onclick=()=>{view={v:"ep",room:view.room,i:view.i+1,k:-1,first:{}};render();window.scrollTo({top:0});};
  const eb=$("#eboss");if(eb)eb.onclick=()=>{view={v:"boss",room:view.room};render();window.scrollTo({top:0});};
  $("#eq").onclick=()=>startTopic(view.room,E.topic);$("#el").onclick=()=>gibiHome(view.room);$("#er").onclick=()=>{view={v:"ep",room:view.room,i:view.i,k:-1,first:{}};render();window.scrollTo({top:0});};}
function renderAlbum(){const app=$("#app"),L=GL();S.fig=S.fig||{};
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--${view.room})"><h2 style="margin:.3rem 0 .2rem">📒 Álbum de figurinhas</h2><p class="hint">Cada figurinha traz o bordão do personagem e o fato que cai na prova. ✨ = episódio feito com tudo certo de primeira.</p>
   ${L.map((E,i)=>`<h3 style="margin:1rem 0 .3rem">Ep. ${i+1} · ${esc(E.t)} ${"⭐".repeat(starsOf(E))}</h3><div class="figs">${E.cards.map(([id,fact])=>{const got=S.fig[id+":"+E.id];
     return `<div class="fig ${got?"":"lock"} ${got===2?"shiny":""}">${charSVG(id,got?"happy":"sleep")}${got&&CH[id]&&CH[id].b?`<p class="bord">“${esc(CH[id].b)}”</p>`:""}<p>${got?md(fact):"🔒 Termine o episódio"}</p></div>`;}).join("")}</div>`).join("")}</div>`;
  $("#bk").onclick=()=>gibiHome(view.room);}
/* 🗣️ Quem disse isso? */
function renderQuem(){const app=$("#app"),L=GL();const ids=[...new Set(L.flatMap(E=>E.panels.flatMap(P=>(P.cast||[]).map(c=>c[0])).concat(E.cards.map(c=>c[0]))))].filter(id=>CH[id]&&CH[id].b);
  if(!view.q){view.q={k:0,ok:0,list:shuffle(ids).slice(0,10)};}
  const Q=view.q;if(Q.k>=Q.list.length){app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--${view.room})"><div class="result"><div class="big">${Q.ok}/${Q.list.length}</div><p>Quem disse isso?</p><div class="row"><button class="btn" id="qa">Jogar de novo</button></div><div class="row"><button class="btn ghost" id="qb">Episódios</button></div></div></div>`;
    $("#bk").onclick=()=>gibiHome(view.room);$("#qa").onclick=()=>{view.q=null;render();};$("#qb").onclick=()=>gibiHome(view.room);if(Q.ok>=8)gain(20);return;}
  const right=Q.list[Q.k];const opts=shuffle([right,...shuffle(ids.filter(x=>x!==right)).slice(0,3)]);
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--${view.room})"><div class="ptitle"><h3>🗣️ Quem disse isso?</h3><span class="k">${Q.k+1}/${Q.list.length}</span></div>
   <div class="panel"><div class="bub big">“${esc(CH[right].b)}”</div></div><div class="figs" id="qo">${opts.map(id=>`<button class="fig pick" data-id="${id}">${charSVG(id,"happy")}</button>`).join("")}</div><div id="qr"></div></div>`;
  $("#bk").onclick=()=>gibiHome(view.room);
  app.querySelectorAll(".pick").forEach(b=>b.onclick=()=>{if($("#qr").innerHTML)return;const ok=b.dataset.id===right;if(ok){Q.ok++;gain(3);}
    app.querySelectorAll(".pick").forEach(x=>{x.disabled=true;if(x.dataset.id===right)x.classList.add("ok");else if(x===b)x.classList.add("bad");});
    $("#qr").innerHTML=`<div class="fb ${ok?"ok":"bad"}"><b>${ok?"Isso!":"Era: "+esc(CH[right].n)+"."}</b></div>${nextBtn()}`;$("#nx").onclick=()=>{Q.k++;render();};});}
/* 👑 Chefão: questões de prova com barra de vida */
const BOSS={pat:{n:"Tumor Rei",ch:"tum",fases:[["Fase 1 · Os genes",["Bases moleculares"]],["Fase 2 · Defesa e viagem",["Imunologia tumoral","Metástase"]],["Fase 3 · O laudo e o corpo",["Graduação e estadiamento","Epidemiologia e conceitos gerais","Alterações clínicas"]]],
  hit:["Ai! Meu RAS!","Nãããão, meu PD-L1!","Você leu o laudo?!","Isso doeu no meu clone!"],miss:["Hahaha, metastatizei!","Meu bcl-2 me protege!","Recuperei vida com angiogênese!"]},
 imu:{n:"Vírus Mestre",ch:"hiv",fases:[["Fase 1 · O sequestro do CD4",["Imunodeficiência adquirida"]],["Fase 2 · O estrangeiro",["Imunologia dos transplantes"]],["Fase 3 · Os heróis",["Imunodeficiência congênita"]]],
  hit:["Ai! Minha gp120!","Bloquearam minha transcriptase!","Esse residente estudou!","Fechou meu CCR5!"],miss:["Hahaha, mutei de novo!","Escapei da sua resposta!","Mais um CD4 pra mim!"]}};
function bossStart(room){const B=BOSS[room],T=TOP[room];const qs=[];
  B.fases.forEach(([nm,tops],f)=>{const pool=T.map.map((k,i)=>i).filter(i=>tops.includes(T.concepts[T.map[i]][0])&&!PROVA[room][i].d&&(!PROVA[room][i].aula||f===2));shuffle(pool).slice(0,4).forEach(i=>qs.push([f,i]));});
  return {qs,k:0,hp:100,hearts:3,dmg:Math.ceil(100/qs.length),said:"",mood:"evil",ans:null};}
function renderBoss(){const room=view.room,B=BOSS[room],app=$("#app");if(!view.b)view.b=bossStart(room);const st=view.b;
  const over=st.hearts<=0||st.k>=st.qs.length,win=st.hp<=0||(st.k>=st.qs.length&&st.hearts>0&&st.hp<=st.dmg);
  const head=`<div class="bossbox"><div class="bossch ${over&&win?"down":""}">${charSVG(B.ch,over?(win?"sad":"evil"):st.mood)}</div><div class="bossinfo"><b>👑 ${esc(B.n)}</b><div class="hpbar"><span style="width:${Math.max(0,st.hp)}%"></span></div><div>${"❤️".repeat(Math.max(0,st.hearts))}${"🤍".repeat(3-Math.max(0,st.hearts))}</div></div></div>${st.said?`<div class="bub big">${esc(st.said)}</div>`:""}`;
  if(over){if(win){S.bossWin=S.bossWin||{};S.bossWin[room]=1;gain(50);save();}
    app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--${room})">${head}<div class="result"><div class="big">${win?"🏆":"💀"}</div><p><b>${win?"Você derrotou o "+esc(B.n)+"!":"O "+esc(B.n)+" venceu desta vez."}</b></p><p>${win?"Revise no álbum as figurinhas e vá para a prova!":"Leia as explicações das que errou e tente de novo."}</p>
      <div class="row"><button class="btn" id="bagain">${win?"Jogar de novo":"Revanche"}</button></div><div class="row"><button class="btn ghost" id="bback">Episódios</button></div></div></div>`;
    $("#bk").onclick=()=>gibiHome(room);$("#bagain").onclick=()=>{view.b=null;render();window.scrollTo({top:0});};$("#bback").onclick=()=>gibiHome(room);return;}
  const [f,i]=st.qs[st.k],Q=PROVA[room][i];
  app.innerHTML=topbar("Episódios")+`<div style="--acc:var(--${room})">${head}<div class="ptitle"><h3>${esc(B.fases[f][0])}</h3><span class="k">${st.k+1}/${st.qs.length}</span></div>
    <div class="pq">${esc(Q.q).replace(/\n/g,"<br>")}</div>${Q.img?`<img class="pimg" src="img/${Q.img}" alt="">`:""}<div class="opts" id="opts">${Q.o.map((o,j)=>`<button data-j="${j}"><span class="L">${"ABCDE"[j]}</span><span>${esc(o)}</span></button>`).join("")}</div><div id="after"></div></div>`;
  $("#bk").onclick=()=>gibiHome(room);
  app.querySelectorAll("#opts button").forEach(b=>b.onclick=()=>{const j=+b.dataset.j,ok=j===Q.a;
    app.querySelectorAll("#opts button").forEach(x=>{const k=+x.dataset.j;x.disabled=true;if(k===Q.a)x.classList.add("ok");else if(x===b)x.classList.add("bad");
      if(Q.x&&Q.x[k])x.insertAdjacentHTML("afterend",`<div class="ox ${k===Q.a?"ok":""}${x===b&&k!==Q.a?" mine":""}">${k===Q.a?"✓":x===b?"✗":"•"} ${esc(Q.x[k])}</div>`);});
    if(ok){st.hp-=st.dmg;st.mood="sad";st.said=rnd(B.hit);gain(8);}else{st.hp=Math.min(100,st.hp+5);st.hearts--;st.mood="evil";st.said=rnd(B.miss);}
    const hb=app.querySelector(".hpbar span");if(hb)hb.style.width=Math.max(0,st.hp)+"%";
    $("#after").innerHTML=`<div class="fb ${ok?"ok":"bad"}"><b>${ok?"💥 Acertou! −"+st.dmg+" de vida":"🩸 Errou! Ele recuperou vida e você perdeu um coração."}</b> ${esc(Q.e||"")}<small>${esc(Q.s||"")}</small></div>`+nextBtn(st.hearts<=0?"Ver resultado":"Próximo golpe ▶");
    $("#nx").onclick=()=>{st.k++;if(st.hp<=0)st.k=st.qs.length;render();window.scrollTo({top:0});};});}
