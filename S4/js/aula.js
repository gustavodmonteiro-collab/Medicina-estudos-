/* Modo aula da Plataforma S4.
   Transcreve a aula ao vivo (reconhecimento de voz do navegador, pt-BR) ou recebe uma transcrição colada,
   guarda tudo na sala escolhida e, ao encerrar, pede ao Claude o resumo em ganchos, os pontos de prova e questões.
   Registros (mesmo esquema do app: cada um é um documento em data/users/<id>/):
     au-<id>       dados da aula: t (título), a (sala), mod (m1/m2), date, st (gravando|pausada|pronta), np (partes de texto), w (palavras), secs
     au-<id>-t<i>  pedaço da transcrição (até ~20 mil caracteres cada), campo tx
     au-<id>-g     o que o Claude gerou: gen, n, parts[{secoes,prova,questoes}], done
   As questões entram no desempenho com a chave tq-au-<id>-<gen>-<n>. */
(()=>{'use strict';
let api=null;
const PARTE=20000,GERA=22000,LINK='https://claude.ai/artifact/DePweNgYvW4Hork53MSKTh';
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const UA=navigator.userAgent||'';
const IOS=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1);
const IOSAPP=IOS&&!/Safari\//.test(UA);
let DICT=null,SAMPLE=null,SAMPLE_OK=null;
if(window.claude&&claude.use){
  claude.use('dictation').then(d=>{DICT=d}).catch(()=>{});
  claude.use('sample').then(s=>{SAMPLE=s;SAMPLE_OK=!!s;if(api&&location.hash.startsWith('#/modo-aula'))api.rerender()}).catch(()=>{SAMPLE_OK=false});
}

/* ---------- dados ---------- */
const G=k=>api.get(k);
const aulas=()=>Object.values(api.S()).filter(x=>x&&x.k&&/^au-[\w]+$/.test(x.k)&&x.a).sort((a,b)=>(b.c||0)-(a.c||0));
const idOf=k=>k.slice(3);
function textoDe(id){const m=G('au-'+id),n=Math.max(1,m.np||1),out=[];for(let i=0;i<n;i++)out.push(G('au-'+id+'-t'+i).tx||'');return out}
const juntar=ps=>ps.filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
const nPal=t=>(String(t).match(/\S+/g)||[]).length;
function questoes(id){const g=G('au-'+id+'-g');if(!g.parts)return [];const out=[];let i=0;
  g.parts.forEach(p=>(p&&Array.isArray(p.questoes)?p.questoes:[]).forEach(x=>{if(x&&x.q&&x.r){i++;out.push({key:'tq-au-'+id+'-'+(g.gen||1)+'-'+i,q:String(x.q),r:String(x.r)})}}));return out}
function items(){if(!api)return [];const out=[];
  for(const m of aulas()){const id=idOf(m.k),x=api.MATBY[m.a];if(!x)continue;
    questoes(id).forEach(q=>out.push(Object.assign(q,{tipo:'Questão',src:'Modo aula · '+(m.t||'Aula de '+fmtD(m.date)),href:'#/modo-aula/'+id,mod:m.mod||'aula',a:m.a,id:null,au:id})))}
  return out}
const fmtD=d=>{try{return api.fmt(d)}catch(e){return d||''}};

/* ---------- gravação ---------- */
const R={id:null,want:false,eng:'',interim:'',last:'',t0:0,base:0,quick:0,lastStart:0,dirty:new Set(),flT:0,tick:0,err:'',wl:null,parado:false};
let rec=null,dictHooked=false;
function curParts(){return R.id?textoDe(R.id):[]}
function commit(t){t=String(t||'').replace(/\s+/g,' ').trim();if(!t||!R.id)return;
  if(R.last&&t.startsWith(R.last)&&t.length>R.last.length){const o=t;t=t.slice(R.last.length).trim();R.last=o}else if(t===R.last)return;else R.last=t;
  if(!t)return;
  const id=R.id,m=G('au-'+id);let np=Math.max(1,m.np||1),i=np-1,cur=G('au-'+id+'-t'+i).tx||'';
  if(cur.length>PARTE){i=np;np++;cur=''}
  const tx=(cur?cur+' ':'')+t;
  api.putSoft('au-'+id+'-t'+i,{tx});R.dirty.add('au-'+id+'-t'+i);
  api.putSoft('au-'+id,{np,w:(m.w||0)+nPal(t)});R.dirty.add('au-'+id);
  agendar();paint()}
function agendar(){if(R.flT)return;R.flT=setTimeout(descarregar,5000)}
function descarregar(){clearTimeout(R.flT);R.flT=0;if(R.id&&R.want)api.putSoft('au-'+R.id,{secs:segs()});R.dirty.forEach(k=>api.flushKey(k));if(R.id)api.flushKey('au-'+R.id);R.dirty.clear()}
const segs=()=>R.base+(R.t0?Math.round((Date.now()-R.t0)/1000):0);
const hms=s=>{s=Math.max(0,s|0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};

function motor(){if(DICT)return 'dict';if(SR)return 'sr';return ''}
function iniciar(id){
  if(R.want&&R.id===id)return;
  if(R.want)parar(false);
  const m=G('au-'+id);R.id=id;R.err='';R.last='';R.interim='';R.quick=0;R.parado=false;R.base=m.secs||0;R.t0=0;
  const e=motor();R.eng=e;
  if(!e){R.err=IOSAPP?'app':'sem';api.rerender();return}
  R.want=true;R.t0=Date.now();api.putSoft('au-'+id,{st:'gravando'});api.flushKey('au-'+id);
  try{if(e==='dict')startDict();else startSR()}catch(err){R.want=false;R.err='falhou';fim();return}
  manterTela();clearInterval(R.tick);R.tick=setInterval(paintTime,1000);api.rerender()}
function startSR(){
  if(!rec){rec=new SR();rec.lang='pt-BR';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
    rec.onresult=e=>{let it='';for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)commit(r[0].transcript);else it+=r[0].transcript}R.interim=it;R.parado=false;paint()};
    rec.onerror=e=>{const c=e.error;if(c==='not-allowed'||c==='service-not-allowed'){R.want=false;R.err=IOSAPP?'app':'negado';fim()}else if(c==='audio-capture'){R.want=false;R.err='mic';fim()}};
    rec.onend=()=>{if(R.interim.trim()){commit(R.interim);R.interim=''}R.last='';
      if(!R.want){paint();return}
      const now=Date.now();R.quick=now-R.lastStart<1500?R.quick+1:0;
      if(R.quick>6){emEspera();return}
      setTimeout(()=>{if(!R.want)return;try{R.lastStart=Date.now();rec.start()}catch(err){emEspera()}},200)}}
  R.lastStart=Date.now();rec.start()}
