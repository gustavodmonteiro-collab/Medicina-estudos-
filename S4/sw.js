/* Service worker da Plataforma S4: funciona offline depois da primeira visita. */
const V='s4-v12';
const SHELL=['./','index.html','css/app.css','js/data.js','js/app.js','js/deco.js','sons.js',
'conteudo/aulas.json','conteudo/treinos.json','manifest.webmanifest',
'fonts/inter-latin.woff2','fonts/kalam-700-latin.woff2','icons/icon.svg','icons/icon-192.png',
'deco/lateral.webp','deco/homunculo.webp','deco/coronal.webp','deco/limbico.webp','deco/sagital.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  // Conteúdo e páginas: rede primeiro (pega atualizações), cache se offline.
  if(u.pathname.endsWith('.json')||r.mode==='navigate'||u.pathname.endsWith('.js')||u.pathname.endsWith('.css')){
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})
      .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
    return;
  }
  // Fontes, imagens, ícones: cache primeiro.
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
});
