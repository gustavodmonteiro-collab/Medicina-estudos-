/* Acervo da Plataforma S4: tudo o que antes abria fora (Notion e Drive) agora abre aqui dentro.
   - Biblioteca: PDFs do Drive viram páginas com zoom (usa o visor de js/slides.js, rotas #/slides/<id>).
   - Cartas com imagem (#/cartas): frente e verso, ligadas à revisão espaçada (volta em 1, 3, 7… dias).
   - Provas antigas clicáveis (#/provas/<id>): cada resposta salva no desempenho, como o resto da plataforma.
   - Itens do antigo Notion (#/acervo/<id>): o que já está aqui dentro e o que ainda falta trazer, sem link externo.
   Conteúdo em conteudo/acervo.json. */
(()=>{
  let A=null,DATA=null,loading=null;
  const SEL={},FLIP=new Set(),SORT={};
  const SALA={fc:['Farmacoclínica','var(--fc)','💊'],afp:['AFP','var(--afp)','🔬'],sm:['Semiologia','var(--sm)','🩺'],dp:['Psicopatologia','var(--dp)','🧠'],abs:['ABS4','var(--abs)','🏥']};
  const ORD=['fc','afp','sm','dp'];
  const LET='ABCDE';
  const e=s=>A?A.esc(s):String(s??'');
  const hs=t=>{let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))|0;return (h>>>0).toString(36)};

  function load(){
    if(loading)return loading;
    loading=fetch('conteudo/acervo.json').then(r=>{if(!r.ok)throw new Error('acervo '+r.status);return r.json()}).then(d=>{
      DATA=d;if(window.S4SLIDES&&S4SLIDES.add)S4SLIDES.add(d.decks,d.groups);
      if(A){A.rebuild();A.rerender()}
    }).catch(err=>{console.error(err);loading=null});
    return loading;
  }

  /* ---------- itens para a revisão, o simulado e a busca ---------- */
  const deckWh=(id,n)=>{const d=window.S4SLIDES&&S4SLIDES.deck(id);if(!d)return null;return Array.isArray(d.wh[0])?d.wh[n-1]:d.wh};
  /* os baralhos dos Slide Tests usam js/flash.js (recortes, sem repetidas, texto para a busca) */
  const FL=id=>window.S4FLASH&&S4FLASH.has(id);
  function cardsOf(b){
    if(FL(b.id))return [];
    if(b.tipo==='slide')return b.cards.map(([d,q,r,lab],i)=>({key:`ci-${b.id}-${d}-${q}`,q:'Responda olhando a imagem e vire a carta.',r:'',pk:`${d}:${q}`,rpk:`${d}:${r}`,wh:deckWh(d,q),rwh:deckWh(d,r),img:`Pergunta ${i+1} do baralho ${b.t}`,
      src:`${b.t} · ${lab}`,href:'#/cartas/'+b.id,mod:b.mod,a:b.a,id:'bar-'+b.id,bar:b.id,tipo:'Carta com imagem',noGame:1}));
    return b.cards.map(([d,n,r,src,tema])=>({key:`ci-${b.id}-${n}`,q:'Qual é o diagnóstico?',r,pk:`${d}:${n}`,wh:deckWh(d,n),img:'Imagem de '+tema,src:`${b.t} · ${tema}`,fonte:src,href:'#/cartas/'+b.id,mod:b.mod,a:b.a,id:'bar-'+b.id,bar:b.id,tipo:'Carta com imagem',noGame:1}));
  }
  const termCards=t=>t.cards.map(c=>({key:`tm-${t.id}-${hs(c.s+'|'+c.t)}`,q:c.t,r:c.d,ctx:c.s,src:t.t,href:'#/cartas/'+t.id,mod:t.mod,a:t.a,id:'bar-'+t.id,bar:t.id,tipo:'Flashcard'}));
  const provaQs=p=>p.qs.map(x=>({key:`pv-${p.id}-${x.n}`,q:`${x.n}. ${x.q}\n${x.alts.map((a,i)=>LET[i]+') '+a).join('\n')}`,r:`Letra ${LET[x.c]}: ${x.alts[x.c]}`,alts:x.alts,c:x.c,src:p.t,href:'#/provas/'+p.id,mod:p.mod,a:p.a,id:'prova-'+p.id,tipo:'Prova antiga'}));
  function items(){
    if(!DATA)return {qs:[],fc:[]};
    const fc=[];DATA.baralhos.forEach(b=>fc.push(...cardsOf(b)));DATA.termos.forEach(t=>fc.push(...termCards(t)));
    const qs=[];DATA.provas.forEach(p=>qs.push(...provaQs(p)));
    return {qs,fc};
  }
  const bars=()=>DATA?DATA.baralhos.map(b=>Object.assign({},b,FL(b.id)?{n:S4FLASH.n(b.id)||b.cards.length,sub:'A imagem da pergunta na frente e a resposta no verso, recortadas das telas dos treinos, simulados e monitorias, sem repetir as que aparecem em mais de um arquivo.'}:{n:b.cards.length})).concat(DATA.termos.map(t=>({id:t.id,t:t.t,a:t.a,mod:t.mod,sub:'Termo na frente, definição no verso. Bom para o teste de slides de achados psicopatológicos.',tipo:'termo',n:t.cards.length,src:t.src}))):[];
  const barBy=id=>bars().find(b=>b.id===id);

  /* ---------- imagens das cartas: carregam do pacote quando aparecem na tela ---------- */
  function fill(root){
    if(!window.S4SLIDES||!S4SLIDES.img)return;
    (root||document).querySelectorAll('img[data-pk]:not([src]):not([data-ld])').forEach(im=>{
      const [d,n]=im.dataset.pk.split(':');im.dataset.ld=1;
      const tenta=k=>S4SLIDES.img(d,+n).then(u=>{im.src=u;im.closest('.cimg')&&im.closest('.cimg').classList.remove('erro')}).catch(()=>{if(k<2&&loading)return loading.then(()=>tenta(k+1));im.closest('.cimg')&&im.closest('.cimg').classList.add('erro');delete im.dataset.ld});
      tenta(0);
    });
  }
  new MutationObserver(()=>fill()).observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener('click',ev=>{const im=ev.target.closest('img[data-pk]');if(!im||!im.src||ev.target.closest('a,button'))return;zoom(im)});
  function zoom(im){
    const g=document.createElement('dialog');g.className='slf acv-z';g.setAttribute('aria-label','Imagem ampliada');
    g.innerHTML=`<div class="slf-t"><b>${e(im.alt||'Imagem')}</b><button type="button" data-zx>Fechar</button></div><div class="slf-v" tabindex="0"><img alt="${e(im.alt||'')}" src="${im.src}"></div><div class="slf-c"><button type="button" data-zz="-" aria-label="Diminuir">−</button><span>100%</span><button type="button" data-zz="+" aria-label="Aumentar">+</button></div>`;
    const v=g.querySelector('.slf-v'),i=v.querySelector('img'),Z=[1,1.6,2.4,3.5];let z=0;
    const mede=()=>{const w=im.naturalWidth||800,h=im.naturalHeight||600,b=Math.min(v.clientWidth/w,v.clientHeight/h),k=b*Z[z];i.style.width=Math.round(w*k)+'px';i.style.height=Math.round(h*k)+'px';g.querySelector('.slf-c span').textContent=Math.round(Z[z]*100)+'%'};
    g.addEventListener('click',x=>{if(x.target.closest('[data-zx]'))g.close();const b=x.target.closest('[data-zz]');if(b){z=Math.max(0,Math.min(3,z+(b.dataset.zz==='+'?1:-1)));mede()}});
    v.addEventListener('dblclick',()=>{z=z?0:2;mede()});
    let ult=0;v.addEventListener('touchend',t=>{if(t.changedTouches.length!==1)return;if(Date.now()-ult<320){ult=0;t.preventDefault();z=z?0:2;mede()}else ult=Date.now()});
    g.addEventListener('close',()=>g.remove());document.body.appendChild(g);g.showModal();mede();
  }
  const cimg=(pk,wh,alt,cls)=>`<span class="cimg ${cls||''}"><img data-pk="${e(pk)}" alt="${e(alt)}"${wh?` width="${+wh[0]}" height="${+wh[1]}"`:''} decoding="async"></span>`;

  /* ---------- páginas ---------- */
  const crumb=x=>`<p class="crumb"><a href="#/">Início</a> › ${x}</p>`;
  const wait=t=>({title:t,html:`<section class="sec">${crumb(e(t))}<h1>${e(t)}</h1><p class="empty">Carregando o acervo…</p></section>`});
  const destino=([tipo,id,t])=>{
    const href=tipo==='deck'||tipo==='slide'||tipo==='grupo'||tipo==='slides'?'#/slides/'+id:tipo==='cartas'||tipo==='termos'?'#/cartas/'+id:tipo==='prova'?'#/provas/'+id:tipo==='rota'?id:null;
    const ic={deck:'📄',slide:'🖼️',grupo:'📚',slides:'🖼️',cartas:'🃏',termos:'🃏',prova:'✍️',rota:'➜',osce:'🩺'}[tipo]||'•';
    return {href,ic,t};
  };
  function stats(keys){const n=keys.length;let seen=0,ok=0,due=0;const td=A.today();keys.forEach(k=>{const s=A.get(k);if(s.at)seen++;if(s.v===1)ok++;const d=s.due||(s.v===0?td:null);if(d&&d<=td)due++});return {n,seen,ok,due}}

  function pgIndex(){
    if(!DATA)return wait('Acervo');
    const I=DATA.itens,G=DATA.groups.filter(g=>g[0][0]!=='_'),B=bars();
    const sec=a=>{const [nm,c,ic]=SALA[a];const its=Object.entries(I).filter(([,x])=>x.a===a),gs=G.filter(g=>(g[0].split('-')[0])===a),bs=B.filter(b=>b.a===a),ps=DATA.provas.filter(p=>p.a===a);
      if(!its.length&&!gs.length&&!bs.length)return '';
      return `<section class="sec acv-sala" style="--c:${c};--acc:${c}"><h2 style="color:${c}">${ic} ${nm}</h2>
       ${bs.length||ps.length?`<div class="acv-chips">${bs.map(b=>`<a class="cbtn" style="--c:${c}" href="#/cartas/${b.id}">🃏 ${e(b.t)} · ${b.n}</a>`).join('')}${ps.map(p=>`<a class="cbtn" style="--c:${c}" href="#/provas/${p.id}">✍️ ${e(p.t)} · ${p.qs.length}</a>`).join('')}</div>`:''}
       ${gs.length?`<div class="grp">Biblioteca<span>documentos com zoom, sem sair da plataforma</span></div><ul class="sll">${gs.map(g=>{const ds=S4SLIDES.DECKS.filter(d=>d.g===g[0]);return `<li><a href="#/slides/${g[0]}"><span><b>${e(g[1])}</b><span>${e(g[2])}</span><small>${ds.length} ${ds.length===1?'arquivo':'arquivos'} · ${ds.reduce((s,d)=>s+d.n,0)} páginas</small></span></a></li>`}).join('')}</ul>`:''}
       ${its.length?`<div class="grp">Provas antigas e materiais do veterano<span>o que já está aqui e o que falta</span></div><ul class="acv-its">${its.map(([id,x])=>`<li><a href="#/acervo/${id}"><b>${e(x.t)}</b><span>${e(x.sub)}</span><small>${x.dentro.length} aqui dentro${x.fora.length?` · ${x.fora.length} ainda fora`:' · completo'}</small></a></li>`).join('')}</ul>`:''}</section>`};
    const fora=Object.values(I).reduce((s,x)=>s+x.fora.length,0);
    return {title:'Acervo',last:'Acervo',html:`<section class="sec">${crumb('Acervo')}<h1>Acervo</h1>
      <p class="lead">Provas, resumos, mapas mentais e cartas, tudo aberto aqui dentro. Nenhum item desta página leva ao Safari.</p>
      <div class="links"><a class="btn" href="#/cartas">Cartas com imagem</a><a class="cbtn" href="#/provas/dp-t34-35">Provas clicáveis</a><a class="cbtn" href="#/slides">Slide Tests</a></div></section>
      ${ORD.map(sec).join('')}
      <section class="sec"><h2>O que ainda está fora</h2><p class="note">${fora} arquivos continuam só no Notion do veterano ou são grandes demais para eu trazer pelo Drive (passam de 10 MB). Cada item acima diz quais são. Para entrarem, mande os PDFs na conversa com o Claude (no Notion do iPhone: abrir o arquivo → Compartilhar → Claude) ou peça para eu trazê-los pelo navegador, um bloco por vez.</p></section>`};
  }
  function osceHtml(o){
    const k='osr-'+o.id,st=A.get(k).d||{},s=SORT[o.id];
    return `<div class="acv-osce" id="os-${e(o.id)}"><h3>${e(o.t)}</h3><p class="note">Marque cada estação quando treinar. ${s!=null?`<b>Rodada sorteada: ${e(o.nm[s])}.</b>`:''}</p>
     <div class="links"><button class="btn" data-acv="sort" data-o="${e(o.id)}">Sortear uma rodada</button><a class="cbtn" href="#/osce">Treinar com checklist</a></div>
     <div class="acv-rods">${o.rod.map((r,i)=>`<div class="acv-rod${s===i?' on':''}"><b>${e(o.nm[i])}</b><ol>${r.map((x,j)=>{const id=i+'-'+j;return `<li><label><input type="checkbox" data-acv="osr" data-o="${e(o.id)}" data-i="${id}"${st[id]?' checked':''}> ${e(x)}</label></li>`}).join('')}</ol></div>`).join('')}</div></div>`;
  }
  function pgItem(id){
    if(!DATA)return wait('Acervo');
    const x=DATA.itens[id];if(!x)return null;const [nm,c]=SALA[x.a];
    const dentro=x.dentro.map(d=>{if(d[0]==='osce'){const o=DATA.osce.find(y=>y.id===d[1]);return o?osceHtml(o):''}const r=destino(d);return r.href?`<li><a href="${e(r.href)}"><span class="ic" aria-hidden="true">${r.ic}</span><b>${e(r.t)}</b></a></li>`:''});
    const lis=dentro.filter(h=>h.startsWith('<li')),os=dentro.filter(h=>!h.startsWith('<li'));
    return {title:x.t,last:x.t,html:`<section class="sec" style="--c:${c};--acc:${c}">${crumb(`<a href="#/acervo">Acervo</a> › ${e(nm)}`)}<h1 style="color:${c}">${e(x.t)}</h1><p class="lead">${e(x.sub)}</p>
      ${lis.length?`<h2>Aqui dentro</h2><ul class="acv-in">${lis.join('')}</ul>`:''}${os.join('')}
      ${x.nota?`<p class="note">${e(x.nota)}</p>`:''}
      ${x.fora.length?`<h2>Ainda fora da plataforma</h2><ul class="acv-out">${x.fora.map(f=>`<li>${e(f)}</li>`).join('')}</ul><p class="note">Estes arquivos estão no Notion do veterano ou passam do limite de 10 MB que consigo baixar do Drive. Para entrarem aqui, mande os PDFs na conversa com o Claude ou peça para eu trazê-los pelo navegador.</p>`:'<p class="note">Tudo deste item já está aqui dentro.</p>'}
      <p><a class="cbtn" href="#/acervo">Voltar ao acervo</a></p></section>`};
  }
  function pgCartas(id){
    if(!DATA)return wait('Cartas com imagem');
    if(!id){
      const B=bars();
      return {title:'Cartas',last:'Cartas com imagem',html:`<section class="sec">${crumb('Cartas')}<h1>Cartas</h1>
        <p class="lead">Frente e verso, com imagem. Cada resposta entra na revisão espaçada: errou, volta amanhã; acertou, volta em 1, 3, 7, 15, 30 e 60 dias.</p>
        <p class="note">Ligue “Nas revisões do dia” para as cartas novas entrarem na Revisão de hoje (até ${A.newMax()} novas por dia, contando os flashcards das aulas). Ou estude um baralho inteiro quando quiser.</p>
        <div class="acv-bars">${B.map(b=>{const [nm,c]=SALA[b.a],t=stats(A.items().filter(x=>x.bar===b.id).map(x=>x.key)),on=!!A.get('bar-'+b.id).d;
          return `<div class="card acv-bar" style="--c:${c}"><h3><a href="#/cartas/${b.id}">${e(b.t)}</a></h3><p class="note">${e(nm)} · ${b.n} cartas · ${t.seen} vistas · ${t.due} para hoje</p><div class="bar"><i style="width:${b.n?Math.round(t.seen/b.n*100):0}%"></i></div>
           <div class="links"><a class="btn" href="#/revisao/baralho/${b.id}">Estudar</a><a class="cbtn" style="--c:${c}" href="#/cartas/${b.id}">Ver todas</a><button class="f" data-acv="on" data-b="${b.id}" aria-pressed="${on}">${on?'✓ Nas revisões do dia':'Pôr nas revisões do dia'}</button></div></div>`}).join('')}</div></section>`};
    }
    if(FL(id))return S4FLASH.page(id);
    const b=barBy(id);if(!b)return null;const [nm,c]=SALA[b.a];
    const xs=A.items().filter(x=>x.bar===id);
    const tile=x=>{const f=FLIP.has(x.key),st=A.get(x.key);
      return `<div class="acv-c${f?' f':''}${st.v===1?' ok':st.v===0?' bad':''}" id="c-${e(x.key)}">${A.qbadge(x.key)}
       ${x.pk?(f&&x.rpk?cimg(x.rpk,x.rwh,'Resposta'):cimg(x.pk,x.wh,x.img||'Imagem da carta')):`<p class="acv-ct">${f?'':`<small>${e(x.ctx||'')}</small>`}<b>${e(x.q)}</b></p>`}
       ${f&&x.r?`<p class="acv-ans">${e(x.r)}</p>`:''}${f&&x.fonte?`<p class="qi">${e(x.fonte)}</p>`:''}
       <div class="row"><button class="f" data-acv="flip" data-k="${e(x.key)}">${f?'Ver a frente':'Virar'}</button>${f?`<button class="f" data-acv="g" data-k="${e(x.key)}" data-v="1" aria-pressed="${st.v===1}">Acertei</button><button class="f" data-acv="g" data-k="${e(x.key)}" data-v="0" aria-pressed="${st.v===0}">Errei</button>`:''}</div></div>`};
    const t=stats(xs.map(x=>x.key)),on=!!A.get('bar-'+id).d;
    return {title:b.t,last:b.t,html:`<section class="sec" style="--c:${c};--acc:${c}">${crumb(`<a href="#/cartas">Cartas</a> › ${e(nm)}`)}<h1 style="color:${c}">${e(b.t)}</h1><p class="lead">${e(b.sub||'')}</p>
      <p class="note">${b.n} cartas · ${t.seen} vistas · ${t.ok} certas na última vez · ${t.due} para hoje. Toque na imagem para ampliar.</p>
      <div class="links"><a class="btn" href="#/revisao/baralho/${id}">Estudar uma por vez</a><button class="f" data-acv="on" data-b="${id}" aria-pressed="${on}">${on?'✓ Nas revisões do dia':'Pôr nas revisões do dia'}</button></div>
      <div class="acv-grid">${xs.map(tile).join('')}</div></section>`};
  }
  function pgProva(id){
    if(!DATA)return wait('Provas');
    if(!id){const ps=DATA.provas;return {title:'Provas',html:`<section class="sec">${crumb('Provas')}<h1>Provas antigas clicáveis</h1><ul class="acv-its">${ps.map(p=>`<li><a href="#/provas/${p.id}"><b>${e(p.t)}</b><span>${e(p.src)}</span><small>${p.qs.length} questões</small></a></li>`).join('')}</ul><p class="note">As outras provas antigas ainda estão como imagem na Biblioteca do acervo ou fora da plataforma. Veja em <a href="#/acervo">Acervo</a>.</p></section>`}}
    const p=DATA.provas.find(x=>x.id===id);if(!p)return null;const [nm,c]=SALA[p.a];
    const qs=provaQs(p),t=stats(qs.map(x=>x.key));
    const card=x=>{const s=SEL[x.key],st=A.get(x.key),done=s!=null;
      return `<div class="qz acv-q${st.v===1?' ok':st.v===0?' bad':''}" id="q-${e(x.key)}">${A.qbadge(x.key)}<b>${e(x.q.split('\n')[0])}</b>
       <div class="acv-alts" role="group" aria-label="Alternativas">${x.alts.map((a,i)=>`<button class="acv-alt${done&&i===x.c?' certa':''}${done&&i===s&&i!==x.c?' errada':''}" data-acv="alt" data-k="${e(x.key)}" data-i="${i}"${done?' disabled':''}><i>${LET[i]}</i><span>${e(a)}</span></button>`).join('')}</div>
       ${done?`<p class="qi">${s===x.c?'Acertou.':'Errou.'} Gabarito do compilado: letra ${LET[x.c]}. ${s!==x.c?'Ela volta amanhã na revisão.':''}</p><div class="row"><button class="f" data-acv="redo" data-k="${e(x.key)}">Responder de novo</button></div>`:''}</div>`};
    return {title:p.t,last:p.t,html:`<section class="sec" style="--c:${c};--acc:${c}">${crumb(`<a href="#/acervo">Acervo</a> › <a href="#/provas">Provas</a>`)}<h1 style="color:${c}">${e(p.t)}</h1>
      <p class="note">${e(p.src)}. Toque na alternativa: a resposta fica salva no seu desempenho e as que errar voltam na revisão em 1, 3 e 7 dias. ${t.seen} de ${t.n} já respondidas, ${t.ok} certas na última vez.</p>
      <div class="links"><button class="btn" data-acv="sim" data-p="${e(p.id)}">Fazer como simulado (10 questões, 15 min)</button><a class="cbtn" href="#/slides/dp-compilado">Ver o arquivo original</a></div>
      ${qs.map(card).join('')}</section>`};
  }
  function page(p){
    if(!DATA)load();
    if(p[0]==='acervo')return p[1]?pgItem(p[1]):pgIndex();
    if(p[0]==='cartas')return pgCartas(p[1]);
    if(p[0]==='provas')return pgProva(p[1]);
    return null;
  }
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-acv]');if(!b||!A)return;const a=b.dataset.acv;
    if(a==='osr')return;
    if(a==='flip'){const k=b.dataset.k;FLIP.has(k)?FLIP.delete(k):FLIP.add(k);A.rerender()}
    else if(a==='g'){A.grade(b.dataset.k,b.dataset.v==='1');FLIP.delete(b.dataset.k);A.rerender()}
    else if(a==='on'){const k='bar-'+b.dataset.b,on=!A.get(k).d;A.put(k,{d:on?1:0});A.toast(on?'As cartas novas deste baralho entram na Revisão de hoje.':'Baralho fora das revisões do dia. O que você já viu continua voltando nas datas certas.');A.rerender()}
    else if(a==='alt'){const k=b.dataset.k,i=+b.dataset.i,x=A.items().find(y=>y.key===k);if(!x||SEL[k]!=null)return;SEL[k]=i;A.grade(k,i===x.c);A.rerender()}
    else if(a==='redo'){delete SEL[b.dataset.k];A.rerender()}
    else if(a==='sort'){const o=DATA.osce.find(y=>y.id===b.dataset.o);if(!o)return;let r;do{r=Math.floor(Math.random()*o.rod.length)}while(o.rod.length>1&&r===SORT[o.id]);SORT[o.id]=r;A.rerender();setTimeout(()=>{const el=document.querySelector(`#os-${o.id} .acv-rod.on`);if(el)el.scrollIntoView({block:'center',behavior:'smooth'})},50)}
    else if(a==='sim'){const p=DATA.provas.find(y=>y.id===b.dataset.p);if(p&&A.simGo)A.simGo(provaQs(p),10,p.t,15)}
  });
  document.addEventListener('change',ev=>{const b=ev.target.closest('[data-acv="osr"]');if(!b||!A)return;const k='osr-'+b.dataset.o,d=Object.assign({},A.get(k).d||{});if(b.checked)d[b.dataset.i]=1;else delete d[b.dataset.i];A.put(k,{d})});

  window.S4ACERVO={init(api){A=api;load()},items,page,bar:barBy,ready:()=>!!DATA};
})();