function startDict(){
  if(!dictHooked){dictHooked=true;
    DICT.onPartial(({text})=>{R.interim=text||'';R.parado=false;paint()});
    DICT.onFinal(({text})=>{R.interim='';commit(text)});
    DICT.onState(({state,reason})=>{if(state!=='idle'||!R.want)return;
      if(reason==='stopped'||reason==='viewer_stopped'){R.want=false;fim();return}
      Promise.resolve().then(()=>DICT.start()).catch(()=>emEspera())})}
  DICT.start().catch(e=>{const c=e&&e.code;R.want=false;R.err=c==='not_granted'?'negado':'falhou';fim()})}
function emEspera(){R.parado=true;paint();const b=document.getElementById('au-voltar');if(b)b.hidden=false}
function fim(){R.base=segs();R.t0=0;clearInterval(R.tick);soltarTela();if(R.id){api.putSoft('au-'+R.id,{st:'pausada',secs:R.base});}descarregar();api.rerender()}
function parar(render){if(!R.id)return;const was=R.want;R.want=false;
  try{if(R.eng==='dict'&&DICT)DICT.stop().catch(()=>{});else if(rec)rec.stop()}catch(e){}
  if(R.interim.trim()){commit(R.interim);R.interim=''}
  if(was){R.base=segs();R.t0=0}clearInterval(R.tick);soltarTela();
  api.putSoft('au-'+R.id,{st:'pausada',secs:R.base});descarregar();if(render!==false)api.rerender()}
