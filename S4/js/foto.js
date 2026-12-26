/* Foto da tela: desenha o que está visível numa imagem, mostra a prévia e salva ou compartilha.
   Bibliotecas (MIT), carregadas só no primeiro uso: html2canvas-pro e, se ela falhar, modern-screenshot. */
(()=>{
  const P={h:'js/lib/html2canvas-pro.min.js',m:'js/lib/modern-screenshot.js'},OFF=window.S4OFF||null;
  const css=`.ft-flash{position:fixed;inset:0;z-index:2147483000;background:#fff;opacity:0;pointer-events:none;animation:ftf .45s ease-out}@keyframes ftf{0%{opacity:.85}100%{opacity:0}}
  .ft-dlg{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:calc(12px + env(safe-area-inset-top,0px)) 14px calc(14px + env(safe-area-inset-bottom,0px));border:0;box-sizing:border-box;background:rgba(14,13,11,.94);color:#f4eee0;font:600 16px/1.4 system-ui,-apple-system,sans-serif}
  .ft-dlg[open]{display:flex;flex-direction:column;gap:12px;align-items:center}.ft-dlg::backdrop{background:rgba(0,0,0,.6)}
  .ft-dlg h2{all:unset;font:700 18px/1.2 system-ui,-apple-system,sans-serif;color:#fff}
  .ft-top{display:flex;width:100%;max-width:760px;align-items:center;justify-content:space-between;gap:12px;flex:none}
  .ft-img{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}.ft-img img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;border-radius:10px;border:1px solid rgba(255,255,255,.3);box-sizing:border-box;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}
  .ft-dlg .ft-msg{margin:0;font:600 16px/1.4 system-ui,-apple-system,sans-serif;text-align:center;flex:none;max-width:560px;color:#e9dfca}
  .ft-dlg button{all:unset;box-sizing:border-box;min-height:48px;padding:0 20px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;font:700 16px system-ui,-apple-system,sans-serif;cursor:pointer;text-align:center}
  .ft-dlg button:focus-visible{outline:3px solid #8ec5ff;outline-offset:2px}
  .ft-x{border:1.5px solid rgba(255,255,255,.5)!important;color:#fff;min-height:44px!important;padding:0 16px!important}
  .ft-dlg .ft-ok{background:#e0bd6a;color:#1a1712;width:100%;max-width:420px;flex:none}.ft-dlg .ft-ok[disabled]{opacity:.6;cursor:default}
  .ft-av{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;max-width:88vw;padding:12px 18px;border-radius:12px;background:#14121a;color:#fff;border:1px solid rgba(255,255,255,.35);font:600 16px/1.3 system-ui,-apple-system,sans-serif;text-align:center}
  .ft-esp{cursor:progress!important}.ft-esp *{cursor:progress!important}
  @media (prefers-reduced-motion:reduce){.ft-flash{animation-duration:.01s}}`;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const libs={};
  const lib=k=>libs[k]||(libs[k]=new Promise((ok,no)=>{
    const g=()=>k==='h'?(window.html2canvas&&(window.html2canvas.default||window.html2canvas)):window.modernScreenshot;
    if(g())return ok(g());
    const s=document.createElement('script');s.src=P[k];s.onload=()=>g()?ok(g()):no(new Error('biblioteca vazia'));s.onerror=()=>{delete libs[k];s.remove();no(new Error('sem biblioteca'))};document.head.appendChild(s)}));
  const prazo=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('demorou demais')),ms);p.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);no(e)})});
  const fora=el=>!!(el.classList&&(el.classList.contains('ft-dlg')||el.classList.contains('ft-flash')||el.classList.contains('ft-av')||el.classList.contains('toast')));
  const fundo=()=>{for(const e of [document.body,document.documentElement]){const c=getComputedStyle(e).backgroundColor;if(c&&c!=='transparent'&&!/, ?0\)$|\/ 0\)$/.test(c))return c}return '#fff'};
  const paraBlob=c=>new Promise((ok,no)=>{try{c.toBlob(b=>b&&b.size>800?ok(b):no(new Error('imagem vazia')),'image/png')}catch(e){no(e)}});
  // Se o desenho saiu de uma cor só, algo falhou: vale tentar o outro motor.
  const vazia=c=>{const t=document.createElement('canvas');t.width=t.height=24;const x=t.getContext('2d');x.drawImage(c,0,0,24,24);const d=x.getImageData(0,0,24,24).data;for(let i=4;i<d.length;i+=4)if(Math.abs(d[i]-d[0])+Math.abs(d[i+1]-d[1])+Math.abs(d[i+2]-d[2])>12)return false;return true};
  const W=()=>document.documentElement.clientWidth,H=()=>window.innerHeight;
  /* A cópia usada no desenho recomeça as animações do zero e não sabe quais janelas estão por cima.
     Antes de copiar, anota no original como cada parte está agora; na cópia, congela nesse estado. */
  const PR=['opacity','transform','filter','clip-path','visibility','translate','scale','rotate'];
  function anota(){
    const an=new Set(),ds=[...document.querySelectorAll('dialog[open]')].filter(d=>!fora(d));
    try{document.getAnimations().forEach(a=>{const e=a.effect;if(e&&e.target&&!e.pseudoElement&&e.target.isConnected)an.add(e.target)})}catch(e){}
    an.forEach(e=>{const c=getComputedStyle(e),o={};PR.forEach(p=>{const v=c.getPropertyValue(p);if(v)o[p]=v});e.setAttribute('data-ft-an',JSON.stringify(o))});
    ds.forEach(d=>{const r=d.getBoundingClientRect();d.setAttribute('data-ft-dl',JSON.stringify([r.left,r.top,r.width,r.height]))});
    return ()=>{an.forEach(e=>e.removeAttribute('data-ft-an'));ds.forEach(d=>d.removeAttribute('data-ft-dl'))};
  }
  function congela(e){
    const a=e.getAttribute('data-ft-an'),d=e.getAttribute('data-ft-dl'),p=(k,v)=>e.style.setProperty(k,v,'important');
    if(a){const o=JSON.parse(a);for(const k in o)p(k,o[k])}
    if(d){const [l,t,w,h]=JSON.parse(d);p('position','fixed');p('inset','auto');p('left',l+'px');p('top',t+'px');p('width',w+'px');p('height',h+'px');p('max-width','none');p('max-height','none');p('margin','0');p('box-sizing','border-box');p('z-index','2147483000');p('box-shadow','0 0 0 3000px rgba(0,0,0,.6)')}
  }
  function noClone(d){
    const st=d.createElement('style');st.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';d.head.appendChild(st);
    d.querySelectorAll('[data-ft-an],[data-ft-dl]').forEach(congela);
    const w=d.defaultView;const SV=['fill','stroke','stroke-width','stroke-dasharray','opacity','fill-opacity','stroke-opacity'];
    d.querySelectorAll('svg *').forEach(e=>{const c=w.getComputedStyle(e);SV.forEach(p=>{const v=c.getPropertyValue(p);if(v&&!v.includes('url('))e.style.setProperty(p,v)})});
    d.querySelectorAll('body *').forEach(e=>{if(w.getComputedStyle(e).fontSize==='0px')e.style.setProperty('color','transparent','important');if(e.tagName==='TEXTAREA'&&!e.value&&e.placeholder){e.value=e.placeholder;e.style.opacity='.65'}});
  }
  async function motorH(esc){const h=await lib('h');return h(document.body,{x:window.scrollX,y:window.scrollY,width:W(),height:H(),windowWidth:window.innerWidth,windowHeight:window.innerHeight,scale:esc,logging:false,useCORS:true,backgroundColor:fundo(),ignoreElements:fora,onclone:noClone})}
  async function motorM(esc){const m=await lib('m');const y=window.scrollY,fx=[...document.querySelectorAll('body *')].filter(e=>getComputedStyle(e).position==='fixed'&&!fora(e));
    fx.forEach(e=>e.setAttribute('data-ft-fx',getComputedStyle(e).transform));
    try{return await m.domToCanvas(document.body,{width:W(),height:H(),scale:esc,backgroundColor:fundo(),timeout:8000,filter:n=>n.nodeType!==1||!fora(n),style:{transform:`translate(0,${-y}px)`,transformOrigin:'0 0',margin:'0',width:W()+'px',height:document.body.scrollHeight+'px'},
      onCloneEachNode:n=>{if(n.nodeType===1&&n.hasAttribute&&n.hasAttribute('data-ft-fx')){const t=n.getAttribute('data-ft-fx');n.style.transform=`translate(0,${y}px)`+(t&&t!=='none'?' '+t:'')}if(n.nodeType===1&&n.hasAttribute){n.style.animation='none';n.style.transition='none';if(n.hasAttribute('data-ft-an')||n.hasAttribute('data-ft-dl')){congela(n);if(n.hasAttribute('data-ft-dl'))n.style.setProperty('transform',`translate(0,${y}px)`,'important')}}}})}
    finally{fx.forEach(e=>e.removeAttribute('data-ft-fx'))}}
  async function tirar(){
    const esc=Math.min(3,Math.max(1.5,window.devicePixelRatio||1)),limpa=anota();let erro;
    try{for(const m of [motorH,motorM])try{const c=await prazo(m(esc),20000);if(vazia(c))throw new Error('imagem em branco');const b=await paraBlob(c);return {blob:b,w:c.width,h:c.height}}catch(e){erro=e;console.warn('foto da tela:',e)}
    }finally{limpa()}
    throw erro;
  }
  let dl=null,ocup=false;
  const pedeDl=()=>{if(!dl&&window.claude&&window.claude.use)dl=Promise.resolve(window.claude.use('downloads')).catch(()=>null);return dl||Promise.resolve(null)};
  const nome=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return `${FOTO.nome}-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.png`};
  const MSG='Você também pode segurar o dedo na imagem para salvar em Fotos ou copiar.';
  function previa(f,volta){
    const u=URL.createObjectURL(f.blob),d=document.createElement('dialog'),n=nome();d.className='ft-dlg';d.setAttribute('aria-label','Foto da tela');
    d.innerHTML=`<div class="ft-top"><h2>Foto da tela</h2><button type="button" class="ft-x">Fechar</button></div><div class="ft-img"><img alt="Foto da tela que você acabou de tirar"></div><p class="ft-msg" role="status">${MSG}</p><button type="button" class="ft-ok">Salvar ou compartilhar</button>`;
    const img=d.querySelector('img'),ok=d.querySelector('.ft-ok'),msg=d.querySelector('.ft-msg');img.src=u;
    let cap=null;pedeDl().then(x=>{cap=x;if(!x&&window.claude&&window.claude.use){ok.hidden=true;ok.style.display='none';msg.textContent='Segure o dedo na imagem para salvar em Fotos ou copiar.'}});
    ok.onclick=async()=>{
      if(!cap){if(window.claude&&window.claude.use)return;const a=document.createElement('a');a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();msg.textContent='Imagem baixada.';return}
      ok.disabled=true;
      try{await cap.save({filename:n,data:f.blob});msg.textContent='Pronto. '+MSG}
      catch(e){const c=e&&e.code;msg.textContent=c==='declined'?'Não salvei. '+MSG:c==='rate_limited'?'Muitas fotos seguidas. Espere alguns segundos e toque de novo.':'Não consegui abrir o salvamento. Segure o dedo na imagem para salvar em Fotos ou copiar.'}
      ok.disabled=false};
    d.querySelector('.ft-x').onclick=()=>d.close();
    d.addEventListener('close',()=>{d.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);if(volta&&volta.isConnected)volta.focus({preventScroll:true})});
    d.addEventListener('keydown',e=>e.stopPropagation());
    document.body.appendChild(d);d.showModal();ok.focus({preventScroll:true});
  }
  async function abrir(bt){
    if(ocup)return;ocup=true;pedeDl();document.documentElement.classList.add('ft-esp');if(bt)bt.setAttribute('aria-busy','true');
    const av=setTimeout(()=>FOTO.aviso('Preparando a foto…'),700);
    try{const f=await tirar();clearTimeout(av);const fl=document.createElement('div');fl.className='ft-flash';document.body.appendChild(fl);setTimeout(()=>fl.remove(),500);previa(f,bt)}
    catch(e){clearTimeout(av);console.error(e);FOTO.aviso('Não consegui tirar a foto desta tela. Verifique a internet e tente de novo.')}
    finally{ocup=false;document.documentElement.classList.remove('ft-esp');if(bt)bt.removeAttribute('aria-busy')}
  }
  const FOTO=window.FOTO={abrir,tirar,motores:{h:motorH,m:motorM},anota,nome:window.FOTO_NOME||'S4',aviso(m){let t=document.querySelector('.ft-av');if(!t){t=document.createElement('div');t.className='ft-av';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=m;clearTimeout(t.x);t.x=setTimeout(()=>t.remove(),3500)}};
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-foto]');if(b){e.preventDefault();e.stopPropagation();abrir(b)}},true);
})();
