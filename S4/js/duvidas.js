/* Tirar dúvida (#/duvidas): conversa com o Claude dentro da plataforma.
   Antes de cada pergunta, procura nos resumos das aulas e nas cartas o que tem a ver com ela e manda junto,
   para a resposta seguir o material do S4. Também abre com uma questão ou carta já anexada (botão "Tirar dúvida").
   As conversas ficam só neste aparelho (localStorage). */
(()=>{
  let A=null,SAMPLE=null,PRONTO=false,ANEXO=null,ENV=false,ctl=null;
  const K='s4-duvidas-v1',OFF=!!window.S4OFF;
  let H=[];try{H=JSON.parse(localStorage.getItem(K)||'[]')||[]}catch(e){H=[]}
  const salva=()=>{try{localStorage.setItem(K,JSON.stringify(H.slice(-40)))}catch(e){}};
  const esc=s=>A.esc(s);
  if(window.claude&&claude.use)claude.use('sample').then(s=>{SAMPLE=s;PRONTO=true;if(A&&location.hash.startsWith('#/duvidas'))A.rerender()}).catch(()=>{PRONTO=true});
  else PRONTO=true;

  /* ---------- busca no material ---------- */
  const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ');
  const PARE=new Set('qual quais como para pela pelo esse essa isso entre sobre onde quando porque porque fica sendo mais menos muito pode posso devo tenho dessa desse desta deste numa num uma umas uns que com sem nao sim por dos das nos nas aos ser estar tem ter ate tipo diferenca diferencas explica explique duvida'.split(' '));
  const pals=t=>[...new Set(nrm(t).split(/\s+/).filter(w=>w.length>=4&&!PARE.has(w)))];
  function contexto(perg){
    const ws=pals(perg);if(!ws.length)return '';
    const conta=t=>{const n=nrm(t);let s=0;for(const w of ws)if(n.includes(w))s++;return s};
    const aulas=A.lessons().map(l=>{const c=A.cont(l.id),txt=c?(c.secoes||[]).map(s=>s.h+': '+(s.itens||[]).join(' ')).join(' '):'';return {l,c,s:conta(l.t)*3+conta(txt)}}).filter(x=>x.s>0&&x.c).sort((a,b)=>b.s-a.s).slice(0,3);
    let out='';
    for(const {l,c} of aulas){
      const secs=(c.secoes||[]).map(s=>({h:s.h,it:(s.itens||[]),s:conta(s.h+' '+(s.itens||[]).join(' '))})).sort((a,b)=>b.s-a.s).slice(0,4);
      out+=`\n## Aula: ${l.t} (${A.matNome(l.a)})\n`+secs.map(s=>`### ${s.h}\n- ${s.it.join('\n- ')}`).join('\n')+'\n';
    }
    const cartas=(window.S4FLASH?S4FLASH.items():[]).map(x=>({x,s:conta(x.q+' '+(x.fi.o||x.r)+' '+(x.fi.e||''))})).filter(y=>y.s>=Math.min(2,ws.length)).sort((a,b)=>b.s-a.s).slice(0,4);
    if(cartas.length)out+='\n## Cartas dos Slide Tests\n'+cartas.map(({x})=>`- Pergunta: ${x.q} | Resposta: ${x.fi.o||x.r} | Explicação: ${x.fi.e||''}`).join('\n');
    return out.slice(0,9000);
  }
  const INSTR=`Você é o tutor da Plataforma S4, de um estudante do 4º semestre de Medicina da UFC Sobral (disciplinas: Farmacoclínica, Anatomofisiopatologia, Semiologia, Psicopatologia e ABS).
Responda sempre em português do Brasil, de forma clara e didática, como um bom monitor: comece pela resposta direta, depois explique o porquê em poucos parágrafos ou tópicos curtos.
Quando o trecho do material da plataforma enviado abaixo tratar do assunto, baseie-se nele e diga de qual aula vem. Se o material não cobrir a dúvida, diga isso e responda pelo conhecimento médico padrão, sem inventar dados.
Se houver erro no material ou numa resposta de gabarito antigo, aponte com educação. Para comparar duas coisas, use uma lista curta de diferenças. Termine, quando fizer sentido, com uma dica de como isso costuma cair em prova ou no OSCE.
Use **negrito** só para termos-chave e listas com "- ". Não use tabelas nem títulos com #.`;

  function msgs(perg,anexo){
    const ctx=contexto(perg+' '+(anexo?anexo.t:''));
    const atual=`${H.length?'':INSTR+'\n\n'}${anexo?`Estou estudando este item da plataforma:\n${anexo.t}\n\n`:''}${ctx?`Trechos do material da plataforma que podem ajudar:\n${ctx}\n\n`:''}Minha dúvida: ${perg}`;
    const hist=H.slice(-8).flatMap(m=>[{role:'user',content:m.envio},{role:'assistant',content:m.r||'(sem resposta)'}]);
    if(hist.length&&H.length)hist[0].content=INSTR+'\n\n'+hist[0].content;
    return {lista:hist.concat([{role:'user',content:atual}]),envio:atual};
  }

  /* texto do Claude → HTML seguro: escapa tudo e só depois aplica negrito, listas e parágrafos */
  function fmt(t){
    const ls=esc(t).split('\n');let h='',lista=false;
    for(let l of ls){l=l.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');const m=l.match(/^\s*[-•*]\s+(.*)/);
      if(m){if(!lista){h+='<ul>';lista=true}h+=`<li>${m[1]}</li>`;continue}
      if(lista){h+='</ul>';lista=false}
      if(l.trim())h+=`<p>${l.replace(/^#+\s*/,'')}</p>`}
    return h+(lista?'</ul>':'');
  }

  async function pergunta(perg){
    perg=perg.trim();if(!perg||ENV)return;
    if(!SAMPLE){A.toast('O Claude não está disponível aqui. Abra a plataforma pelo app do Claude, com internet.');return}
    const an=ANEXO;ANEXO=null;const {lista,envio}=msgs(perg,an);
    const m={p:perg,an:an?an.t:'',envio,r:'',t:Date.now()};H.push(m);ENV=true;A.rerender();rola();
    ctl=new AbortController();
    try{const res=await SAMPLE(lista,{cache:false,signal:ctl.signal,onText:({text})=>{m.r=text;atualiza(m)}});m.r=res.text+(res.truncated?'\n\n(A resposta foi cortada. Peça para continuar.)':'')}
    catch(e){m.r=m.r||(e&&e.code==='rate_limited'?'Muitas perguntas seguidas. Espere um pouco e tente de novo.':e&&e.code==='not_granted'?'O acesso ao Claude não foi liberado nesta página.':e&&e.name==='AbortError'?'(Você interrompeu a resposta.)':'Não consegui responder agora. Verifique a internet e tente de novo.');m.erro=1}
    ENV=false;ctl=null;salva();A.rerender();rola();
  }
  const rola=()=>requestAnimationFrame(()=>{const u=document.querySelector('.duv-msgs li:last-child');if(u)u.scrollIntoView({block:'start',behavior:'smooth'})});
  function atualiza(m){const el=document.querySelector('.duv-msgs li:last-child .duv-r');if(el)el.innerHTML=fmt(m.r)||'<p class="note">Pensando…</p>'}

  const SUG=['Qual a diferença entre o sinal de Kernig e o de Brudzinski?','Como diferenciar derrame pleural de pneumotórax no exame físico?','Explique a escala de Levine para sopros','Quais são as raízes de cada reflexo profundo?','Qual a diferença entre icterícia por colestase e por hemólise?','Como funciona a receita de controle especial (notificação A, B e C)?'];

  function pagina(){
    const disp=!OFF&&SAMPLE;
    return {title:'Tirar dúvida',last:'Tirar dúvida',html:`<section class="sec duv">${'<p class="crumb"><a href="#/">Início</a> › Tirar dúvida</p>'}<h1>Tirar dúvida</h1>
    <p class="lead">Pergunte o que quiser sobre o S4. O Claude procura antes nos resumos das aulas e nas cartas da plataforma, e responde com base nesse material.</p>
    ${OFF?'<p class="warn">No arquivo off-line não dá para falar com o Claude: abra a plataforma pelo app do Claude, com internet.</p>':!PRONTO?'<p class="note">Conectando ao Claude…</p>':!SAMPLE?'<p class="warn">O Claude não está disponível nesta visualização. Abra a plataforma pelo app do Claude (claude.ai), com internet.</p>':''}
    ${H.length?`<ul class="duv-msgs">${H.map((m,i)=>`<li><div class="duv-p">${m.an?`<p class="duv-an">${esc(m.an.length>220?m.an.slice(0,220)+'…':m.an)}</p>`:''}<p>${esc(m.p)}</p></div><div class="duv-r${m.erro?' erro':''}" aria-live="${i===H.length-1&&ENV?'polite':'off'}">${m.r?fmt(m.r):'<p class="note">Pensando…</p>'}</div></li>`).join('')}</ul>`
      :`<div class="duv-sug"><p class="note">Ideias para começar:</p>${SUG.map(s=>`<button class="f" data-duv="sug">${esc(s)}</button>`).join('')}</div>`}
    ${ANEXO?`<div class="duv-anx"><b>Sobre este item</b><p>${esc(ANEXO.t.length>300?ANEXO.t.slice(0,300)+'…':ANEXO.t)}</p><button class="f" data-duv="tira">Tirar</button></div>`:''}
    <form class="duv-f" data-duv-form><label class="vh" for="duv-q">Sua dúvida</label><textarea id="duv-q" rows="3" placeholder="${ANEXO?'O que você não entendeu neste item?':'Escreva sua dúvida…'}" ${disp?'':'disabled'}></textarea>
    <div class="row">${ENV?'<button type="button" class="btn ghost" data-duv="para">Parar</button>':`<button class="btn gold" type="submit" ${disp?'':'disabled'}>Perguntar</button>`}${H.length?'<button type="button" class="f" data-duv="limpa">Nova conversa</button>':''}</div></form>
    <p class="note">As respostas são geradas por IA a partir do material da plataforma: confira o que for importante com a aula e os livros. A conversa fica salva só neste aparelho.</p></section>`};
  }
  document.addEventListener('submit',e=>{const f=e.target.closest('[data-duv-form]');if(!f)return;e.preventDefault();const t=f.querySelector('textarea');const v=t.value;t.value='';pergunta(v)});
  document.addEventListener('keydown',e=>{if(e.target.id==='duv-q'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit()}});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-duv]');if(!b||!A)return;const a=b.dataset.duv;
    if(a==='sug')pergunta(b.textContent);
    else if(a==='limpa'){if(ENV)return;H=[];salva();A.rerender()}
    else if(a==='para'&&ctl)ctl.abort();
    else if(a==='tira'){ANEXO=null;A.rerender()}
    else if(a==='ask'){ANEXO={t:b.dataset.t||''};location.hash==='#/duvidas'?A.rerender():location.hash='#/duvidas';setTimeout(()=>{const t=document.getElementById('duv-q');if(t)t.focus()},250)}});

  /* botão para pôr em qualquer questão ou carta: leva o texto do item junto */
  const botao=t=>OFF?'':`<button type="button" class="f duv-b" data-duv="ask" data-t="${esc(String(t).slice(0,1500))}">Tirar dúvida</button>`;
  window.S4DUV={init(a){A=a},page:pagina,botao};
})();
