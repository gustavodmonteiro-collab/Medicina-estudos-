/* Plataforma S4 — app de página única com rotas por hash (#/m1/aula/09).
   Estado: localStorage (chave s4-state-v1) + sincronização opcional com o db do artifact. */
(function(){
'use strict';
const D=window.S4DATA,{C,A,MOD,MAT}=D;
const app=document.getElementById('app');
const ROM=['','I','II','III','IV','V','VI','VII','VIII','IX','X'];
MOD.forEach(m=>{const n=+String(m.id).replace(/\D/g,'')||0;m.rn=n?'Módulo '+(ROM[n]||n):m.name;if(!m._f){m._f=1;m.full=String(m.full).replace(/^M\d+/,m.rn)}});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
/* links: tudo abre dentro da plataforma (rotas #/…); endereço externo só se algum dado antigo ainda trouxer um */
const ext=(u,t)=>String(u||'')[0]==='#'?`<a href="${esc(u)}">${t}</a>`:`<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;

/* ---------- datas (sempre no fuso local) ---------- */
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const parse=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const diffDays=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const okDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||''));
const fmt=s=>{const d=parse(s);return d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'})};

/* ---------- estado ---------- */
const KEY='s4-state-v1',LAST='s4-last-route',PK='s4-pend-v1';
let S={};try{S=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){S={}}
if(typeof S!=='object'||Array.isArray(S))S={};
let col=null,syncMsg='Progresso salvo neste aparelho. Faça backup em Mais → Backup.';
const get=k=>S[k]||{};
const saveLocal=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){toast('Não consegui salvar neste navegador (memória cheia ou modo privado). Exporte um backup.');return false}};
/* cada mudança vai na hora para o aparelho e para a conta; o que não chegou à conta fica numa fila (PEND) e é reenviado
   quando a conexão volta. "-chave" na fila = apagar. Cada registro leva ts (hora da mudança): na sincronização vale o mais novo. */
let PEND=new Set();try{const p=JSON.parse(localStorage.getItem(PK)||'[]');if(Array.isArray(p))PEND=new Set(p)}catch(e){}
const savePend=()=>{try{localStorage.setItem(PK,JSON.stringify([...PEND]))}catch(e){}};
function sendOne(k){if(!col)return;const del=k[0]==='-',id=del?k.slice(1):k;
  if(!del&&!S[id]){PEND.delete(k);savePend();return}
  let p;try{p=del?col.doc(id).delete():col.doc(id).set(S[id])}catch(e){p=Promise.reject(e)}
  Promise.resolve(p).then(()=>{if(PEND.delete(k))savePend()}).catch(()=>setSync('Não consegui salvar na conta agora: ficou salvo neste aparelho e vai para a conta quando a conexão voltar.'))}
const flush=()=>{if(col)[...PEND].forEach(sendOne)};
function put(k,v){S[k]=Object.assign({},get(k),v,{k,ts:Date.now()});saveLocal();PEND.delete('-'+k);PEND.add(k);savePend();sendOne(k)}
/* para o Modo aula: grava na hora neste aparelho e deixa a ida para a conta na fila (flushKey manda) */
function putSoft(k,v){S[k]=Object.assign({},get(k),v,{k,ts:Date.now()});saveLocal();PEND.delete('-'+k);PEND.add(k);savePend()}
function drop(k){delete S[k];saveLocal();PEND.delete(k);PEND.add('-'+k);savePend();sendOne('-'+k)}
const lvl=k=>{const s=get(k);return s.r?2:s.d?1:0};
function setSync(t){syncMsg=t;const el=document.getElementById('sync');if(el)el.textContent=t}

/* ---------- aulas e questões ---------- */
const LESSONS=MOD.flatMap(m=>m.all.map(l=>Object.assign(l,{mod:m})));
const BYID=Object.fromEntries(LESSONS.map(l=>[l.id,l]));
const lessonHref=l=>`#/${l.mod.id}/${l.a==='sm'?'semio':'aula'}/${pad(l.n)}`;
const MATBY=Object.fromEntries(MAT.map(x=>[x.id,x]));
const byMat=id=>LESSONS.filter(l=>l.a===id);
const matOf=l=>MATBY[l.a];
const lessonName=l=>(l.a==='sm'?'Semio ':'')+l.mod.name+' · '+l.t;
let CONT={},TREINOS=[],QS=[],FC=[],ALL=[],ITEMBY={},loaded=false;
const hs=t=>{let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))|0;return (h>>>0).toString(36)};
/* flashcards: cada item "Termo: explicação" do resumo vira um card (frente = termo, verso = explicação) */
const FCRE=/^([^:]{2,70}):\s+(.{6,})$/;
const cardsOf=id=>FC.filter(x=>x.id===id);
function buildQS(){
  QS=[];FC=[];
  for(const id in CONT){const l=BYID[id];if(!l)continue;const base={src:lessonName(l),href:lessonHref(l),mod:l.mod.id,a:l.a,id};
    (CONT[id].questoes||[]).forEach((x,i)=>QS.push(Object.assign({key:'tq-c-'+id+'-'+(i+1),q:x.q,r:x.r,tipo:'Questão'},base)));
    (CONT[id].secoes||[]).forEach(sec=>(sec.itens||[]).forEach(it=>{const m=FCRE.exec(it);if(m)FC.push(Object.assign({key:'fc-'+id+'-'+hs(sec.h+'|'+m[1]),q:m[1],r:m[2],ctx:sec.h,tipo:'Flashcard'},base))}))}
  for(const t of TREINOS)t.questoes.forEach((x,i)=>QS.push({key:'tq-'+t.id+'-'+(i+1),q:x.q,r:x.r,img:x.img,im:x.im,wh:x.wh,src:t.titulo,href:'#/treino/'+t.id,mod:'treino',a:'sm',tipo:'Slide test'}));
  if(window.S4AULA)try{QS.push(...S4AULA.items())}catch(e){console.error(e)}
  if(window.S4ACERVO)try{const r=S4ACERVO.items();QS.push(...r.qs);FC.push(...r.fc)}catch(e){console.error(e)}
  if(window.S4FLASH)try{FC.push(...S4FLASH.items())}catch(e){console.error(e)}
  ALL=QS.concat(FC);ITEMBY=Object.fromEntries(ALL.map(x=>[x.key,x]));
}
const invItem=c=>Object.assign({},c,{key:'rv-'+c.key,q:'Qual é o termo? '+c.r,r:c.q,tipo:'Nomeie'});
function itemBy(k){if(ITEMBY[k])return ITEMBY[k];if(String(k).startsWith('rv-')){const c=ITEMBY[k.slice(3)];return c?invItem(c):null}return null}
/* revisão espaçada (cards e questões): acertou de primeira → 1, 3, 7, 15, 30, 60 dias.
   Errou → volta amanhã; acertando, volta em 3 e depois em 7 dias (e segue 15, 30, 60). Acertar a mesma questão de novo
   no dia em que errou não adia: ela volta amanhã do mesmo jeito. */
const IV=[1,3,7,15,30,60],FIX=3;
/* check-in do dia: fica só neste aparelho (não vai para a conta nem para o backup) */
const CKK='s4-checkin-v1';let CK={};try{CK=JSON.parse(localStorage.getItem(CKK)||'{}')||{}}catch(e){CK={}}
const ckSave=()=>{try{localStorage.setItem(CKK,JSON.stringify(CK))}catch(e){}};
const ckToday=()=>CK[today()]||{};
function ckMode(c){c=c||ckToday();if(!c.s||!c.e||!c.a)return 'sem';if(c.s<=2||c.e<=2||c.a>=4)return 'leve';if(c.s>=3&&c.e>=4&&c.a<=2)return 'bom';return 'normal'}
const newMax=()=>({leve:0,bom:30}[ckMode()]??20);
const dueOf=k=>{const s=get(k);return s.due||(s.v===0?today():null)};
function grade(k,ok){
  const s=get(k),t=today();let st=s.st||0,ne=s.ne||0,due;
  const na=tent(s)+1,nok=(s.nok!=null?s.nok:(s.v===1?1:0))+(ok?1:0);
  if(!ok){ne++;st=0;due=addDays(t,1)}
  else if(s.v===0&&s.at===t){due=s.due&&s.due>t?s.due:addDays(t,1)}
  else if(st===0&&ne>0){st=2;due=addDays(t,3)}
  else{st=Math.min(st+1,IV.length);due=addDays(t,IV[st-1])}
  put(k,{v:ok?1:0,st,ne,due,at:t,na,nok});
  const dk='dia-'+t,d=get(dk);put(dk,{n:(d.n||0)+1,ok:(d.ok||0)+(ok?1:0),date:t});
}
/* selo de cada questão: nova, acertou ou errou, quantas vezes e quando foi a última */
function tent(s){return s.na||(s.at?1:0)}
const quando=d=>!d?'':d===today()?'hoje':d===addDays(today(),-1)?'ontem':parse(d).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const qstate=k=>{const s=get(k);return !tent(s)?'nova':s.v===1?'certa':'errada'};
function qbadge(k){const s=get(k),n=tent(s);
  if(!n)return '<span class="qst"><span class="qb nova">Nova</span><span class="qm">ainda não respondida</span></span>';
  const ok=s.v===1;return `<span class="qst"><span class="qb ${ok?'ok':'bad'}">${ok?'Acertou':'Errou'}</span><span class="qm">${n} ${n===1?'vez':'vezes'} · última ${quando(s.at)}${!ok&&s.due?' · volta '+(s.due<=today()?'hoje':s.due===addDays(today(),1)?'amanhã':'em '+quando(s.due)):''}</span></span>`}
const QFS=[['todas','Todas'],['nova','Só novas'],['errada','Só as que errei'],['pend','Novas + erradas']];
const qfOk=(x,f)=>!f||f==='todas'||(f==='pend'?qstate(x.key)!=='certa':qstate(x.key)===f);
const QF={};
function qfBar(xs,cur){return `<div class="filters qfil" role="group" aria-label="Filtrar questões">${QFS.map(([v,t])=>`<button class="f" data-qf="${v}" aria-pressed="${cur===v}">${t} <small>${xs.filter(x=>qfOk(x,v)).length}</small></button>`).join('')}</div>`}
function hoje(){const d=get('dia-'+today());return {n:d.n||0,ok:d.ok||0}}
const isDue=x=>{const d=dueOf(x.key);return !!d&&d<=today()};
const dueList=()=>ALL.filter(isDue);
/* cards novos: flashcards ainda não vistos das aulas que você marcou como estudadas */
const newList=()=>FC.filter(x=>!get(x.key).at&&lvl(x.id)>0);
function stats(xs){const due=xs.filter(isDue).length,fix=xs.filter(x=>(get(x.key).st||0)>=FIX).length,seen=xs.filter(x=>get(x.key).at).length;return {n:xs.length,due,fix,seen}}
const matItems=id=>ALL.filter(x=>x.a===id);
const todayCount=()=>{const d=dueList().length;return {d,n:Math.min(newList().length,newMax())}};

/* ---------- tamanho do texto (só neste aparelho) ---------- */
const TZK='s4-tz',TZS=[['1','Normal'],['1.1','Grande'],['1.2','Maior'],['1.32','Máximo']];
const tz=()=>{try{const v=localStorage.getItem(TZK);return TZS.some(x=>x[0]===v)?v:'1'}catch(e){return '1'}};
function setTz(v){try{localStorage.setItem(TZK,v)}catch(e){}applyTz()}
function applyTz(){document.documentElement.style.setProperty('--tz',tz());document.documentElement.classList.toggle('tz-up',tz()!=='1')}
applyTz();
/* ---------- utilidades de interface ---------- */
let toastT=0;
function toast(msg){let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),4200)}
const SHOW=new Set();
/* foto da questão; se não carregar, fica a descrição em texto */
/* cartas dos Slide Tests (js/flash.js): frente e verso são recortes das telas */
const qImg=x=>x.fi&&window.S4FLASH?S4FLASH.front(x):x.pk?`<span class="cimg"><img class="qfoto" data-pk="${esc(x.pk)}" alt="${esc(x.img||'Imagem da carta')}"${x.wh?` width="${+x.wh[0]}" height="${+x.wh[1]}"`:''} decoding="async"></span>`:!x.img?'':x.im?`<img class="qfoto" src="${esc(x.im)}" alt="${esc(x.img)}" width="${x.wh?+x.wh[0]:300}" height="${x.wh?+x.wh[1]:200}" loading="lazy" onerror="this.outerHTML='<p class=qi>Imagem: '+this.alt+'</p>'">`:`<p class="qi">Imagem: ${esc(x.img)}</p>`;
/* verso com imagem (cartas do acervo) e resposta em texto só quando existe */
const qAns=x=>x.fi&&window.S4FLASH?`<div class="qa">${S4FLASH.back(x)}</div>`:(x.rpk?`<span class="cimg"><img class="qfoto" data-pk="${esc(x.rpk)}" alt="Resposta"${x.rwh?` width="${+x.rwh[0]}" height="${+x.rwh[1]}"`:''} decoding="async"></span>`:'')+(x.r?`<div class="qa">${esc(x.r)}</div>`:'')+(x.fonte?`<p class="qi">${esc(x.fonte)}</p>`:'');
const qTxt=(x,n)=>x.fi&&!x.fi.t&&window.S4FLASH?S4FLASH.head(x)+(n?`<b>${n}.</b>`:''):`<b>${n?n+'. ':''}${esc(x.q)}</b>`;
function quizCard(key,n,x,extra){
  const st=get(key),sh=SHOW.has(key);
  return `<div class="qz${st.v===1?' ok':st.v===0?' bad':''}" id="q-${esc(key)}">${qbadge(key)}${qTxt(x,n)}${qImg(x)}${extra||''}
   ${sh?`${qAns(x)}<div class="row"><button class="f" data-grade="${esc(key)}" data-v="1" aria-pressed="${st.v===1}">Acertei</button><button class="f" data-grade="${esc(key)}" data-v="0" aria-pressed="${st.v===0}">Errei</button>${window.S4DUV?S4DUV.botao((x.tipo||'Questão')+' ('+(x.src||'')+'). Pergunta: '+x.q+' Resposta: '+(x.fi?(x.fi.o||x.r)+(x.fi.e?' Explicação: '+x.fi.e:''):x.r)):''}</div>`
   :`<div class="row"><button class="f" data-show="${esc(key)}">Mostrar resposta</button></div>`}</div>`;
}
function statusBtns(l,big){const s=get(l.id);return `<span class="chk"><button aria-pressed="${!!s.d}" data-set="${l.id}" data-f="d" title="Marcar como estudada">${big?'Estudada':'Est.'}</button><button aria-pressed="${!!s.r}" data-set="${l.id}" data-f="r" title="Marcar como revisada">${big?'Revisada':'Rev.'}</button></span>`}
function exams(){return Object.values(S).filter(x=>x&&x.k&&x.k.startsWith('exam-')&&okDate(x.date)).sort((a,b)=>a.date.localeCompare(b.date))}
function examList(all){
  const t=today(),ex=exams().filter(e=>all||e.date>=t);
  if(!ex.length)return '<p class="empty">Nenhuma prova cadastrada. O cronograma ainda não saiu; quando sair, adicione AP1, AP2 e OSCE.</p>';
  return ex.map(e=>{const d=diffDays(t,e.date);return `<div class="exam"><div class="days">${d<0?'✓':d}<small>${d<0?'passou':d===1?'dia':'dias'}</small></div><div><b>${esc(e.name)}</b><br><small>${fmt(e.date)}</small></div><button class="x" data-x="${esc(e.k)}" aria-label="Apagar ${esc(e.name)}">×</button></div>`}).join('');
}
const examForm=()=>`<form class="add" data-form="exam"><input name="n" placeholder="Ex.: AP1 M1 Farmacoclínica" required aria-label="Nome da prova"><input name="d" type="date" required aria-label="Data da prova"><button class="btn">Adicionar prova</button></form>`;

/* ---------- salas (matérias) ---------- */
const ROOMIC={fc:'💊',afp:'🔬',sm:'🩺',dp:'🧠',abs:'🏥'};
const ROOMSUB={fc:'Profa. Lissiana · 4 provas, a última de antibióticos',afp:'Veruska e Marcondes · teórica + slide teste',sm:'Prof. Geison · quiz, CBCR, slide teste e OSCE',dp:'Anied, Rafael e Trícia · teórica + teste de slides',abs:'Prof. Timbó · provas sem aviso e casos em equipe'};

/* ---------- obras de arte: uma por sala e uma por dia no início ---------- */
const OBK='s4-obra-v1';let OBOFF=0;
const obraPin=()=>{try{const v=localStorage.getItem(OBK)||'';return OBRABY[v]?v:''}catch(e){return ''}};
function obraHoje(){const p=obraPin(),n=OBRAS.length,base=p?OBRAS.indexOf(OBRABY[p]):dayIdx();return OBRAS[(((base+OBOFF)%n)+n)%n]}
const obraVars=o=>`--ol:${o.l};--od:${o.d}`;
const obraImg=(o,cls)=>`<img class="${cls||''}" src="${o.img}" alt="${esc(o.t)}, de ${esc(o.a)}" style="object-position:${o.pos}" decoding="async">`;
const obraMeta=o=>`${esc(o.a)} · ${esc(o.y)} · ${esc(o.loc)}`;
function obraSalaDe(id){return Object.keys(SALA_OBRA).find(k=>SALA_OBRA[k]===id)}
const obraCurto=a=>/Michelangelo/.test(a)?'Michelangelo':String(a).split(' ').pop();
const obraAno=y=>(String(y).match(/\d{4}/)||[''])[0];
const obraPalavras=t=>esc(t).split(' ').map((w,i)=>`<span style="--i:${i}">${w}</span>`).join(' ');
const HERO_OBRA=OBRABY.atenas?'atenas':'criacao';
const GRAV=new Set(['vesalio','hipocrates','galeno','botanica','avicena']);
const kbImg=o=>`<div class="kb${GRAV.has(o.id)?' grav':''}" aria-hidden="true"><img src="${o.img}" alt="" style="object-position:${o.pos}" decoding="async"></div>`;
const dust=()=>`<div class="dust" aria-hidden="true">${[...Array(18)].map((_,i)=>`<i style="left:${(i*53)%100}%;top:${(i*37+11)%100}%;--d:${16+(i*7)%14}s;--w:${(i%3)+1.5}px;animation-delay:-${(i*3.1).toFixed(1)}s"></i>`).join('')}</div>`;
const LAUREL=`<svg class="laurel" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M20 37c-8-1-14-8-14-17M20 37c8-1 14-8 14-17"/><path d="M8 27c-3 0-5-2-5-4 2 0 4 1 5 4zM6 21c-3-1-4-3-4-5 2 1 4 2 4 5zM7 15c-2-2-2-4-1-6 1 2 2 3 1 6zM10 10c-1-2 0-4 1-5 0 2 1 3-1 5zM32 27c3 0 5-2 5-4-2 0-4 1-5 4zM34 21c3-1 4-3 4-5-2 1-4 2-4 5zM33 15c2-2 2-4 1-6-1 2-2 3-1 6zM30 10c1-2 0-4-1-5 0 2-1 3 1 5z"/></g></svg>`;
function tabHtml2(x){const xs=matItems(x.id),t=stats(xs),nw=Math.min(newList().filter(c=>c.a===x.id).length,newMax()),hj=t.due+nw,pc=t.n?Math.round(t.fix/t.n*100):0,o=OBRABY[SALA_OBRA[x.id]],ls=byMat(x.id),nm=new Set(ls.map(l=>l.mod.id)).size;
    return `<article class="tab" style="--acc:${x.c}">${hj?`<span class="due">${hj} hoje</span>`:''}<span class="medal" aria-hidden="true">${o?`<img src="${o.img}" alt="" style="object-position:${o.pos}" decoding="async">`:''}</span><div class="tb"><h3>${esc(x.name==='Anatomofisiopatologia'?'AFP — Anatomofisiopatologia':x.name)}</h3><p class="s">${esc(ROOMSUB[x.id]||'')}</p>
     <p class="cnt">${xs.length?`${nm?ROM[nm]+(nm===1?' módulo':' módulos')+' · ':''}${t.n} cards e questões`:x.id==='abs'?`${P.CASOS.length} casos sim/não para treinar`:'Ainda sem conteúdo'}</p>${xs.length?`<span class="bar" role="img" aria-label="${pc}% fixado"><i style="width:${pc}%"></i></span>`:''}<div class="trow"><span class="pct">${xs.length?pc+'% fixado':''}</span><a class="cont-l" href="#/materia/${x.id}" aria-label="Continuar ${esc(x.name)}">Continuar ›</a></div></div>${o?`<small class="cred">${esc(o.t)} · ${esc(obraCurto(o.a))}, ${esc(obraAno(o.y))}</small>`:''}</article>`};