async function manterTela(){try{if(navigator.wakeLock&&document.visibilityState==='visible')R.wl=await navigator.wakeLock.request('screen')}catch(e){R.wl=null}}
function soltarTela(){try{if(R.wl)R.wl.release()}catch(e){}R.wl=null}
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){if(R.id)descarregar();return}
  if(R.want){manterTela();if(R.eng==='sr'){try{R.lastStart=Date.now();rec.start()}catch(e){}}setTimeout(()=>{if(R.want&&R.parado)emEspera()},1500)}});
window.addEventListener('pagehide',()=>{if(R.id){if(R.want)api.putSoft('au-'+R.id,{secs:segs()});descarregar()}});

/* atualiza só o texto ao vivo, sem redesenhar a página */
function paint(){const box=document.getElementById('au-live');if(!box||!R.id)return;
  const t=juntar(curParts()),tail=t.length>1600?'…'+t.slice(-1600):t;
  box.querySelector('.fin').textContent=tail||(R.want?'Ouvindo… comece a falar perto do microfone.':'');
  box.querySelector('.int').textContent=R.interim?' '+R.interim:'';
  box.scrollTop=box.scrollHeight;
  const w=document.getElementById('au-words');if(w)w.textContent=nPal(t)+' palavras';
  const st=document.getElementById('au-state');if(st)st.textContent=R.want?(R.parado?'A escuta parou':'Ouvindo'):'Pausada';
  const b=document.getElementById('au-voltar');if(b)b.hidden=!R.parado}
function paintTime(){const el=document.getElementById('au-time');if(el)el.textContent=hms(segs())}

/* ---------- Claude: resumo, pontos de prova e questões ---------- */
const GER={id:null,ctl:null,msg:'',i:0,n:0,err:''};
function pedacos(t){const out=[];let s=t.trim();
  while(s.length>GERA){let cut=s.lastIndexOf('. ',GERA);if(cut<GERA*0.6)cut=s.lastIndexOf(' ',GERA);if(cut<1)cut=GERA;out.push(s.slice(0,cut+1).trim());s=s.slice(cut+1).trim()}
  if(s)out.push(s);return out}
function prompt(m,txt,i,n){const x=api.MATBY[m.a]||{name:''},k=n>1?6:Math.min(12,Math.max(5,Math.round(nPal(txt)/350)));
  return `Você ajuda um estudante de Medicina (UFC Sobral, 4º semestre) a estudar uma aula de ${x.name} gravada em sala com autorização do professor.
Abaixo está a transcrição automática ${n>1?`da parte ${i+1} de ${n} `:''}da aula${m.t?` "${m.t}"`:''}.
A transcrição veio de reconhecimento de voz: a pontuação não é confiável e há palavras trocadas, sobretudo nomes de fármacos, doenças e termos técnicos. Corrija um termo só quando o contexto deixar claro qual é; se não der para saber, mantenha como está e marque com (?). Use apenas o que está na transcrição, sem trazer conteúdo de fora. Ignore o que não é conteúdo (chamada, avisos gerais, conversa), mas guarde em "prova" qualquer aviso sobre prova.

Responda só com um objeto JSON, sem texto antes ou depois, neste formato:
{"secoes":[{"h":"tópico curto","itens":["gancho de 3 a 5 palavras"]}],"prova":["ponto que tende a cair (motivo)"],"questoes":[{"q":"pergunta","r":"resposta curta e completa"}]}

Resumo ("secoes"): completo, cobrindo tudo que foi ensinado nesta parte, na ordem da aula. Cada item é um gancho de 3 a 5 palavras, que ele copia à mão para lembrar; nunca uma frase longa. Valores, doses, critérios, classificações e mecanismos viram ganchos próprios (exemplo: "INR alvo entre 2 e 3"). De 3 a 10 itens por tópico.
Pontos de prova ("prova"): até 8, só o que a transcrição sustenta: o professor disse que cai, repetiu, enfatizou ou deu macete, ou é lista, classificação, mecanismo, dose ou critério. Uma frase curta cada, com o motivo entre parênteses.
Questões ("questoes"): ${k} questões abertas no estilo de prova de Medicina, com resposta curta e conferível (mecanismo, indicação, contraindicação, efeito adverso, critério diagnóstico, diferencial ou caso curto). A resposta precisa estar na transcrição.

Transcrição:
"""
${txt}
"""`}
const limpa=v=>({secoes:(Array.isArray(v&&v.secoes)?v.secoes:[]).filter(s=>s&&s.h&&Array.isArray(s.itens)).map(s=>({h:String(s.h).slice(0,120),itens:s.itens.map(x=>String(x).slice(0,160)).filter(Boolean).slice(0,20)})),
  prova:(Array.isArray(v&&v.prova)?v.prova:[]).map(x=>String(x).slice(0,300)).filter(Boolean).slice(0,10),
  questoes:(Array.isArray(v&&v.questoes)?v.questoes:[]).filter(q=>q&&q.q&&q.r).map(q=>({q:String(q.q).slice(0,600),r:String(q.r).slice(0,900)})).slice(0,14)});
