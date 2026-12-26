/* Slide Tests dentro da plataforma: lista (#/slides) e visor (#/slides/<id>). As telas vêm em pacotes de 25 (slides/<id>-<k>.json, webp em base64), baixados conforme o avanço. */
(()=>{
  const DECKS=[{"id":"t37","g":"st1","t":"Slide Teste 1 · T37","d":"Fotos das 20 questões de uma prova aplicada.","n":20,"wh":[1200,848]},
  {"id":"geison","g":"st1","t":"Slide Teste do Prof. Geison","d":"Prova com 18 questões, uma por tela.","n":18,"wh":[655,507],"av":"Respostas escritas por alunos na hora da prova: não é o gabarito do professor."},
  {"id":"t36-m1","g":"st1","t":"O que caiu na T36 (2024.1)","d":"Lista dos temas cobrados, escrita por alunos.","n":1,"wh":[1033,1384]},
  {"id":"completo","g":"st1","t":"Slide test completo","d":"Pergunta e resposta em telas separadas.","n":159,"wh":[1200,676]},
  {"id":"treino","g":"st1","t":"Treino Slide Test 1","d":"Pergunta e resposta em telas separadas.","n":155,"wh":[1200,676]},
  {"id":"simulado-2","g":"st1","t":"Simulado Slide Test 1 (2.0)","d":"Pergunta e resposta em telas separadas.","n":86,"wh":[1200,675]},
  {"id":"simulado-1","g":"st1","t":"Simulado Slide Test 1","d":"Questões com imagem e resposta na mesma tela.","n":19,"wh":[[938,1091],[933,1521],[709,1515],[973,1270],[673,1237],[713,1475],[658,1194],[707,1444],[671,1317],[691,1400],[652,1075],[753,1498],[671,1536],[700,1070],[700,1460],[700,1418],[709,1318],[975,1429],[718,1453]]},
  {"id":"kahoot","g":"st1","t":"Kahoot Slide Test 1","d":"Icterícia e vias biliares, com revisão.","n":12,"wh":[1200,675]},
  {"id":"monitoria","g":"st1","t":"Monitoria Slide Test 1 · quiz","d":"Pergunta e resposta em telas separadas.","n":44,"wh":[1200,675]},
  {"id":"monit-joyce","g":"st1","t":"Monitoria Slide Test 1","d":"Imagem com pergunta e, na tela seguinte, a resposta.","n":18,"wh":[1200,675]},
  {"id":"triades","g":"st1","t":"Tríades e sinais semiológicos","d":"Resumo para consulta.","n":4,"wh":[[760,1291],[880,1682],[749,1569],[1158,1698]]},
  {"id":"t36-m2","g":"st2","t":"Slide Test M2 · T36 (2024.1)","d":"Prints das questões da prova.","n":19,"wh":[1200,675],"av":"Respostas escritas por alunos na hora da prova: não é o gabarito do professor."},
  {"id":"t35-m2","g":"st2","t":"Slide Test M2 · T35 (2023.2)","d":"Prints das 20 questões da prova.","n":20,"wh":[[1200,1092],[1200,1110],[1200,1055],[1280,1418],[1200,982],[1280,1280],[1280,1334],[1200,1189],[1200,1149],[1200,1096],[1280,1292],[1200,1177],[1200,1088],[1200,1183],[1280,1295],[1280,1316],[1200,1135],[1200,1087],[1280,1295],[1200,1061]],"av":"Respostas escritas por alunos na hora da prova: não é o gabarito do professor."},
  {"id":"slide-test-2","g":"st2","t":"Slide Test 2 · prova","d":"Prova com 20 questões, uma por tela.","n":20,"wh":[676,550],"av":"Respostas escritas por alunos na hora da prova: não é o gabarito do professor."},
  {"id":"slide-teste-2","g":"st2","t":"Slide Teste 2 · 40 questões","d":"Pergunta e resposta em telas separadas.","n":81,"wh":[1200,675]},
  {"id":"mega-resumao","g":"st2","t":"Mega Resumão Slide Test 2","d":"Resumo com imagens para consulta.","n":5,"wh":[[1218,1742],[1221,1732],[1226,1700],[1219,1712],[1216,1695]]}];
  const GR=[['st1','Slide Test 1','Semiologia do M1'],['st2','Slide Test 2','Semiologia do M2']];
  const BY=Object.fromEntries(DECKS.map(d=>[d.id,d])),OFF=!!window.S4OFF;
  /* documentos e cartas do acervo (js/acervo.js) entram aqui pelo S4SLIDES.add */
  let A={get:()=>({}),putSoft(){},flushKey(){},toast(){}};
  const PAC={},URLS={};
  /* devolve o endereço (blob:) da tela n; baixa o pacote dela na primeira vez */
  const pega=(d,n)=>{const c=Math.ceil(n/25),k=d.id+'-'+c;
    if(!PAC[k])PAC[k]=fetch(`slides/${k}.json`).then(r=>{if(!r.ok)throw new Error('pacote '+r.status);return r.json()}).then(a=>a.map(b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:'image/webp'}))})).catch(e=>{delete PAC[k];throw e});
    return URLS[k]?Promise.resolve(URLS[k][(n-1)%25]):PAC[k].then(a=>{URLS[k]=a;return a[(n-1)%25]})};
  const wh=(d,n)=>Array.isArray(d.wh[0])?d.wh[n-1]:d.wh;
  const lim=(d,n)=>Math.min(d.n,Math.max(1,parseInt(n,10)||1)),pos=d=>lim(d,A.get('sl-'+d.id).p);
  const tel=n=>n+(n===1?' página':' páginas');
  const offMsg='<p class="warn">Os slides são imagens e ficam só na plataforma on-line. Este arquivo off-line tem as aulas, as questões e as fotos do treino.</p>';
  let sv=0,svK='';
  const guarda=(d,n)=>{const k='sl-'+d.id;if(A.get(k).p===n)return;A.putSoft(k,{p:n});svK=k;clearTimeout(sv);sv=setTimeout(()=>A.flushKey(k),1500)};
  window.addEventListener('pagehide',()=>{if(svK)A.flushKey(svK)});

  function lista(g){
    const gs=GR.filter(x=>g?x[0]===g:!x[3]);
    const gx=g&&GR.find(x=>x[0]===g&&x[3]);if(gx)return {title:gx[1],html:`<section class="sec"><p class="crumb"><a href="#/">Início</a> › <a href="#/acervo">Acervo</a> › ${gx[1]}</p><h1>${gx[1]}</h1><p class="note">${gx[2]}</p>${OFF?offMsg:''}<ul class="sll">${DECKS.filter(d=>d.g===g).map(d=>{const p=A.get('sl-'+d.id).p;return `<li><a href="#/slides/${d.id}"><span><b>${d.t}</b><span>${d.d}</span><small>${tel(d.n)}${p>1?` · parou na ${p}`:''}</small></span></a></li>`}).join('')}</ul><p><a class="cbtn" href="#/acervo">Voltar ao acervo</a></p></section>`};
    return {title:'Slide Tests',html:`<section class="sec"><p class="crumb"><a href="#/">Início</a> › <a href="#/treino">Treino</a> › Slide Tests</p><h1>Slide Tests</h1><p class="note">Provas antigas, simulados e monitorias de Semiologia, com as imagens. Material de turmas anteriores: confira sempre com a aula.</p>${OFF?offMsg:''}
    ${gs.map(([id,t,s])=>`<div class="grp" id="g-${id}">${t}<span>${s}</span></div><ul class="sll">${DECKS.filter(d=>d.g===id).map(d=>{const p=A.get('sl-'+d.id).p,j=DECKS.indexOf(d);return `<li><a href="#/slides/${d.id}">${OFF?'':`<i class="capa" aria-hidden="true" style="background-position:${(j%4)*100/3}% ${(j>>2)*100/3}%"></i>`}<span><b>${d.t}</b><span>${d.d}</span><small>${tel(d.n)}${p>1?` · parou na ${p}`:''}</small></span></a></li>`}).join('')}</ul>`).join('')}
    ${g?`<p><a class="cbtn" href="#/slides">Ver todos os Slide Tests</a></p>`:''}</section>`};
  }
  function visor(d,n){
    const p=n?lim(d,n):pos(d),g=GR.find(x=>x[0]===d.g);
    const cab=`<p class="crumb"><a href="#/">Início</a> › ${g[3]?'<a href="#/acervo">Acervo</a> › ':''}<a href="#/slides/${d.g}">${g[1]}</a></p><h1>${d.t}</h1><p class="note">${d.d}</p>${d.av?`<p class="warn">${d.av}</p>`:''}`;
    if(OFF)return {title:d.t,html:`<section class="sec">${cab}${offMsg}</section>`};
    return {title:d.t,last:d.t,html:`<section class="sec slv" data-slv="${d.id}" data-p="${p}">${cab}
     <div class="slt" tabindex="0" role="group" aria-label="Slides de ${d.t}. Deslize para o lado ou use as setas.">${Array.from({length:d.n},(_,i)=>{const [w,h]=wh(d,i+1);return `<div class="sld"><img alt="Slide ${i+1} de ${d.n}" width="${w}" height="${h}" decoding="async"></div>`}).join('')}</div>
     <div class="slc"><button class="f" data-sl="-1" aria-label="Slide anterior">‹</button><output class="slp" aria-live="polite"></output><button class="f" data-sl="1" aria-label="Próximo slide">›</button><button class="btn" data-sl="full">Ampliar</button></div>
     ${d.n>8?`<input class="slr" type="range" min="1" max="${d.n}" value="${p}" aria-label="Ir para o slide">`:''}</section>`,after:()=>liga(d,p)};
  }
  function carrega(d,n,im){if(!im||im.src||im.dataset.ind)return;im.dataset.ind=1;const p=im.parentNode;
    pega(d,n).then(u=>{im.src=u;p.classList.remove('erro')},()=>p.classList.add('erro')).finally(()=>{delete im.dataset.ind})}
  let CUR=null;
  function liga(d,p){
    const box=document.querySelector('.slv'),t=box.querySelector('.slt'),out=box.querySelector('.slp'),r=box.querySelector('.slr'),ims=[...t.querySelectorAll('img')];
    const c={d,p,box,go(n,suave){n=lim(d,n);c.alvo=n;t.scrollTo({left:(n-1)*t.clientWidth,behavior:suave&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'});c.set(n)},
      set(n){c.p=n;box.dataset.p=n;out.textContent=`${n} de ${d.n}`+(d.tt&&d.tt[n-1]?' · '+d.tt[n-1]:'');if(r&&document.activeElement!==r)r.value=n;else if(r&&+r.value!==n&&!c.arr)r.value=n;for(let i=n-2;i<=n+2;i++)carrega(d,i,ims[i-1]);if(n+8<=d.n)pega(d,n+8).catch(()=>{});box.querySelector('[data-sl="-1"]').disabled=n<=1;box.querySelector('[data-sl="1"]').disabled=n>=d.n;guarda(d,n)}};
    CUR=c;let tk=0;
    t.addEventListener('scroll',()=>{if(tk)return;tk=requestAnimationFrame(()=>{tk=0;if(!t.clientWidth)return;const n=lim(d,Math.round(t.scrollLeft/t.clientWidth)+1);if(c.alvo&&n!==c.alvo)return;c.alvo=0;if(n!==c.p)c.set(n)})},{passive:true});
    for(const ev of ['pointerdown','touchstart','wheel'])t.addEventListener(ev,()=>{c.alvo=0},{passive:true});
    if(r){r.addEventListener('input',()=>{c.arr=true;c.go(+r.value)});r.addEventListener('change',()=>{c.arr=false})}
    t.addEventListener('dblclick',()=>cheia(c));
    c.go(p);
  }
  window.addEventListener('resize',()=>{if(CUR&&CUR.box.isConnected)CUR.go(CUR.p)});

  /* tela cheia com zoom: 1×, 1,6×, 2,4×, 3,5×; toque duplo alterna */
  const Z=[1,1.6,2.4,3.5];
  function cheia(c){
    const d=c.d,g=document.createElement('dialog');let n=c.p,z=0;g.className='slf';g.setAttribute('aria-label',d.t+' em tela cheia');
    g.innerHTML=`<div class="slf-t"><b></b><button type="button" data-foto aria-label="Tirar foto da tela"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></button><button type="button" data-z="x">Fechar</button></div><div class="slf-v" tabindex="0"><img alt=""></div><div class="slf-c"><button type="button" data-z="ant" aria-label="Slide anterior">‹</button><button type="button" data-z="-" aria-label="Diminuir">−</button><span></span><button type="button" data-z="+" aria-label="Aumentar">+</button><button type="button" data-z="prox" aria-label="Próximo slide">›</button></div>`;
    const v=g.querySelector('.slf-v'),im=v.querySelector('img'),q=s=>g.querySelector(`[data-z="${s}"]`);
    const mede=(fx,fy)=>{const [w,h]=wh(d,n),b=Math.min(v.clientWidth/w,v.clientHeight/h),k=b*Z[z],ow=im.offsetWidth||1,oh=im.offsetHeight||1,cx=fx==null?.5:fx,cy=fy==null?.5:fy;
      im.style.width=Math.round(w*k)+'px';im.style.height=Math.round(h*k)+'px';v.scrollLeft=im.offsetWidth*cx-v.clientWidth/2;v.scrollTop=im.offsetHeight*cy-v.clientHeight/2;g.querySelector('.slf-c span').textContent=Math.round(Z[z]*100)+'%';q('-').disabled=!z;q('+').disabled=z===Z.length-1};
    const poe=()=>{const qual=n;im.style.visibility='hidden';pega(d,n).then(u=>{if(qual===n){im.src=u;im.style.visibility=''}},()=>A.toast('Este slide não carregou. Verifique a internet e tente de novo.'));im.alt=`Slide ${n} de ${d.n}`;g.querySelector('.slf-t b').textContent=`${n} de ${d.n}`+(d.tt&&d.tt[n-1]?' · '+d.tt[n-1]:'');q('ant').disabled=n<=1;q('prox').disabled=n>=d.n;z=0;mede();if(n<d.n)pega(d,Math.min(d.n,n+8)).catch(()=>{})};
    const vai=k=>{const m=lim(d,n+k);if(m!==n){n=m;poe()}};
    g.addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;const a=b.dataset.z;if(a==='x')g.close();else if(a==='ant')vai(-1);else if(a==='prox')vai(1);else{z=Math.max(0,Math.min(Z.length-1,z+(a==='+'?1:-1)));mede()}});
    let ult=0,x0=null,y0=0;
    const dup=(x,y)=>{const r=im.getBoundingClientRect(),fx=Math.min(1,Math.max(0,(x-r.left)/r.width)),fy=Math.min(1,Math.max(0,(y-r.top)/r.height));z=z?0:2;mede(fx,fy)};
    v.addEventListener('touchstart',e=>{if(e.touches.length===1){x0=e.touches[0].clientX;y0=e.touches[0].clientY}else x0=null},{passive:true});
    v.addEventListener('touchend',e=>{if(x0==null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;
      if(Math.abs(dx)<10&&Math.abs(dy)<10){if(Date.now()-ult<320){ult=0;e.preventDefault();dup(t.clientX,t.clientY)}else ult=Date.now();return}
      if(!z&&Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)vai(dx<0?1:-1)});
    v.addEventListener('dblclick',e=>dup(e.clientX,e.clientY));
    g.addEventListener('keydown',e=>{e.stopPropagation();if(z)return;if(e.key==='ArrowRight'){e.preventDefault();vai(1)}else if(e.key==='ArrowLeft'){e.preventDefault();vai(-1)}});
    const rs=()=>mede();window.addEventListener('resize',rs);const sai=()=>g.close();window.addEventListener('hashchange',sai);
    g.addEventListener('close',()=>{window.removeEventListener('resize',rs);window.removeEventListener('hashchange',sai);g.remove();if(CUR&&CUR.box.isConnected){CUR.go(n);const b=CUR.box.querySelector('[data-sl=full]');if(b)b.focus({preventScroll:true})}else guarda(d,n)});
    document.body.appendChild(g);g.showModal();poe();v.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-sl]');if(!b||!CUR||!CUR.box.isConnected)return;const a=b.dataset.sl;a==='full'?cheia(CUR):CUR.go(CUR.p+ +a,true)});
  document.addEventListener('keydown',e=>{if(!CUR||!CUR.box.isConnected||e.target.closest('input,textarea,select,dialog'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();CUR.go(CUR.p+(e.key==='ArrowRight'?1:-1),true)}});

  window.S4SLIDES={DECKS,GR,init(a){A=a},
    add(ds,gs){(gs||[]).forEach(x=>{if(!GR.some(y=>y[0]===x[0]))GR.push(x.length>3?x:x.concat([1]))});(ds||[]).forEach(d=>{if(!BY[d.id]){DECKS.push(d);BY[d.id]=d}})},
    pega:(id,n)=>BY[id]?pega(BY[id],n):Promise.reject(new Error('sem '+id)),img(id,n){const d=BY[id];return d?pega(d,n):Promise.reject(new Error('sem '+id))},deck:id=>BY[id],page(id,n){if(!id)return lista();if(GR.some(x=>x[0]===id))return lista(id);const d=BY[id];return d?visor(d,n):null},
    resumo:g=>{const x=DECKS.filter(d=>!g||d.g===g);return {n:x.length,p:x.reduce((s,d)=>s+d.n,0)}}};
})();
