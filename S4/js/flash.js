/* Flashcards com imagem, feitos a partir dos Slide Tests: a frente é a tela da pergunta e o verso a da resposta (recortadas),
   ou o texto, nos decks em que a pergunta é só texto. Os cards entram na revisão espaçada da plataforma (mesmas regras).
   Os dados ficam em slides/flash.json e as imagens vêm dos pacotes dos Slide Tests (js/slides.js). */
(()=>{
  const GR={st1:{t:'Slide Test 1',s:'Semiologia do M1',mod:'m1'},st2:{t:'Slide Test 2',s:'Semiologia do M2',mod:'m2'}};
  const NOME={treino:'Treino Slide Test 1',completo:'Slide test completo','simulado-2':'Simulado Slide Test 1 (2.0)',monitoria:'Monitoria Slide Test 1 · quiz','monit-joyce':'Monitoria Slide Test 1','slide-teste-2':'Slide Teste 2 · 40 questões'};
  const OFF=!!window.S4OFF;
  let A=null,D=null,IT=[],BY={},erro=false,FS=null;
  const esc=s=>A.esc(s);
  const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

  function carrega(){
    if(OFF)return;
    fetch('slides/flash.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(d=>{D=d;
      IT=d.cards.map(c=>({key:c.k,q:c.q,r:c.r,tipo:'Carta com imagem',src:GR[c.g].t+' · '+(NOME[c.s]||c.s),href:'#/flash/c/'+c.k,mod:GR[c.g].mod,a:'sm',id:'bar-'+c.g,bar:c.g,noGame:1,fi:c}));
      BY=Object.fromEntries(IT.map(x=>[x.key,x]));A.rebuild();A.rerender()}).catch(e=>{erro=true;console.error('flash',e);A.rerender()});
  }

  /* recorte: [x1,y1,x2,y2] em frações da tela; o fundo é posicionado para mostrar só esse pedaço */
  function fim(s,alt,cls){
    if(!s)return '';const [d,n,c]=s,wh=(D&&D.wh[d])||[1200,676],cw=c[2]-c[0],ch=c[3]-c[1];
    const bx=cw>=.999?0:c[0]/(1-cw)*100,by=ch>=.999?0:c[1]/(1-ch)*100;
    return `<button type="button" class="fim${cls?' '+cls:''}" data-fim="${d}|${n}" aria-label="Ampliar imagem: ${esc(alt)}" style="aspect-ratio:${Math.round(wh[0]*cw)}/${Math.round(wh[1]*ch)};background-size:${(100/cw).toFixed(2)}% ${(100/ch).toFixed(2)}%;background-position:${bx.toFixed(2)}% ${by.toFixed(2)}%"></button>`;
  }
  const front=x=>{const c=x.fi;return c.t?fim(c.f,'imagem da questão','sm'):fim(c.f,x.q)};
  const expl=x=>x.fi.e?`<p class="fexp"><b>Por quê</b>${esc(x.fi.e)}</p>`:'';
  const back=x=>{const c=x.fi;return (c.t||!c.b?esc(x.r):fim(c.b,x.r)+`<span class="vh">${esc(x.r)}</span>`)+expl(x)};
  const head=x=>x.fi&&!x.fi.t?`<span class="vh">${esc(x.q)}</span>`:'';

  /* as imagens chegam depois do HTML: preenche cada .fim nova */
  const enche=()=>{if(!window.S4SLIDES||!S4SLIDES.pega)return;document.querySelectorAll('.fim:not([data-ok])').forEach(el=>{el.dataset.ok='1';const [d,n]=el.dataset.fim.split('|');
    S4SLIDES.pega(d,+n).then(u=>{el.style.backgroundImage=`url("${u}")`;el.classList.add('on')},()=>{el.classList.add('falhou');el.textContent='Imagem não carregou. Toque para tentar de novo.';delete el.dataset.ok})})};
  new MutationObserver(()=>enche()).observe(document.documentElement,{childList:true,subtree:true});

  /* ampliar: a tela inteira, sem recorte, com zoom ao tocar */
  function amplia(d,n){
    const g=document.createElement('dialog');g.className='slf fimz';g.setAttribute('aria-label','Imagem ampliada');
    g.innerHTML=`<div class="slf-t"><b>Toque na imagem para aproximar</b><button type="button" data-fz="x">Fechar</button></div><div class="slf-v" tabindex="0"><img alt="Tela original do slide"></div>`;
    const v=g.querySelector('.slf-v'),im=v.querySelector('img');let z=false;
    S4SLIDES.pega(d,n).then(u=>im.src=u,()=>A.toast('A imagem não carregou.'));
    im.addEventListener('click',e=>{const r=im.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;z=!z;im.classList.toggle('z',z);if(z){v.scrollLeft=im.offsetWidth*fx-v.clientWidth/2;v.scrollTop=im.offsetHeight*fy-v.clientHeight/2}});
    g.addEventListener('click',e=>{if(e.target.closest('[data-fz=x]')||e.target===g)g.close()});
    const sai=()=>g.close();window.addEventListener('hashchange',sai);
    g.addEventListener('close',()=>{window.removeEventListener('hashchange',sai);g.remove()});
    document.body.appendChild(g);g.showModal();
  }

  const doG=g=>IT.filter(x=>x.fi.g===g);
  const est=x=>{const s=A.get(x.key);return !s.at?'nova':s.v===1?'certa':'errada'};
  function conta(g){const xs=doG(g);return {n:xs.length,hoje:xs.filter(A.isDue).length,nov:xs.filter(x=>est(x)==='nova').length,err:xs.filter(x=>est(x)==='errada').length,fix:xs.filter(x=>(A.get(x.key).st||0)>=A.FIX).length}}
  const NOVOS=20;

  function comeca(g,modo){
    const xs=doG(g);let q;
    if(modo==='erros')q=sh(xs.filter(x=>est(x)==='errada'));
    else if(modo==='todos')q=sh(xs);
    else if(modo==='novos')q=xs.filter(x=>est(x)==='nova').slice(0,NOVOS);
    else q=sh(xs.filter(A.isDue)).concat(xs.filter(x=>est(x)==='nova').slice(0,NOVOS));
    if(!q.length){A.toast('Nenhuma carta para estudar nesse modo agora.');return}
    FS={g,modo,q:q.map(x=>x.key),i:0,show:false,ok:0,bad:0,end:false};
    location.hash==='#/flash/'+g+'/estudar'?A.rerender():location.hash='#/flash/'+g+'/estudar';
  }

  const cab=(g,extra)=>`<p class="crumb"><a href="#/">Início</a> › <a href="#/cartas">Cartas</a>${g?` › <a href="#/cartas/${g}">${GR[g].t}</a>`:''}${extra?' › '+extra:''}</p>`;
  const semDados=()=>OFF?'<p class="warn">As cartas com imagem usam as telas dos Slide Tests e ficam só na plataforma on-line. Este arquivo off-line tem os flashcards em texto das aulas.</p>':erro?'<p class="warn">As cartas não carregaram. Verifique a internet e abra a página de novo.</p>':'<p class="empty">Carregando as cartas…</p>';

  function lista(){
    return {title:'Flashcards com imagem',html:`<section class="sec">${cab()}<h1>Flashcards com imagem</h1><p class="note">Feitos a partir dos Slide Tests e das monitorias: a imagem na frente, a resposta no verso. O que você responder entra na revisão espaçada da plataforma: errou, volta amanhã; acertou, volta em 3, 7, 15 dias…</p>
    ${!D?semDados():`<div class="fdecks">${Object.keys(GR).map(g=>{const c=conta(g),pc=c.n?Math.round(c.fix/c.n*100):0;return `<article class="fdeck"><header><small>${GR[g].s}</small><h2>${GR[g].t}</h2></header>
      <p class="note">${c.n} cards · ${c.nov} novos · ${c.err} errados · ${pc}% fixado</p><span class="bar" role="img" aria-label="${pc}% fixado"><i style="width:${pc}%"></i></span>
      <div class="links"><button class="btn gold" data-fs="go" data-g="${g}" data-m="hoje">Estudar${c.hoje+Math.min(c.nov,NOVOS)?` · ${c.hoje+Math.min(c.nov,NOVOS)}`:''}</button><a class="cbtn" href="#/flash/${g}">Opções e lista</a></div></article>`}).join('')}</div>`}
    <p class="note">Material de turmas anteriores: confira sempre com a aula. Para ver a prova inteira, abra os <a href="#/slides">Slide Tests</a>.</p></section>`};
  }

  function deck(g){
    const t=GR[g];if(!D)return {title:t.t,html:`<section class="sec">${cab(g)}<h1>Cartas · ${t.t}</h1>${semDados()}</section>`};
    const c=conta(g),f=A.qf(),xs=doG(g).filter(x=>A.qfOk(x,f));
    return {title:'Cartas · '+t.t,last:'Cartas · '+t.t,html:`<section class="sec">${cab(g)}<h1>Cartas com imagem · ${t.t}</h1><p class="note">${t.s} · ${c.n} cartas, sem as repetidas entre os arquivos · ${c.hoje} para revisar hoje · ${c.nov} novos · ${c.err} errados</p>
    <div class="links fmodos"><button class="btn gold" data-fs="go" data-g="${g}" data-m="hoje">Estudar hoje · ${c.hoje} revisões + ${Math.min(c.nov,NOVOS)} novos</button><button class="cbtn" data-fs="go" data-g="${g}" data-m="erros"${c.err?'':' disabled'}>Só os que errei · ${c.err}</button><button class="cbtn" data-fs="go" data-g="${g}" data-m="novos"${c.nov?'':' disabled'}>Só novos</button><button class="cbtn" data-fs="go" data-g="${g}" data-m="todos">Todos, embaralhados</button>${window.S4MC?`<a class="cbtn" href="#/questoes/${g}">Como múltipla escolha</a>`:''}</div>
    <h2>Todas as cartas</h2>${A.qfBar(doG(g),f)}<div class="flist">${xs.map((x,i)=>A.quizCard(x.key,i+1,x)).join('')||'<p class="empty">Nenhuma carta neste filtro.</p>'}</div></section>`};
  }

  function estudo(g){
    const t=GR[g];
    if(!D)return deck(g);
    if(!FS||FS.g!==g)return {title:'Cartas',html:`<section class="sec">${cab(g,'Estudar')}<h1>Cartas · ${t.t}</h1><p class="empty">Nenhuma sessão aberta.</p><p><button class="btn gold" data-fs="go" data-g="${g}" data-m="hoje">Começar</button></p></section>`};
    if(FS.end||FS.i>=FS.q.length){const n=FS.ok+FS.bad;
      return {title:'Fim da sessão',html:`<section class="sec">${cab(g,'Estudar')}<h1>Sessão concluída</h1><div class="sim-res"><b>${FS.ok} de ${n}</b><span>acertos</span></div><p class="note">${FS.bad?`Os ${FS.bad} que você errou voltam amanhã na revisão.`:'Nenhum erro nesta sessão.'} Os outros voltam conforme a revisão espaçada.</p>
      <div class="links"><a class="btn gold" href="#/cartas/${g}">Voltar ao baralho</a>${conta(g).nov?`<button class="cbtn" data-fs="go" data-g="${g}" data-m="novos">Mais ${NOVOS} novos</button>`:''}${FS.bad?`<button class="cbtn" data-fs="go" data-g="${g}" data-m="erros">Refazer os errados</button>`:''}</div></section>`};}
    const x=BY[FS.q[FS.i]];if(!x){FS.i++;return estudo(g)}
    const c=x.fi;
    return {title:'Cartas · '+t.t,last:'Cartas · '+t.t,html:`<section class="sec">${cab(g,'Estudar')}
    <div class="sim-top"><span class="note" style="margin:0">${FS.i+1} de ${FS.q.length} · ${FS.ok} acertos · ${FS.bad} erros</span></div><div class="bar"><i style="width:${FS.i/FS.q.length*100}%"></i></div>
    <div class="qz rv fcard" id="q-${esc(x.key)}" style="--c:var(--sm)">${A.qbadge(x.key)}<p class="qi"><span class="chip">${esc(t.t)}</span>${esc(NOME[c.s]||c.s)} · <a href="#/slides/${c.s}/${c.f?c.f[1]:c.b?c.b[1]:1}">ver a tela original</a></p>
    ${c.t?`<b>${esc(x.q)}</b>`:''}${front(x)}${head(x)}
    ${FS.show?`<div class="qa">${back(x)}</div><div class="row"><button class="btn" data-fs="1">Acertei <span class="kbd">1</span></button><button class="btn ghost" data-fs="0">Errei <span class="kbd">2</span></button>${window.S4DUV?S4DUV.botao('Carta do '+(NOME[x.fi.g]||'Slide Test')+'. Pergunta: '+x.q+' Resposta: '+(x.fi.o||x.r)+(x.fi.e?' Explicação: '+x.fi.e:'')):''}</div>`
    :`<div class="row"><button class="btn" data-fs="show">Mostrar resposta <span class="kbd">espaço</span></button></div>`}</div>
    <div class="row" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><button class="f" data-fs="end">Encerrar agora</button><span class="note salvo">Cada resposta já fica salva.</span></div></section>`};
  }

  function um(k){const x=BY[k];if(!D)return {title:'Carta',html:`<section class="sec">${cab()}${semDados()}</section>`};if(!x)return null;
    return {title:'Carta',html:`<section class="sec">${cab(x.fi.g,'Carta')}<h1>Carta · ${GR[x.fi.g].t}</h1>${A.quizCard(x.key,0,x)}<p><a class="cbtn" href="#/cartas/${x.fi.g}">Ver o baralho</a></p></section>`}}

  const resp=ok=>{const x=BY[FS.q[FS.i]];if(!x)return;A.grade(x.key,ok);ok?FS.ok++:FS.bad++;FS.i++;FS.show=false;A.rerender();window.scrollTo({top:0,behavior:'instant'})};
  document.addEventListener('click',e=>{
    const z=e.target.closest('[data-fim]');if(z&&!z.classList.contains('falhou')){e.preventDefault();const [d,n]=z.dataset.fim.split('|');amplia(d,+n);return}
    if(z){z.classList.remove('falhou');z.textContent='';enche();return}
    const b=e.target.closest('[data-fs]');if(!b)return;const a=b.dataset.fs;
    if(a==='go')comeca(b.dataset.g,b.dataset.m);
    else if(!FS)return;
    else if(a==='show'){FS.show=true;A.rerender()}
    else if(a==='1'||a==='0')resp(a==='1');
    else if(a==='end'){FS.end=true;A.rerender()}
  });
  document.addEventListener('keydown',e=>{if(!FS||FS.end||!/^#\/flash\/st\d\/estudar/.test(location.hash)||e.target.closest('input,textarea,select,dialog')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(!FS.show&&(e.key===' '||e.key==='Enter')){e.preventDefault();FS.show=true;A.rerender()}
    else if(FS.show&&(e.key==='1'||e.key==='2')){e.preventDefault();resp(e.key==='1')}});

  window.S4FLASH={
    init(a){A=a;carrega()},
    items:()=>IT,front,back,head,expl,extra:()=>D&&D.extra,
    deckDoMod:m=>Object.keys(GR).find(g=>GR[g].mod===m),
    n:g=>D?doG(g).length:0,
    has:g=>!!GR[g],
    page(a,b,c){if(!a)return window.S4ACERVO?S4ACERVO.page(['cartas']):lista();if(a==='c')return um(b);if(!GR[a])return null;return b==='estudar'?estudo(a):deck(a)}
  };
})();
