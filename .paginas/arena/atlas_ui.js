/* ---------- 🖼️ jogo e modo estudo do atlas ---------- */
const ATL_OF=a=>Object.keys(ATLAS).filter(k=>ATLAS[k].area===a);
function atlasSVG(id,quiz){return `<div class="atl" style="--acc:var(--${ATLAS[id].area})">${atlasPic(id,quiz)}</div>`;}
function flashHS(root,h,cls){root.querySelectorAll(`.hs[data-h="${h}"]`).forEach(g=>{g.classList.add(cls);setTimeout(()=>g.classList.remove(cls),cls==="hl-bad"?700:100000);});}
function gDes(i){const id=ATL_OF(run.a)[i],A=ATLAS[id];const qs=shuffle(A.q).slice(0,run.rol?3:5);let k=0,first=0,missed=false;
  const S2=$("#stage");
  const ask=()=>{S2.innerHTML=`<p class="hint"><b>${esc(A.t)}</b> · pergunta ${k+1} de ${qs.length}</p><div class="qbox">${esc(qs[k][0])}</div>${atlasSVG(id,true)}<div id="cap"></div>`;missed=false;
    S2.querySelectorAll(".hs").forEach(g=>g.addEventListener("click",(ev)=>{ev.preventDefault();if(S2.dataset.lock==="1")return;const h=g.dataset.h,[nm,ds]=A.hot[h];
      if(h===qs[k][1]){S2.dataset.lock="1";if(!missed)first++;flashHS(S2,h,"hl-ok");
        $("#cap").innerHTML=`<div class="fb ok"><b>${esc(nm)}.</b> ${esc(ds)}</div><div class="row"><button class="btn" id="qn">${k+1<qs.length?"Próxima pergunta":"Ver resultado"}</button></div>`;
        $("#qn").onclick=()=>{S2.dataset.lock="0";k++;if(k<qs.length)ask();else end();};}
      else{missed=true;flashHS(S2,h,"hl-bad");$("#cap").innerHTML=`<div class="fb bad">Isso é <b>${esc(nm)}</b>: ${esc(ds)} Tente de novo.</div>`;}}));};
  const end=()=>{const ok=first>=Math.ceil(qs.length*.8);done(ok,first*4);
    S2.innerHTML=`<p class="hint"><b>${esc(A.t)}</b></p>${atlasSVG(id,false)}<div class="fb ${ok?"ok":"bad"}"><b>${first} de ${qs.length} de primeira.</b></div><div class="mem">🧠 <b>Para decorar:</b> ${esc(A.mem)}</div>`+(run.rol&&run.lives<=0?"":nextBtn());bindNext();if(run.rol&&run.lives<=0)setTimeout(endRoulette,1500);};
  S2.dataset.lock="0";ask();}
function openStudy(id){view={v:"study",id};render();window.scrollTo({top:0});}
function renderStudy(){const A=ATLAS[view.id];const app=$("#app");
  app.innerHTML=topbar(view.from==="home"?"Mapa":AREAS[A.area].nome)+`<div class="play" style="--acc:var(--${A.area})"><div class="ptitle"><h3>🖼️ ${esc(A.t)}</h3><span class="k">${AREAS[A.area].nome}</span></div>
   <p class="hint">Toque em cada parte do desenho para ler o que ela é. Depois teste sem os nomes.</p>${atlasSVG(view.id,false)}<div id="cap"></div>
   <div class="mem">🧠 <b>Para decorar:</b> ${esc(A.mem)}</div><div class="row"><button class="btn" id="tst">Testar sem os nomes</button></div></div>`;
  $("#bk").onclick=()=>view.from==="home"?go({v:"atlas"}):go({v:"room",a:A.area});
  app.querySelectorAll(".hs").forEach(g=>g.addEventListener("click",()=>{const [nm,ds]=A.hot[g.dataset.h];app.querySelectorAll(".hs").forEach(x=>x.classList.remove("hl-ok"));g.classList.add("hl-ok");$("#cap").innerHTML=`<div class="fb ok"><b>${esc(nm)}.</b> ${esc(ds)}</div>`;}));
  $("#tst").onclick=()=>{const idx=ATL_OF(A.area).indexOf(view.id);view={v:"play"};run={a:A.area,g:"des",items:[idx],k:0,ok:0,res:[],rol:false};render();};}
function renderAtlasIndex(){const app=$("#app");
  app.innerHTML=topbar("Mapa")+`<h2 style="margin:.4rem 0 .2rem">🖼️ Atlas visual</h2><p class="hint">Desenhos para decorar. Toque em um para estudar e depois teste sem os nomes.</p>
  <div class="atlgrid">${Object.entries(ATLAS).map(([id,A])=>`<button class="atlcard" data-id="${id}" style="--acc:var(--${A.area})"><div class="mini"><img src="img/${A.img}" alt=""></div><b>${esc(A.t)}</b><span>${AREAS[A.area].nome}</span></button>`).join("")}</div>`;
  $("#bk").onclick=()=>go({v:"home"});
  app.querySelectorAll(".atlcard").forEach(b=>b.onclick=()=>{view={v:"study",id:b.dataset.id,from:"home"};render();window.scrollTo({top:0});});}