const ERRO={not_granted:'Você não autorizou a plataforma a usar o Claude nesta visita. Recarregue a página para ele perguntar de novo.',sampling_disabled:'O Claude não está disponível para esta conta agora.',not_declared:'A plataforma perdeu a permissão de usar o Claude.',capability_disabled:'O Claude não funciona nesta tela. Abra a plataforma pelo claude.ai.',capability_removed:'Este app está desatualizado para usar o Claude aqui. Abra pelo claude.ai no navegador.',rate_limited:'Limite de uso do Claude atingido por agora. Tente de novo mais tarde: o que já foi gerado ficou salvo.',session_expired:'Sua sessão no Claude expirou. Entre de novo e tente.',refused:'O Claude recusou este trecho. Revise a transcrição e tente de novo.',empty_completion:'O Claude não devolveu nada. Tente de novo.',invalid_json:'A resposta veio fora do formato. Toque em Continuar para tentar de novo.',prompt_too_large:'Trecho grande demais para uma vez.',upstream_error:'Falha de conexão com o Claude. Toque em Continuar para tentar de novo.'};
async function gerar(id,novo){
  if(GER.ctl)return;
  if(!SAMPLE){api.toast(SAMPLE_OK===false?'O Claude não está disponível aqui. Abra a plataforma pelo claude.ai.':'Ainda conectando ao Claude. Tente de novo em alguns segundos.');return}
  if(R.want&&R.id===id)parar(false);
  const m=G('au-'+id),txt=juntar(textoDe(id));
  if(nPal(txt)<60){api.toast('A transcrição ainda está curta demais para resumir.');return}
  const ps=pedacos(txt);let g=G('au-'+id+'-g');
  if(novo||!g.parts||g.n!==ps.length||g.done){g={gen:(g.gen||0)+(g.parts?1:0)||1,n:ps.length,parts:[],done:false}}
  api.put('au-'+id+'-g',g);api.put('au-'+id,{st:'pronta'});
  GER.id=id;GER.err='';GER.n=ps.length;GER.ctl=new AbortController();api.rerender();
  try{
    for(let i=(g.parts||[]).length;i<ps.length;i++){
      GER.i=i;GER.msg=ps.length>1?`Lendo a parte ${i+1} de ${ps.length}…`:'Lendo a aula…';setMsg();
      GER.ctl=new AbortController();
      const v=await SAMPLE.json(prompt(m,ps[i],i,ps.length),{modelTier:'default',signal:GER.ctl.signal,cache:false,onText:()=>{GER.msg=(ps.length>1?`Parte ${i+1} de ${ps.length}: `:'')+'escrevendo o resumo…';setMsg()}});
      const cur=G('au-'+id+'-g'),parts=(cur.parts||[]).slice(0,i);parts.push(limpa(v));
      api.put('au-'+id+'-g',{parts,done:parts.length>=ps.length});
    }
    api.rebuild();api.toast('Resumo, pontos de prova e questões prontos.');
  }catch(e){const c=e&&e.code;if(c!=='cancelled')GER.err=ERRO[c]||ERRO.upstream_error}
  finally{GER.ctl=null;GER.msg='';api.rebuild();api.rerender()}}
