/* Plataforma S4: motor de animações.
   - Início: a obra do dia se forma a partir de partículas de tinta (pontilhismo) e se transforma na próxima obra;
     tocar na pintura faz ondas nas partículas.
   - Troca de sala: cortina na cor da obra da sala, com título e autor.
   - Entrada suave das telas, retorno de acerto e erro, contagem dos resultados.
   Tudo leve: uma única tela de desenho (canvas) que sobrevive aos redesenhos do app, pausa quando a aba some
   ou a pintura sai da tela, e nada roda com "reduzir movimento" do aparelho ou com as animações desligadas em Mais. */
(function(){
'use strict';
const OB=()=>typeof OBRABY!=='undefined'?OBRABY:{},SO=()=>typeof SALA_OBRA!=='undefined'?SALA_OBRA:{};
const AK='s4-anim';
const mq=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const user=()=>{try{return localStorage.getItem(AK)}catch(e){return null}};
const off=()=>user()==='0'||(mq.matches&&user()!=='1');
const root=document.documentElement;
function flag(){root.classList.toggle('no-anim',off());root.classList.toggle('anim-force',user()==='1');if(off())Art.halt()}
const now=()=>performance.now();
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

/* ---------- partículas da obra do início ---------- */
const Art={
  cv:null,ctx:null,img:null,buf:null,u32:null,
  stage:null,obra:null,shown:null,settled:false,
  W:0,H:0,cw:0,ch:0,dpr:1,sp:4,n:0,
  hx:null,hy:null,fx:null,fy:null,kx:null,ky:null,x:null,y:null,
  r:null,g:null,b:null,a:null,r0:null,g0:null,b0:null,a0:null,r1:null,g1:null,b1:null,lum:null,del:null,
  mode:'idle',t0:0,dur:1500,rip:[],raf:0,paused:false,pausedAt:0,tok:0,vis:true,io:null,
  ensure(){
    if(this.cv)return;
    const c=this.cv=document.createElement('canvas');c.className='ocv';c.setAttribute('aria-hidden','true');
    this.ctx=c.getContext('2d');
    this.io='IntersectionObserver' in window?new IntersectionObserver(es=>{es.forEach(e=>{this.vis=e.isIntersecting});this.vis?this.resume():this.pause()}):null;
  },
  halt(){cancelAnimationFrame(this.raf);this.raf=0;this.mode='idle';this.rip=[];if(this.stage)this.done()},
  /* chamado depois de cada redesenho do início */
  mount(stage,obra){
    this.ensure();
    const first=!this.stage||!this.stage.isConnected;
    if(this.io){if(this.stage)this.io.unobserve(this.stage);this.io.observe(stage)}
    this.stage=stage;this.img=stage.querySelector('img');
    if(this.cv.parentNode!==stage)stage.insertBefore(this.cv,this.img.nextSibling);
    const rc=stage.getBoundingClientRect(),cw=Math.round(rc.width),ch=Math.round(rc.height);
    if(!cw||!ch){this.done();return}
    const resized=cw!==this.cw||ch!==this.ch;
    if(obra.id===this.shown&&!resized&&this.mode==='idle'){this.done();return}
    if(obra.id===this.shown&&this.mode!=='idle'&&!resized){if(this.mode==='ripple'){stage.classList.add('fx-rip','fx-done');this.loop();return}stage.classList.add('fx-run');stage.classList.remove('fx-done');this.card(this.mode==='morph'&&now()-this.t0<this.dur*.62);this.loop();return}
    if(resized&&this.n)this.n=0;
    this.size(cw,ch);
    /* volta ao início com a mesma obra, mas tela de outro tamanho: refaz sem animar */
    if(obra.id===this.shown&&!first){this.load(obra,false);return}
    this.load(obra,true);
  },
  size(cw,ch){
    this.cw=cw;this.ch=ch;this.dpr=Math.min(window.devicePixelRatio||1,2);
    const cap=(navigator.hardwareConcurrency||4)<=4||cw<600?9000:15000;
    this.sp=Math.max(cw<600?3:4,Math.sqrt(cw*ch/cap));
    this.W=Math.round(cw*this.dpr);this.H=Math.round(ch*this.dpr);
    this.cv.width=this.W;this.cv.height=this.H;
    this.buf=this.ctx.createImageData(this.W,this.H);this.u32=new Uint32Array(this.buf.data.buffer);
  },
  pixels(obra){
    return new Promise((ok,bad)=>{const im=new Image();im.decoding='async';im.onload=()=>ok(im);im.onerror=bad;im.src=obra.img}).then(im=>{
      const gw=Math.max(8,Math.round(this.cw/this.sp)),gh=Math.max(4,Math.round(this.ch/this.sp));
      const c=document.createElement('canvas');c.width=gw;c.height=gh;const g=c.getContext('2d');
      const [px,py]=String(obra.pos||'50% 50%').split(' ').map(v=>(parseFloat(v)||50)/100);
      const s=Math.max(gw/im.naturalWidth,gh/im.naturalHeight),dw=im.naturalWidth*s,dh=im.naturalHeight*s;
      g.drawImage(im,(gw-dw)*px,(gh-dh)*py,dw,dh);
      return {gw,gh,d:g.getImageData(0,0,gw,gh).data};
    });
  },
  load(obra,animate){
    const tok=++this.tok;this.obra=obra;
    if(animate)this.stage.classList.add('fx-run');
    this.pixels(obra).then(p=>{if(tok!==this.tok||!this.stage)return;this.target(p,animate);this.shown=obra.id}).catch(()=>{if(tok===this.tok){this.shown=obra.id;this.done()}});
  },
  alloc(n){const F=()=>new Float32Array(n);
    ['hx','hy','fx','fy','kx','ky','x','y','r','g','b','a','r0','g0','b0','a0','r1','g1','b1','lum','del'].forEach(k=>this[k]=F())},
  target(p,animate){
    const {gw,gh,d}=p,n=gw*gh,sx=this.cw/gw,sy=this.ch/gh,had=this.n===n;
    if(!had){this.alloc(n);this.n=n}
    /* casas da nova pintura, ordenadas por brilho; partículas atuais também, para cada uma ir à casa de brilho parecido */
    const slots=new Array(n);for(let i=0;i<n;i++){const o=i*4;slots[i]=[i,.299*d[o]+.587*d[o+1]+.114*d[o+2]]}
    slots.sort((A,B)=>A[1]-B[1]);
    const parts=new Array(n);for(let i=0;i<n;i++)parts[i]=[i,had?this.lum[i]:Math.random()*255];
    parts.sort((A,B)=>A[1]-B[1]);
    const W=this.cw,H=this.ch;
    for(let k=0;k<n;k++){
      const p=parts[k][0],s=slots[k][0],o=s*4;
      const hx=(s%gw+.5)*sx,hy=((s/gw|0)+.5)*sy;
      this.hx[p]=hx;this.hy[p]=hy;this.r1[p]=d[o];this.g1[p]=d[o+1];this.b1[p]=d[o+2];this.lum[p]=slots[k][1];
      if(had&&this.a[p]>0){this.fx[p]=this.x[p];this.fy[p]=this.y[p];this.r0[p]=this.r[p];this.g0[p]=this.g[p];this.b0[p]=this.b[p];this.a0[p]=this.a[p]}
      else{/* primeira vez: poeira que vem de baixo e dos lados, como tinta soprada */
        const ang=Math.random()*Math.PI*2,rad=(.35+Math.random()*.7)*Math.max(W,H);
        this.fx[p]=W/2+Math.cos(ang)*rad*.8;this.fy[p]=H*.9+Math.sin(ang)*rad*.5;
        this.r0[p]=d[o];this.g0[p]=d[o+1];this.b0[p]=d[o+2];this.a0[p]=0}
      const mx=(this.fx[p]+hx)/2,my=(this.fy[p]+hy)/2,dx=hx-this.fx[p],dy=hy-this.fy[p],sw=(Math.random()-.5)*.9;
      this.kx[p]=mx-dy*sw;this.ky[p]=my+dx*sw-Math.random()*H*.25;
      this.del[p]=(hx/W)*.32+Math.random()*.14;
    }
    if(!animate){for(let p=0;p<n;p++){this.x[p]=this.hx[p];this.y[p]=this.hy[p];this.r[p]=this.r1[p];this.g[p]=this.g1[p];this.b[p]=this.b1[p];this.a[p]=255}
      this.mode='idle';this.draw();this.done();return}
    this.mode='morph';this.dur=had?1700:2100;this.t0=now();this.settled=false;
    this.rip=[];this.stage.classList.add('fx-run');this.stage.classList.remove('fx-done','fx-rip');
    this.card(true);this.loop();
  },
  card(on){const c=this.stage&&this.stage.querySelector('.ocard');if(c)c.classList.toggle('on',on)},
  done(){if(!this.stage)return;this.stage.classList.remove('fx-run');this.stage.classList.add('fx-done');this.card(false)},
  loop(){if(this.raf||this.paused)return;const f=()=>{this.raf=0;if(this.paused)return;const go=this.step();this.draw();if(go)this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)},
  pause(){if(this.paused)return;this.paused=true;this.pausedAt=now();cancelAnimationFrame(this.raf);this.raf=0},
  resume(){if(!this.paused||document.hidden||!this.vis)return;const dt=now()-this.pausedAt;this.paused=false;this.t0+=dt;this.rip.forEach(r=>r.t+=dt);if(this.mode!=='idle')this.loop()},
  step(){
    const n=this.n,t=now();
    if(this.mode==='morph'){
      const el=(t-this.t0)/this.dur,len=.55;let all=true;
      for(let p=0;p<n;p++){
        let l=(el-this.del[p])/len;if(l<1)all=false;l=clamp(l,0,1);const e=ease(l),u=1-e;
        this.x[p]=u*u*this.fx[p]+2*u*e*this.kx[p]+e*e*this.hx[p];
        this.y[p]=u*u*this.fy[p]+2*u*e*this.ky[p]+e*e*this.hy[p];
        this.r[p]=this.r0[p]+(this.r1[p]-this.r0[p])*e;this.g[p]=this.g0[p]+(this.g1[p]-this.g0[p])*e;
        this.b[p]=this.b0[p]+(this.b1[p]-this.b0[p])*e;this.a[p]=this.a0[p]+(255-this.a0[p])*Math.min(1,l*2.2);
      }
      if(el>.62)this.card(false);
      if(all){this.mode='idle';this.settled=true;this.done();return false}
      return true;
    }
    if(this.mode==='ripple'){
      /* a pintura fica visível; só a tinta que a onda levanta é desenhada por cima */
      this.rip=this.rip.filter(r=>t-r.t<2400);
      if(!this.rip.length){for(let p=0;p<n;p++){this.x[p]=this.hx[p];this.y[p]=this.hy[p];this.r[p]=this.r1[p];this.g[p]=this.g1[p];this.b[p]=this.b1[p];this.a[p]=255}this.mode='idle';this.stage.classList.remove('fx-rip');this.u32.fill(0);this.ctx.putImageData(this.buf,0,0);return false}
      for(let p=0;p<n;p++){let ox=0,oy=0,gl=0;const hx=this.hx[p],hy=this.hy[p];
        for(const r of this.rip){const age=(t-r.t)/1000,dx=hx-r.x,dy=hy-r.y,dd=Math.sqrt(dx*dx+dy*dy)+.001,fr=age*280,q=dd-fr;
          if(q>80||q<-120)continue;const env=Math.exp(-q*q/1400)*Math.exp(-age*1.4)*r.k,s=Math.sin(q*.18)*14*env;ox+=dx/dd*s;oy+=dy/dd*s;gl+=env}
        this.x[p]=hx+ox;this.y[p]=hy+oy;const L=Math.min(.3,gl*.25);
        this.a[p]=gl>.03?Math.min(255,gl*600):0;
        this.r[p]=this.r1[p]+(255-this.r1[p])*L;this.g[p]=this.g1[p]+(255-this.g1[p])*L;this.b[p]=this.b1[p]+(255-this.b1[p])*L}
      return true;
    }
    return false;
  },
  draw(){
    const u=this.u32;if(!u)return;u.fill(0);
    const W=this.W,H=this.H,dpr=this.dpr,n=this.n,big=Math.max(1,Math.ceil(this.sp*dpr)),small=Math.max(1,Math.round(this.sp*dpr*.55));
        for(let p=0;p<n;p++){const a=this.a[p];if(a<4)continue;
      const z=this.mode==='morph'&&(this.x[p]!==this.hx[p]||this.y[p]!==this.hy[p])?small:big;
      const X=(this.x[p]*dpr-z/2)|0,Y=(this.y[p]*dpr-z/2)|0;if(X<0||Y<0||X+z>W||Y+z>H)continue;
      const c=((a&255)<<24)|((this.b[p]&255)<<16)|((this.g[p]&255)<<8)|(this.r[p]&255);
      for(let j=0;j<z;j++){let i=(Y+j)*W+X;for(let k=0;k<z;k++)u[i++]=c}}
    this.ctx.putImageData(this.buf,0,0);
  },
  ripple(x,y,k){
    if(off()||!this.n||this.mode==='morph')return;
    this.rip.push({x,y,t:now(),k:k||1});if(this.rip.length>6)this.rip.shift();
    if(this.mode!=='ripple'){this.mode='ripple';this.stage.classList.add('fx-rip')}
    this.loop();
  }
};
document.addEventListener('visibilitychange',()=>document.hidden?Art.pause():Art.resume());
/* toque na pintura: onda; arrastar com o mouse: rastro; mouse por cima: leve inclinação */
let down=null,lastRip=0;
const inStage=e=>{const s=e.target.closest&&e.target.closest('.ostage');return s&&!e.target.closest('button,a')?s:null};
const local=(s,e)=>{const r=s.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
document.addEventListener('pointerdown',e=>{const s=inStage(e);if(s)down={x:e.clientX,y:e.clientY,t:now(),s,m:e.pointerType==='mouse'}});
document.addEventListener('pointermove',e=>{
  const s=inStage(e);
  if(s&&e.pointerType==='mouse'&&!off()){const r=s.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;s.style.setProperty('--rx',(-py*3).toFixed(2)+'deg');s.style.setProperty('--ry',(px*4).toFixed(2)+'deg')}
  if(down&&down.m&&s===down.s&&now()-lastRip>90&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>12){lastRip=now();const [x,y]=local(s,e);Art.ripple(x,y,.55)}
});
document.addEventListener('mouseout',e=>{const s=e.target.closest&&e.target.closest('.ostage');if(s&&!s.contains(e.relatedTarget)){s.style.setProperty('--rx','0deg');s.style.setProperty('--ry','0deg')}});
document.addEventListener('pointerup',e=>{if(!down)return;const d=down;down=null;
  if(now()-d.t<450&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<10&&d.s.isConnected){const [x,y]=local(d.s,e);Art.ripple(x,y,1)}});
window.addEventListener('resize',()=>{clearTimeout(Art.rz);Art.rz=setTimeout(()=>{const s=document.querySelector('.ostage');if(s&&Art.obra)Art.mount(s,Art.obra)},250)});

/* ---------- cortina da troca de sala ---------- */
let cortT=0;
function cortina(salaId){
  const o=OB()[SO()[salaId]];if(!o)return;
  const m=((window.S4DATA||{}).MAT||[]).find(x=>x.id===salaId);
  document.querySelectorAll('.cortina').forEach(x=>x.remove());
  const el=document.createElement('div');el.className='cortina';el.setAttribute('aria-hidden','true');
  el.style.cssText=`--ol:${o.l};--od:${o.d};--bgi:url("${new URL(o.img,location.href).href}");--bgp:${o.pos}`;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  el.innerHTML=`<div class="cin"><p class="csala">${esc(m?m.name:'Sala')}</p><h2>${esc(o.t)}</h2><p class="caut">${esc(o.a)} · ${esc(o.y)}</p></div>`;
  document.body.appendChild(el);clearTimeout(cortT);cortT=setTimeout(()=>el.remove(),1200);
}

/* ---------- contagem dos resultados ---------- */
let lastBig='';
function countUp(el){
  const txt=el.textContent,m=txt.match(/^(\d+)(.*)$/);if(!m)return;
  const key=location.hash+'|'+txt;if(key===lastBig)return;lastBig=key;
  const to=+m[1],rest=m[2];if(to<1)return;const t0=now(),D=Math.min(900,350+to*30);
  const f=()=>{if(!el.isConnected)return;const e=clamp((now()-t0)/D,0,1),v=Math.round(to*(1-Math.pow(1-e,3)));el.textContent=v+rest;if(e<1)requestAnimationFrame(f);else el.classList.add('fx-pop')};
  el.textContent='0'+rest;requestAnimationFrame(f);
}

/* ---------- ganchos chamados pelo app ---------- */
let marks=[],enterT=0,enterTo=0,prevHash=null,obraT=0,obraId=null;
/* barras de progresso: o app redesenha a tela a cada resposta; guardo a largura anterior para a barra crescer do ponto
   onde estava até o novo valor, em vez de pular */
const BARS={};
function bars(h){const go=!off();
  document.querySelectorAll('#app .bar>i,#app .bar>span').forEach((b,j)=>{const k=h+'|b'+j,w=b.style.width,p=BARS[k];BARS[k]=w;
    if(go&&p!=null&&p!==w){b.style.setProperty('--w0',p);b.classList.remove('fx-grow');void b.offsetWidth;b.classList.add('fx-grow')}});
  document.querySelectorAll('#app [data-grow]').forEach(b=>{const k=h+'|'+b.dataset.grow,w=b.style.getPropertyValue('--f'),p=BARS[k];BARS[k]=w;
    if(go&&p!=null&&p!==w){b.style.setProperty('--f0',p);b.classList.remove('fx-grow');void b.offsetWidth;b.classList.add('fx-grow')}});
}
const S4FX={
  off,
  state(){const u=user();return u==='0'?'off':u==='1'?'on':mq.matches?'sys':'on'},
  toggle(){try{if(off())localStorage.setItem(AK,'1');else localStorage.setItem(AK,'0')}catch(e){}flag()},
  mark(sel,cls){marks.push([sel,cls])},
  before(h,changed,first){
    if(!changed||first||off()){return}
    const m=h.match(/^#\/materia\/(\w+)/),pm=(prevHash||'').match(/^#\/materia\/(\w+)/);
    const fromHub=!prevHash||prevHash==='#/'||prevHash==='#'||prevHash.startsWith('#/obras')||!!pm;
    if(m&&fromHub&&(!pm||pm[1]!==m[1]))cortina(m[1]);
  },
  after(h,changed,first){
    const app=document.getElementById('app'),t=now();
    if(changed){prevHash=h;enterT=t}
    const q=marks;marks=[];
    try{bars(h)}catch(e){}
    if(off()){app.classList.remove('pg-in');const s=document.querySelector('.ostage');if(s)s.classList.add('fx-done');return}
    /* entrada da tela: se o app redesenhar no meio (dados chegando), a animação continua de onde estava */
    const el=t-enterT;
    if(el<1500){app.classList.add('pg-in');app.style.setProperty('--el',Math.round(el)+'ms');clearTimeout(enterTo);enterTo=setTimeout(()=>app.classList.remove('pg-in'),1500-el)}
    else app.classList.remove('pg-in');
    q.forEach(([s,c])=>{try{const x=document.querySelector(s);if(x){x.classList.remove(c);void x.offsetWidth;x.classList.add(c)}}catch(e){}});
    document.querySelectorAll('.result .big,.done .big').forEach(countUp);
    const stage=document.querySelector('.obra.hero .ostage');
    if(stage){const id=stage.dataset.ob,o=OB()[id],hero=stage.closest('.obra');
      if(id!==obraId){obraId=id;obraT=t}
      const oe=t-obraT;if(oe<2600){hero.classList.add('fx-new');hero.style.setProperty('--oel',Math.round(oe)+'ms')}
      if(o)Art.mount(stage,o)}
    else if(Art.raf){cancelAnimationFrame(Art.raf);Art.raf=0;if(Art.mode==='ripple'){Art.mode='idle';Art.rip=[]}}
  }
};
if(mq.addEventListener)mq.addEventListener('change',flag);
flag();
window.S4FX=S4FX;
})();