/* início por módulo: cada módulo reúne as disciplinas que caem na mesma prova; Psicopatologia e ABS4 correm o semestre todo */
const MODS=()=>MOD.filter(m=>/\d/.test(m.id)&&m.all.length);
function modSim(id){const m=MOD.find(o=>o.id===id);if(!m)return;const pool=QS.filter(q=>q.mod===id);
  if(simBegin(pool,15,'Simulado do '+m.rn+' · '+modTit(m),15*60)){location.hash==='#/simulado'?route():location.hash='#/simulado'}}
const modTit=m=>String(m.full).split(' — ')[1]||m.full;
function modHtml(m){const xs=ALL.filter(x=>x.mod===m.id),t=stats(xs),pc=t.n?Math.round(t.fix/t.n*100):0,areas=[...new Set(m.all.map(l=>l.a))],
  nw=Math.min(newList().filter(c=>c.mod===m.id).length,newMax()),hj=t.due+nw,done=m.all.filter(l=>lvl(l.id)>0).length,
  ex=exams().filter(e=>e.date>=today()&&new RegExp('\\b'+m.name+'\\b','i').test(e.name))[0],qn=QS.filter(q=>q.mod===m.id).length;
  return `<article class="modt"><header><span class="rn" aria-hidden="true">${ROM[+m.id.replace(/\D/g,'')]||''}</span><div class="mh"><small>${esc(m.rn)}</small><h3>${esc(modTit(m))}</h3>
   <p class="note">${m.all.length} aulas · ${t.n} cards e questões · ${done} estudadas${ex?` · <b>${esc(ex.name)}</b> em ${diffDays(today(),ex.date)} ${diffDays(today(),ex.date)===1?'dia':'dias'}`:''}</p></div>
   <div class="ring sm" style="--p:${pc}" role="img" aria-label="${pc}% do módulo fixado">${LAUREL}<b>${pc}%</b></div></header>
   <ul class="mdisc">${areas.map(a=>{const x=MATBY[a],o=OBRABY[SALA_OBRA[a]],ys=xs.filter(y=>y.a===a),u=stats(ys),q=ys.length?Math.round(u.fix/ys.length*100):0,n=m.all.filter(l=>l.a===a).length,d=u.due+Math.min(newList().filter(c=>c.mod===m.id&&c.a===a).length,newMax());
     return `<li style="--acc:${x.c}"><span class="medal" aria-hidden="true">${o?`<img src="${o.img}" alt="" style="object-position:${o.pos}">`:''}</span><div><a href="#/${m.id}/${a}"><b>${esc(x.name==='Anatomofisiopatologia'?'AFP — Anatomofisiopatologia':x.name)}</b></a><span>${n} aulas · ${ys.length} cards e questões · ${q}% fixado</span><span class="bar" role="img" aria-label="${q}% fixado"><i style="width:${q}%"></i></span></div>${d?`<span class="mdue">${d} hoje</span>`:''}</li>`}).join('')}</ul>
   <div class="links"><a class="btn gold" href="#/revisao/${m.id}">Revisar o ${esc(m.rn)}${hj?` · ${hj}`:''}</a>${qn?`<button class="cbtn" data-msim="${m.id}">Simulado do módulo</button>`:''}${window.S4MC&&S4MC.n(m.id)?`<a class="cbtn" href="#/questoes/${m.id}">Múltipla escolha</a>`:''}${window.S4FLASH&&S4FLASH.n(S4FLASH.deckDoMod(m.id))?`<a class="cbtn" href="#/cartas/${S4FLASH.deckDoMod(m.id)}">Cartas com imagem · ${S4FLASH.n(S4FLASH.deckDoMod(m.id))}</a>`:''}<a class="cbtn" href="#/${m.id}">Abrir o módulo</a></div></article>`}
function modulosHtml(){const lon=MAT.filter(x=>!MODS().some(m=>m.all.some(l=>l.a===x.id)));
  return `<div class="mods">${MODS().map(modHtml).join('')}</div>${lon.length?`<div class="topstats"><h2>Ao longo do semestre</h2></div><p class="note">Disciplinas que não seguem a divisão em módulos.</p><div class="tabs">${lon.map(tabHtml2).join('')}</div>`:''}`}
function pgTrilhas(){return {title:'Trilhas',html:`<section class="sec"><p class="crumb"><a href="#/">Início</a> › Trilhas</p><h1>Trilhas</h1><p class="note">As disciplinas do S4 separadas por módulo, e os treinos práticos.</p>${modulosHtml()}
  <h2>Treinos</h2><div class="games"><a class="game" href="#/questoes"><span class="ic" aria-hidden="true"></span><span><b>Múltipla escolha</b><span>Questões das aulas e dos Slide Tests, com explicação</span></span></a><a class="game" href="#/duvidas"><span class="ic" aria-hidden="true"></span><span><b>Tirar dúvida</b><span>Pergunte ao Claude, com base no material do S4</span></span></a><a class="game" href="#/osce"><span class="ic" aria-hidden="true"></span><span><b>Treinar OSCE</b><span>Estações, anamnese e casos sim/não</span></span></a><a class="game" href="#/simulado"><span class="ic" aria-hidden="true"></span><span><b>Simulado</b><span>Questões com tempo e nota</span></span></a><a class="game" href="#/treino"><span class="ic" aria-hidden="true"></span><span><b>Treino de slides</b><span>Slide teste do Prof. Geison</span></span></a><a class="game" href="#/slides"><span class="ic" aria-hidden="true"></span><span><b>Slide Tests</b><span>Provas antigas e simulados, com as imagens</span></span></a><a class="game" href="#/cartas"><span class="ic" aria-hidden="true"></span><span><b>Cartas com imagem</b><span>Frente e verso, na revisão espaçada</span></span></a><a class="game" href="#/acervo"><span class="ic" aria-hidden="true"></span><span><b>Acervo</b><span>Provas, resumos e mapas, aqui dentro</span></span></a><a class="game" href="#/sons"><span class="ic" aria-hidden="true"></span><span><b>Sons</b><span>Simulador de sons da semiologia</span></span></a><a class="game" href="#/jogo/roleta"><span class="ic" aria-hidden="true"></span><span><b>Roleta</b><span>Um jogo sorteado</span></span></a></div></section>`}}
function obraHero(){const o=obraHoje(),p=obraPin(),fix=p===o.id;
  const lab=fix?'Obra fixada no início':OBOFF?'Olhando outra obra':'Obra do dia';
  return `<section class="obra hero" style="${obraVars(o)}" aria-label="${lab}"><div class="ostage" data-ob="${o.id}">${obraImg(o)}<span class="selo" aria-hidden="true"><b>${esc(obraCurto(o.a))}</b><i>${esc(obraAno(o.y))}</i></span><div class="ocard" aria-hidden="true"><b>${esc(o.t)}</b><span>${esc(o.a)}</span></div><button class="orb prev" data-act="ob-prev" aria-label="Obra anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button class="orb next" data-act="ob-next" aria-label="Próxima obra"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><p class="otoque" aria-hidden="true">Toque na pintura</p></div><div class="obody"><p class="olab">${lab}</p><h2 class="otit">${obraPalavras(o.t)}</h2><p class="omet">${obraMeta(o)}</p>${o.med?`<p class="omed">${esc(o.med)}</p>`:''}
   <div class="links"><button class="cbtn" style="--c:var(--oa)" data-act="ob-next">Próxima obra</button><button class="btn" style="--acc:var(--oa)" data-act="ob-fix" aria-pressed="${fix}">${fix?'Soltar (voltar a girar)':'Fixar esta'}</button><a class="cbtn" style="--c:var(--oa)" href="#/obras">Ver as ${OBRAS.length} obras</a></div></div></section>`}
const TEMAS0={socrates:['filosofia','medicina'],criacao:['anatomia','mitologia'],bocklin:['medicina'],courbet:['medicina'],diogenes:['filosofia'],hercules:['mitologia'],pozzo:['medicina'],cabanel:['mitologia'],nero:['medicina'],icaro:['mitologia'],fausto:['filosofia','medicina']};
let OBF='';
const temaDe=o=>o.tema||TEMAS0[o.id]||[];
function pgObras(){const p=obraPin();
  return {title:'Obras',html:`<section class="sec"><p class="crumb"><a href="#/">Início</a> › Obras</p><h1>Acervo de arte</h1><p class="note">Cada sala tem a sua obra, como gancho de memória da matéria. No início, a obra muda todo dia; fixe a que você preferir. Todas são de domínio público, com imagem do Wikimedia Commons.</p>
   <div class="filt" role="group" aria-label="Filtrar por tema">${[['','Todas'],['filosofia','Filosofia'],['medicina','Medicina'],['anatomia','Anatomia'],['mitologia','Mitologia']].map(([k,t])=>`<button class="f" data-obf="${k}" aria-pressed="${OBF===k}">${t}</button>`).join('')}</div>
   <div class="ogal">${OBRAS.filter(o=>!OBF||temaDe(o).includes(OBF)).map(o=>{const sl=obraSalaDe(o.id),x=sl&&MATBY[sl];return `<article class="obra card-o" style="${obraVars(o)}">${obraImg(o)}<div class="obody">${x?`<p class="olab">Sala: <a href="#/materia/${x.id}">${esc(x.name)}</a></p>`:''}<h2 class="otit">${esc(o.t)}</h2><p class="omet">${obraMeta(o)}</p>${o.med?`<p class="omed">${esc(o.med)}</p>`:''}<p class="opin">${esc(o.pin)} · cor de destaque: ${esc(o.cor)}</p>
    <div class="links"><button class="cbtn" style="--c:var(--oa)" data-act="ob-pin" data-ob="${o.id}" aria-pressed="${p===o.id}">${p===o.id?'Fixada no início ✓':'Fixar no início'}</button></div></div></article>`}).join('')}</div></section>`}}
function streak(){const ds=new Set(Object.values(S).map(v=>v&&v.at).filter(Boolean));let n=0,d=today();if(!ds.has(d))d=addDays(d,-1);while(ds.has(d)){n++;d=addDays(d,-1)}return n}
const best=k=>get('best-'+k).v;
/* ---------- frase do dia e check-in ---------- */
const dayIdx=()=>Math.floor(parse(today())/864e5);
let FROFF=0;
function fraseHtml(){const F=D.FRASES,x=F[((dayIdx()+FROFF)%F.length+F.length)%F.length];
  const {d,n}=todayCount(),tot=d+n,per=MAT.map(m=>[m,dueList().filter(c=>c.a===m.id).length+newList().filter(c=>c.a===m.id).length]).filter(r=>r[1]).sort((a,b)=>b[1]-a[1]);
  const ne=exams().find(e=>e.date>=today()),nd=ne?diffDays(today(),ne.date):0,md=ckMode();
  const como=!loaded?'':tot?`o como de hoje: ${tot} cards${per.length?' ('+per.slice(0,2).map(([m,k])=>k+' de '+(m.name==='Anatomofisiopatologia'?'AFP':m.name)).join(', ')+')':''}`:'o como de hoje: marcar uma aula como estudada e abrir os flashcards dela';
  return `<figure class="frase"><blockquote>“${esc(x.t.replace(/^“|”$/g,''))}”</blockquote><figcaption>${esc(x.a)}, <cite>${esc(x.o)}</cite>, ${esc(x.r)} <button class="lnk" data-act="frase" aria-label="Outra frase">outra frase ↻</button></figcaption>
   <p class="ponte">${esc(x.i)} <b>${esc(como)}${md==='leve'?' (dia leve: só os vencidos)':''}${ne?` · faltam ${nd} ${nd===1?'dia':'dias'} para ${esc(ne.name)}`:''}.</b></p></figure>`}
const CKQ=[['s','Sono','1 = péssimo · 5 = ótimo'],['e','Energia','1 = sem energia · 5 = muita'],['a','Ansiedade','1 = calmo · 5 = muito ansioso']];
function ckTips(c){const t=[];if(!c.s)return t;
  if(c.s<=2)t.push(['Sono ruim','Sessão curta, só com os cards vencidos (15 a 20 min). Deixe aula nova para amanhã e tente dormir mais cedo hoje.']);
  if(c.e<=2)t.push(['Energia baixa','Pomodoro curto: 15 min de foco e 5 de pausa, no máximo 3 rodadas. Comece pelos cards mais fáceis.']);
  if(c.a>=4)t.push(['Ansiedade alta','Respiração lenta por 2 minutos antes de estudar, de quiz ou de OSCE: inspire em 4 segundos e solte em 6. Depois, um card por vez, sem olhar o total.']);
  if(!t.length)t.push(ckMode(c)==='bom'?['Dia bom','Bloco de 45 min com 10 de pausa. A revisão puxa até 30 cards novos: aproveite para abrir uma aula nova.']:['Dia normal','Revisão de hoje completa (até 20 novos) e um bloco de 30 min numa aula.']);
  return t}
function ckStreak(){let n=0,d=today();if(!CK[d])d=addDays(d,-1);while(CK[d]&&(CK[d].a>=4||CK[d].s<=2)){n++;d=addDays(d,-1)}return n}
function ckHtml(full){const c=ckToday(),md=ckMode(c),st=ckStreak();
  const msg={sem:'Marque os três para a revisão de hoje se ajustar.',leve:'Dia leve: a Revisão de hoje ficou só com os cards vencidos, sem novos.',bom:'Dia bom: a Revisão de hoje puxa até 30 cards novos.',normal:'Dia normal: até 20 cards novos na Revisão de hoje.'}[md];
  return `<div class="ck">${CKQ.map(([k,t,h])=>`<div class="ckrow" role="group" aria-label="${t}: ${h}"><span class="ckl">${t}<small>${h}</small></span><span class="ckb">${[1,2,3,4,5].map(v=>`<button data-cin="${k}" data-cv="${v}" aria-pressed="${c[k]===v}" aria-label="${t} ${v}">${v}</button>`).join('')}</span></div>`).join('')}</div>
  <p class="note ckmsg">${msg}</p>${md!=='sem'?`<ul class="tips">${ckTips(c).map(([a,b])=>`<li><b>${a}:</b> ${b}</li>`).join('')}</ul>`:''}
  ${st>=3?`<p class="warn">Faz ${st} dias seguidos que você marca ansiedade alta ou sono ruim. Vale conversar com alguém de verdade: uma pessoa de confiança, um professor ou o serviço de apoio ao estudante da UFC (a coordenação do curso informa onde procurar em Sobral). Se estiver muito difícil agora, o CVV atende de graça, 24 horas, pelo telefone 188.</p>`:''}
  ${full?`<label class="field" style="margin-top:14px">Como foi o dia (fica só neste aparelho)<textarea data-diario="1" placeholder="O que pesou, o que funcionou, o que quer mudar amanhã">${esc(c.txt||'')}</textarea></label>`:`<p class="note"><a href="#/checkin">Escrever como foi o dia e ver os últimos dias</a></p>`}`}
function pgCheckin(){const days=[];for(let i=13;i>=0;i--){const d=addDays(today(),-i);days.push([d,CK[d]])}
  return {title:'Check-in',html:`<div class="page"><section class="sec"><p class="crumb"><a href="#/">Início</a> › Check-in</p><h1 style="color:var(--pk)">Check-in de hoje</h1>
  <p class="lead">Dez segundos: sono, energia e ansiedade de 1 a 5. A Revisão de hoje se ajusta ao seu dia.</p>
  <p class="note">Não é atendimento psicológico e não adivinha o que você sente: é um registro seu, que fica só neste aparelho (não vai para a conta nem para o backup), e serve para dosar o estudo.</p>${ckHtml(true)}</section>
  <section class="sec"><h2 style="color:var(--pk)">Últimos 14 dias</h2><div class="ckhist" role="table" aria-label="Check-ins dos últimos 14 dias"><div role="row" class="hh"><span role="columnheader">Dia</span><span role="columnheader">Sono</span><span role="columnheader">Energia</span><span role="columnheader">Ansiedade</span></div>${days.map(([d,c])=>`<div role="row"><span role="cell">${fmt(d)}</span>${['s','e','a'].map(k=>`<span role="cell" class="v${c&&c[k]?c[k]:0}${k==='a'?' an':''}">${c&&c[k]?c[k]:'–'}</span>`).join('')}</div>`).join('')}</div>
  <p class="note">Sono e energia: quanto maior, melhor. Ansiedade: quanto maior, pior.</p></section></div>`,last:'Check-in'}}
/* ---------- páginas ---------- */
function mapHtml(){
  const all=LESSONS,done=all.filter(l=>lvl(l.id)>0).length;
  const rows=MAT.map(x=>[x,byMat(x.id)]).filter(r=>r[1].length);
  return `<div class="map">${rows.map(([x,ls])=>{const d=ls.filter(l=>lvl(l.id)>0).length;
    return `<div class="mrow"><strong><a href="#/materia/${x.id}">${esc(x.name==='Anatomofisiopatologia'?'AFP':x.name)}</a></strong><div class="cells" style="--n:${ls.length}">${ls.map(l=>{const v=lvl(l.id);return `<button class="cell${v===1?' d':v===2?' r':''}" style="--c:${C[l.a]}" data-cyc="${l.id}" title="${esc(l.t)}" aria-label="${esc(l.t)}: ${['a estudar','estudada','revisada'][v]}"></button>`}).join('')}</div><em>${d}/${ls.length}</em></div>`}).join('')}</div>
  <div class="legend"><span><i style="background:var(--fc)"></i>Farmacoclínica</span><span><i style="background:var(--afp)"></i>Anatomofisiopatologia</span><span><i style="background:var(--sm)"></i>Semiologia</span><span><i style="background:var(--dp)"></i>Psicopatologia</span><span>Contorno = a estudar · meio cheio = estudada · cheio com ✓ = revisada · cada linha é uma matéria (M1 e M2 juntos, na ordem das aulas)</span></div>
  <div class="sync" id="sync">${esc(syncMsg)}</div>`;
}
function runsHtml(){if(!loaded)return '';const out=[];
  for(const x of Object.values(S)){if(!x||!x.k)continue;
    if(x.k.startsWith('sim-')&&x.run&&!x.fin)out.push({ts:x.ts||0,t:'Simulado · '+x.label,d:`parou na questão ${Math.min((x.run.i||0)+1,x.n)} de ${x.n} · ${x.ok} ${x.ok===1?'acerto':'acertos'}`,go:`data-simgo="${esc(x.k.slice(4))}"`,dr:`data-simdrop="${esc(x.k.slice(4))}"`});
    else if(x.k.startsWith('run-rev-')&&x.qk&&x.i<x.qk.length)out.push({ts:x.ts||0,t:'Revisão'+(x.name?' · '+x.name:' de hoje'),d:`parou no card ${x.i+1} de ${x.qk.length} · ${x.ok||0} acertos e ${x.bad||0} erros`,go:`data-revgo="${esc(x.k)}"`,dr:`data-rundrop="${esc(x.k)}"`});
    else if(x.k.startsWith('run-g-')&&x.gk&&MATBY[x.mat]){const lig=x.tipo==='lig';out.push({ts:x.ts||0,t:(lig?'Ligações':'Verdadeiro ou falso')+' · '+MATBY[x.mat].name,d:lig?`rodada ${(x.ri||0)+1} de ${(x.rounds||[]).length}`:`frase ${(x.res||[]).length+1} de ${(x.items||[]).length}`,href:`#/jogo/${x.tipo}/${x.mat}`,dr:`data-rundrop="${esc(x.k)}"`})}}
  if(!out.length)return '';out.sort((a,b)=>b.ts-a.ts);
  return `<section class="sec runs"><h2>Continuar de onde parou</h2><p class="note">Baterias que você deixou no meio. O que já respondeu está salvo no seu desempenho.</p><ul class="runl">${out.slice(0,4).map(r=>`<li><span><b>${esc(r.t)}</b><small>${esc(r.d)}</small></span><span class="links">${r.href?`<a class="btn" href="${r.href}">Continuar</a>`:`<button class="btn" ${r.go}>Continuar</button>`}<button class="f" ${r.dr}>Encerrar</button></span></li>`).join('')}</ul></section>`}