function setMsg(){const el=document.getElementById('au-gmsg');if(el)el.textContent=GER.msg}
function resumoTexto(id){const m=G('au-'+id),g=G('au-'+id+'-g'),x=api.MATBY[m.a]||{name:''};let s=(m.t||'Aula')+' · '+x.name+' · '+fmtD(m.date)+'\n';
  (g.parts||[]).forEach(p=>p.secoes.forEach(sc=>{s+='\n'+sc.h.toUpperCase()+'\n'+sc.itens.map(i=>'- '+i).join('\n')+'\n'}));
  const pv=(g.parts||[]).flatMap(p=>p.prova);if(pv.length)s+='\nPONTOS DE PROVA\n'+pv.map(i=>'- '+i).join('\n')+'\n';return s}

/* ---------- páginas ---------- */
const E=s=>api.esc(s);
function aviso(){
  if(R.err==='app'||(IOSAPP&&!R.want))return `<div class="au-warn" role="alert"><b>No app do Claude o microfone não abre aqui.</b> O app bloqueia o reconhecimento de voz dentro da plataforma. Para gravar, abra a plataforma no Safari (claude.ai, entrando com a mesma conta): o que você salvar aparece igual nos dois. Se preferir, grave com o gravador do iPhone e use <b>Colar transcrição</b>.<div class="links"><a class="btn" href="${LINK}" target="_blank" rel="noopener">Abrir no Safari</a><button class="cbtn" data-au="link">Copiar o link</button></div></div>`;
  if(R.err==='negado')return `<div class="au-warn" role="alert"><b>O microfone foi negado.</b> Permita o microfone e o reconhecimento de voz para o claude.ai (no iPhone: Ajustes → Safari → Microfone, e Ajustes → Siri → ditado ativado) e toque em Gravar de novo. A colagem de transcrição continua funcionando.</div>`;
  if(R.err==='mic')return `<div class="au-warn" role="alert"><b>Não achei microfone.</b> Confira se o receptor da lapela está encaixado no iPhone e ligado, e toque em Gravar de novo.</div>`;
  if(R.err==='sem')return `<div class="au-warn" role="alert"><b>Este navegador não tem reconhecimento de voz.</b> Use o Safari no iPhone ou o Chrome no computador, ou cole a transcrição.</div>`;
  if(R.err==='falhou')return `<div class="au-warn" role="alert"><b>Não consegui começar a ouvir.</b> Toque em Gravar de novo. Se continuar, cole a transcrição.</div>`;
  return ''}
function form(sala){const x=api.MAT;
  return `<form class="au-new" data-auform="nova"><label>Sala<select name="a">${x.map(m=>`<option value="${m.id}" ${m.id===sala?'selected':''}>${E(m.name)}</option>`).join('')}</select></label>
  <label>Módulo<select name="mod"><option value="m1">M1</option><option value="m2">M2</option></select></label>
  <label class="au-wide">Assunto (opcional)<input name="t" maxlength="120" placeholder="Ex.: Anticoagulantes, Profa. Lissiana"></label>
  <div class="links au-wide"><button class="btn" name="go" value="rec">🎙️ Começar a gravar</button><button class="cbtn" name="go" value="colar">Colar transcrição</button></div></form>`}
function cartao(m){const id=idOf(m.k),x=api.MATBY[m.a]||{},g=G('au-'+id+'-g'),nq=questoes(id).length,vivo=R.want&&R.id===id;
  const st=vivo?'gravando agora':g.done?nq+' questões · resumo pronto':g.parts&&g.parts.length?'resumo pela metade':m.st==='gravando'?'gravação interrompida':'sem resumo';
  return `<a class="game au-card" style="--acc:${x.c}" href="#/modo-aula/${id}"><span class="ic" aria-hidden="true">${vivo?'🔴':g.done?'📚':'🎙️'}</span><span><b>${E(m.t||'Aula de '+fmtD(m.date))}</b><span>${E(x.name||'')} · ${(m.mod||'').toUpperCase()} · ${E(fmtD(m.date))} · ${m.w||0} palavras</span></span><span class="best">${E(st)}</span></a>`}
