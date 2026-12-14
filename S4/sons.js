/* Simulador de sons de semiologia — percussão, ausculta cardíaca e pulmonar.
   Todos os sons são sintetizados com a Web Audio API (aproximações didáticas). */
(function(){
'use strict';
let ctx=null,master=null,comp=null,an=null,NB=null,loop=null,raf=0,vol=0.8;
const KEY='s4-sons-v1';
const store=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return {}}};
const save=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};

function init(){
  if(ctx){if(ctx.state==='suspended')ctx.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();
  master=ctx.createGain();master.gain.value=vol;
  comp=ctx.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=4;
  an=ctx.createAnalyser();an.fftSize=2048;
  master.connect(comp);comp.connect(an);an.connect(ctx.destination);
  NB=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
function noise(t,dur){const s=ctx.createBufferSource();s.buffer=NB;s.loop=true;s.start(t,Math.random()*1.5);s.stop(t+dur+0.05);return s}
function filt(type,f,q){const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null)b.Q.value=q;return b}
function gainNode(v){const g=ctx.createGain();g.gain.value=v||0;return g}
function chain(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[n.length-1]}

/* ---------- PERCUSSÃO ---------- */
const PERC={
  timpanico:{nome:'Timpânico',f:196,p:[[1,1],[2,.45],[3,.2],[4,.08]],tau:.16,nz:.15,q:8,ck:.25,g:.85,
    car:'Intensidade alta · tom mais AGUDO que o claro pulmonar · duração moderada · som MUSICAL, de tambor',
    onde:'Estômago (espaço de Traube), alças intestinais com gás, pneumotórax grande'},
  claro:{nome:'Claro pulmonar (som claro atimpânico)',f:115,p:[[1,1],[1.58,.5],[2.2,.3]],tau:.2,nz:.5,q:3,ck:.3,g:.9,
    car:'Intensidade alta · tom GRAVE · duração longa · som oco, ressonante, não musical',
    onde:'Pulmão normal'},
  hiper:{nome:'Hipersonoro',f:85,p:[[1,1],[1.5,.6],[2.1,.35]],tau:.3,nz:.6,q:2.5,ck:.35,g:1.05,
    car:'Intensidade muito alta · tom MAIS GRAVE ainda · duração mais longa · "estrondoso"',
    onde:'Enfisema/DPOC (hiperinsuflação), crise de asma, pneumotórax'},
  submacico:{nome:'Submaciço',f:240,p:[[1,.8],[1.7,.3]],tau:.05,nz:.25,q:2,ck:.3,g:.55,
    car:'Intensidade média · tom médio · duração curta · som abafado (mistura de ar e sólido)',
    onde:'Consolidação pulmonar (pneumonia), área cardíaca relativa, borda do fígado'},
  macico:{nome:'Maciço',f:330,p:[[1,.6]],tau:.024,nz:.15,q:1.5,ck:.4,g:.5,
    car:'Intensidade baixa · tom AGUDO · duração muito curta · som "seco", de batida em sólido',
    onde:'Fígado, coxa, derrame pleural, ascite (flancos), bexiga cheia, baço aumentado'}
};
function tap(t,P){
  // impacto do dedo
  chain(noise(t,.03),filt('lowpass',1800),(()=>{const g=gainNode(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(P.ck,t+.001);g.gain.exponentialRampToValueAtTime(.0005,t+.025);return g})(),master);
  // ressonância da região percutida
  for(const [r,a] of P.p){
    const o=ctx.createOscillator();o.frequency.setValueAtTime(P.f*r*1.04,t);o.frequency.exponentialRampToValueAtTime(P.f*r,t+.03);
    const g=gainNode(0),tau=P.tau/(1+(r-1)*.5);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*P.g*.5,t+.003);g.gain.setTargetAtTime(0,t+.004,tau);
    chain(o,g,master);o.start(t);o.stop(t+P.tau*7+.05);
  }
  // ar dentro da cavidade (o "oco")
  const g=gainNode(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(P.nz*P.g*.6,t+.004);g.gain.setTargetAtTime(0,t+.005,P.tau*.8);
  chain(noise(t,P.tau*6),filt('bandpass',P.f*1.3,P.q),g,master);
}
function percutir(k,golpes){init();stop();const P=PERC[k],t=ctx.currentTime+.05;for(let i=0;i<(golpes||2);i++)tap(t+i*.42,P);viz(PERC[k].nome,'#ffd23f',1.2)}

/* ---------- CORAÇÃO ---------- */
function thump(t,f,dur,g){
  const o=ctx.createOscillator();o.frequency.setValueAtTime(f*1.25,t);o.frequency.exponentialRampToValueAtTime(f,t+dur*.6);
  const e=gainNode(0);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.008);e.gain.setTargetAtTime(0,t+.012,dur/4);
  chain(o,e,master);o.start(t);o.stop(t+dur*2);
  const o2=ctx.createOscillator();o2.frequency.value=f*2.1;const e2=gainNode(0);e2.gain.setValueAtTime(0,t);e2.gain.linearRampToValueAtTime(g*.35,t+.006);e2.gain.setTargetAtTime(0,t+.01,dur/6);
  chain(o2,e2,master);o2.start(t);o2.stop(t+dur*2);
  const n=gainNode(0);n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(g*.5,t+.005);n.gain.setTargetAtTime(0,t+.01,dur/5);
  chain(noise(t,dur*2),filt('lowpass',220),n,master);
}
function sopro(t0,t1,forma,fc,q,g){
  const e=gainNode(0),m=(t0+t1)/2;e.gain.setValueAtTime(0,t0);
  if(forma==='diamante'){e.gain.linearRampToValueAtTime(g,m);e.gain.linearRampToValueAtTime(0,t1)}
  else if(forma==='plato'){e.gain.linearRampToValueAtTime(g,t0+.03);e.gain.setValueAtTime(g,t1-.03);e.gain.linearRampToValueAtTime(0,t1)}
  else if(forma==='decresc'){e.gain.linearRampToValueAtTime(g,t0+.02);e.gain.linearRampToValueAtTime(0,t1)}
  else if(forma==='ruflar'){e.gain.linearRampToValueAtTime(g*.6,t0+.05);e.gain.linearRampToValueAtTime(g*.35,m);e.gain.linearRampToValueAtTime(g,t1-.02);e.gain.linearRampToValueAtTime(0,t1)}
  const src=noise(t0,t1-t0);
  if(forma==='ruflar'){const am=gainNode(1),lfo=ctx.createOscillator(),lg=gainNode(.5);lfo.frequency.value=22;lfo.connect(lg);lg.connect(am.gain);lfo.start(t0);lfo.stop(t1+.05);chain(src,filt('bandpass',fc,q),filt('lowpass',fc*1.6),am,e,master)}
  else chain(src,filt('bandpass',fc,q),e,master);
}
const HEART={
  normal:{nome:'Normal (B1 – B2)',desc:'"Tum-tá". B1 (fechamento das valvas mitral e tricúspide) é mais grave e longa, melhor no foco mitral. B2 (aórtica e pulmonar) é mais curta e aguda, melhor na base.'},
  desdob:{nome:'B2 desdobrada',desc:'"Tum-trá". A2 e P2 separadas. Fisiológico na inspiração (mais retorno ao VD atrasa P2); fixo na CIA; paradoxal no BRE e estenose aórtica.'},
  b3:{nome:'B3 (galope ventricular)',desc:'"Tum-tá-tá" (ritmo de "Ken-tu-cky"). Som grave logo após B2, no enchimento rápido. Normal em crianças e jovens; no adulto sugere IC com sobrecarga de volume. Campânula, foco mitral, decúbito lateral esquerdo.'},
  b4:{nome:'B4 (galope atrial)',desc:'"Tá-tum-tá" ("Te-nes-see"). Som grave antes de B1, pela contração atrial contra um ventrículo rígido: HAS, hipertrofia, isquemia. Não existe na fibrilação atrial.'},
  ea:{nome:'Sopro sistólico ejetivo (estenose aórtica)',desc:'Crescendo-decrescendo ("em diamante") entre B1 e B2, rude, no foco aórtico com irradiação para carótidas. Pulso tardus et parvus.'},
  im:{nome:'Sopro holossistólico (insuficiência mitral)',desc:'Em platô, do início de B1 até B2, agudo e "soprante", no foco mitral com irradiação para a axila.'},
  iao:{nome:'Sopro diastólico aspirativo (insuficiência aórtica)',desc:'Decrescendo logo após B2, agudo e suave, na borda esternal esquerda; melhor com o paciente sentado, inclinado para frente, em expiração. Pode haver sopro de Austin Flint.'},
  em:{nome:'Ruflar diastólico (estenose mitral)',desc:'Grave, em ruflar, na diástole média e com reforço pré-sistólico, no foco mitral (campânula, decúbito lateral esquerdo). Típico da febre reumática.'},
  fa:{nome:'Fibrilação atrial',desc:'Ritmo "irregularmente irregular": os intervalos entre os batimentos variam o tempo todo e a intensidade de B1 muda. Sem B4.'}
};
function ciclo(t,k,T){
  const sis=Math.min(.32,T*.4);
  if(k==='b4')thump(t-.1,48,.07,.45);
  thump(t,62,.12,1);thump(t+.022,74,.09,.55);
  const b2=t+sis;
  if(k==='desdob'){thump(b2,88,.07,.75);thump(b2+.05,95,.06,.6)}else thump(b2,88,.08,.8);
  if(k==='b3')thump(b2+.14,44,.09,.55);
  if(k==='ea')sopro(t+.05,b2-.03,'diamante',260,.9,.55);
  if(k==='im')sopro(t+.01,b2,'plato',420,1.1,.32);
  if(k==='iao')sopro(b2+.02,b2+Math.min(.45,T-sis-.12),'decresc',520,1,.3);
  if(k==='em')sopro(b2+.12,t+T-.03,'ruflar',95,1.2,.75);
}
function coracao(k){
  init();stop();let next=ctx.currentTime+.1;const fc=k==='fa'?0:72;
  const tick=()=>{while(next<ctx.currentTime+.6){const T=k==='fa'?(.42+Math.random()*.7):60/fc;ciclo(next,k,T);next+=T}};
  tick();loop=setInterval(tick,100);viz(HEART[k].nome,'#ff5a5f');
}

/* ---------- PULMÃO ---------- */
const LUNG={
  mv:{nome:'Murmúrio vesicular',desc:'Som suave e grave, inspiração mais longa e mais audível que a expiração (que some no início). Ouvido em quase todo o tórax.'},
  bronq:{nome:'Som traqueal / brônquico',desc:'Mais alto e agudo, com pausa entre as fases e expiração tão longa ou mais longa que a inspiração. Normal sobre a traqueia; no parênquima indica consolidação (pneumonia) — sopro tubário.'},
  dim:{nome:'Murmúrio vesicular diminuído',desc:'Som muito fraco. Enfisema, derrame pleural, pneumotórax, obesidade, atelectasia.'},
  sib:{nome:'Sibilos',desc:'Contínuos, agudos e musicais, principalmente na expiração. Estreitamento de vias aéreas: asma, DPOC, broncoespasmo.'},
  ronco:{nome:'Roncos',desc:'Contínuos, graves, lembram ronco; podem mudar após tossir. Secreção em vias aéreas maiores (bronquite).'},
  cfin:{nome:'Estertores finos (crepitantes)',desc:'Descontínuos, curtos e agudos, no FINAL da inspiração, como "velcro" ou cabelo esfregado. Não mudam com a tosse. IC congestiva, pneumonia, fibrose pulmonar.'},
  cgro:{nome:'Estertores grossos (bolhosos)',desc:'Descontínuos, mais graves e longos, no início da inspiração e na expiração; mudam com a tosse. Secreção em brônquios: bronquite, bronquiectasia.'},
  atrito:{nome:'Atrito pleural',desc:'Ruído "de couro" rangente nas duas fases, que não muda com a tosse. Pleurite (folhetos inflamados atritando). Some se formar derrame.'},
  estridor:{nome:'Estridor',desc:'Agudo, intenso, INSPIRATÓRIO, ouvido até sem estetoscópio. Obstrução de via aérea alta: laringite, corpo estranho, edema de glote. Urgência.'}
};
function respiro(t,k){
  const out=gainNode(2.8);out.connect(master);
  const I=1.6,E=2.4,amp=k==='dim'?.12:k==='bronq'?.55:.45;
  const e=gainNode(0),src=noise(t,I+E);
  if(k==='bronq'){
    e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(amp,t+1.1);e.gain.linearRampToValueAtTime(0,t+1.3);
    e.gain.setValueAtTime(0,t+1.55);e.gain.linearRampToValueAtTime(amp*1.1,t+1.8);e.gain.linearRampToValueAtTime(amp*.8,t+3.2);e.gain.linearRampToValueAtTime(0,t+3.6);
    chain(src,filt('bandpass',900,.8),filt('highpass',350),e,out);
  }else{
    e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(amp,t+I*.85);e.gain.linearRampToValueAtTime(0,t+I);
    e.gain.linearRampToValueAtTime(amp*.35,t+I+.15);e.gain.linearRampToValueAtTime(0,t+I+.8);
    chain(src,filt('bandpass',300,.7),filt('lowpass',650),e,out);
  }
  const tom=(a,b,f,g,vib)=>{const o=ctx.createOscillator();o.type=vib==='saw'?'sawtooth':'sine';o.frequency.value=f;
    if(vib){const l=ctx.createOscillator(),lg=gainNode(vib==='saw'?4:8);l.frequency.value=vib==='saw'?11:5+Math.random()*3;l.connect(lg);lg.connect(o.frequency);l.start(a);l.stop(b+.05)}
    const gg=gainNode(0);gg.gain.setValueAtTime(0,a);gg.gain.linearRampToValueAtTime(g,a+.15);gg.gain.setValueAtTime(g,b-.2);gg.gain.linearRampToValueAtTime(0,b);
    const nodes=[o];if(vib==='saw')nodes.push(filt('lowpass',420));nodes.push(gg,out);chain(...nodes);o.start(a);o.stop(b+.05)};
  const click=(a,dur,fc,g)=>{const gg=gainNode(0);gg.gain.setValueAtTime(0,a);gg.gain.linearRampToValueAtTime(g,a+.0005);gg.gain.exponentialRampToValueAtTime(.0005,a+dur);chain(noise(a,dur+.01),filt('bandpass',fc,1.2),gg,out)};
  if(k==='sib'){tom(t+I+.1,t+I+E-.3,480,.05,1);tom(t+I+.25,t+I+E-.5,640,.04,1);tom(t+I+.05,t+I+E-.8,790,.03,1);tom(t+.4,t+I-.1,560,.02,1)}
  if(k==='ronco'){tom(t+I+.1,t+I+E-.4,135,.09,'saw');tom(t+.3,t+I-.1,120,.05,'saw')}
  if(k==='cfin')for(let i=0;i<20;i++)click(t+1.0+Math.random()*.55,.004,2000,.3+Math.random()*.15);
  if(k==='cgro'){for(let i=0;i<9;i++)click(t+.1+Math.random()*.55,.016,520,.45);for(let i=0;i<5;i++)click(t+I+.1+Math.random()*.5,.016,480,.35)}
  if(k==='atrito'){const gg=gainNode(0),am=gainNode(0),l=ctx.createOscillator(),lg=gainNode(1);l.type='square';l.frequency.value=16;l.connect(lg);lg.connect(am.gain);
    gg.gain.setValueAtTime(0,t+.9);gg.gain.linearRampToValueAtTime(.35,t+1.2);gg.gain.linearRampToValueAtTime(.2,t+1.6);gg.gain.linearRampToValueAtTime(.35,t+1.9);gg.gain.linearRampToValueAtTime(0,t+2.4);
    chain(noise(t+.9,1.6),filt('bandpass',380,3),am,gg,out);l.start(t+.9);l.stop(t+2.5)}
  if(k==='estridor'){tom(t+.15,t+I-.05,880,.09,0);tom(t+.15,t+I-.05,1320,.035,0)}
}
function pulmao(k){init();stop();let next=ctx.currentTime+.1;const tick=()=>{while(next<ctx.currentTime+.6){respiro(next,k);next+=4}};tick();loop=setInterval(tick,200);viz(LUNG[k].nome,'#4aa8ff')}

/* ---------- controle e visual ---------- */
function stop(){
  if(loop){clearInterval(loop);loop=null}
  if(ctx&&master){const old=master,t=ctx.currentTime;old.gain.cancelScheduledValues(t);old.gain.setValueAtTime(old.gain.value,t);old.gain.linearRampToValueAtTime(0,t+.05);
    setTimeout(()=>{try{old.disconnect()}catch(e){}},150);master=ctx.createGain();master.gain.value=vol;master.connect(comp)}
  const lab=document.getElementById('snd-now');if(lab)lab.textContent='Parado';
}
let vizUntil=0;
function viz(nome,cor,secs){
  const lab=document.getElementById('snd-now');if(lab)lab.innerHTML='Tocando: <b style="color:'+cor+'">'+nome+'</b>';
  vizUntil=secs?performance.now()+secs*1000:Infinity;
  cancelAnimationFrame(raf);const cv=document.getElementById('snd-cv');if(!cv)return;
  const c=cv.getContext('2d'),buf=new Uint8Array(an.fftSize);
  const draw=()=>{const w=cv.width=cv.clientWidth*devicePixelRatio,h=cv.height=cv.clientHeight*devicePixelRatio;
    an.getByteTimeDomainData(buf);c.clearRect(0,0,w,h);c.lineWidth=2*devicePixelRatio;c.strokeStyle=cor;c.shadowColor=cor;c.shadowBlur=8;c.beginPath();
    for(let i=0;i<buf.length;i++){const x=i/buf.length*w,y=h/2+(buf[i]-128)/128*h*.9;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
    if(performance.now()<vizUntil+400&&document.getElementById('snd-cv'))raf=requestAnimationFrame(draw);else{const l=document.getElementById('snd-now');if(l&&!loop)l.textContent='Parado'}};
  draw();
}

/* ---------- tórax/abdome interativo ---------- */
const REG=[
  ['pd-sup','Hemitórax direito — terço superior','M70 95 Q78 70 120 66 L132 72 L132 150 L66 150 Q64 120 70 95Z'],
  ['pd-inf','Hemitórax direito — base','M66 150 L132 150 L132 205 Q100 215 64 200Z'],
  ['pe-sup','Hemitórax esquerdo — terço superior','M230 95 Q222 70 180 66 L168 72 L168 150 L234 150 Q236 120 230 95Z'],
  ['pe-inf','Hemitórax esquerdo — base','M234 150 L168 150 L182 200 Q210 214 236 200Z'],
  ['cor','Área cardíaca (precórdio)','M134 120 Q170 112 182 150 Q186 190 150 200 Q134 196 134 160Z'],
  ['fig','Hipocôndrio direito (fígado)','M64 202 Q100 216 140 208 L140 250 Q100 262 70 248Z'],
  ['tra','Espaço de Traube (estômago)','M182 202 Q210 214 236 202 L232 250 Q205 258 180 250Z'],
  ['meso','Mesogástrio (alças)','M112 256 L188 256 L188 318 L112 318Z'],
  ['fd','Flanco direito','M70 252 L110 256 L110 330 L78 330 Q66 290 70 252Z'],
  ['fe','Flanco esquerdo','M230 252 L190 256 L190 330 L222 330 Q234 290 230 252Z'],
  ['hipo','Hipogástrio (bexiga)','M112 320 L188 320 L184 372 Q150 386 116 372Z']
];
const CEN={
  normal:{nome:'Normal',d:'Pulmões com som claro; fígado maciço; área cardíaca submaciça; abdome timpânico pelo gás das alças.',m:{}},
  enfisema:{nome:'Enfisema / DPOC',d:'Ar aprisionado: hipersonoridade em todo o tórax, área cardíaca reduzida e fígado rebaixado.',m:{'pd-sup':'hiper','pd-inf':'hiper','pe-sup':'hiper','pe-inf':'hiper',cor:'claro'}},
  derrame:{nome:'Derrame pleural à direita',d:'Líquido na base direita: macicez (com MV e frêmito diminuídos). Acima do líquido, som claro.',m:{'pd-inf':'macico'}},
  pnx:{nome:'Pneumotórax à esquerda',d:'Ar na cavidade pleural esquerda: hipersonoridade/timpanismo, com MV abolido.',m:{'pe-sup':'hiper','pe-inf':'timpanico'}},
  pneumo:{nome:'Pneumonia (consolidação) na base esquerda',d:'Alvéolos cheios de exsudato: submacicez, com frêmito AUMENTADO e sopro tubário.',m:{'pe-inf':'submacico'}},
  ascite:{nome:'Ascite',d:'O líquido desce para os flancos e o gás das alças flutua: flancos e hipogástrio maciços, centro timpânico. Macicez móvel e piparote ajudam.',m:{fd:'macico',fe:'macico',hipo:'macico'}},
  espleno:{nome:'Esplenomegalia',d:'Baço aumentado ocupa o espaço de Traube: ele deixa de ser timpânico e fica maciço.',m:{tra:'macico'}},
  bexiga:{nome:'Bexigoma (retenção urinária)',d:'Bexiga cheia: macicez no hipogástrio, de convexidade superior.',m:{hipo:'macico'}}
};
const BASE={'pd-sup':'claro','pd-inf':'claro','pe-sup':'claro','pe-inf':'claro',cor:'submacico',fig:'macico',tra:'timpanico',meso:'timpanico',fd:'timpanico',fe:'timpanico',hipo:'timpanico'};
let cen='normal';
const somDe=r=>CEN[cen].m[r]||BASE[r];

/* ---------- quiz ---------- */
let quiz=null;
const BANK={perc:Object.keys(PERC),cor:Object.keys(HEART),pul:Object.keys(LUNG)};
const NOME=(cat,k)=>cat==='perc'?PERC[k].nome:cat==='cor'?HEART[k].nome:LUNG[k].nome;
function tocar(cat,k){cat==='perc'?percutir(k):cat==='cor'?coracao(k):pulmao(k)}

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function card(cat,k,nome,txt,cor){return `<div class="snd-card" style="--c:${cor}"><button class="cbtn" data-snd="${cat}:${k}">▶ ${esc(nome)}</button><p>${esc(txt)}</p></div>`}

const SECS=[['percussao','Percussão'],['paciente','Percuta o paciente'],['coracao','Coração'],['pulmao','Pulmão'],['comparar','Comparar A × B'],['quiz','Quiz']];
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function allSounds(){return [].concat(Object.entries(PERC).map(([k,p])=>['perc',k,'Percussão: '+p.nome.split(' (')[0]]),Object.entries(HEART).map(([k,p])=>['cor',k,'Coração: '+p.nome]),Object.entries(LUNG).map(([k,p])=>['pul',k,'Pulmão: '+p.nome]))}
let cmpA='perc:timpanico',cmpB='perc:macico';
function head(sec){
  return `<p class="crumb"><a href="#/">Início</a> › Sons</p><h1>Sons da semiologia</h1>
  <p class="note">Sons sintetizados no navegador para treinar o ouvido. São aproximações didáticas, não gravações de pacientes. Use <b>fone de ouvido</b>: os sons do coração são graves e o alto-falante do celular corta boa parte deles.</p>
  ${IOS?'<p class="warn">iPhone/iPad: se não ouvir nada, desligue a <b>chave de silencioso</b> (botão na lateral do aparelho) e aumente o volume. O som só começa depois do primeiro toque na tela.</p>':''}
  <nav class="subnav" aria-label="Seções do simulador">${SECS.map(([k,t])=>`<a href="#/sons/${k}" ${k===sec?'aria-current="page"':''}>${t}</a>`).join('')}</nav>
  <div class="snd-bar"><button class="btn ghost" data-snd-stop>■ Parar</button><label>Volume <input type="range" min="0" max="1" step="0.05" value="${vol}" data-snd-vol aria-label="Volume"></label><span id="snd-now" class="snd-now" aria-live="polite">Parado</span></div>
  <canvas id="snd-cv" class="snd-cv" aria-hidden="true"></canvas>`;
}
function body(sec){
  const sc=store(),tot=sc.n||0,ok=sc.ok||0;
  if(sec==='percussao')return `<div class="grp">◉ Percussão: compare os 5 sons</div>
  <p class="note">Do mais grave ao mais agudo: <b>hipersonoro → claro pulmonar → timpânico → submaciço → maciço</b>. O timpânico é agudo porém musical e prolongado (tambor); o maciço é agudo, curto e seco.</p>
  <div class="snd-row">${['hiper','claro','timpanico','submacico','macico'].map(k=>`<button class="snd-big" data-snd="perc:${k}">${esc(PERC[k].nome.split(' (')[0])}</button>`).join('')}</div>
  <div class="snd-tbl">${Object.entries(PERC).map(([k,p])=>`<div><b>${esc(p.nome)}</b><span>${esc(p.car)}</span><em>Onde: ${esc(p.onde)}</em></div>`).join('')}</div>`;
  if(sec==='paciente')return `<div class="grp">◉ Percuta o paciente</div>
  <p class="note">Vista de frente: o lado direito do paciente (D) fica à sua esquerda. Escolha uma situação clínica e toque nas regiões do tórax e do abdome.</p>
  <div class="filters">${Object.entries(CEN).map(([k,c])=>`<button class="f" data-cen="${k}" aria-pressed="${k===cen}">${esc(c.nome)}</button>`).join('')}</div>
  <div class="snd-body"><svg viewBox="40 30 220 370" role="group" aria-label="Tórax e abdome em vista anterior">
    <path d="M150 34 q-16 0 -16 20 q0 14 16 18 q16 -4 16 -18 q0 -20 -16 -20Z M118 70 Q60 70 56 110 L58 220 Q60 300 74 340 Q90 392 150 396 Q210 392 226 340 Q240 300 242 220 L244 110 Q240 70 182 70Z" fill="#141419" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/>
    ${REG.map(([id,nm,d])=>`<path class="reg" data-reg="${id}" d="${d}" tabindex="0" role="button" aria-label="${esc(nm)}"><title>${esc(nm)}</title></path>`).join('')}
    ${[['pd-sup',99,112,'Ápice D'],['pd-inf',99,180,'Base D'],['pe-sup',201,112,'Ápice E'],['pe-inf',207,180,'Base E'],['cor',158,160,'Coração'],['fig',104,232,'Fígado'],['tra',207,232,'Traube'],['meso',150,290,'Alças'],['fd',90,295,'Flanco'],['fe',210,295,'Flanco'],['hipo',150,350,'Bexiga']].map(([id,x,y,t])=>`<text x="${x}" y="${y}" class="rl">${t}</text>`).join('')}
    <text x="62" y="62" class="rs">D</text><text x="232" y="62" class="rs">E</text>
    <path d="M150 72 L150 330" stroke="rgba(255,255,255,.18)" stroke-dasharray="4 5"/>
  </svg><div class="snd-res" id="snd-res" aria-live="polite"><p class="note">${esc(CEN[cen].d)}</p><p class="empty">Toque numa região.</p></div></div>`;
  if(sec==='coracao')return `<div class="grp">◉ Ausculta cardíaca</div><p class="note">Os sons tocam em loop até você apertar Parar.</p>
  <div class="snd-grid">${Object.entries(HEART).map(([k,h])=>card('cor',k,h.nome,h.desc,'var(--fc)')).join('')}</div>`;
  if(sec==='pulmao')return `<div class="grp">◉ Ausculta pulmonar</div><p class="note">Ciclo de 4 segundos: inspiração (1,6 s) e expiração. Toca em loop até Parar.</p>
  <div class="snd-grid">${Object.entries(LUNG).map(([k,h])=>card('pul',k,h.nome,h.desc,'var(--afp)')).join('')}</div>`;
  if(sec==='comparar'){const opts=v=>allSounds().map(([c,k,t])=>`<option value="${c}:${k}" ${v===c+':'+k?'selected':''}>${esc(t)}</option>`).join('');
    const info=v=>{const [c,k]=v.split(':');return esc(c==='perc'?PERC[k].car:c==='cor'?HEART[k].desc:LUNG[k].desc)};
    return `<div class="grp">◉ Comparar dois sons</div><p class="note">Escolha dois sons e alterne entre eles para perceber a diferença (ex.: timpânico × maciço, B3 × B4, estertores finos × grossos).</p>
    <div class="cmp"><div class="card"><h3>Som A</h3><select data-cmp="a" aria-label="Som A">${opts(cmpA)}</select><p class="note" id="cmp-a">${info(cmpA)}</p><button class="btn" data-cmp-play="a">▶ Tocar A</button></div>
    <div class="card"><h3>Som B</h3><select data-cmp="b" aria-label="Som B">${opts(cmpB)}</select><p class="note" id="cmp-b">${info(cmpB)}</p><button class="btn" data-cmp-play="b">▶ Tocar B</button></div></div>
    <div class="links"><button class="btn" data-cmp-play="ab">▶ A → B → A → B</button></div>`}
  return `<div class="grp">◉ Quiz: que som é esse? <span class="score" id="snd-score">${ok}/${tot} acertos</span></div>
  <div class="filters"><button class="f" data-qz="perc">Percussão</button><button class="f" data-qz="cor">Coração</button><button class="f" data-qz="pul">Pulmão</button><button class="f" data-qz="mix">Misturado</button><button class="f" data-qz-reset>Zerar placar</button></div>
  <div id="snd-quiz">${quizHtml()}</div>`;
}
function quizHtml(){
  if(!quiz)return '<p class="empty">Escolha um grupo para começar.</p>';
  const ops=quiz.ops.map(([c,k])=>{let cls='f',st='';if(quiz.resp){if(c===quiz.cat&&k===quiz.k)st='style="background:var(--sm);color:#060607;border-color:var(--sm)"';else if(quiz.resp===c+':'+k)st='style="background:var(--fc);color:#060607;border-color:var(--fc)"'}
    return `<button class="${cls}" ${st} data-qz-ans="${c}:${k}" ${quiz.resp?'disabled':''}>${esc(NOME(c,k))}</button>`}).join('');
  return `<div class="qz"><b>Ouça e escolha.</b><div class="row"><button class="btn" data-qz-play>▶ Ouvir de novo</button><button class="btn ghost" data-snd-stop>■ Parar</button></div><div class="row">${ops}</div>
  ${quiz.resp?`<div class="qa">${quiz.resp===quiz.cat+':'+quiz.k?'Acertou! ':'Era: <b>'+esc(NOME(quiz.cat,quiz.k))+'</b>. '}${esc(quiz.cat==='perc'?PERC[quiz.k].car:quiz.cat==='cor'?HEART[quiz.k].desc:LUNG[quiz.k].desc)}</div><div class="row"><button class="btn" data-qz="${quiz.grupo}">Próximo som</button></div>`:''}</div>`;
}
function novoQuiz(grupo){
  const cats=grupo==='mix'?['perc','cor','pul']:[grupo],cat=cats[Math.floor(Math.random()*cats.length)],ks=BANK[cat],k=ks[Math.floor(Math.random()*ks.length)];
  let ops=[[cat,k]];const others=ks.filter(x=>x!==k).sort(()=>Math.random()-.5).slice(0,cat==='perc'?4:3);ops=ops.concat(others.map(x=>[cat,x])).sort(()=>Math.random()-.5);
  quiz={grupo,cat,k,ops,resp:null};tocar(cat,k);
}

let seqTok=0,seqT=[],unlocked=false;
function stopAll(){seqTok++;seqT.forEach(clearTimeout);seqT=[];stop()}
function seq(list){stopAll();const tok=seqTok;let t=0;
  list.forEach(([c,k])=>{const d=c==='perc'?1300:c==='cor'?4200:8000;seqT.push(setTimeout(()=>{if(tok===seqTok)tocar(c,k)},t));t+=d});
  seqT.push(setTimeout(()=>{if(tok===seqTok)stop()},t))}
function unlock(){if(unlocked)return;unlocked=true;try{init();const b=ctx.createBuffer(1,1,22050),s=ctx.createBufferSource();s.buffer=b;s.connect(ctx.destination);s.start(0)}catch(e){}}
function render(el,sec){
  if(!SECS.some(x=>x[0]===sec))sec='percussao';
  el.innerHTML=head(sec)+body(sec);
  el.addEventListener('pointerdown',unlock,{once:true});
  el.onclick=e=>{
    const b=e.target.closest('[data-snd],[data-snd-stop],[data-cen],[data-reg],[data-qz],[data-qz-ans],[data-qz-play],[data-qz-reset],[data-cmp-play]');if(!b)return;unlock();
    if(b.dataset.snd){seqTok++;const [c,k]=b.dataset.snd.split(':');tocar(c,k)}
    else if(b.hasAttribute('data-snd-stop'))stopAll();
    else if(b.dataset.cen){cen=b.dataset.cen;el.querySelectorAll('[data-cen]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.cen===cen));document.getElementById('snd-res').innerHTML=`<p class="note">${esc(CEN[cen].d)}</p><p class="empty">Toque numa região.</p>`}
    else if(b.dataset.reg){seqTok++;regiao(b.dataset.reg)}
    else if(b.hasAttribute('data-qz-reset')){save({});quiz=null;render(el,sec)}
    else if(b.dataset.qz){seqTok++;novoQuiz(b.dataset.qz);document.getElementById('snd-quiz').innerHTML=quizHtml()}
    else if(b.hasAttribute('data-qz-play')&&quiz){seqTok++;tocar(quiz.cat,quiz.k)}
    else if(b.dataset.qzAns&&quiz&&!quiz.resp){quiz.resp=b.dataset.qzAns;const s=store();s.n=(s.n||0)+1;if(quiz.resp===quiz.cat+':'+quiz.k)s.ok=(s.ok||0)+1;save(s);
      document.getElementById('snd-quiz').innerHTML=quizHtml();const sc=document.getElementById('snd-score');if(sc)sc.textContent=(s.ok||0)+'/'+s.n+' acertos'}
    else if(b.dataset.cmpPlay){const A=cmpA.split(':'),B=cmpB.split(':');if(b.dataset.cmpPlay==='a'){seqTok++;tocar(...A)}else if(b.dataset.cmpPlay==='b'){seqTok++;tocar(...B)}else seq([A,B,A,B])}
  };
  el.onkeydown=e=>{const r=e.target.closest('[data-reg]');if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();unlock();regiao(r.dataset.reg)}};
  el.oninput=e=>{if(e.target.hasAttribute('data-snd-vol')){vol=+e.target.value;if(master)master.gain.value=vol}};
  el.onchange=e=>{const t=e.target;if(t.dataset.cmp){if(t.dataset.cmp==='a')cmpA=t.value;else cmpB=t.value;const [c,k]=t.value.split(':');document.getElementById('cmp-'+t.dataset.cmp).textContent=c==='perc'?PERC[k].car:c==='cor'?HEART[k].desc:LUNG[k].desc}};
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll();else if(ctx&&ctx.state==='suspended')ctx.resume()});
function index(){return [].concat(Object.values(PERC).map(p=>({nome:p.nome,txt:p.car+' '+p.onde,sec:'percussao'})),Object.values(HEART).map(p=>({nome:p.nome,txt:p.desc,sec:'coracao'})),Object.values(LUNG).map(p=>({nome:p.nome,txt:p.desc,sec:'pulmao'})),Object.values(CEN).map(c=>({nome:'Percussão: '+c.nome,txt:c.d,sec:'paciente'})))}
function regiao(id){
  const k=somDe(id),nm=REG.find(r=>r[0]===id)[1],p=PERC[k];percutir(k);
  document.querySelectorAll('.snd-body .reg').forEach(x=>x.classList.toggle('on',x.dataset.reg===id));
  const alt=CEN[cen].m[id];
  document.getElementById('snd-res').innerHTML=`<p class="note">${esc(CEN[cen].d)}</p><h3 style="color:var(--dp)">${esc(nm)}</h3><p><b style="color:var(--sm)">${esc(p.nome)}</b>${alt?' <span class="chip" style="--c:var(--fc)">alterado</span>':''}</p><p>${esc(p.car)}</p>`;
}
window.SONS={render,stop:stopAll,index};
})();