function pgHome(){
  let last=null;try{last=JSON.parse(localStorage.getItem(LAST)||'null')}catch(e){}
  const {d:due,n:nnew}=todayCount(),tot=due+nnew,next=exams().filter(e=>e.date>=today()).slice(0,3);
  const toReview=LESSONS.filter(l=>lvl(l.id)===1).slice(0,6);
  const nextStudy=LESSONS.filter(l=>lvl(l.id)===0&&CONT[l.id]).slice(0,4);
  const done=LESSONS.filter(l=>lvl(l.id)>0).length,pct=Math.round(done/LESSONS.length*100),rev=LESSONS.filter(l=>lvl(l.id)===2).length;
  const ne=next[0],nd=ne?diffDays(today(),ne.date):0;
  const all=stats(ALL),fpct=all.n?Math.round(all.fix/all.n*100):0;
  const lead=!loaded?'Carregando…':(tot?`<b>${tot}</b> ${tot===1?'card':'cards'} para hoje: ${due} ${due===1?'vencido':'vencidos'} + ${nnew} ${nnew===1?'novo':'novos'} das aulas estudadas`:ckMode()==='leve'?'Dia leve e nada vencido: hoje pode ser só descanso. Os cards novos esperam até amanhã.':'Nada vencido hoje. Marque uma aula como estudada para os flashcards dela entrarem na revisão.')+(ne?` · <b>${esc(ne.name)}</b> ${nd===0?'é hoje':nd===1?'é amanhã':'em '+nd+' dias'}`:'');
  const go=tot?`<a class="btn" href="#/revisao">Começar revisão (${tot})</a>`:`<a class="btn" href="#/materia/sm">Estudar Semiologia</a>`;
  const cont=last&&last.h?`<a class="cbtn" style="--c:var(--sm)" href="${esc(last.h)}">Continuar: ${esc(last.t)}</a>`:'';
  const stk=streak(),ho=OBRABY[HERO_OBRA]||OBRAS[0];
  return {title:'Início',html:`<div class="home">
   <section class="khero" aria-label="Plataforma S4">${kbImg(ho)}<div class="veil"></div>${dust()}<div class="kin">${LAUREL}<h1>Plataforma S4</h1><p class="ksub">Medicina UFC Sobral · 4º semestre</p><p class="kq">Estudar é dialogar com séculos de saber</p>
    <div class="kact"><a class="btn gold" href="#/revisao">Revisar agora</a><span class="kcount"><b>${loaded?tot:'…'}</b> ${tot===1?'card para hoje':'cards para hoje'}</span>${cont}</div><p class="klead">${lead}</p></div><small class="kcred">${esc(ho.t)} · ${esc(ho.a)}, ${esc(ho.y)}</small></section>
   <div class="hgrid"><div class="hmain">${runsHtml()}
   <div class="topstats"><h2>Módulos</h2><div class="pills"><span class="pill" title="Dias seguidos estudando">${stk} ${stk===1?'dia seguido':'dias seguidos'}</span><span class="pill" title="Cards e questões fixados">${fpct}% fixado</span><span class="pill" title="Aulas estudadas">${done} de ${LESSONS.length} aulas</span>${(h=>h.n?`<span class="pill" title="Respostas de hoje, de qualquer bateria (terminada ou não)">hoje: ${h.n} ${h.n===1?'resposta':'respostas'} · ${Math.round(h.ok/h.n*100)}%</span>`:'')(hoje())}</div></div>
   ${modulosHtml()}
   <section class="today"><div class="ring" style="--p:${fpct};--c:var(--gold)" role="img" aria-label="${fpct}% dos cards e questões fixados">${LAUREL}<b>${fpct}%</b></div><div><h2>Revisão de hoje</h2><p class="note">Errou, volta amanhã e depois em 3 e 7 dias; acertou de primeira, volta em 1, 3, 7, 15 e 30 dias. Fixado = acertou 3 vezes seguidas.</p><div class="links">${go}</div></div></section>
   <div class="gos"><a class="go" href="#/osce"><span><b>Treinar OSCE</b><span>Estações com caso, cronômetro e checklist, roteiro de anamnese e casos sim/não</span></span></a>
   <a class="go" href="#/jogo/roleta"><span><b>Roleta</b><span>Um jogo sorteado (revisão, ligações ou verdadeiro ou falso) de uma matéria sorteada</span></span></a></div>
  <section class="sec ckin"><h2>Check-in de hoje</h2>${ckHtml(false)}</section>
  <section class="sec"><h2>Mapa do semestre</h2><p class="note">Toque num quadradinho para marcar a aula como estudada; toque de novo para revisada.</p>${mapHtml()}</section>
  </div><aside class="haside">${obraHero()}${fraseHtml()}</aside></div>
  <div class="cards">
   <div class="card" style="--c:var(--cy)"><h2>Continuar de onde parei</h2>${last&&last.h?`<p>${esc(last.t)}</p><div class="links"><a class="btn" href="${esc(last.h)}">Continuar</a></div>`:'<p class="note">Abra uma aula, treino ou simulado e ele aparece aqui.</p>'}</div>
   <div class="card" style="--c:var(--fc)"><h2>Meus erros</h2><p class="big">${loaded?ALL.filter(x=>get(x.key).v===0).length:'…'}</p><p class="note">cards e questões cuja última resposta foi "Errei": voltam na revisão do dia seguinte, depois em 3 e 7 dias.</p><div class="links"><a class="cbtn" style="--c:var(--fc)" href="#/erros">Ver erros</a></div></div>
   <div class="card" style="--c:var(--dp)"><h2>Próximas provas</h2>${next.length?`<ul class="mini">${next.map(e=>{const d=diffDays(today(),e.date);return `<li><b>${esc(e.name)}</b><small>${fmt(e.date)} · ${d===0?'é hoje!':d===1?'amanhã':'em '+d+' dias'}</small></li>`}).join('')}</ul>`:'<p class="note">Nenhuma prova cadastrada.</p>'}<div class="links"><a class="cbtn" style="--c:var(--dp)" href="#/calendario">Calendário</a></div></div>
  </div>
  <div class="cards">
   <div class="card" style="--c:var(--pu)"><h2>Para revisar</h2>${toReview.length?`<ul class="mini">${toReview.map(l=>`<li style="--c:${C[l.a]}"><a href="${lessonHref(l)}">${esc(l.t)}</a><small>${esc(l.mod.rn)} · estudada, falta revisar</small></li>`).join('')}</ul>`:'<p class="note">Aulas que você marcar como estudadas (mas não revisadas) aparecem aqui.</p>'}</div>
   <div class="card" style="--c:var(--sm)"><h2>Próximas para estudar</h2>${nextStudy.length?`<ul class="mini">${nextStudy.map(l=>`<li style="--c:${C[l.a]}"><a href="${lessonHref(l)}">${esc(l.t)}</a><small>${esc(l.mod.rn)} · ${cardsOf(l.id).length} flashcards e questões</small></li>`).join('')}</ul>`:'<p class="note">'+(loaded?'Você já estudou todas as aulas com resumo!':'Carregando…')+'</p>'}</div>
   <div class="card" style="--c:var(--or)"><h2>Atalhos</h2><div class="links"><a class="btn" href="#/simulado">Simulado</a><a class="cbtn" style="--c:var(--pk)" href="#/treino">Treino</a><a class="cbtn" style="--c:var(--pu)" href="#/sons">Sons</a><a class="cbtn" style="--c:var(--or)" href="#/dicas">Dicas do S4</a><a class="cbtn" style="--c:var(--cy)" href="#/mais">Backup</a></div></div>
  </div></div>`};
}
const row=(l,showMod)=>`<li style="--c:${C[l.a]}"><span class="n">${l.a==='sm'?'S'+l.n:l.n}</span>${statusBtns(l)}
    <span class="t"><a href="${lessonHref(l)}"><b>${esc(l.t)}</b></a><small><span class="chip">${showMod?esc(l.mod.rn):A[l.a]}</span>${esc(l.p)}${CONT[l.id]?` · <span style="color:var(--sm)">resumo, ${cardsOf(l.id).length} flashcards e questões</span>`:''}</small><span class="mat">${esc(l.m||'')}${l.dr?' · No Drive: '+esc(l.dr):''}</span></span>
    <input type="date" data-date="${l.id}" value="${esc(get(l.id).dt||'')}" aria-label="Data da aula ${esc(l.t)}"></li>`;