function pgLista(sala){
  const xs=aulas(),fil=sala&&api.MATBY[sala]?xs.filter(m=>m.a===sala):xs;
  return {title:'Modo aula',last:'Modo aula',html:`<section class="sec au"><p class="crumb"><a href="#/">Início</a> › Modo aula</p><h1>Modo aula</h1>
  <p class="lead">Grava o que o professor fala, transforma em texto e, no fim, monta o resumo em ganchos, os pontos que tendem a cair e questões que entram no seu desempenho.</p>
  ${aviso()}
  <h2>Nova aula</h2>${form(sala)}
  <p class="note">Antes de começar: deixe a tela ligada durante a aula (Ajustes → Tela e Brilho → Bloqueio Automático → Nunca) e o iPhone carregando, se der. Com a tela apagada o iPhone para de ouvir; ao voltar, toque em Continuar. O texto fica salvo a cada frase, neste aparelho e na sua conta.</p>
  ${fil.length?`<h2>${sala&&api.MATBY[sala]?'Aulas de '+E(api.MATBY[sala].name):'Suas aulas'}</h2><div class="games">${fil.map(cartao).join('')}</div>`:''}
  ${sala&&xs.length>fil.length?`<p><a href="#/modo-aula">Ver aulas de todas as salas</a></p>`:''}</section>`}}
