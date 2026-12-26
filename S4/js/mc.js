/* Questões de múltipla escolha (#/questoes), montadas a partir do material da plataforma:
   - Aulas: cada flashcard do resumo ("Termo: explicação") vira uma questão; as alternativas erradas são
     outros termos (ou explicações) da mesma aula, para confundir de verdade.
   - Slide Tests: cada carta com imagem (js/flash.js) vira uma questão de 4 alternativas; as erradas são
     respostas do mesmo tipo (outro nervo, outra raiz, outro sinal…).
   As alternativas são sorteadas sempre do mesmo jeito para cada questão (semente pela chave).
   Cada resposta fica salva (chave mc-…) e conta no desempenho do dia. */
(()=>{
  let A=null,S=null;
  const LET='ABCD';
  const esc=s=>A.esc(s);
  const nrm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const core=s=>nrm(String(s).split(/[:;(]/)[0]);
  const hs=t=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
  const rng=seed=>()=>{seed=Math.imul(seed^seed>>>15,2246822507)^Math.imul(seed^seed>>>13,3266489909);return ((seed^=seed>>>16)>>>0)/4294967296};
  const mix=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const parece=(a,b)=>{const x=core(a),y=core(b);return !x||!y||x===y||x.includes(y)||y.includes(x)||nrm(a)===nrm(b)};
  const nc=s=>(String(s).match(/\bNC\s+([IVX]+)/g)||[]).join(',');
  /* escolhe 3 erradas diferentes da certa e entre si */
  function erradas(certa,pool,r){const out=[];for(const p of mix(pool,r)){if(out.length===3)break;if(parece(p,certa)||out.some(o=>parece(o,p)))continue;if(nc(certa)&&nc(p)&&nc(p).split(',').some(v=>nc(certa).includes(v)))continue;out.push(p)}return out}

  /* ---------- questões das aulas, a partir dos flashcards ---------- */
  function deAulas(){
    const FC=A.FC().filter(x=>x.id&&x.tipo==='Flashcard'&&!x.fi),porAula={};
    FC.forEach(x=>(porAula[x.id]=porAula[x.id]||[]).push(x));
    const qs=[];
    for(const id in porAula){const xs=porAula[id];if(xs.length<4)continue;
      for(const x of xs){const r=rng(hs(x.key)),irm=xs.filter(o=>o.key!==x.key);
        const sec=irm.filter(o=>o.ctx===x.ctx);
        /* termo nas alternativas quando são curtos; senão a explicação */
        const termo=x.q.length<=60&&irm.filter(o=>o.q.length<=60).length>=3;
        let certa,pool,enun;
        if(termo){certa=x.q;pool=(sec.length>=3?sec:irm).map(o=>o.q);if(erradas(certa,pool,rng(1)).length<3)pool=irm.map(o=>o.q);enun=`${x.ctx?x.ctx+': ':''}a que corresponde a descrição abaixo?`}
        else{certa=x.r;pool=(sec.length>=3?sec:irm).map(o=>o.r);if(erradas(certa,pool,rng(1)).length<3)pool=irm.map(o=>o.r);enun=`${x.ctx?x.ctx+' · ':''}${x.q}: qual alternativa está correta?`}
        const er=erradas(certa,pool,r);if(er.length<3)continue;
        const ops=mix([certa,...er],r);
        qs.push({key:'mc-'+x.key,base:x,enun,txt:termo?x.r:'',ops,c:ops.indexOf(certa),a:x.a,mod:x.mod,id:x.id,src:x.src,href:x.href,exp:`${x.q}: ${x.r}`})}}
    return qs;
  }
  /* ---------- questões dos Slide Tests, a partir das cartas com imagem ---------- */
  function deSlides(){
    if(!window.S4FLASH||!S4FLASH.items().length)return [];
    const xs=S4FLASH.items().filter(x=>x.fi.o),ex=S4FLASH.extra()||{},qs=[];
    for(const x of xs){const c=x.fi,r=rng(hs(x.key));
      let pool=xs.filter(o=>o.key!==x.key&&o.fi.cat===c.cat).map(o=>o.fi.o).concat(ex[c.cat]||[],MAIS[c.cat]||[]);
      /* primeiro as do mesmo jeito (Grau x Grau, mMRC x mMRC, Teste x Teste), depois o resto da categoria */
      const p1=nrm(c.o).split(' ')[0],igual=pool.filter(o=>nrm(o).split(' ')[0]===p1);
      let er=igual.length>=3?erradas(c.o,igual,r):[];
      if(er.length<3)er=er.concat(erradas(c.o,pool.filter(o=>!er.includes(o)),r).filter(o=>!er.some(e=>parece(e,o)))).slice(0,3);
      if(er.length<3)er=er.concat(erradas(c.o,xs.filter(o=>o.key!==x.key&&!er.includes(o.fi.o)).map(o=>o.fi.o),r).filter(o=>!er.some(e=>parece(e,o)))).slice(0,3);
      if(er.length<3)continue;
      const ops=mix([c.o,...er],r);
      qs.push({key:'mc-'+x.key,base:x,enun:c.t?x.q:'Qual é a resposta para a imagem?',img:1,ops,c:ops.indexOf(c.o),a:'sm',mod:x.mod,g:c.g,src:x.src,href:'#/cartas/'+c.g,exp:'',fe:1})}
    return qs;
  }
  const MAIS={grau:['Grau 2','Grau 4','mMRC 0','mMRC 2','mMRC 4','Tipo 1: constipação grave','Tipo 4: normal','Tipo 6: diarreia leve','Classe II da NYHA','Classe III da NYHA']};
  let CACHE=null,CK='';
  function todas(){const k=A.FC().length+':'+(window.S4FLASH?S4FLASH.items().length:0);if(CACHE&&CK===k)return CACHE;CK=k;CACHE=deAulas().concat(deSlides());return CACHE}

  /* ---------- fontes ---------- */
  const FONTES=[['tudo','Tudo'],['m1','Módulo I'],['m2','Módulo II'],['fc','Farmacoclínica'],['afp','AFP'],['sm','Semiologia'],['dp','Psicopatologia'],['st1','Slide Test 1'],['st2','Slide Test 2']];
  function filtra(f){const xs=todas();if(!f||f==='tudo')return xs;
    if(f.startsWith('aula-'))return xs.filter(x=>x.id===f.slice(5));
    if(f==='st1'||f==='st2')return xs.filter(x=>x.g===f);
    if(/^m\d$/.test(f))return xs.filter(x=>x.mod===f);
    return xs.filter(x=>x.a===f)}
  const est=x=>{const s=A.get(x.key);return !s.at?'nova':s.v===1?'certa':'errada'};
  const nomeF=f=>f&&f.startsWith('aula-')?(A.aula(f.slice(5))||{}).t||'Aula':(FONTES.find(x=>x[0]===f)||FONTES[0])[1];

  function comeca(f,n,modo){
    let xs=filtra(f);
    if(modo==='erros')xs=xs.filter(x=>est(x)==='errada');else if(modo==='novas')xs=xs.filter(x=>est(x)==='nova');
    if(!xs.length){A.toast(modo==='erros'?'Nenhuma questão errada nesta fonte.':'Nenhuma questão nesta fonte.');return}
    const r=Math.random;xs=mix(xs,r).slice(0,n);
    S={f,n,modo,q:xs.map(x=>x.key),i:0,esc:null,res:[],end:false};
    location.hash==='#/questoes/fazer'?A.rerender():location.hash='#/questoes/fazer';
  }

  const cab=x=>`<p class="crumb"><a href="#/">Início</a> › <a href="#/questoes">Questões</a>${x?' › '+x:''}</p>`;
  function pgInicio(f0){
    const xs=todas(),f=f0||'tudo';
    const chips=FONTES.map(([v,t])=>{const ys=filtra(v);return ys.length?`<button class="f" data-mc="f" data-v="${v}" aria-pressed="${v===f}">${t} <small>${ys.length}</small></button>`:''}).join('');
    const ys=filtra(f),ok=ys.filter(x=>est(x)==='certa').length,er=ys.filter(x=>est(x)==='errada').length,nv=ys.length-ok-er;
    return {title:'Questões de múltipla escolha',html:`<section class="sec">${cab()}<h1>Questões de múltipla escolha</h1>
    <p class="lead">${xs.length} questões feitas a partir dos resumos das aulas e dos Slide Tests. Quatro alternativas, correção na hora e a explicação logo abaixo.</p>
    <p class="note">As alternativas erradas vêm do mesmo assunto (outros conceitos da mesma aula, outro nervo, outra raiz, outro sinal), para treinar a diferença entre eles.</p>
    <h2>De onde</h2><div class="filters" role="group" aria-label="Fonte das questões">${f.startsWith('aula-')?`<button class="f" aria-pressed="true">${esc(nomeF(f))} <small>${ys.length}</small></button>`:''}${chips}</div>
    <p class="note">${esc(nomeF(f))}: ${ys.length} questões · ${nv} inéditas · ${ok} certas · ${er} erradas na última vez</p>
    <div class="links mcgo">${[10,20,30].map((n,i)=>`<button class="${i?'cbtn':'btn gold'}" data-mc="go" data-f="${f}" data-n="${n}">${n} questões</button>`).join('')}<button class="cbtn" data-mc="go" data-f="${f}" data-n="20" data-m="erros"${er?'':' disabled'}>Refazer as erradas · ${er}</button><button class="cbtn" data-mc="go" data-f="${f}" data-n="20" data-m="novas"${nv?'':' disabled'}>Só inéditas</button></div>
    <p class="note">Questões geradas do material da plataforma: se alguma ficar ambígua, a explicação mostra o conteúdo original para conferir.</p></section>`};
  }
  let FSEL='tudo';
  function pgFazer(){
    if(!S)return pgInicio(FSEL);
    const by=Object.fromEntries(todas().map(x=>[x.key,x]));
    if(S.end||S.i>=S.q.length){const ok=S.res.filter(Boolean).length,n=S.res.length,pc=n?Math.round(ok/n*100):0,erros=S.q.slice(0,n).filter((k,i)=>!S.res[i]).map(k=>by[k]).filter(Boolean);
      return {title:'Resultado',html:`<section class="sec">${cab('Resultado')}<h1>${pc>=70?'Muito bem':'Resultado'}</h1><div class="sim-res"><b>${ok} de ${n}</b><span>acertos (${pc}%)</span></div>
      <div class="links"><button class="btn gold" data-mc="go" data-f="${S.f}" data-n="${S.n}">Outra rodada</button>${erros.length?`<button class="cbtn" data-mc="go" data-f="${S.f}" data-n="${S.n}" data-m="erros">Refazer as erradas</button>`:''}<a class="cbtn" href="#/questoes">Escolher outra fonte</a></div>
      ${erros.length?`<h2>Revise as que errou</h2>${erros.map(x=>`<div class="qz bad"><b>${esc(x.enun)}</b>${x.txt?`<p class="mctxt">“${esc(x.txt)}”</p>`:''}<p class="qa">Certa: ${LET[x.c]}) ${esc(x.ops[x.c])}</p>${x.exp?`<p class="fexp"><b>Por quê</b>${esc(x.exp)}</p>`:x.fe&&window.S4FLASH?S4FLASH.expl(x.base):''}<p class="qi"><a href="${x.href}">${esc(x.src)}</a></p></div>`).join('')}`:''}</section>`}}
    const x=by[S.q[S.i]];if(!x){S.i++;return pgFazer()}
    const e=S.esc,done=e!=null,b=x.base;
    return {title:'Questões',last:'Questões de múltipla escolha',html:`<section class="sec">${cab(esc(nomeF(S.f)))}
    <div class="sim-top"><span class="note" style="margin:0">Questão ${S.i+1} de ${S.q.length} · ${S.res.filter(Boolean).length} acertos</span></div><div class="bar"><i style="width:${S.i/S.q.length*100}%"></i></div>
    <div class="qz mcq${done?(e===x.c?' ok':' bad'):''}" id="q-${esc(x.key)}">${A.qbadge(x.key)}<p class="qi"><span class="chip">${esc(x.img?'Slide Test':(A.matNome(x.a)||''))}</span><a href="${x.href}">${esc(x.src)}</a></p>
    <b class="mcen">${esc(x.enun)}</b>${x.txt?`<p class="mctxt">“${esc(x.txt)}”</p>`:''}${x.img&&window.S4FLASH?S4FLASH.front(b)+S4FLASH.head(b):''}
    <div class="mcops" role="group" aria-label="Alternativas">${x.ops.map((o,i)=>`<button class="mcop${done&&i===x.c?' certa':''}${done&&i===e&&i!==x.c?' errada':''}" data-mc="op" data-i="${i}"${done?' disabled':''}><i>${LET[i]}</i><span>${esc(o)}</span></button>`).join('')}</div>
    ${done?`<div class="mcexp" role="status"><p><b>${e===x.c?'Certo.':'Errado.'}</b> ${e===x.c?'':`A certa é a ${LET[x.c]}: ${esc(x.ops[x.c])}.`}</p>${x.exp?`<p class="fexp"><b>Por quê</b>${esc(x.exp)}</p>`:''}${x.fe&&window.S4FLASH?S4FLASH.expl(b):''}</div>
    <div class="row">${window.S4DUV?S4DUV.botao('Questão de múltipla escolha ('+x.src+'). '+x.enun+(x.txt?' “'+x.txt+'”':'')+(x.img?' Pergunta da imagem: '+b.q:'')+' Alternativas: '+x.ops.map((o,i)=>LET[i]+') '+o).join('; ')+'. Certa: '+LET[x.c]+'. Eu marquei: '+LET[e]+'. '+(x.exp||(b.fi&&b.fi.e)||'')):''}<button class="btn" data-mc="next">${S.i+1<S.q.length?'Próxima':'Ver resultado'} <span class="kbd">espaço</span></button></div>`:'<p class="note">Toque na alternativa (ou use as teclas 1 a 4).</p>'}</div>
    <div class="row" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="f" data-mc="end">Encerrar agora</button><span class="note salvo">Cada resposta já fica salva.</span></div></section>`};
  }
  function escolhe(i){if(!S||S.esc!=null||S.end)return;const x=todas().find(y=>y.key===S.q[S.i]);if(!x)return;S.esc=i;const ok=i===x.c;S.res[S.i]=ok;A.grade(x.key,ok);A.rerender()}
  function prox(){if(!S||S.esc==null)return;S.i++;S.esc=null;A.rerender();window.scrollTo({top:0,behavior:'instant'})}
  document.addEventListener('click',ev=>{const b=ev.target.closest('[data-mc]');if(!b||!A)return;const a=b.dataset.mc;
    if(a==='f'){FSEL=b.dataset.v;location.hash==='#/questoes'?A.rerender():location.hash='#/questoes'}
    else if(a==='go')comeca(b.dataset.f,+b.dataset.n,b.dataset.m);
    else if(a==='op')escolhe(+b.dataset.i);
    else if(a==='next')prox();
    else if(a==='end'&&S){S.end=true;A.rerender()}});
  document.addEventListener('keydown',ev=>{if(!S||S.end||location.hash!=='#/questoes/fazer'||ev.target.closest('input,textarea,select,dialog')||ev.metaKey||ev.ctrlKey||ev.altKey)return;
    if(S.esc==null&&/^[1-4]$/.test(ev.key)){ev.preventDefault();escolhe(+ev.key-1)}
    else if(S.esc!=null&&(ev.key===' '||ev.key==='Enter')){ev.preventDefault();prox()}});

  window.S4MC={init(a){A=a},n:f=>A?filtra(f).length:0,
    page(a,b){if(a==='fazer')return pgFazer();if(a==='aula'&&b){FSEL='aula-'+b;return pgInicio(FSEL)}if(a&&FONTES.some(x=>x[0]===a)){FSEL=a;return pgInicio(a)}return pgInicio(FSEL)}};
})();