function pgMateria(x){
  const ls=byMat(x.id),done=ls.filter(l=>lvl(l.id)>0).length,com=ls.filter(l=>CONT[l.id]).length;
  const F=D.FORMATOS[x.id]||{treinos:[],outros:[]},fcN=FC.filter(c=>c.a===x.id).length,qN=QS.filter(q=>q.a===x.id&&q.mod!=='treino').length;
  let h=`<div class="cols"><section class="sec" style="--c:${x.c};--acc:${x.c}"><p class="crumb"><a href="#/">Início</a> › Salas › ${esc(x.name)}</p>${(o=>`<section class="khero ksala" style="--acc:${x.c}">${o?kbImg(OBRABY[(typeof SALA_FUNDO!=='undefined'&&SALA_FUNDO[x.id])]||o):''}<div class="veil"></div>${dust()}<div class="kin">${o?`<span class="medal" aria-hidden="true"><img src="${o.img}" alt="" style="object-position:${o.pos}"></span>`:''}<h1>${esc(x.name)}</h1><p class="ksub">${esc(ROOMSUB[x.id]||'')}</p></div>${o?(f=>`<small class="kcred">${esc(f.t)} · ${esc(f.a)}, ${esc(f.y)}</small>`)(OBRABY[(typeof SALA_FUNDO!=='undefined'&&SALA_FUNDO[x.id])]||o):''}</section>${o&&o.med?`<p class="omed-box"><b>${esc(o.t)}</b> ${esc(o.med)} <a href="#/obras">Acervo de arte</a></p>`:''}`)(OBRABY[SALA_OBRA[x.id]])}<p class="note">${esc(x.sub)}</p><div class="games"><a class="game fmt" style="--acc:${x.c}" href="#/modo-aula/nova/${x.id}"><span class="ic" aria-hidden="true">🎙️</span><span><b>Modo aula</b><span>Grave a aula de ${esc(x.name)}: vira texto, resumo em ganchos e questões</span></span><span class="best">${window.S4AULA&&S4AULA.count(x.id)?S4AULA.count(x.id)+' gravadas':'novo'}</span></a></div>`;
  if(ls.length){
    const t=stats(matItems(x.id)),nw=Math.min(newList().filter(c=>c.a===x.id).length,newMax()),pc=t.n?Math.round(t.fix/t.n*100):0;
    h+=`<div class="bar" role="img" aria-label="${pc}% fixado"><i style="width:${pc}%"></i></div><p class="note">${pc}% fixado (${t.fix} de ${t.n} cards e questões) · ${done} de ${ls.length} aulas estudadas · ${com} com resumo</p>
    <h2>Jogos</h2><div class="games">
     <a class="game" style="--acc:${x.c}" href="#/revisao/${x.id}"><span class="ic" aria-hidden="true">🔁</span><span><b>Revisão espaçada</b><span>Um card por vez; errou volta amanhã, acertou espaça</span></span><span class="best">${t.due+nw} hoje</span></a>
     ${fcN>=8?`<a class="game" style="--acc:${x.c}" href="#/jogo/lig/${x.id}"><span class="ic" aria-hidden="true">🔗</span><span><b>Ligações</b><span>Ligue o termo à explicação: 3 rodadas de 4</span></span><span class="best">${best('lig-'+x.id)!=null?'recorde '+best('lig-'+x.id)+'/12':'novo'}</span></a>
     <a class="game" style="--acc:${x.c}" href="#/jogo/vf/${x.id}"><span class="ic" aria-hidden="true">✅</span><span><b>Verdadeiro ou falso</b><span>10 frases dos resumos; algumas com a explicação trocada</span></span><span class="best">${best('vf-'+x.id)!=null?'recorde '+best('vf-'+x.id)+'/10':'novo'}</span></a>`:''}
     ${qN?`<button class="game" style="--acc:${x.c}" data-fmt="${x.id}:-1"><span class="ic" aria-hidden="true">⏱️</span><span><b>Simulado da matéria</b><span>10 questões sorteadas, 10 minutos</span></span><span class="best">${qN} questões</span></button>`:''}
    </div>
    ${F.treinos.length||F.outros.length?`<h2>Treinar no formato da prova</h2><p class="note">Como o S4 avalia ${esc(x.name)}, pelo relato do Cícero. Use para treinar no ritmo e no formato de cada avaliação.</p><div class="games">${F.treinos.map((f,i)=>`<button class="game fmt" style="--acc:${x.c}" data-fmt="${x.id}:${i}"><span class="ic" aria-hidden="true">${f.perq?'⏲️':f.pen?'⚡':'📝'}</span><span><b>${esc(f.t)}</b><span>${esc(f.d)}</span></span><span class="best">${f.perq?f.perq+' s/questão':f.min?f.min+' min':'sem tempo'}</span></button>`).join('')}</div>${F.outros.length?`<ul class="outros">${F.outros.map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`:''}`:''}
    ${x.id==='sm'?`<h2>Prática do OSCE</h2><div class="games"><a class="game fmt" style="--acc:${x.c}" href="#/osce"><span class="ic" aria-hidden="true">🩺</span><span><b>OSCE por estação</b><span>${P.OSCE.length} estações: caso, cronômetro e checklist das manobras</span></span><span class="best">${oscePct()}</span></a><a class="game fmt" style="--acc:${x.c}" href="#/osce/anamnese"><span class="ic" aria-hidden="true">📋</span><span><b>Anamnese</b><span>Paciente sorteado, 10 minutos e roteiro para conferir o que pulou</span></span><span class="best">${get('osce-anamnese').v!=null?'última '+get('osce-anamnese').v+'%':'novo'}</span></a></div>`:''}
    <h2>Aulas</h2>`;
    for(const m of MOD){const g=ls.filter(l=>l.mod===m);if(g.length)h+=`<div class="grp"><a class="gm" href="#/${m.id}">${esc(m.full)}</a><span>${g.length} aulas</span></div><ul class="les">${g.map(l=>row(l,true)).join('')}</ul>`}
  }else h+=`${x.id==='abs'?`<h2>Jogos</h2><div class="games"><a class="game fmt" style="--acc:${x.c}" href="#/casos"><span class="ic" aria-hidden="true">🕵️</span><span><b>Casos sim/não</b><span>No formato do Prof. Timbó: pergunte sim ou não até o diagnóstico, gastando o mínimo de perguntas</span></span><span class="best">${P.CASOS.filter(c=>get('caso-'+c.id).ok).length}/${P.CASOS.length}</span></a></div>`:''}<p class="empty">Ainda sem aulas. ${esc(x.falta)} Mande o plano ou o material de ${esc(x.name)} que eu adiciono.</p>${F.outros.length?`<h2>Como é avaliado</h2><ul class="outros">${F.outros.map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`:''}`;
  h+=`</section><aside><div class="panel"><h2>Fontes (material da veterana Eduarda)</h2>${x.fontes.length?`<ul class="pv">${x.fontes.map(([t,d])=>`<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ul>`:'<p class="note">Nenhuma fonte nas pastas.</p>'}
   <p class="note" style="margin-top:10px"><a href="#/acervo">Acervo: o material das pastas da veterana aqui dentro</a> (resumos, mapas mentais, provas e cartas com imagem).<br>Ainda vão chegar 6 cadernos do NotebookLM e o grupo do Telegram.</p></div>
   ${x.falta?`<div class="panel"><h2>Sem fonte</h2><p class="note">${esc(x.falta)}</p></div>`:''}
   ${(()=>{const d=D.DICAS.mat.find(d=>d.id===x.id);return d?`<div class="panel">${dicaBloco(d,false)}</div>`:D.DICAS.faltam.includes(x.id)?`<div class="panel"><h2>Dicas do S4</h2><p class="note">As dicas de ${esc(x.name)} ainda vão chegar. <a href="#/dicas">Ver as outras</a></p></div>`:''})()}
   <div class="panel"><h2>Próximas provas</h2>${examList()}</div></aside></div>`;
  return {title:x.name,html:h};
}
function pgModule(m){
  const areas=[...new Set(m.all.map(l=>l.a))],f=MODF[m.id]||'all';
  const ok=l=>f==='all'||l.a===f;
  const ls=m.ls.filter(ok),se=m.se.filter(ok);
  const done=m.all.filter(l=>lvl(l.id)>0).length;
  let h=`<div class="cols"><section class="sec"><p class="crumb"><a href="#/">Início</a> › Módulos › ${esc(m.name)}</p><h1>${esc(m.full)}</h1><p class="note">${esc(m.sub)}</p>
   ${m.links.length?`<p class="note">${m.links.map(([t,u])=>ext(u,esc(t))).join(' · ')}</p>`:''}
   ${m.all.length?`<div class="bar" role="img" aria-label="${done} de ${m.all.length} aulas estudadas"><i style="width:${Math.round(done/m.all.length*100)}%"></i></div><p class="note">${done} de ${m.all.length} aulas estudadas</p>`:''}
   ${areas.length>1?`<div class="filters" role="group" aria-label="Filtrar por área"><button class="f" data-fil="all" aria-pressed="${f==='all'}">Todas</button>${areas.map(a=>`<button class="f" data-fil="${a}" aria-pressed="${f===a}">${A[a]}</button>`).join('')}</div>`:''}
   ${areas.length?`<p class="note">Ver por matéria: ${areas.map(a=>`<a href="#/materia/${a}">${esc(MATBY[a].name)}</a>`).join(' · ')}</p>`:''}`;
  if(!m.all.length)h+=`<p class="empty">${esc(m.sub)}</p>`;
  if(ls.length)h+=`<div class="grp">${m.id==='dp'?'Psicopatologia':'Farmacoclínica e AFP'}<span>${ls.length} aulas</span></div><ul class="les">${ls.map(l=>row(l)).join('')}</ul>`;
  if(se.length)h+=`<div class="grp">Semiologia (Prof. Geison)<span>${se.length} aulas</span></div><ul class="les">${se.map(l=>row(l)).join('')}</ul>`;
  h+=`</section><aside>${m.pv.length?`<div class="panel"><h2>Provas antigas e treinos</h2><ul class="pv">${m.pv.map(([t,d,u])=>`<li>${u[0]==='#'?`<a href="${esc(u)}">${esc(t)}</a>`:ext(u,esc(t))}<span>${esc(d)}</span></li>`).join('')}</ul>${m.pv.some(x=>x[2][0]!=='#')?'<p class="note" style="margin-top:10px">Os itens com ↗ abrem fora da plataforma.</p>':'<p class="note" style="margin-top:10px">Tudo abre aqui dentro. O que ainda não foi trazido está listado em cada item.</p>'}</div>`:''}
   <div class="panel"><h2>Próximas provas</h2>${examList()}</div></aside></div>`;
  return {title:m.full,html:h};
}
function pgLesson(l){
  const c=CONT[l.id],s=get(l.id),m=l.mod,x=matOf(l),arr=byMat(l.a),i=arr.indexOf(l),prev=arr[i-1],next=arr[i+1];
  let h=`<div class="cols"><section class="sec" style="--c:${C[l.a]}"><p class="crumb"><a href="#/">Início</a> › <a href="#/materia/${x.id}">${esc(x.name)}</a> › <a href="#/${m.id}">${esc(m.name)}</a> › Aula ${l.n}</p>
   <h1 style="color:${C[l.a]}">${esc(l.t)}</h1><p class="note"><span class="chip">${A[l.a]}</span>${esc(l.p)} · ${esc(l.m||'')}</p>
   <div class="lesson-head">${statusBtns(l,true)}<label class="field">Data da aula<input type="date" data-date="${l.id}" value="${esc(s.dt||'')}"></label></div>`;
  const fcs=cardsOf(l.id),nq=c&&c.questoes?c.questoes.length:0,dk=D.DICAS.mat.find(d=>d.id===l.a),tr=`#/revisao/aula/${l.id}`;
  h+=`<nav class="aula-nav" aria-label="Nesta aula">${c?`<button class="f" data-jump="j-res">Resumo</button>`:''}${fcs.length?`<button class="f" data-jump="j-fc">Flashcards (${fcs.length})</button>`:''}${nq?`<button class="f" data-jump="j-q">Questões (${nq})</button>`:''}${dk?`<button class="f" data-jump="j-dica">Dica do professor</button>`:''}${fcs.length+nq?`<a class="btn" href="${tr}">Treinar esta aula</a>`:''}</nav>`;
  if(dk)h+=`<details class="dica-aula" id="j-dica"><summary>Dica do professor <small>(experiência do Cícero, veterano)</small></summary>${dicaBloco(dk,false,l)}</details>`;
  h+=`<label class="field" style="margin:12px 0">Minhas anotações<textarea data-note="${l.id}" placeholder="Ex.: cai na AP1; revisar slide 12">${esc(s.nt||'')}</textarea></label>`;
  if(c){
    h+='<div class="cont" id="j-res">'+(c.secoes||[]).map(sec=>`<h2>${esc(sec.h)}</h2><ul>${(sec.itens||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('');
    if(fcs.length)h+=`<h2 id="j-fc">Flashcards (${fcs.length})</h2><p class="note">Frente e verso tirados do resumo acima. Treine um por vez: o que você errar volta amanhã e depois em 3 e 7 dias; o que acertar de primeira volta em 1, 3, 7, 15 e 30 dias.</p><p class="links"><a class="btn" href="${tr}">Treinar ${fcs.length} flashcards${nq?' + '+nq+' questões':''}</a>${window.S4MC&&S4MC.n('aula-'+l.id)?`<a class="cbtn" href="#/questoes/aula/${l.id}">Múltipla escolha · ${S4MC.n('aula-'+l.id)}</a>`:''}</p>
     <details class="fcl"><summary>Ver todos os flashcards</summary><dl>${fcs.map(x=>{const st=get(x.key);return `<div${(st.st||0)>=FIX?' class="fix"':st.v===0?' class="bad"':''}><dt>${esc(x.q)}</dt><dd>${esc(x.r)}</dd></div>`}).join('')}</dl></details>`;
    if(nq){const xs=c.questoes.map((x,j)=>Object.assign({key:'tq-c-'+l.id+'-'+(j+1),n:j+1},x)),qf=QF[location.hash]||'todas',vis=xs.filter(x=>qfOk(x,qf));
      h+=`<h2 id="j-q">Para testar</h2>`+qfBar(xs,qf)+(vis.map(x=>quizCard(x.key,x.n,x)).join('')||'<p class="empty">Nenhuma questão nesse filtro.</p>')}
    if(c.fonte)h+=`<p class="src">Fonte: ${esc(c.fonte)}</p>`;
    h+='</div>';
    if(/NÃO é do professor|não é do professor|base geral/i.test(c.fonte||''))h+=`<p class="warn">Atenção: parte deste resumo é conteúdo geral, não do material do professor. Confira na aula.</p>`;
  }else h+=`<p class="warn">${loaded?'Esta aula ainda não tem resumo na plataforma. Use o material do Notion enquanto isso.':'Carregando conteúdo…'}</p>`;
  h+=`<nav class="pn" aria-label="Aulas vizinhas">${prev?`<a class="cbtn" href="${lessonHref(prev)}">← ${esc(prev.t)}</a>`:'<span></span>'}${next?`<a class="cbtn" href="${lessonHref(next)}">${esc(next.t)} →</a>`:''}</nav></section>
  <aside>${fcs.length+nq?(()=>{const t=stats(fcs.concat(QS.filter(q=>q.id===l.id)));return `<div class="panel"><h3>Nesta aula</h3><p class="note">${c?'Resumo · ':''}${fcs.length} flashcards · ${nq} questões${dk?' · dica do professor':''}</p><div class="bar" role="img" aria-label="${t.fix} de ${t.n} fixados"><i style="width:${Math.round(t.fix/t.n*100)}%"></i></div><p class="note">${t.fix} de ${t.n} fixados · ${t.due} para hoje · ${t.n-t.seen} nunca vistos</p><a class="btn" href="${tr}">Treinar esta aula</a></div>`})():''}<div class="panel"><h3>Material</h3><p>${esc(l.m||'—')}</p>${l.dr?`<p class="note">No Drive da veterana: ${esc(l.dr)}</p>`:''}<div class="links">${m.links.slice(0,1).map(([t,u])=>`<a class="cbtn" style="--c:var(--cy)" href="${esc(u)}"${String(u)[0]==='#'?'':' target="_blank" rel="noopener"'}>${esc(t)}</a>`).join('')}</div></div>
  ${c&&c.questoes&&c.questoes.length?`<div class="panel"><h3>Treinar</h3><p class="note">${c.questoes.length} questões desta aula.</p><a class="btn" href="#/simulado" data-simfrom="${l.id}">Simulado só desta aula</a></div>`:''}</aside></div>`;
  return {title:l.t,html:h,last:lessonName(l)};
}
function pgTreinos(){
  return {title:'Treino',html:`<section class="sec"><p class="crumb"><a href="#/">Início</a> › Treino</p><h1>Treino</h1><p class="note">Responda de cabeça, abra a resposta e marque se acertou. O que você errar entra na revisão espaçada.</p>
  ${!loaded?'<p class="empty">Carregando…</p>':TREINOS.length?`<ul class="res">${TREINOS.map(t=>{const ok=t.questoes.filter((x,i)=>get('tq-'+t.id+'-'+(i+1)).v===1).length;const fe=t.questoes.filter((x,i)=>tent(get('tq-'+t.id+'-'+(i+1)))).length;return `<li><a href="#/treino/${esc(t.id)}">${esc(t.titulo)}</a><p>${t.questoes.length} questões · ${fe} feitas · ${ok} acertos</p></li>`}).join('')}</ul>`:'<p class="empty">Nenhum treino ainda.</p>'}
  ${window.S4SLIDES?`<div class="grp">Slide Tests</div><ul class="res">${S4SLIDES.GR.filter(x=>!x[3]).map(([g,t,s])=>{const r=S4SLIDES.resumo(g);return `<li><a href="#/slides/${g}">${t}</a><p>${s} · ${r.n} arquivos · ${r.p} telas</p></li>`}).join('')}</ul>`:''}
  <div class="grp">Questões das aulas</div><p class="note">${QS.filter(x=>x.mod!=='treino').length} questões nos resumos das aulas. Use o <a href="#/simulado">simulado</a> para sortear.</p></section>`};
}
function pgTreino(id){
  const t=TREINOS.find(x=>x.id===id);if(!t)return loaded?pg404():{title:'Treino',html:'<p class="empty">Carregando…</p>'};
  const done=t.questoes.filter((x,i)=>get('tq-'+t.id+'-'+(i+1)).v!==undefined).length,ok=t.questoes.filter((x,i)=>get('tq-'+t.id+'-'+(i+1)).v===1).length;
  const xs=t.questoes.map((x,i)=>Object.assign({key:'tq-'+t.id+'-'+(i+1),n:i+1},x)),qf=QF[location.hash]||'todas',vis=xs.filter(x=>qfOk(x,qf));
  return {title:t.titulo,last:t.titulo,html:`<section class="sec"><p class="crumb"><a href="#/">Início</a> › <a href="#/treino">Treino</a></p><h1>${esc(t.titulo)}</h1>
  <p class="note">${esc(t.aviso||'')} ${esc(t.fonte||'')}</p><p class="score">${ok}/${t.questoes.length} acertos${done?` · ${done} respondidas`:''}</p>
  ${qfBar(xs,qf)}${vis.map(x=>quizCard(x.key,x.n,x)).join('')||'<p class="empty">Nenhuma questão nesse filtro.</p>'}
  <div class="row" style="display:flex;margin:8px 0 24px"><button class="btn ghost" data-reset="${esc(t.id)}">${RESETARM===t.id?'Clique de novo para confirmar':'Zerar placar deste treino'}</button></div></section>`};
}
/* sessão de revisão: um card por vez; errou → volta para o fim da fila */
let REV=null;
function revScope(f,id){
  if(f==='aula'&&BYID[id]){const l=BYID[id],xs=ALL.filter(x=>x.id===id);const due=xs.filter(isDue),nv=xs.filter(x=>!get(x.key).at),rest=xs.filter(x=>!isDue(x)&&get(x.key).at);
    return {key:'aula/'+id,name:l.t,c:C[l.a],crumb:`<a href="#/materia/${l.a}">${esc(matOf(l).name)}</a> › <a href="${lessonHref(l)}">${esc(l.t)}</a>`,due:due.length,nw:nv.length,queue:()=>shuffle(due).concat(shuffle(nv),shuffle(rest)),back:lessonHref(l)}}
  if(f==='baralho'&&window.S4ACERVO){const b=S4ACERVO.bar(id);if(b){const xs=ALL.filter(x=>x.bar===id),due=xs.filter(isDue),nv=xs.filter(x=>!get(x.key).at),rest=xs.filter(x=>!isDue(x)&&get(x.key).at);
    return {key:'baralho/'+id,name:b.t,c:C[b.a]||'var(--or)',crumb:`<a href="#/cartas">Cartas</a> › <a href="#/cartas/${esc(id)}">${esc(b.t)}</a>`,due:due.length,nw:nv.length,queue:()=>shuffle(due).concat(shuffle(nv),shuffle(rest)),back:'#/cartas/'+id,aula:true}}}
  const md=!MATBY[f]&&MOD.find(o=>o.id===f&&/\d/.test(o.id));
  if(md){const in_=x=>x.mod===md.id,due=dueList().filter(in_),nw=newList().filter(in_).slice(0,newMax());
    return {key:'mod/'+md.id,name:md.rn,c:'var(--goldt)',crumb:esc(md.rn),due:due.length,nw:nw.length,queue:()=>shuffle(due).concat(nw),back:'#/'}}
  const m=MATBY[f],in_=x=>!m||x.a===m.id,due=dueList().filter(in_),nw=newList().filter(in_).slice(0,newMax());
  return {key:m?m.id:'',name:m?m.name:'',c:m?m.c:'var(--or)',crumb:m?esc(m.name):'',due:due.length,nw:nw.length,queue:()=>shuffle(due).concat(nw),back:m?'#/materia/'+m.id:'#/'};
}
function pgRevisao(f,id){
  if(!loaded)return {title:'Revisão',html:'<section class="sec"><h1>Revisão de hoje</h1><p class="empty">Carregando…</p></section>'};
  const sc=revScope(f,id),aula=f==='aula'||!!sc.aula;
  let h=`<section class="sec"><p class="crumb"><a href="#/">Início</a> › <a href="#/revisao">Revisão</a>${sc.crumb?' › '+sc.crumb:''}</p><h1 style="color:${sc.c}">${aula?'Treinar: '+esc(sc.name):'Revisão de hoje'+(sc.name?' · '+esc(sc.name):'')}</h1>`;
  if(REV&&REV.key===sc.key&&!REV.end){const x=REV.q[REV.i],st=get(x.key);
    h+=`<div class="sim-top"><span class="note" style="margin:0">${REV.i+1} de ${REV.q.length} · ${REV.ok} acertos · ${REV.bad} erros</span></div><div class="bar"><i style="width:${REV.i/REV.q.length*100}%"></i></div>
    <div class="qz rv" style="--c:${C[x.a]||'var(--or)'}">${qbadge(x.key)}<p class="qi"><span class="chip">${esc(x.tipo)}</span>${x.ctx?esc(x.ctx)+' · ':''}<a href="${x.href}">${esc(x.src)}</a></p>${qTxt(x)}${qImg(x)}
    ${REV.show?`${qAns(x)}<div class="row"><button class="btn" data-rev="1">Acertei <span class="kbd">1</span></button><button class="btn ghost" data-rev="0">Errei <span class="kbd">2</span></button></div>`:`<div class="row"><button class="btn" data-rev="show">Mostrar ${x.tipo==='Flashcard'||x.tipo==='Carta com imagem'?'verso':'resposta'} <span class="kbd">espaço</span></button></div>`}</div>
    <div class="row" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="f" data-rev="end">Encerrar agora</button><span class="note salvo">Cada resposta já fica salva. Se sair, continua daqui.</span></div></section>`;
    return {title:'Revisão',html:h,last:aula?'Treino: '+sc.name:'Revisão de hoje'};
  }
  const rr=(!REV||REV.key!==sc.key)?get(revRunKey(sc.key)):{};
  if(rr.qk&&rr.i<rr.qk.length)h+=`<div class="runbox"><p><b>Sessão em andamento</b>: parou no card ${rr.i+1} de ${rr.qk.length} (${rr.ok||0} acertos e ${rr.bad||0} erros, já salvos).</p><div class="links"><button class="btn" data-revgo="${esc(revRunKey(sc.key))}">Continuar</button><button class="f" data-rundrop="${esc(revRunKey(sc.key))}">Encerrar</button></div></div>`;
  if(REV&&REV.key===sc.key&&REV.end)h+=`<div class="done"><p class="big">${REV.ok}/${REV.ok+REV.bad}</p><p>Sessão encerrada: ${REV.ok} ${REV.ok===1?'acerto':'acertos'} e ${REV.bad} ${REV.bad===1?'erro':'erros'}, tudo salvo. O que você errou volta amanhã; o que acertou foi espaçado.</p></div>`;
  const n=aula?sc.due+sc.nw+0:sc.due+sc.nw;
  h+=`<p class="lead">${aula?`${sc.aula?due_n(sc):ALL.filter(x=>x.id===id).length} ${sc.aula?'cartas neste baralho':'itens nesta aula'}: ${sc.due} para hoje e ${sc.nw} nunca vistos.`:n?`<b>${n}</b> para agora: ${sc.due} ${sc.due===1?'vencido':'vencidos'} + ${sc.nw} ${sc.nw===1?'novo':'novos'}.`:'Nada vencido agora.'}</p>
  <p class="note">Um card por vez, e cada resposta é salva na hora. Errou, repete ainda nesta sessão e volta amanhã, depois em 3 e 7 dias; acertou de primeira, volta em 1, 3, 7, 15, 30 e 60 dias. Os novos são os flashcards das aulas que você marcou como estudadas (até ${newMax()} por vez).</p>
  <div class="links">${aula||n?`<button class="btn" data-rev="start" data-f="${esc(f||'')}" data-id="${esc(id||'')}">${REV&&REV.key===sc.key?'Nova sessão':'Começar'}${aula?'':' ('+n+')'}</button>`:''}<a class="cbtn" style="--c:var(--cy)" href="${sc.back}">${sc.aula?'Voltar ao baralho':aula?'Voltar à aula':'Estudar aulas'}</a></div>`;
  if(!aula){h+=`<h2 style="margin-top:28px">Por matéria</h2><div class="mods revm">${MAT.map(x=>[x,matItems(x.id)]).filter(r=>r[1].length).map(([x,xs])=>{const t=stats(xs),nw=Math.min(newList().filter(c=>c.a===x.id).length,newMax());return `<a class="mod" href="#/revisao/${x.id}" style="--c:${x.c}" ${sc.key===x.id?'aria-current="page"':''}><span>${esc(x.name==='Anatomofisiopatologia'?'AFP':x.name)}</span><i><u style="width:${Math.round(t.fix/t.n*100)}%"></u></i><em>${t.due+nw} hoje</em></a><p class="note mnote">${t.fix} de ${t.n} fixados · ${t.seen} já vistos</p>`}).join('')}</div>${sc.key?'<p><a href="#/revisao">Todas as matérias</a></p>':''}`}
  return {title:'Revisão',html:h+'</section>'};
}
const due_n=sc=>ALL.filter(x=>x.bar===sc.key.slice(8)).length;
function revStart(f,id){const sc=revScope(f,id);const q=sc.queue();if(!q.length){toast('Nada para revisar aqui agora.');return}REV={key:sc.key,f:f||'',id:id||'',name:sc.name,q,i:0,show:false,ok:0,bad:0,rep:{}};revSave();rerender();window.scrollTo(0,0)}
function revAnswer(ok){const x=REV.q[REV.i];grade(x.key,ok);if(ok)REV.ok++;else{REV.bad++;REV.rep[x.key]=(REV.rep[x.key]||0)+1;if(REV.rep[x.key]<=2)REV.q.push(x)}REV.show=false;REV.i++;if(REV.i>=REV.q.length)REV.end=true;revSave();rerender()}
/* sessão de revisão guardada na conta a cada resposta: dá para sair e continuar depois, até em outro aparelho */
const revRunKey=key=>'run-rev-'+(String(key||'tudo').replace(/[^\w-]/g,'-'));
function revSave(){if(!REV)return;const rk=revRunKey(REV.key);if(REV.end){if(get(rk).k)drop(rk);return}
  put(rk,{key:REV.key,f:REV.f||'',id:REV.id||'',name:REV.name||'',qk:REV.q.map(x=>x.key),i:REV.i,ok:REV.ok,bad:REV.bad,rep:REV.rep,date:today()})}
function revResume(rk){const r=get(rk);if(!r.qk||!loaded)return false;const q=r.qk.map(itemBy).filter(Boolean);
  if(!q.length||r.i>=q.length){drop(rk);toast('Essa sessão já tinha terminado.');return false}
  REV={key:r.key,f:r.f,id:r.id,name:r.name,q,i:r.i,show:false,ok:r.ok||0,bad:r.bad||0,rep:Object.assign({},r.rep||{})};
  const h=r.f==='aula'?'#/revisao/aula/'+r.id:r.f?'#/revisao/'+r.f:'#/revisao';if(location.hash===h)rerender();else location.hash=h;return true}
function pgErros(){
  const w=ALL.filter(x=>get(x.key).ne>0||get(x.key).v===0),still=w.filter(x=>get(x.key).v===0),fixed=w.filter(x=>get(x.key).v!==0);
  const item=x=>quizCard(x.key,0,x,`<p class="qi"><span class="chip">${esc(x.tipo||'Questão')}</span><a href="${x.href}">${esc(x.src)}</a> · errou ${get(x.key).ne||1}×${dueOf(x.key)?' · revisão em '+fmt(dueOf(x.key)):''}</p>`);
  return {title:'Meus erros',html:`<section class="sec"><p class="crumb"><a href="#/">Início</a> › Meus erros</p><h1>Meus erros</h1>
  <p class="note">Tudo o que você marcou como "Errei": flashcards e questões de qualquer aula, treino, revisão ou simulado.</p>
  ${!loaded?'<p class="empty">Carregando…</p>':!w.length?'<div class="empty-state"><p>Nenhum erro marcado ainda.</p></div>':
   `<div class="grp">Última resposta: errei<span>${still.length}</span></div>${still.map(item).join('')||'<p class="empty">Nenhum.</p>'}<div class="grp">Já acertou depois<span>${fixed.length}</span></div>${fixed.map(item).join('')||'<p class="empty">Nenhuma ainda.</p>'}`}</section>`};
}
/* ---------- jogos (no estilo da Arena) ---------- */
let GAME=null;
const clip=(t,n)=>t.length>n?t.slice(0,n-1).replace(/\s+\S*$/,'')+'…':t;
function gamePool(mat){const all=FC.filter(c=>c.a===mat&&!c.noGame),st=all.filter(c=>lvl(c.id)>0);return st.length>=12?st:all}
function gameNew(tipo,mat){const pool=shuffle(gamePool(mat));
  if(tipo==='lig'){const rs=[];for(let r=0;r<3;r++)rs.push(pool.slice(r*4,r*4+4));return {k:tipo+'/'+mat,tipo,mat,rounds:rs.filter(r=>r.length===4),ri:0,sel:null,done:new Set(),miss:new Set(),shake:null,right:{},end:false}}
  const items=pool.slice(0,10).map((c,i)=>{if(i%2===0)return {c,st:c.r,v:true};const same=FC.filter(o=>o.id===c.id&&o.key!==c.key&&o.r!==c.r),oth=same.length?same:pool.filter(o=>o.key!==c.key&&o.r!==c.r);const o=oth[Math.floor(Math.random()*oth.length)];return o?{c,st:o.r,v:false}:{c,st:c.r,v:true}});
  return {k:tipo+'/'+mat,tipo,mat,items:shuffle(items),i:0,res:[],ans:null,end:false};
}
function gameSave(){const g=GAME,k=g.tipo+'-'+g.mat,sc=g.tipo==='lig'?g.rounds.length*4-g.miss.size:g.res.filter(Boolean).length;g.score=sc;const b=best(k);g.rec=b==null||sc>b;if(g.rec)put('best-'+k,{v:sc,at:today()});gameRun()}
/* partida guardada a cada jogada (uma por jogo e matéria): sair no meio e voltar continua de onde parou */
const gameRunKey=g=>'run-g-'+g.tipo+'-'+g.mat;
function gameRun(){const g=GAME;if(!g)return;const rk=gameRunKey(g);if(g.end){if(get(rk).k)drop(rk);return}
  const o={gk:g.k,tipo:g.tipo,mat:g.mat,date:today()};
  if(g.tipo==='lig')Object.assign(o,{rounds:g.rounds.map(r=>r.map(c=>c.key).join('|')),ri:g.ri,done:[...g.done],miss:[...g.miss],right:Object.fromEntries(Object.entries(g.right).map(([i,r])=>['r'+i,r.map(c=>c.key).join('|')])),pairN:g.pairN||{}});
  else Object.assign(o,{items:g.items.map(it=>({c:it.c.key,st:it.st,v:it.v})),i:g.i,res:g.res});
  put(rk,o)}
function gameResume(tipo,mat){const r=get('run-g-'+tipo+'-'+mat);if(!r.gk||!loaded)return null;
  if(tipo==='lig'){const rounds=(r.rounds||[]).map(s=>String(s).split('|').map(itemBy).filter(Boolean)).filter(x=>x.length===4);if(!rounds.length||r.ri>=rounds.length)return null;
    const right={};Object.entries(r.right||{}).forEach(([i,s])=>{const x=String(s).split('|').map(itemBy).filter(Boolean);if(x.length===4)right[+String(i).slice(1)]=x});
    return {k:r.gk,tipo,mat,rounds,ri:r.ri,sel:null,done:new Set(r.done||[]),miss:new Set(r.miss||[]),shake:null,right,pairN:Object.assign({},r.pairN||{}),end:false,resumed:true}}
  const items=(r.items||[]).map(o=>{const c=itemBy(o.c);return c?{c,st:o.st,v:o.v}:null}).filter(Boolean),res=(r.res||[]).slice();
  if(!items.length||res.length>=items.length)return null;
  return {k:r.gk,tipo,mat,items,i:res.length,res,ans:null,end:false,resumed:true}}
function pgJogo(tipo,mat){
  if(tipo==='roleta'){const ms=MAT.filter(x=>FC.some(c=>c.a===x.id));const m=ms[Math.floor(Math.random()*ms.length)];const g=['lig','vf','rev'][Math.floor(Math.random()*3)];
    if(!loaded)return {title:'Roleta',html:'<section class="sec"><h1>Roleta</h1><p class="empty">Carregando…</p></section>'};
    setTimeout(()=>location.replace(g==='rev'?'#/revisao/'+m.id:'#/jogo/'+g+'/'+m.id),0);return {title:'Roleta',html:'<section class="sec"><h1>🎲 Sorteando…</h1></section>'}}
  const x=MATBY[mat];if(!x||!['lig','vf'].includes(tipo))return pg404();
  if(!loaded)return {title:'Jogo',html:'<section class="sec"><p class="empty">Carregando…</p></section>'};
  if(gamePool(mat).length<8)return {title:'Jogo',html:`<section class="sec"><h1>${esc(x.name)}</h1><p class="empty">Ainda não há flashcards suficientes nesta matéria para o jogo.</p><a class="btn" href="#/materia/${mat}">Voltar à sala</a></section>`};
  if(!GAME||GAME.k!==tipo+'/'+mat){GAME=gameResume(tipo,mat);if(GAME)toast('Partida retomada de onde você parou.');else GAME=gameNew(tipo,mat)}
  const g=GAME,nome=tipo==='lig'?'Ligações':'Verdadeiro ou falso';
  let h=`<section class="sec" style="--acc:${x.c};--c:${x.c};max-width:760px;margin:0 auto"><p class="crumb"><a href="#/">Início</a> › <a href="#/materia/${mat}">${esc(x.name)}</a> › ${nome}</p><div class="sim-top"><h1 style="color:${x.c};margin:0">${tipo==='lig'?'🔗':'✅'} ${nome}</h1>${best(tipo+'-'+mat)!=null?`<span class="pill">Recorde ${best(tipo+'-'+mat)}/${tipo==='lig'?12:10}</span>`:''}</div>`;
  if(g.end){const n=tipo==='lig'?g.rounds.length*4:g.items.length;
    h+=`<div class="result"><p class="big">${g.score}/${n}</p><p>${tipo==='lig'?'pares ligados de primeira':'acertos'}${g.rec?' · novo recorde!':''}</p>${tipo==='vf'&&g.res.some(r=>!r)?'<p>As frases que você errou entram na revisão de amanhã.</p>':''}<div class="links"><button class="btn" data-game="again">Jogar de novo</button><a class="cbtn" style="--c:${x.c}" href="#/revisao/${mat}">Revisão de ${esc(x.name)}</a><a class="cbtn" style="--c:var(--mute)" href="#/materia/${mat}">Voltar à sala</a></div></div></section>`;
    return {title:nome,html:h,last:nome+' · '+x.name}}
  if(tipo==='lig'){const r=g.rounds[g.ri],right=g.right[g.ri]||(g.right[g.ri]=shuffle(r)),fresh=g.shownR!==g.ri;g.shownR=g.ri;g.pairN=g.pairN||{};
    const nd=r.filter(c=>g.done.has(c.key)).length,allDone=[...g.done],first=allDone.filter(k=>!g.miss.has(k)).length,RN=['','I','II','III','IV'];
    const node=(c,side)=>{const dn=g.done.has(c.key),cls=['node'];if(dn)cls.push('done');if(side==='L'&&!dn&&g.sel===c.key)cls.push('sel');if(side==='L'&&g.fxSel===c.key)cls.push('sel-in');if(side==='L'&&g.shake===c.key)cls.push('shake');if(side==='R'&&g.nope===c.key)cls.push('nope');
      return `<button class="${cls.join(' ')}" data-lg="${side}:${esc(c.key)}" ${dn?`disabled data-n="${RN[g.pairN[c.key]]||'✓'}" aria-label="${esc(side==='L'?c.q:clip(c.r,120))}: ligado"`:side==='L'?`aria-pressed="${g.sel===c.key}"`:''}>${esc(side==='L'?c.q:clip(c.r,120))}</button>`};
    h+=`<div class="progress lp">${g.rounds.map((rr,i)=>{const f=i<g.ri?100:i===g.ri?Math.round(nd/rr.length*100):0;return `<i class="${i<g.ri?'on':i===g.ri?'cur':''}" style="--f:${f}%" data-grow="lig${i}"></i>`}).join('')}</div>
    <div class="ligtop"><p class="note rnd${fresh?' r-in':''}"><b>Rodada ${g.ri+1}</b> de ${g.rounds.length} · toque num termo e depois na explicação certa.</p><span class="pill lpill" aria-live="polite">${first} de ${allDone.length} de primeira</span></div>
    <div class="lig${fresh?' r-new':''}"><div class="col">${r.map((c,i)=>node(c,'L').replace('<button ',`<button style="--i:${i}" `)).join('')}</div>
    <div class="col">${right.map((c,i)=>node(c,'R').replace('<button ',`<button style="--i:${i+2}" `)).join('')}</div></div>
    <p class="src">Cards de: ${[...new Set(r.map(c=>c.src))].map(t=>esc(t)).join(' · ')}</p><p class="note salvo">Cada ligação fica salva: se sair, a partida continua daqui.</p></section>`;
    return {title:nome,html:h,last:nome+' · '+x.name,after:()=>{const k=g.fxPair;g.fxPair=null;g.fxSel=null;g.nope=null;if(k)ligLine(k)}}}
  const it=g.items[g.i];
  h+=`<div class="progress">${g.items.map((_,i)=>`<i class="${i<g.res.length?(g.res[i]?'ok':'bad'):''}"></i>`).join('')}</div>
  <div class="vfcard"><span class="note" style="margin:0">${esc(it.c.ctx)} · ${esc(it.c.src)}</span><span class="term">${esc(it.c.q)}</span><span class="stmt">${esc(it.st)}</span></div>
  ${g.ans==null?`<div class="vfb"><button class="fa" data-vf="0">Falso <span class="kbd">F</span></button><button class="ve" data-vf="1">Verdadeiro <span class="kbd">V</span></button></div>`
  :`<div class="fb ${g.ans===it.v?'ok':'bad'}"><b>${g.ans===it.v?'Certo!':'Errou.'}</b> ${it.v?'A frase está correta.':'A explicação era de outro termo.'}${it.v?'':`<br><b>${esc(it.c.q)}:</b> ${esc(it.c.r)}`}<small><a href="${it.c.href}">${esc(it.c.src)}</a></small></div><div class="row"><button class="btn" data-vf="next">${g.i+1<g.items.length?'Próxima':'Ver resultado'} <span class="kbd">espaço</span></button></div>`}</section>`;
  return {title:nome,html:h,last:nome+' · '+x.name};
}
function ligTap(side,key){const g=GAME,r=g.rounds[g.ri];if(g.wait)return;g.shake=null;g.nope=null;
  if(side==='L'){g.sel=g.sel===key?null:key;g.fxSel=g.sel;return rerender()}
  if(!g.sel){toast('Toque primeiro num termo, à esquerda.');g.nope=key;return rerender()}
  if(g.sel===key){g.pairN=g.pairN||{};g.pairN[key]=r.filter(c=>g.done.has(c.key)).length+1;g.done.add(key);g.sel=null;g.fxPair=key;fx('[data-lg="L:'+cssq(key)+'"]','fx-ok');fx('[data-lg="R:'+cssq(key)+'"]','fx-ok');fx('.lpill','fx-pop');
    if(r.every(c=>g.done.has(c.key))){g.wait=true;gameRun();rerender();
      setTimeout(()=>{g.wait=false;if(GAME!==g)return;g.ri++;if(g.ri>=g.rounds.length){g.end=true;gameSave()}else gameRun();if(location.hash.startsWith('#/jogo/lig'))rerender()},window.S4FX&&S4FX.off()?0:620);return}}
  else{g.miss.add(g.sel);g.shake=g.sel;g.nope=key}
  gameRun();rerender();
}
/* traço dourado ligando o par certo (some sozinho) */
function ligLine(k){if(window.S4FX&&S4FX.off())return;const box=document.querySelector('.lig');if(!box)return;
  const a=box.querySelector('[data-lg="L:'+cssq(k)+'"]'),b=box.querySelector('[data-lg="R:'+cssq(k)+'"]');if(!a||!b)return;
  const R=box.getBoundingClientRect(),z=box.offsetWidth?R.width/box.offsetWidth:1,ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();
  const x1=(ra.right-R.left)/z-10,y1=(ra.top+ra.height/2-R.top)/z,x2=(rb.left-R.left)/z+10,y2=(rb.top+rb.height/2-R.top)/z,mx=(x1+x2)/2;
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','liga');s.setAttribute('aria-hidden','true');
  s.innerHTML=`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${mx.toFixed(1)} ${y1.toFixed(1)} ${mx.toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" pathLength="1"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="5"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="5"/>`;
  box.appendChild(s);setTimeout(()=>s.remove(),1000)}
function vfAnswer(v){const g=GAME,it=g.items[g.i];if(g.ans!=null)return;g.ans=v;const ok=v===it.v;fx('.fb','fx-in');fx('.progress i:nth-child('+(g.res.length+1)+')','fx-pop');fx('.vfcard',ok?'fx-ok':'fx-bad');g.res.push(ok);if(!ok)grade(it.c.key,false);gameRun();rerender()}
function vfNext(){const g=GAME;g.ans=null;fx('.vfcard','fx-next');g.i++;if(g.i>=g.items.length){g.end=true;gameSave()}else gameRun();rerender()}
/* ---------- prática: OSCE, anamnese e casos sim/não ---------- */
const P=window.S4PRAT||{OSCE:[],ANAM:{itens:[],casos:[]},CASOS:[]};
let OS=null,OST=0,CS=null;
function oscePct(){const xs=P.OSCE.map(s=>get('osce-'+s.id)).filter(v=>v.v!=null);return xs.length?xs.length+'/'+P.OSCE.length+' feitas':'novo'}
const AVISO='<p class="note">Gabarito feito pela plataforma a partir do resumo “Anamnese e Exame Físico” (Semiologia 2025) e da semiologia clássica. Não são as estações oficiais: confira com o “ossão”, as estações antigas e o roteiro do professor. O Cícero fala em cerca de 155 manobras e em começar 3 semanas antes.</p>';
function pgOsceList(){
  const card=s=>{const v=get('osce-'+s.id);return `<a class="game" style="--acc:var(--sm)" href="#/osce/${s.id}"><span class="ic" aria-hidden="true">🩺</span><span><b>${esc(s.t)}</b><span>${esc(s.caso.slice(0,90))}${s.caso.length>90?'…':''}</span></span><span class="best">${v.v!=null?'última '+v.v+'%':s.itens.length+' itens'}</span></a>`};
  let h=`<section class="sec" style="--acc:var(--sm);--c:var(--sm)"><p class="crumb"><a href="#/">Início</a> › <a href="#/materia/sm">Semiologia</a> › OSCE</p><h1>🩺 Treinar OSCE</h1>
  <p class="lead">Como funciona: leia o caso, aperte <b>Começar</b> e faça a estação em voz alta ou num colega, sem olhar o roteiro. Ao terminar, marque o que você fez de verdade: a nota é a porcentagem do checklist.</p>${AVISO}
  <h2>Anamnese</h2><div class="games"><a class="game" style="--acc:var(--or)" href="#/osce/anamnese"><span class="ic" aria-hidden="true">📋</span><span><b>Anamnese completa</b><span>Paciente sorteado, 10 minutos, ${P.ANAM.itens.length} partes do roteiro para conferir</span></span><span class="best">${get('osce-anamnese').v!=null?'última '+get('osce-anamnese').v+'%':'novo'}</span></a></div>`;
  for(const m of ['M1','M2'])h+=`<h2>Estações do ${m}</h2><div class="games">${P.OSCE.filter(s=>s.mod===m).map(card).join('')}</div>`;
  h+=`<h2>Outros treinos práticos</h2><div class="games"><a class="game" style="--acc:var(--abs)" href="#/casos"><span class="ic" aria-hidden="true">🕵️</span><span><b>Casos sim/não (ABS)</b><span>Perguntas de sim ou não até o diagnóstico</span></span><span class="best">${P.CASOS.length} casos</span></a></div>`;
  return {title:'OSCE',html:h+'</section>'};
}
function osceGet(id){if(id==='anamnese')return {id,t:'Anamnese completa',min:10,caso:'',itens:P.ANAM.itens,anam:true};return P.OSCE.find(s=>s.id===id)}
function pgOsce(id){
  if(!id)return pgOsceList();
  const s=osceGet(id);if(!s)return pg404();
  if(!OS||OS.id!==id)OS={id,fase:'caso',ticks:new Set(),t0:0,t1:0,caso:s.anam?P.ANAM.casos[Math.floor(Math.random()*P.ANAM.casos.length)]:s.caso,ver:false};
  const caso=OS.caso,acc=s.anam?'var(--or)':'var(--sm)';
  let h=`<section class="sec" style="--acc:${acc};--c:${acc};max-width:820px;margin:0 auto"><p class="crumb"><a href="#/">Início</a> › <a href="#/osce">OSCE</a> › ${esc(s.t)}</p><div class="sim-top"><h1 style="margin:0">${s.anam?'📋':'🩺'} ${esc(s.t)}</h1>${OS.fase==='caso'||OS.fase==='fazendo'?`<span class="sim-timer ring-t" id="os-timer" aria-live="off" style="--tp:1">${s.min}:00</span>`:''}</div>
  <div class="vfcard" style="--acc:${acc}"><span class="note" style="margin:0">${s.anam?'Paciente':'Caso'} · ${s.min} minutos</span><span class="stmt">${esc(caso)}</span>${s.anam?'<span class="note" style="margin:0">Faça a anamnese completa, em voz alta com um colega ou escrevendo abaixo.</span>':''}</div>`;
  if(OS.fase==='caso'){
    h+=`<div class="links"><button class="btn" data-os="go">Começar (${s.min} min)</button><button class="cbtn" style="--c:var(--mute)" data-os="ver">${OS.ver?'Esconder':'Estudar'} o roteiro</button>${s.anam?'<button class="cbtn" style="--c:var(--mute)" data-os="outro">Outro paciente</button>':''}</div>
    ${OS.ver?`<ol class="osl">${s.itens.map(([a,b])=>`<li><b>${esc(a)}</b>${b?`<small>${esc(b)}</small>`:''}</li>`).join('')}</ol>`:''}`;
  }else if(OS.fase==='fazendo'){
    h+=`<p class="lead">Faça a estação agora, sem olhar o roteiro. ${s.anam?'':'Diga em voz alta cada manobra e o achado esperado.'}</p>${s.anam?'<label class="note" for="os-txt">Rascunho da anamnese (fica só nesta tela, não é salvo)</label><textarea id="os-txt" rows="10" style="width:100%"></textarea>':''}<div class="links"><button class="btn" data-os="fim">Terminei: conferir</button></div>`;
  }else if(OS.fase==='conferir'){
    h+=`<p class="lead">Marque só o que você fez de verdade.</p><div class="osc">${s.itens.map(([a],i)=>`<label class="oci"><input type="checkbox" data-osi="${i}" ${OS.ticks.has(i)?'checked':''}> <span>${esc(a)}</span></label>`).join('')}</div><div class="links"><button class="btn" data-os="nota">Ver nota</button></div>`;
  }else{
    const n=s.itens.length,k=OS.ticks.size,pc=Math.round(k/n*100),secs=Math.round((OS.t1-OS.t0)/1000),miss=s.itens.filter((_,i)=>!OS.ticks.has(i));
    h+=`<div class="result"><h2>Resultado</h2><p class="big">${pc}%</p><p>${k} de ${n} itens · ${Math.floor(secs/60)} min ${secs%60} s${secs>s.min*60?' · passou do tempo':''}</p></div>
    ${miss.length?`<h2>O que faltou</h2><ol class="osl">${miss.map(([a,b])=>`<li><b>${esc(a)}</b>${b?`<small>${esc(b)}</small>`:''}</li>`).join('')}</ol>`:'<p class="lead">Checklist completo. Repita até sair natural dentro do tempo.</p>'}
    <div class="links"><button class="btn" data-os="again">${s.anam?'Outro paciente':'Fazer de novo'}</button><a class="cbtn" style="--c:var(--sm)" href="#/osce">Outras estações</a>${s.aula?`<a class="cbtn" style="--c:var(--mute)" href="${lessonHref(BYID[s.aula])}" title="${esc(BYID[s.aula].t)}">Rever a aula</a>`:''}</div>`;
  }
  h+=AVISO+'</section>';
  return {title:s.t,html:h,last:'OSCE · '+s.t,after:()=>{clearInterval(OST);if(OS&&OS.fase==='fazendo'){OST=setInterval(osTick,500);osTick()}}};
}
function osTick(){const el=document.getElementById('os-timer');if(!el||!OS||OS.fase!=='fazendo')return clearInterval(OST);const s=osceGet(OS.id),l=s.min*60-Math.floor((Date.now()-OS.t0)/1000),v=Math.abs(l);el.textContent=(l<0?'−':'')+Math.floor(v/60)+':'+pad(v%60);el.classList.toggle('low',l<60);el.classList.add('ring-t');el.style.setProperty('--tp',Math.max(0,l/(s.min*60)).toFixed(4))}
function osAct(a){const s=osceGet(OS.id);
  if(a==='go'){OS.fase='fazendo';OS.t0=Date.now();OS.ver=false;fx('#os-timer','fx-start')}
  else if(a==='ver')OS.ver=!OS.ver;
  else if(a==='outro'){OS=null;return route()}
  else if(a==='fim'){OS.fase='conferir';OS.t1=Date.now();clearInterval(OST)}
  else if(a==='nota'){OS.fase='fim';const pc=Math.round(OS.ticks.size/s.itens.length*100),old=get('osce-'+OS.id);put('osce-'+OS.id,{v:pc,best:Math.max(pc,old.best||0),n:(old.n||0)+1,at:today()})}
  else if(a==='again'){OS=null;return route()}
  rerender();
}
function pgCasos(id){
  if(!id){let h=`<section class="sec" style="--acc:var(--abs);--c:var(--abs)"><p class="crumb"><a href="#/">Início</a> › <a href="#/materia/abs">ABS4</a> › Casos</p><h1>🕵️ Casos sim/não</h1>
    <p class="lead">No formato do Prof. Timbó: cada pergunta só tem resposta sim ou não (com um detalhe). Chegue ao diagnóstico gastando o mínimo de perguntas. Dica do Cícero: cada pergunta deve eliminar metade das hipóteses.</p>
    <p class="note">Casos escritos pela plataforma para treino, com base na clínica da atenção básica; não são casos do professor.</p><div class="games">${P.CASOS.map(c=>{const v=get('caso-'+c.id);return `<a class="game" style="--acc:var(--abs)" href="#/casos/${c.id}"><span class="ic" aria-hidden="true">🕵️</span><span><b>${esc(c.t)}</b><span>${esc(c.abre)}</span></span><span class="best">${v.ok?'acertou com '+v.v+(v.v===1?' pergunta':' perguntas'):v.at?'tentou':'novo'}</span></a>`}).join('')}</div></section>`;
    return {title:'Casos sim/não',html:h}}
  const c=P.CASOS.find(x=>x.id===id);if(!c)return pg404();
  if(!CS||CS.id!==id)CS={id,asked:[],dx:false,pick:null,ord:shuffle(c.ops.map((o,i)=>i))};
  const v=get('caso-'+id);
  let h=`<section class="sec" style="--acc:var(--abs);--c:var(--abs);max-width:820px;margin:0 auto"><p class="crumb"><a href="#/">Início</a> › <a href="#/casos">Casos</a> › ${esc(c.t)}</p><div class="sim-top"><h1 style="margin:0">🕵️ ${esc(c.t)}</h1><span class="pill">${CS.asked.length} ${CS.asked.length===1?'pergunta':'perguntas'}</span></div>
  <div class="vfcard" style="--acc:var(--abs)"><span class="note" style="margin:0">Caso${v.ok?' · seu recorde: '+v.v+' perguntas':''}</span><span class="stmt">${esc(c.abre)}</span></div>`;
  if(CS.asked.length)h+=`<ol class="osl">${CS.asked.map(i=>`<li><b>${esc(c.pergs[i][0])}</b><small>${esc(c.pergs[i][1])}</small></li>`).join('')}</ol>`;
  if(CS.pick==null&&!CS.dx){const rest=c.pergs.map((_,i)=>i).filter(i=>!CS.asked.includes(i));
    h+=`${rest.length?`<h2>Perguntar</h2><div class="qopts">${rest.map(i=>`<button class="f" data-cq="${i}">${esc(c.pergs[i][0])}</button>`).join('')}</div>`:''}<div class="links"><button class="btn" data-cq="dx">Já sei o diagnóstico</button></div>`}
  else if(CS.pick==null){h+=`<h2>Qual é o diagnóstico?</h2><div class="qopts">${CS.ord.map(i=>`<button class="f" data-cp="${i}">${esc(c.ops[i])}</button>`).join('')}</div><div class="links"><button class="cbtn" style="--c:var(--mute)" data-cq="voltar">Voltar a perguntar</button></div>`}
  else{const ok=CS.pick===c.ok;h+=`<div class="fb ${ok?'ok':'bad'}"><b>${ok?'Acertou':'Errou'}: ${esc(c.ops[c.ok])}</b>, com ${CS.asked.length} ${CS.asked.length===1?'pergunta':'perguntas'}.<br>${esc(c.exp)}</div><div class="links"><button class="btn" data-cq="again">Tentar de novo</button><a class="cbtn" style="--c:var(--abs)" href="#/casos">Outros casos</a></div>`}
  return {title:c.t,html:h+'</section>',last:'Caso · '+c.t};
}
function csAct(d){const c=P.CASOS.find(x=>x.id===CS.id);
  if(d.cp!=null){CS.pick=+d.cp;const ok=CS.pick===c.ok,old=get('caso-'+c.id);put('caso-'+c.id,{ok:!!(old.ok||ok),v:ok?(old.ok?Math.min(old.v,CS.asked.length):CS.asked.length):old.v,at:today()})}
  else if(d.cq==='dx')CS.dx=true;else if(d.cq==='voltar')CS.dx=false;
  else if(d.cq==='again'){CS=null;return route()}
  else CS.asked.push(+d.cq);
  rerender();
}
/* ---------- simulado ---------- */
let SIM=null,SIMT=0;const SIMCFG={escopo:'m1',n:10,min:10,aula:null,fil:'todas'};
function simPool(cfg){const f=cfg.fil||'todas',ok=x=>qfOk(x,f);
  if(cfg.aula)return QS.filter(x=>x.key.startsWith('tq-c-'+cfg.aula+'-')&&ok(x));
  if(cfg.escopo==='erros')return QS.filter(x=>(get(x.key).ne>0||get(x.key).v===0)&&ok(x));
  if(cfg.escopo==='tudo')return QS.filter(ok);
  return QS.filter(x=>x.mod===cfg.escopo&&ok(x));
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function simBegin(pool,n,label,lim,perq,pen){pool=shuffle(pool);if(!pool.length){toast('Não há questões nesse grupo ainda.');return false}
  const t=Date.now();SIM={id:t,qs:pool.slice(0,n),i:0,res:[],show:false,t0:t,qt0:t,lim:lim||0,perq:perq||0,pen:pen||0,label};simSave();return true}
/* o simulado é salvo a cada resposta (e ao sair da tela): aparece no histórico mesmo sem terminar e dá para continuar */
function simSave(){if(!SIM)return;const ok=SIM.res.filter(v=>v===true).length,el=Math.max(0,Math.round(((SIM.end||SIM.pausedAt||Date.now())-SIM.t0)/1000));
  put('sim-'+SIM.id,{label:SIM.label,n:SIM.qs.length,ok,resp:SIM.res.filter(v=>v!=null).length,secs:el,date:get('sim-'+SIM.id).date||today(),fin:!!SIM.end,
    run:SIM.end?null:{qk:SIM.qs.map(x=>x.key),res:SIM.res.map(v=>v==null?null:v),i:SIM.i,lim:SIM.lim,perq:SIM.perq,pen:SIM.pen}})}
function simResume(id){id=+id;if(SIM&&SIM.id===id&&!SIM.end)return true;const r=get('sim-'+id),u=r.run;if(!u||!loaded)return false;
  const qs=(u.qk||[]).map(itemBy).filter(Boolean);if(!qs.length){put('sim-'+id,{fin:true,run:null});toast('As questões desse simulado mudaram; não deu para continuar.');return false}
  const t=Date.now();clearInterval(SIMT);SIM={id,qs,i:Math.min(u.i||0,qs.length),res:(u.res||[]).slice(0,qs.length),show:false,t0:t-(r.secs||0)*1000,qt0:t,lim:u.lim||0,perq:u.perq||0,pen:u.pen||0,label:r.label};
  if(SIM.i>=SIM.qs.length){SIM.end=Date.now();simSave()}return true}
const simRuns=()=>Object.values(S).filter(x=>x&&x.k&&x.k.startsWith('sim-')&&x.run&&!x.fin).sort((a,b)=>(b.ts||0)-(a.ts||0));
function simStart(){const fl={nova:' · só novas',errada:' · só erradas',pend:' · novas e erradas'}[SIMCFG.fil]||'';if(simBegin(simPool(SIMCFG),SIMCFG.n,(SIMCFG.aula?BYID[SIMCFG.aula].t:({m1:'M1',m2:'M2',treino:'Treinos',tudo:'Tudo',erros:'Meus erros'})[SIMCFG.escopo])+fl,SIMCFG.min*60))route();SIMCFG.aula=null}
function simFmt(mat,i){const x=MATBY[mat],F=i<0?{t:'Simulado de '+x.name,n:10,min:10}:D.FORMATOS[mat].treinos[i];let pool;
  if(F.treino)pool=QS.filter(q=>q.key.startsWith('tq-'+F.treino+'-'));
  else if(F.inverso)pool=FC.filter(c=>c.a===mat).map(invItem);
  else pool=QS.filter(q=>q.a===mat&&q.mod!=='treino'&&(!F.tema||(BYID[q.id]&&norm(BYID[q.id].t).includes(F.tema))));
  if(simBegin(pool,F.n,F.t+(i<0?'':' · '+x.name),(F.min||0)*60,F.perq,F.pen)){location.hash==='#/simulado'?route():location.hash='#/simulado'}}
function simEnd(){if(!SIM||SIM.end)return;if(SIM.pausedAt){SIM.t0+=Date.now()-SIM.pausedAt;SIM.pausedAt=0}SIM.end=Date.now();clearInterval(SIMT);simSave();route()}
function simTick(){if(!SIM||SIM.end)return clearInterval(SIMT);if(SIM.pausedAt)return;const el=document.getElementById('sim-timer');if(!el)return;
  if(SIM.perq){if(SIM.show)return;const l=SIM.perq-Math.floor((Date.now()-SIM.qt0)/1000);if(l<=0){toast('Tempo da questão esgotado: conta como erro.');grade(SIM.qs[SIM.i].key,false);SIM.res[SIM.i]=false;SIM.i++;SIM.qt0=Date.now();if(SIM.i>=SIM.qs.length)simEnd();else{simSave();rerender()}return}el.textContent='⏲ '+l+' s';el.classList.toggle('low',l<=10);el.classList.add('ring-t');el.style.setProperty('--tp',Math.max(0,l/SIM.perq).toFixed(4));return}const left=SIM.lim?SIM.lim-Math.floor((Date.now()-SIM.t0)/1000):Math.floor((Date.now()-SIM.t0)/1000);
  if(SIM.lim&&left<=0){toast('Tempo esgotado!');return simEnd()}const v=Math.abs(left);el.textContent=(SIM.lim?'⏱ ':'')+Math.floor(v/60)+':'+pad(v%60);el.classList.toggle('low',!!SIM.lim&&left<60);if(SIM.lim){el.classList.add('ring-t');el.style.setProperty('--tp',Math.max(0,left/SIM.lim).toFixed(4))}}
function pgSimulado(){
  let h=`<section class="sec"><p class="crumb"><a href="#/">Início</a> › Simulado</p><h1>Simulado</h1>`;
  if(SIM&&!SIM.end){const x=SIM.qs[SIM.i];
    h+=`<div class="sim-top"><span class="note" style="margin:0">${esc(SIM.label)} · questão ${SIM.i+1} de ${SIM.qs.length}</span><span class="sim-timer" id="sim-timer" aria-live="off"></span></div><div class="bar"><i style="width:${SIM.i/SIM.qs.length*100}%"></i></div>
    <div class="qz sq">${qbadge(x.key)}${qTxt(x)}${qImg(x)}<p class="qi">${esc(x.src)}</p>
    ${SIM.show?`${qAns(x)}<div class="row"><button class="btn" data-sim="1">Acertei <span class="kbd">1</span></button><button class="btn ghost" data-sim="0">Errei <span class="kbd">2</span></button></div>`:`<div class="row"><button class="btn" data-sim="show">Mostrar resposta <span class="kbd">espaço</span></button></div>`}</div>
    <div class="row" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="f" data-sim="end">Encerrar agora</button><span class="note salvo">Cada resposta já fica salva. Se sair, o tempo pausa e você continua daqui.</span></div>`;
  }else if(SIM&&SIM.end){const ok=SIM.res.filter(Boolean).length,n=SIM.qs.length,secs=Math.round((SIM.end-SIM.t0)/1000);
    h+=`<div class="result"><h2>Resultado</h2><p class="big">${ok}/${n}</p><p>Nota ${(ok/n*10).toFixed(1).replace('.',',')} · ${SIM.res.filter(v=>v!=null).length} respondidas · ${Math.floor(secs/60)} min ${secs%60} s${SIM.pen?`<br>No estilo do quiz (cada acerto +2, cada erro −${SIM.pen}, pelo relato do veterano): <b>${ok*2-(n-ok)*SIM.pen} pontos</b>`:''}</p>
    <div class="links"><button class="btn" data-sim="again">Novo simulado</button><a class="cbtn" style="--c:var(--fc)" href="#/erros">Ver meus erros</a></div></div>
    ${SIM.qs.map((x,i)=>SIM.res[i]===false?`<div class="qz bad">${qTxt(x)}${qImg(x)}${qAns(x)}<p class="qi"><a href="${x.href}">${esc(x.src)}</a></p></div>`:'').join('')}`;
  }else{
    const fl=SIMCFG.fil||'todas',counts={m1:simPool({escopo:'m1',fil:fl}).length,m2:simPool({escopo:'m2',fil:fl}).length,treino:simPool({escopo:'treino',fil:fl}).length,tudo:simPool({escopo:'tudo',fil:fl}).length,erros:simPool({escopo:'erros',fil:fl}).length};
    const runs=simRuns(),hist=Object.values(S).filter(x=>x&&x.k&&x.k.startsWith('sim-')&&!(x.run&&!x.fin)).sort((a,b)=>b.k.localeCompare(a.k)).slice(0,8),hj=hoje();
    h+=`${runs.length?`<div class="runbox"><p><b>Em andamento</b>: as respostas já estão salvas no seu desempenho.</p><ul class="mini">${runs.slice(0,5).map(x=>{const id=x.k.slice(4);return `<li><b>${esc(x.label)}</b> — parou na ${Math.min((x.run.i||0)+1,x.n)}ª de ${x.n} · ${x.ok} ${x.ok===1?'acerto':'acertos'}<small>${fmt(x.date)}${x.run.lim?' · faltam '+Math.max(0,Math.ceil((x.run.lim-x.secs)/60))+' min':''}</small><span class="links"><button class="btn" data-simgo="${esc(id)}">Continuar</button><button class="f" data-simdrop="${esc(id)}">Encerrar</button></span></li>`}).join('')}</ul></div>`:''}
    <p class="note">Questões abertas sorteadas. Pense na resposta, abra e seja honesto: as que você errar entram na revisão espaçada.${hj.n?` Hoje: <b>${hj.n}</b> ${hj.n===1?'resposta':'respostas'}, ${Math.round(hj.ok/hj.n*100)}% de acerto.`:''}</p>
    <form class="form-row" data-form="sim"><label>Quais<select name="fil">${QFS.map(([v,t])=>`<option value="${v}" ${fl===v?'selected':''}>${t}</option>`).join('')}</select></label><label>Conteúdo<select name="escopo">${[['m1','M1'],['m2','M2'],['treino','Treinos (Slide Test)'],['tudo','Tudo'],['erros','Só meus erros']].map(([v,t])=>`<option value="${v}" ${SIMCFG.escopo===v?'selected':''}>${t} (${counts[v]})</option>`).join('')}</select></label>
    <label>Questões<select name="n">${[5,10,20,30,50].map(v=>`<option ${SIMCFG.n===v?'selected':''}>${v}</option>`).join('')}</select></label>
    <label>Tempo<select name="min">${[[0,'Sem limite'],[5,'5 min'],[10,'10 min'],[20,'20 min'],[30,'30 min'],[60,'60 min']].map(([v,t])=>`<option value="${v}" ${SIMCFG.min===v?'selected':''}>${t}</option>`).join('')}</select></label>
    <button class="btn">Começar</button></form>
    ${hist.length?`<div class="grp">Últimos simulados</div><ul class="mini">${hist.map(x=>`<li><b>${esc(x.label)}</b> — ${x.ok}/${x.n} (nota ${(x.ok/x.n*10).toFixed(1).replace('.',',')})${x.resp!=null&&x.resp<x.n?` · encerrado com ${x.resp} de ${x.n} respondidas`:''}<small>${fmt(x.date)} · ${Math.floor((x.secs||0)/60)} min</small></li>`).join('')}</ul>`:''}`;
  }
  return {title:'Simulado',html:h+'</section>',last:SIM&&!SIM.end?'Simulado em andamento':null,after:()=>{if(SIM&&!SIM.end){if(SIM.pausedAt){const d=Date.now()-SIM.pausedAt;SIM.t0+=d;SIM.qt0+=d;SIM.pausedAt=0}clearInterval(SIMT);SIMT=setInterval(simTick,500);simTick()}}};
}
/* ---------- calendário ---------- */
function pgCalendario(start){
  const t=today();let mon=okDate(start)?start:t;const wd=(parse(mon).getDay()+6)%7;mon=addDays(mon,-wd);
  const days=[...Array(7)].map((_,i)=>addDays(mon,i)),ex=exams();
  const semData=LESSONS.filter(l=>!get(l.id).dt).length;
  return {title:'Calendário',html:`<div class="cols"><section class="sec"><p class="crumb"><a href="#/">Início</a> › Calendário</p><h1>Calendário</h1>
   <div class="links" style="margin-bottom:12px"><a class="cbtn" href="#/calendario/${addDays(mon,-7)}">← Semana anterior</a><a class="cbtn" href="#/calendario">Hoje</a><a class="cbtn" href="#/calendario/${addDays(mon,7)}">Próxima semana →</a></div>
   <div class="week">${days.map(d=>{const ls=LESSONS.filter(l=>get(l.id).dt===d),e=ex.filter(x=>x.date===d),due=d===t?dueList().length:0;
     return `<div class="day${d===t?' today':''}"><h3>${fmt(d)}</h3>${e.map(x=>`<span style="--c:var(--fc)">📝 ${esc(x.name)}</span>`).join('')}${ls.map(l=>`<a style="--c:${C[l.a]}" href="${lessonHref(l)}">${esc(l.t)}</a>`).join('')}${due?`<a style="--c:var(--dp)" href="#/revisao">🔁 ${due} para revisar</a>`:''}${!e.length&&!ls.length&&!due?'<span style="--c:var(--mute)">—</span>':''}</div>`}).join('')}</div>
   <p class="note" style="margin-top:12px">${semData} de ${LESSONS.length} aulas ainda sem data. Preencha a data na página de cada aula ou na lista do módulo.</p></section>
   <aside><div class="panel"><h3>Provas</h3>${examList(true)}${examForm()}</div></aside></div>`};
}
/* ---------- busca ---------- */
function pgBusca(qs){
  const words=norm(qs).split(/\s+/).filter(w=>w.length>1);
  if(!words.length)return {title:'Busca',html:`<section class="sec"><h1>Busca</h1><p class="note">Digite pelo menos 2 letras na busca acima: aula, doença, fármaco, professor…</p></section>`};
  const hit=t=>words.every(w=>norm(t).includes(w));
  const mark=t=>{let s=esc(t);for(const w of words){const n=norm(s);let out='',i=0,p;while((p=n.indexOf(w,i))>=0){out+=s.slice(i,p)+'<mark>'+s.slice(p,p+w.length)+'</mark>';i=p+w.length}s=out+s.slice(i)}return s};
  const res=[];
  for(const l of LESSONS){const c=CONT[l.id],head=l.t+' '+l.p+' '+(l.m||'')+' '+(l.dr||'')+' '+A[l.a]+' '+l.mod.name;
    const items=c?(c.secoes||[]).flatMap(s=>[s.h,...(s.itens||[])]):[];
    const all=head+' '+items.join(' ');if(!hit(all))continue;
    const sn=items.find(x=>words.some(w=>norm(x).includes(w)));
    res.push({s:hit(l.t)?3:hit(head)?2:1,h:`<li style="--c:${C[l.a]}"><a href="${lessonHref(l)}">${mark(l.t)}</a><p>${esc(l.mod.name)} · ${esc(l.p)}${sn?' — '+mark(sn.length>220?sn.slice(0,220)+'…':sn):''}</p></li>`})}
  const qres=QS.concat(FC.filter(x=>x.fi)).filter(x=>hit(x.q+' '+x.r)).slice(0,30);
  const sons=(window.SONS&&SONS.index?SONS.index():[]).filter(x=>hit(x.nome+' '+x.txt));
  res.sort((a,b)=>b.s-a.s);
  return {title:'Busca: '+qs,html:`<section class="sec"><h1>Busca: “${esc(qs)}”</h1><p class="note">${res.length} aulas · ${qres.length} questões · ${sons.length} sons</p>
  ${res.length?`<div class="grp">Aulas</div><ul class="res">${res.map(r=>r.h).join('')}</ul>`:''}
  ${qres.length?`<div class="grp">Questões</div><ul class="res">${qres.map(x=>`<li><a href="${x.href}">${mark(x.q)}</a><p>${esc(x.src)}</p></li>`).join('')}</ul>`:''}
  ${sons.length?`<div class="grp">Simulador de sons</div><ul class="res">${sons.map(x=>`<li style="--c:var(--pu)"><a href="#/sons/${x.sec}">${mark(x.nome)}</a><p>${mark(x.txt.slice(0,180))}</p></li>`).join('')}</ul>`:''}
  ${!res.length&&!qres.length&&!sons.length?'<p class="empty">Nada encontrado. Tente outra palavra (ex.: "anemia", "IECA", "sopro").</p>':''}</section>`};
}
/* ---------- mais: backup, materiais, hospital ---------- */
let RESETARM=null,IMPORT=null,installEvt=null;
function dicaBloco(d,full,l){const x=MATBY[d.id],tk=l?norm(l.p).split(/[^a-z]+/).filter(w=>w.length>3&&!/^prof/.test(w)):[];
  return `<section class="dica" style="--c:${x.c}">${l?'':`<h2 style="color:${x.c}">${full?`<a href="#/materia/${x.id}">${esc(x.name)}</a>`:'Dicas do S4'}</h2>`}${d.profs.map(p=>`<h3>${esc(p.p)}${tk.some(w=>norm(p.p).includes(w))?' <span class="voce">professor desta aula</span>':''}</h3>${p.nota?`<p class="note">${esc(p.nota)}</p>`:''}<ul>${p.itens.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`).join('')}
  <h3>O que fazer</h3><ul class="faz">${d.dicas.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>${full?'':`<p class="note">Experiência de ${esc(D.DICAS.autor)}; nomes podem estar com grafia errada. <a href="#/dicas">Todas as dicas</a></p>`}</section>`}
function pgDicas(){const T=D.DICAS;
  return {title:'Dicas do S4',html:`<div class="page"><section class="sec"><p class="crumb"><a href="#/">Início</a> › Dicas do S4</p><h1 style="color:var(--or)">Dicas do S4</h1>
  <p class="lead">Por matéria e por professor, de ${esc(T.autor)}.</p><p class="warn">${esc(T.aviso)}</p>
  <h2 style="color:var(--or)">Geral</h2><ul class="faz">${T.geral.map(i=>`<li>${esc(i)}</li>`).join('')}</ul></section>
  <section class="sec dicas">${T.mat.map(d=>dicaBloco(d,true)).join('')}</section>
  ${T.faltam.length?`<section class="sec"><h2 style="color:var(--mute)">Ainda vão chegar</h2><p class="note">${T.faltam.map(id=>`<a href="#/materia/${id}">${esc(MATBY[id].name)}</a>`).join(' e ')}: as dicas dessas matérias ainda não chegaram.</p></section>`:''}</div>`};
}
function pgMais(){
  const n=Object.keys(S).length;
  const hub=[['#/modo-aula','🎙️','Modo aula','var(--fc)'],['#/questoes','✅','Múltipla escolha','var(--gold)'],['#/duvidas','💬','Tirar dúvida','var(--sm)'],['#/acervo','📚','Acervo','var(--gold)'],['#/cartas','🃏','Cartas com imagem','var(--sm)'],['#/materia/fc','💊','Farmacoclínica','var(--fc)'],['#/materia/afp','🔬','AFP','var(--afp)'],['#/materia/sm','🩺','Semiologia','var(--sm)'],['#/materia/dp','🧠','Psicopatologia','var(--dp)'],['#/materia/abs','🏥','ABS4','var(--cy)'],['#/casos','🕵️','Casos sim/não','var(--cy)'],['#/checkin','💬','Check-in','var(--pk)'],['#/treino','🖼️','Treino de slides','var(--pk)'],['#/slides','🗂️','Slide Tests','var(--sm)'],['#/sons','🔊','Sons','var(--pu)'],['#/erros','❌','Meus erros','var(--fc)'],['#/calendario','📅','Calendário','var(--dp)'],['#/dicas','💡','Dicas do S4','var(--or)']];
  return {title:'Mais',html:`<div class="page"><section class="sec"><p class="crumb"><a href="#/">Início</a> › Mais</p><h1>Mais</h1><div class="hub">${hub.map(([h,i,t,c])=>`<a class="hubi" href="${h}" style="--acc:${c}"><span class="ic" aria-hidden="true">${i}</span><b>${t}</b></a>`).join('')}</div>${window.S4OFF?`<p class="omed-box"><b>Versão off-line</b> Você está usando o arquivo off-line: funciona sem internet. O progresso fica salvo neste arquivo, neste navegador; para levar para outro lugar, use o Backup.</p>`:`<div class="omed-box"><b>Usar sem internet</b> Baixe a plataforma inteira num arquivo só (cerca de 5 MB, com aulas, questões, obras e fontes) e abra no celular ou no computador, mesmo sem internet. O progresso de lá é separado do daqui: para levar, faça o Backup aqui e restaure no arquivo. <p style="margin:10px 0 0"><a class="btn gold" href="S4-offline.html" download="Plataforma-S4-offline.html">Baixar versão off-line</a></p></div>`}</section>
  <section class="sec"><h2>Backup e ajustes</h2>
  <p class="note">${esc(syncMsg)} Você tem ${n} registros salvos (aulas, questões, provas, simulados).</p>
  <div class="cards"><div class="card" style="--c:var(--sm)"><h3>Exportar backup</h3><p class="note">Baixa um arquivo .json com todo o seu progresso. Guarde no Drive ou mande para você mesmo.</p><div class="links"><button class="btn" data-act="export">Baixar backup</button><button class="cbtn" style="--c:var(--sm)" data-act="copy">Copiar como texto</button></div></div>
  <div class="card" style="--c:var(--afp)"><h3>Importar backup</h3><p class="note">Escolha o arquivo ou cole o texto do backup.</p><input type="file" accept=".json,application/json" data-act="file" aria-label="Arquivo de backup"><textarea data-act="paste" placeholder="…ou cole aqui o texto do backup" style="margin-top:8px;min-height:70px"></textarea>
   <div class="links"><button class="btn" data-act="merge">Juntar com o atual</button><button class="cbtn" style="--c:var(--fc)" data-act="replace">${RESETARM==='replace'?'Clique de novo: substituir tudo':'Substituir tudo'}</button></div></div>
  <div class="card" style="--c:var(--gold)"><h3>Tamanho do texto</h3><p class="note">Aumenta toda a parte de estudo (resumos, questões e botões). Vale só para este aparelho.</p><div class="filters" role="group" aria-label="Tamanho do texto">${TZS.map(([v,t])=>`<button class="f" data-tz="${v}" aria-pressed="${tz()===v}">${t}</button>`).join('')}</div><p class="tzprev">Exemplo: qual é o mecanismo de ação dos betabloqueadores?</p></div>
  <div class="card" style="--c:var(--dp)"><h3>Animações</h3><p class="note">${window.S4FX?({on:'Ligadas: a obra do início se forma em partículas, a troca de sala tem cortina e os acertos e erros dão retorno.',off:'Desligadas por você: tudo aparece parado, sem movimento.',sys:'Desligadas porque o aparelho pede menos movimento (Acessibilidade → Movimento → Reduzir movimento).'})[S4FX.state()]:'Indisponíveis neste navegador.'}</p>${window.S4FX?`<button class="btn" data-act="anim" aria-pressed="${!S4FX.off()}">${S4FX.off()?'Ligar animações':'Desligar animações'}</button>`:''}</div>
  <div class="card" style="--c:var(--pu)"><h3>Instalar no celular</h3><p class="note">No Android/Chrome: menu ⋮ → "Instalar app". No iPhone (Safari): Compartilhar → "Adicionar à Tela de Início". Depois funciona offline.</p>${installEvt?'<button class="btn" data-act="install">Instalar agora</button>':''}</div></div></section>
  <section class="sec"><h2 style="color:var(--dp)">Avaliações práticas e materiais</h2><div class="grid3">${D.PRATICAS.map(([t,ls,u])=>`<div><h3>${esc(t)}</h3><ul>${ls.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${u?`<p>${ext(u,u[0]==='#'?'Ver aqui dentro':'Abrir no Notion')}</p>`:''}</div>`).join('')}</div></section>
  <section class="sec cl"><h2 style="color:var(--or)">Para o hospital</h2><div>${D.CHECK.map((c,i)=>`<label><input type="checkbox" data-ck="chk-${i}" ${get('chk-'+i).on?'checked':''}> ${esc(c)}</label>`).join('')}</div><p class="note" style="margin:10px 0 0">HRN, Santa Casa e Hospital do Coração. Leve o roteiro de anamnese impresso (Manual de Semiotécnica, p. 6–15).</p><button class="f" data-act="unck">Desmarcar tudo</button></section>
  <section class="sec"><h2 style="color:var(--cy)">Sobre</h2><p class="note">Base atual: material da veterana Eduarda (pastas do Google Drive “S4”, 2021, e “S4 - Drive Gisele”, 2025): os resumos de Semiologia e Psicopatologia foram refeitos a partir dele, e cada aula de Farmacoclínica e AFP indica onde aparece no Drive. Lista de aulas, professores e materiais do Notion público de turmas anteriores (2024.1/2025.1); a ordem pode mudar. Resumos e questões escritos a partir dos slides, para estudo — confira sempre com a aula. Sons sintetizados no navegador (aproximação didática). Visual inspirado na Arena M3. Fontes Bricolage Grotesque e Figtree (licença OFL).</p>
  <button class="f" data-act="wipe" style="border-color:var(--fc);color:var(--fc)">${RESETARM==='wipe'?'Clique de novo: apagar TODO o progresso deste aparelho':'Apagar todo o progresso'}</button></section></div>`};
}
function backupObj(){let sons=null;try{sons=JSON.parse(localStorage.getItem('s4-sons-v1')||'null')}catch(e){}return {app:'plataforma-s4',versao:1,exportado:new Date().toISOString(),estado:S,sons}}
function doImport(txt,mode){
  let o;try{o=JSON.parse(txt)}catch(e){return toast('Esse arquivo não é um backup válido (JSON quebrado).')}
  const st=o&&o.app==='plataforma-s4'&&o.estado&&typeof o.estado==='object'&&!Array.isArray(o.estado)?o.estado:null;
  if(!st)return toast('Esse arquivo não é um backup da Plataforma S4.');
  const clean={};for(const k in st){const v=st[k];if(v&&typeof v==='object'&&!Array.isArray(v)&&/^[\w-]{1,80}$/.test(k))clean[k]=Object.assign({},v,{k})}
  if(mode==='replace'){for(const k of Object.keys(S))if(!clean[k])drop(k)}
  for(const k in clean){S[k]=Object.assign(mode==='replace'?{}:(S[k]||{}),clean[k],{ts:Date.now()});PEND.add(k)}
  saveLocal();savePend();flush();if(o.sons)try{localStorage.setItem('s4-sons-v1',JSON.stringify(o.sons))}catch(e){}
  toast('Backup importado: '+Object.keys(clean).length+' registros.');RESETARM=null;route();
}
function pg404(){return {title:'Não encontrado',html:`<section class="sec"><h1>Página não encontrada</h1><p class="note">Esse endereço não existe (talvez a aula tenha mudado de número).</p><a class="btn" href="#/">Voltar ao início</a></section>`}}

/* ---------- rotas ---------- */
const MODF={};
const NAV=[['#/','Início','var(--gold)'],['#/trilhas','Trilhas','var(--gold)'],['#/revisao','Revisões','var(--gold)'],['#/obras','Biblioteca','var(--gold)'],['#/calendario','Calendário','var(--gold)']];
const TABS=[['#/','Início','home'],['#/trilhas','Trilhas','tri'],['#/revisao','Revisões','rev'],['#/osce','OSCE','osce'],['#/mais','Mais','mais']];
const ICO={"home": "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", "rev": "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7", "sim": "M9 3h6M12 3v3M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 13V9", "son": "M3 12h3l3-7 4 14 3-9 2 2h3", "tri": "M4 21h16M5 21V9M10 21V9M14 21V9M19 21V9M3 9h18L12 3z", "mais": "M5 12h.01M12 12h.01M19 12h.01", "osce": "M6 3v6a4 4 0 0 0 8 0V3M10 13v3a5 5 0 0 0 10 0v-2M20 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"};
function tabHtml(cur){const due=loaded?dueList().length:0;return TABS.map(([h,t,i])=>{const on=h==='#/'?cur==='#/':cur.startsWith(h);return `<a href="${h}" ${on?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[i]}"/></svg>${t}${h==='#/revisao'&&due?`<span class="badge">${due}</span>`:''}</a>`}).join('')}
function navHtml(cur){const due=loaded?dueList().length:0;return NAV.map(([h,t,c])=>{const on=h==='#/'?cur==='#/':cur.startsWith(h);return `<a href="${h}" style="--t:${c}" ${on?'aria-current="page"':''}>${t}${h==='#/revisao'&&due?` <span class="badge" aria-label="${due} pendentes">${due}</span>`:''}</a>`}).join('')}
function resolve(){
  let h=location.hash||'#/';
  const legacy={'#m1':'#/m1','#m2':'#/m2','#dp':'#/dp','#abs':'#/abs','#treino':'#/treino','#sons':'#/sons'};
  if(legacy[h]){history.replaceState(null,'',legacy[h]);h=legacy[h]}
  const p=h.replace(/^#\/?/,'').split('/').map(x=>{try{return decodeURIComponent(x)}catch(e){return x}});
  const m=MOD.find(x=>x.id===p[0]);
  if(!p[0])return pgHome();
  if(m&&!p[1])return pgModule(m);
  if(m&&MATBY[p[1]]&&!p[2]){MODF[m.id]=p[1];return pgModule(m)}
  if(m&&(p[1]==='aula'||p[1]==='semio')){const id=m.id+'-'+(p[1]==='semio'?'s':'')+pad(parseInt(p[2],10)||0);return BYID[id]?pgLesson(BYID[id]):pg404()}
  switch(p[0]){
    case 'treinos':case 'treino':return p[1]?pgTreino(p[1]):pgTreinos();
    case 'duvidas':return window.S4DUV?S4DUV.page():pg404();
    case 'questoes':return (window.S4MC&&loaded&&S4MC.page(p[1],p[2]))||(loaded?pg404():{title:'Questões',html:'<section class="sec"><h1>Questões</h1><p class="empty">Carregando…</p></section>'});
    case 'flash':return (window.S4FLASH&&S4FLASH.page(p[1],p[2],p[3]))||pg404();
    case 'slides':return (window.S4SLIDES&&S4SLIDES.page(p[1],p[2]))||pg404();
    case 'revisao':return pgRevisao(p[1],p[2]);
    case 'erros':return pgErros();
    case 'simulado':return pgSimulado();
    case 'calendario':return pgCalendario(p[1]);
    case 'busca':return pgBusca(p.slice(1).join('/'));
    case 'mais':return pgMais();
    case 'obras':return pgObras();
    case 'trilhas':return pgTrilhas();
    case 'dicas':return pgDicas();
    case 'checkin':return pgCheckin();
    case 'jogo':return pgJogo(p[1],p[2]);
    case 'osce':return pgOsce(p[1]);
    case 'casos':return pgCasos(p[1]);
    case 'acervo':case 'cartas':case 'provas':return (window.S4ACERVO&&S4ACERVO.page(p))||pg404();
    case 'modo-aula':return (window.S4AULA&&S4AULA.page(p[1],p[2]))||pg404();
    case 'materia':case 'materias':return MATBY[p[1]]?pgMateria(MATBY[p[1]]):pg404();
    case 'sons':return {title:'Sons da semiologia',html:'<section class="sec" id="sons-root"></section>',last:'Simulador de sons',after:()=>{const el=document.getElementById('sons-root');window.SONS?SONS.render(el,p[1]||'percussao'):el.innerHTML='<p class="empty">O simulador não carregou. Recarregue a página.</p>'}};
  }
  return pg404();
}
function setLogo(){try{const o=obraHoje();document.documentElement.style.setProperty('--logo-img',`url("${new URL(o.img,location.href).href}")`)}catch(e){}}
let curHash=null;
function route(keepScroll){
  const h=location.hash||'#/',first=curHash===null,changed=h!==curHash;curHash=h;
  if(changed&&window.SONS&&!h.startsWith('#/sons'))SONS.stop();
  if(changed&&SIM&&!SIM.end&&!SIM.pausedAt&&!h.startsWith('#/simulado')){SIM.pausedAt=Date.now();clearInterval(SIMT);simSave()}
  const y=window.scrollY,ae=document.activeElement,aeSel=ae&&ae.id?'#'+ae.id:null;
  let pg;try{pg=resolve()}catch(e){console.error(e);pg={title:'Erro',html:`<section class="sec"><h1>Algo deu errado</h1><p class="note">${esc(e.message)}</p><a class="btn" href="#/">Voltar ao início</a></section>`}}
  if(window.S4FX)try{S4FX.before(h,changed,first)}catch(e){}
  app.innerHTML='<div class="wrap">'+pg.html+'</div>';
  document.getElementById('nav').innerHTML=navHtml(h);
  const tb=document.getElementById('tabbar');if(tb)tb.innerHTML=tabHtml(h);
  setLogo();
  document.title=(pg.title?pg.title+' · ':'')+'Plataforma S4';
  document.querySelectorAll('#app .crumb').forEach(c=>{const as=c.querySelectorAll('a');const a=as[as.length-1];if(a)c.innerHTML=`<a class="back" href="${a.getAttribute('href')}">‹ ${esc(a.textContent)}</a>`});
  if(pg.after)pg.after();
  if(window.S4FX)try{S4FX.after(h,changed,first)}catch(e){console.error(e)}
  if(pg.last)try{localStorage.setItem(LAST,JSON.stringify({h,t:pg.last}))}catch(e){}
  if(changed&&!keepScroll){window.scrollTo(0,0);const h1=app.querySelector('h1');if(h1&&!first&&!h.startsWith('#/busca')){h1.setAttribute('tabindex','-1');h1.focus({preventScroll:true})}
    const cur=document.querySelector('.nav a[aria-current]');if(cur)cur.scrollIntoView({block:'nearest',inline:'center'})}
  else{window.scrollTo(0,y);if(aeSel){const el=document.querySelector(aeSel);if(el)el.focus({preventScroll:true})}}
}
const rerender=()=>route(true);
const fx=(sel,cls)=>{if(window.S4FX)S4FX.mark(sel,cls)};
const cssq=v=>window.CSS&&CSS.escape?CSS.escape(v):String(v).replace(/["\\]/g,'\\$&');

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
  if(e.target.closest('.skip')){e.preventDefault();app.focus();app.scrollIntoView();return}
  const b=e.target.closest('button,a[data-simfrom]');if(!b)return;const ds=b.dataset;
  if(ds.obf!==undefined){OBF=ds.obf;rerender()}
  else if(ds.qf){QF[location.hash]=ds.qf;rerender()}
  else if(ds.tz){setTz(ds.tz);rerender()}
  else if(ds.simgo){if(simResume(ds.simgo)){location.hash==='#/simulado'?route():location.hash='#/simulado'}}
  else if(ds.simdrop){if(SIM&&SIM.id===+ds.simdrop&&!SIM.end){SIM.end=Date.now();clearInterval(SIMT);simSave();SIM=null}else put('sim-'+ds.simdrop,{fin:true,run:null});toast('Simulado encerrado. As respostas continuam no seu desempenho.');rerender()}
  else if(ds.revgo){revResume(ds.revgo)}
  else if(ds.rundrop){const k=ds.rundrop;if(REV&&revRunKey(REV.key)===k)REV=null;if(GAME&&gameRunKey(GAME)===k)GAME=null;drop(k);toast('Encerrado. As respostas continuam no seu desempenho.');rerender()}
  else if(ds.os&&OS){osAct(ds.os)}
  else if((ds.cq!=null||ds.cp!=null)&&CS){csAct(ds)}
  else if(ds.lg){const [sd,...k]=ds.lg.split(':');if(GAME)ligTap(sd,k.join(':'))}
  else if(ds.vf){if(!GAME)return;ds.vf==='next'?vfNext():vfAnswer(ds.vf==='1')}
  else if(ds.game==='again'){if(GAME){GAME=gameNew(GAME.tipo,GAME.mat);rerender()}}
  else if(ds.msim){modSim(ds.msim)}
  else if(ds.fmt){const [m,i]=ds.fmt.split(':');simFmt(m,+i)}
  else if(ds.cin){const c=Object.assign({},ckToday(),{[ds.cin]:+ds.cv});CK[today()]=c;ckSave();rerender()}
  else if(ds.rev){if(ds.rev==='start')revStart(ds.f||undefined,ds.id||undefined);else if(!REV)return;else if(ds.rev==='show'){REV.show=true;fx('.qz.rv .qa','fx-in');rerender()}else if(ds.rev==='end'){REV.end=true;revSave();rerender()}else{fx('.qz.rv','fx-next');fx('#app .bar',ds.rev==='1'?'fx-ok':'fx-bad');revAnswer(ds.rev==='1')}}
  else if(ds.jump){const el=document.getElementById(ds.jump);if(el){if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}}
  else if(ds.cyc){const v=lvl(ds.cyc);put(ds.cyc,v===0?{d:true}:v===1?{d:true,r:true}:{d:false,r:false});rerender()}
  else if(ds.set){const cur=get(ds.set);const nv=!cur[ds.f];put(ds.set,ds.f==='r'&&nv?{r:true,d:true}:{[ds.f]:nv});rerender()}
  else if(ds.show){SHOW.add(ds.show);fx('#q-'+cssq(ds.show)+' .qa','fx-in');rerender()}
  else if(ds.grade){fx('#q-'+cssq(ds.grade),ds.v==='1'?'fx-ok':'fx-bad');grade(ds.grade,ds.v==='1');SHOW.delete(ds.grade);if(!location.hash.startsWith('#/revisao'))SHOW.add(ds.grade);rerender();if(location.hash.startsWith('#/revisao'))toast(ds.v==='1'?'Boa! Volta mais tarde para fixar.':'Volta amanhã para revisar.')}
  else if(ds.reset){if(RESETARM!==ds.reset){RESETARM=ds.reset;rerender();return}RESETARM=null;Object.keys(S).filter(k=>k.startsWith('tq-'+ds.reset+'-')).forEach(drop);rerender()}
  else if(ds.x){drop(ds.x);rerender()}
  else if(ds.fil){const m=(location.hash.match(/^#\/(\w+)/)||[])[1];MODF[m]=ds.fil;rerender()}
  else if(ds.simfrom){SIMCFG.aula=ds.simfrom;SIMCFG.n=50;e.preventDefault();SIM=null;location.hash='#/simulado';setTimeout(simStart,0)}
  else if(ds.sim){if(!SIM)return;
    if(ds.sim==='show'){SIM.show=true;fx('#app .qz .qa','fx-in');rerender()}
    else if(ds.sim==='end')simEnd();
    else if(ds.sim==='again'){SIM=null;rerender()}
    else{const ok=ds.sim==='1';fx('#app .qz','fx-next');fx('#app .bar',ok?'fx-ok':'fx-bad');grade(SIM.qs[SIM.i].key,ok);SIM.res[SIM.i]=ok;SIM.show=false;SIM.i++;SIM.qt0=Date.now();if(SIM.i>=SIM.qs.length)simEnd();else{simSave();rerender()}}}
  else if(ds.act)act(ds.act,b);
});
function act(a,b){
  if(a==='export'){const blob=new Blob([JSON.stringify(backupObj(),null,1)],{type:'application/json'}),u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download='backup-plataforma-s4-'+today()+'.json';document.body.appendChild(l);l.click();setTimeout(()=>{URL.revokeObjectURL(u);l.remove()},1000);toast('Backup gerado. Se o download não começou, use "Copiar como texto".')}
  else if(a==='copy'){const t=JSON.stringify(backupObj());(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Backup copiado. Cole num lugar seguro (e-mail, notas, Drive).')).catch(()=>{const ta=document.querySelector('[data-act=paste]');if(ta){ta.value=t;ta.select();toast('Selecionei o texto do backup na caixa: copie com Ctrl+C / Copiar.')}})}
  else if(a==='merge'||a==='replace'){const txt=IMPORT||(document.querySelector('[data-act=paste]')||{}).value;if(!txt||!txt.trim())return toast('Escolha um arquivo ou cole o texto do backup primeiro.');
    if(a==='replace'&&RESETARM!=='replace'){RESETARM='replace';const ta=document.querySelector('[data-act=paste]'),keep=ta&&ta.value;rerender();const t2=document.querySelector('[data-act=paste]');if(t2&&keep)t2.value=keep;return}
    doImport(txt,a);IMPORT=null}
  else if(a==='frase'){FROFF++;rerender()}
  else if(a==='anim'&&window.S4FX){S4FX.toggle();toast(S4FX.off()?'Animações desligadas.':'Animações ligadas.');rerender()}
  else if(a==='ob-prev'||a==='ob-next'){OBOFF+=a==='ob-next'?1:-1;setLogo();rerender()}
  else if(a==='ob-fix'||a==='ob-pin'){const id=a==='ob-pin'?b.dataset.ob:obraHoje().id,cur=obraPin();try{if(cur===id)localStorage.removeItem(OBK);else localStorage.setItem(OBK,id)}catch(e){toast('Não consegui guardar neste navegador.')}OBOFF=0;toast(cur===id?'A obra do início volta a mudar todo dia.':'Obra fixada no início.');setLogo();rerender()}
  else if(a==='install'&&installEvt){installEvt.prompt();installEvt=null}
  else if(a==='unck'){D.CHECK.forEach((c,i)=>put('chk-'+i,{on:false}));rerender()}
  else if(a==='wipe'){if(RESETARM!=='wipe'){RESETARM='wipe';rerender();return}RESETARM=null;Object.keys(S).forEach(drop);REV=null;GAME=null;SIM=null;toast('Progresso apagado.');route()}
}
document.addEventListener('change',e=>{
  const t=e.target,ds=t.dataset;
  if(t.name==='fil'&&t.closest('[data-form=sim]')){SIMCFG.fil=t.value;const E=n=>t.form.elements[n];SIMCFG.escopo=E('escopo').value;SIMCFG.n=+E('n').value;SIMCFG.min=+E('min').value;rerender();return}
  if(ds.osi!==undefined&&OS){const i=+ds.osi;t.checked?OS.ticks.add(i):OS.ticks.delete(i);return}
  if(ds.date!==undefined){if(t.value&&!okDate(t.value))return;put(ds.date,{dt:t.value});toast(t.value?'Data salva: '+fmt(t.value):'Data removida')}
  else if(ds.note!==undefined)put(ds.note,{nt:t.value});
  else if(ds.ck)put(ds.ck,{on:t.checked});
  else if(ds.act==='file'&&t.files&&t.files[0]){const f=t.files[0];if(f.size>5e6)return toast('Arquivo grande demais para ser um backup.');f.text().then(x=>{IMPORT=x;toast('Arquivo carregado. Agora escolha "Juntar" ou "Substituir".')})}
});
let noteT=0;
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.diario!==undefined){CK[today()]=Object.assign({},ckToday(),{txt:t.value.slice(0,4000)});ckSave()}
  if(t.dataset.note!==undefined){clearTimeout(noteT);noteT=setTimeout(()=>put(t.dataset.note,{nt:t.value}),600)}
  if(t.id==='q'){clearTimeout(qT);qT=setTimeout(()=>{const v=t.value.trim();if(v.length>=2)location.replace('#/busca/'+encodeURIComponent(v));else if(!v&&location.hash.startsWith('#/busca'))history.back()},250)}});
let qT=0;
document.addEventListener('submit',e=>{const f=e.target;
  if(f.id==='search'){e.preventDefault();const v=f.q.value.trim();if(v)location.hash='#/busca/'+encodeURIComponent(v);return}
  if(f.dataset.form==='exam'){e.preventDefault();const n=f.n.value.trim(),d=f.d.value;if(!n||!okDate(d))return toast('Preencha o nome e a data da prova.');put('exam-'+Date.now(),{name:n.slice(0,120),date:d});toast('Prova adicionada: '+n);rerender()}
  if(f.dataset.form==='sim'){e.preventDefault();const E=n=>f.elements[n];SIMCFG.escopo=E('escopo').value;SIMCFG.n=+E('n').value;SIMCFG.min=+E('min').value;SIMCFG.fil=E('fil')?E('fil').value:'todas';simStart()}
});
document.addEventListener('keydown',e=>{
  if(GAME&&GAME.tipo==='vf'&&!GAME.end&&location.hash.startsWith('#/jogo/vf')&&!e.target.closest('input,textarea,select')){const k=e.key.toLowerCase();
    if(GAME.ans==null&&(k==='v'||k==='f')){e.preventDefault();vfAnswer(k==='v')}else if(GAME.ans!=null&&(k===' '||k==='enter')){e.preventDefault();vfNext()}return}
  if(REV&&!REV.end&&location.hash.startsWith('#/revisao')&&!e.target.closest('input,textarea,select,button,a')){
    if(e.key===' '&&!REV.show){e.preventDefault();REV.show=true;fx('.qz.rv .qa','fx-in');rerender()}else if(REV.show&&(e.key==='1'||e.key==='2')){e.preventDefault();fx('.qz.rv','fx-next');fx('#app .bar',e.key==='1'?'fx-ok':'fx-bad');revAnswer(e.key==='1')}return}
  if(!SIM||SIM.end||!location.hash.startsWith('#/simulado')||e.target.closest('input,textarea,select'))return;
  if(e.key===' '&&!SIM.show){e.preventDefault();SIM.show=true;fx('#app .qz .qa','fx-in');rerender()}
  else if(SIM.show&&(e.key==='1'||e.key==='2')){const b=document.querySelector(`[data-sim="${e.key==='1'?1:0}"]`);if(b)b.click()}
});
window.addEventListener('hashchange',()=>{RESETARM=null;route()});
window.addEventListener('online',()=>{document.getElementById('net').textContent='';toast('Conectado de novo.')});
window.addEventListener('offline',()=>{document.getElementById('net').textContent='offline';toast('Sem internet: a plataforma continua funcionando e salvando neste aparelho.')});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
if(!navigator.onLine)document.getElementById('net').textContent='offline';
/* busca: mantém o campo com o termo da rota */
{const sb=document.getElementById('sbtn'),hd=document.querySelector('.hd');if(sb)sb.addEventListener('click',()=>{const o=hd.classList.toggle('s-open');sb.setAttribute('aria-expanded',o);if(o)document.getElementById('q').focus()});if(location.hash.startsWith('#/busca')){hd.classList.add('s-open');sb.setAttribute('aria-expanded','true')}}
{const rm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};let tk=0;window.addEventListener('scroll',()=>{if(tk||rm.matches)return;tk=requestAnimationFrame(()=>{tk=0;const y=window.scrollY;document.querySelectorAll('.kb').forEach(k=>k.style.setProperty('--py',Math.min(y*.25,140).toFixed(1)+'px'))})},{passive:true})}
window.addEventListener('hashchange',()=>{const q=document.getElementById('q');if(q&&!location.hash.startsWith('#/busca')&&document.activeElement!==q)q.value=''});
{const m=location.hash.match(/^#\/busca\/(.*)/);if(m)try{document.getElementById('q').value=decodeURIComponent(m[1])}catch(e){}}

/* ---------- Slide Tests (js/slides.js) e foto da tela (js/foto.js) ---------- */
if(window.S4SLIDES)S4SLIDES.init({get,putSoft,flushKey:k=>{if(PEND.has(k))sendOne(k)},toast});
if(window.S4FLASH)S4FLASH.init({get,grade,isDue,FIX,esc,toast,qbadge,quizCard,qfBar,qfOk,qf:()=>QF[location.hash]||'todas',rerender:()=>rerender(),rebuild:()=>{if(loaded)buildQS()}});
if(window.S4DUV)S4DUV.init({esc,toast,rerender:()=>rerender(),lessons:()=>LESSONS,cont:id=>CONT[id],matNome:a=>MATBY[a]?MATBY[a].name:''});
if(window.S4MC)S4MC.init({get,grade,esc,toast,qbadge,FC:()=>FC,aula:id=>BYID[id],matNome:a=>MATBY[a]?MATBY[a].name:'',rerender:()=>rerender()});
if(window.FOTO){FOTO.nome='S4';FOTO.aviso=toast}

/* ---------- Acervo (js/acervo.js): documentos, cartas com imagem e provas clicáveis ---------- */
if(window.S4ACERVO)S4ACERVO.init({get,put,putSoft,grade,esc,toast,today,qbadge,newMax,items:()=>ALL,rerender:()=>rerender(),rebuild:()=>{if(loaded)buildQS()},
  simGo:(pool,n,label,lim)=>{if(simBegin(pool,n,label,lim))location.hash==='#/simulado'?route():location.hash='#/simulado'}});

/* ---------- Modo aula (js/aula.js) ---------- */
if(window.S4AULA)S4AULA.init({get,put,putSoft,drop,flushKey:k=>{if(PEND.has(k))sendOne(k)},S:()=>S,QS:()=>QS,esc,toast,today,fmt,quizCard,MAT,MATBY,rerender:()=>rerender(),rebuild:()=>{if(loaded)buildQS()},
  simGo:(pool,n,label,lim)=>{if(simBegin(pool,n,label,lim))location.hash==='#/simulado'?route():location.hash='#/simulado'}});

/* ---------- carregar conteúdo ---------- */
route();
Promise.all([
  fetch('conteudo/aulas.json').then(r=>r.ok?r.json():{}).catch(()=>({})),
  fetch('conteudo/treinos.json').then(r=>r.ok?r.json():[]).catch(()=>[])
]).then(([a,t])=>{
  CONT=a&&typeof a==='object'&&!Array.isArray(a)?a:{};
  TREINOS=Array.isArray(t)?t.filter(x=>x&&x.id&&Array.isArray(x.questoes)):[];
  buildQS();loaded=true;
  if(!Object.keys(CONT).length)toast('Não consegui carregar os resumos. Verifique a internet e recarregue.');
  rerender();
});

/* ---------- sincronização com a conta (só dentro do claude.ai) ----------
   Cada registro é um documento em data/users/<id>/ (privado). Ao juntar, vale o registro com a hora (ts) mais nova;
   o que só existe neste aparelho sobe; o que foi apagado em outro aparelho sai daqui também. */
(async()=>{
  if(!window.claude||!window.claude.use)return;
  const slow=setTimeout(()=>{if(!col)setSync('Ainda conectando à sua conta. Enquanto isso, cada resposta fica salva neste aparelho e sobe depois.')},10000);
  try{
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    if(!db||!user){clearTimeout(slow);return}const id=await user.id();if(!id){clearTimeout(slow);return}
    const c=db.collection('data/users/'+id);let SEEN=null;
    c.onSnapshot(snap=>{
      const live=!(snap.metadata&&snap.metadata.fromCache);
      if(!live&&!snap.docs.length)return;
      const remote={};snap.docs.forEach(d=>{const v=d.data();if(v&&v.k)remote[v.k]=v});
      let ch=false;
      if(live&&SEEN)for(const k of SEEN)if(!remote[k]&&S[k]&&!PEND.has(k)){delete S[k];ch=true}
      for(const k in remote){const r=remote[k],l=S[k];if(PEND.has('-'+k))continue;
        if(!l||(r.ts||0)>(l.ts||0)||(!r.ts&&!l.ts&&JSON.stringify(r)!==JSON.stringify(l))){S[k]=Object.assign({},r);ch=true}
        else if((l.ts||0)>(r.ts||0))PEND.add(k)}
      if(live){
        if(!SEEN)for(const k in S)if(!remote[k])PEND.add(k);
        SEEN=new Set(Object.keys(remote));
        if(!col){col=c;clearTimeout(slow)}
        savePend();flush();
        setSync('Progresso sincronizado com sua conta: cada resposta é salva na hora e aparece igual no celular e no computador.');
      }
      if(ch){saveLocal();if(loaded)buildQS();const a=document.activeElement;if(!(a&&a.matches('input,textarea,select')))rerender()}
    },()=>{clearTimeout(slow);setSync('Sem sincronização agora; o progresso fica salvo neste aparelho.')});
  }catch(e){clearTimeout(slow)}
})();
window.addEventListener('online',flush);
/* ao trocar de aba, bloquear o celular ou fechar: guarda a bateria em andamento */
const saveRuns=()=>{try{if(SIM&&!SIM.end){if(location.hash.startsWith('#/simulado')&&!SIM.pausedAt){SIM.pausedAt=Date.now();simSave()}else simSave()}if(REV&&!REV.end)revSave();if(GAME&&!GAME.end)gameRun()}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveRuns();else if(SIM&&!SIM.end&&SIM.pausedAt&&location.hash.startsWith('#/simulado')){const d=Date.now()-SIM.pausedAt;SIM.t0+=d;SIM.qt0+=d;SIM.pausedAt=0}});
window.addEventListener('pagehide',saveRuns);

/* ---------- PWA (fora do claude.ai) ---------- */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&!/claude|anthropic/.test(location.hostname)){
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
window.S4APP={route,get,put,S:()=>S,QS:()=>QS,FC:()=>FC};
})();