function pgAula(id){
  const m=G('au-'+id);if(!m.a)return null;
  const x=api.MATBY[m.a]||{name:'',c:'var(--gold)'},vivo=R.want&&R.id===id,g=G('au-'+id+'-g'),txt=juntar(textoDe(id)),qs=questoes(id),gerando=GER.ctl&&GER.id===id;
  const o=typeof OBRABY!=='undefined'&&typeof SALA_OBRA!=='undefined'?OBRABY[SALA_OBRA[m.a]]:null;
  let h=`<section class="sec au" style="--c:${x.c};--acc:${x.c}"><p class="crumb"><a href="#/">Início</a> › <a href="#/modo-aula">Modo aula</a></p>
  <div class="au-head">${o?`<span class="medal" aria-hidden="true"><img src="${o.img}" alt="" style="object-position:${o.pos}"></span>`:''}<div><h1>${E(m.t||'Aula de '+fmtD(m.date))}</h1><p class="note">${E(x.name)} · ${(m.mod||'').toUpperCase()} · ${E(fmtD(m.date))}</p></div></div>
  ${aviso()}`;
  if(vivo){h+=`<div class="au-rec" role="group" aria-label="Gravação"><span class="dot" aria-hidden="true"></span><b id="au-state">${R.parado?'A escuta parou':'Ouvindo'}</b><span id="au-time" class="mono">${hms(segs())}</span><span id="au-words">${nPal(txt)} palavras</span></div>
    <button class="btn au-voltar" id="au-voltar" data-au="voltar" ${R.parado?'':'hidden'}>Toque para continuar ouvindo</button>
    <div class="au-live" id="au-live" aria-live="off"><span class="fin"></span><span class="int"></span></div>
    <div class="links"><button class="btn ghost" data-au="pausar">⏸ Pausar</button><button class="btn" data-au="gerar" ${SAMPLE?'':'disabled'}>Encerrar e gerar resumo</button></div>
    <p class="note">Mantenha esta tela aberta e o microfone perto do professor. Se a escuta parar, aparece o botão para continuar.</p>`}
  else if(!gerando){if(m.st==='gravando'&&!R.err)h+=`<div class="au-warn" role="status"><b>A gravação foi interrompida.</b> A tela apagou, o app saiu da frente ou a página recarregou (na primeira vez o navegador recarrega depois de liberar o microfone). O texto até aqui está salvo: toque em Continuar gravando.</div>`;
    h+=`<div class="links au-ctl"><button class="btn" data-au="gravar" data-id="${id}">${txt?'🎙️ Continuar gravando':'🎙️ Gravar'}</button><button class="cbtn" data-au="colar" aria-expanded="false">Colar transcrição</button>${txt?`<button class="btn" style="--acc:var(--gold)" data-au="gerar" ${SAMPLE?'':'disabled'}>${g.done?'Gerar de novo':g.parts&&g.parts.length?'Continuar o resumo':'Encerrar e gerar resumo'}</button>`:''}</div>
    <div class="au-paste" id="au-paste" hidden><textarea id="au-ptx" placeholder="Cole aqui o texto da aula (do gravador do iPhone, de outro app ou de um colega)"></textarea><div class="links"><button class="btn" data-au="juntar">Juntar ao final</button>${txt?`<button class="cbtn" data-au="trocar">Substituir o texto</button>`:''}</div></div>
    ${SAMPLE_OK===false?`<p class="note">O Claude não está disponível nesta tela, então o resumo não pode ser gerado aqui. Abra a plataforma pelo claude.ai.</p>`:''}`}
  if(gerando)h+=`<div class="au-gen" role="status"><span class="spin" aria-hidden="true"></span><b id="au-gmsg">${E(GER.msg||'Preparando…')}</b><button class="f" data-au="parar-ger">Parar</button></div><p class="note">Pode levar de meio minuto a alguns minutos. O que já ficou pronto fica salvo, mesmo se você sair.</p>`;
  if(GER.err&&GER.id===id&&!gerando)h+=`<div class="au-warn" role="alert">${E(GER.err)}</div>`;
  if(g.parts&&g.parts.length){const pv=g.parts.flatMap(p=>p.prova);
    if(!g.done&&!gerando)h+=`<p class="note">Faltam ${g.n-g.parts.length} de ${g.n} partes do resumo. Toque em Continuar o resumo.</p>`;
    h+=`<h2>Resumo em ganchos</h2><p class="note">Feito pelo Claude a partir da transcrição automática; termos com (?) podem ter sido mal ouvidos. Confira com o slide.</p><div class="au-sum">${g.parts.map((p,pi)=>p.secoes.map(sc=>`<div class="au-sec"><h3>${E(sc.h)}</h3><ul>${sc.itens.map(i=>`<li>${E(i)}</li>`).join('')}</ul></div>`).join('')).join('')}</div>
    <div class="links"><button class="cbtn" data-au="copiar">Copiar resumo</button></div>`;
    if(pv.length)h+=`<h2>Tende a cair na prova</h2><ul class="au-prova">${pv.map(i=>`<li>${E(i)}</li>`).join('')}</ul>`;
    if(qs.length)h+=`<h2>Questões da aula</h2><p class="note">Cada resposta entra no seu desempenho e na revisão espaçada, como as outras questões da ${E(x.name)}.</p><div class="links"><button class="btn" data-au="sim">Simulado desta aula (${qs.length})</button></div>${qs.map((q,i)=>api.quizCard(q.key,i+1,q)).join('')}`}
  if(!vivo)h+=`<details class="au-tx"><summary>Transcrição (${nPal(txt)} palavras)</summary>${txt?`<textarea id="au-edit" data-auedit="${id}" aria-label="Transcrição da aula">${E(txt)}</textarea><p class="note">Você pode corrigir palavras aqui; salva sozinho. Depois toque em Gerar de novo para refazer o resumo.</p>`:'<p class="note">Ainda sem texto.</p>'}</details>
    <p><button class="f au-del" data-au="apagar">${DEL===id?'Toque de novo para apagar esta aula':'Apagar esta aula'}</button></p>`;
  h+='</section>';
  return {title:m.t||'Modo aula',html:h,after:()=>{if(vivo){paint();paintTime()}}}}
let DEL=null;
function page(a,b){if(!api)return null;
  if(!a)return pgLista('');
  if(a==='nova')return pgLista(b||'');
  if(a==='sala')return pgLista(b||'');
  return pgAula(a)}

/* ---------- ações ---------- */
function nova(f,go){const F=f.elements,a=F.a.value,mod=F.mod.value,t=F.t.value.trim().slice(0,120);
  const id=Date.now().toString(36);api.put('au-'+id,{a,mod,t,date:api.today(),c:Date.now(),st:'pausada',np:1,w:0,secs:0});
  location.hash='#/modo-aula/'+id;
  if(go==='rec')iniciar(id);
  else setTimeout(()=>{const p=document.getElementById('au-paste'),b=document.querySelector('[data-au=colar]');if(p){p.hidden=false;if(b)b.setAttribute('aria-expanded','true');const ta=document.getElementById('au-ptx');if(ta)ta.focus()}},60)}
function gravarTexto(id,txt){const ps=[];let s=txt.replace(/\s+/g,' ').trim();while(s.length>PARTE){let c=s.lastIndexOf(' ',PARTE);if(c<1)c=PARTE;ps.push(s.slice(0,c));s=s.slice(c+1)}ps.push(s);
  const m=G('au-'+id),old=Math.max(1,m.np||1);
  ps.forEach((tx,i)=>api.put('au-'+id+'-t'+i,{tx}));for(let i=ps.length;i<old;i++)api.drop('au-'+id+'-t'+i);
  api.put('au-'+id,{np:ps.length,w:nPal(txt)})}
function curId(){const m=location.hash.match(/^#\/modo-aula\/([\w]+)/);return m&&m[1]!=='nova'&&m[1]!=='sala'?m[1]:null}
document.addEventListener('click',e=>{const b=e.target.closest('[data-au]');if(!b||!api)return;const a=b.dataset.au,id=curId();
  if(a==='gravar'&&id){iniciar(id)}
  else if(a==='pausar'){parar()}
  else if(a==='voltar'){if(!R.want)return;R.parado=false;try{if(R.eng==='dict')DICT.start().catch(()=>emEspera());else{R.lastStart=Date.now();R.quick=0;rec.start()}}catch(err){try{rec.stop()}catch(e2){}setTimeout(()=>{try{rec.start()}catch(e3){emEspera()}},300)}paint()}
  else if(a==='colar'){const p=document.getElementById('au-paste');if(p){p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));if(!p.hidden)document.getElementById('au-ptx').focus()}}
  else if((a==='juntar'||a==='trocar')&&id){const v=(document.getElementById('au-ptx')||{}).value||'';if(!v.trim())return api.toast('Cole o texto primeiro.');
    const atual=a==='juntar'?juntar(textoDe(id)):'';gravarTexto(id,(atual?atual+' ':'')+v);api.toast(a==='juntar'?'Texto juntado à aula.':'Texto substituído.');api.rerender()}
  else if(a==='gerar'&&id){const g=G('au-'+id+'-g');gerar(id,!!g.done)}
  else if(a==='parar-ger'){if(GER.ctl)GER.ctl.abort()}
  else if(a==='copiar'&&id){const t=resumoTexto(id);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>api.toast('Resumo copiado.')).catch(()=>api.toast('Não consegui copiar aqui. Selecione o texto e copie.'))}
  else if(a==='link'){(navigator.clipboard?navigator.clipboard.writeText(LINK):Promise.reject()).then(()=>api.toast('Link copiado. Cole no Safari.')).catch(()=>api.toast(LINK))}
  else if(a==='sim'&&id){const ks=new Set(questoes(id).map(q=>q.key)),pool=api.QS().filter(q=>ks.has(q.key));api.simGo(pool,pool.length,'Modo aula · '+(G('au-'+id).t||'aula'),Math.max(5,pool.length)*60)}
  else if(a==='apagar'&&id){if(DEL!==id){DEL=id;api.rerender();return}DEL=null;if(R.id===id){parar(false);R.id=null}
    const m=G('au-'+id),n=Math.max(1,m.np||1);for(let i=0;i<n;i++)api.drop('au-'+id+'-t'+i);api.drop('au-'+id+'-g');api.drop('au-'+id);api.rebuild();api.toast('Aula apagada. As respostas das questões continuam no desempenho.');location.hash='#/modo-aula'}
});
document.addEventListener('submit',e=>{const f=e.target;if(f.dataset.auform!=='nova'||!api)return;e.preventDefault();const go=(e.submitter&&e.submitter.value)||'rec';nova(f,go)});
let edT=0;
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.auedit||!api)return;clearTimeout(edT);const id=t.dataset.auedit,v=t.value;edT=setTimeout(()=>gravarTexto(id,v),800)});
window.addEventListener('hashchange',()=>{DEL=null});

window.S4AULA={init:a=>{api=a},page,items,count:sala=>aulas().filter(m=>!sala||m.a===sala).length,ativo:()=>R.want?R.id:null};
})();
