(function(){
/* decoração: cérebros espalhados ao acaso a cada abertura */
(()=>{const imgs=['lateral','homunculo','coronal','limbico','sagital'],L=document.createElement('div');L.id='deco';L.setAttribute('aria-hidden','true');document.body.prepend(L);
const NAT={limbico:244,lateral:222,homunculo:480,sagital:223,coronal:174};let filled=0,side=Math.random()<.5,bag=[];const pick=()=>{if(!bag.length)bag=imgs.slice().sort(()=>Math.random()-.5);return bag.pop()};
const fill=()=>{const H=document.body.scrollHeight,W=document.documentElement.clientWidth,mob=W<700;
while(filled<H-150){const nm=pick(),im=new Image(),w=Math.min(NAT[nm],Math.round((mob?120:180)+Math.random()*(mob?70:150)));im.src='deco/'+nm+'.webp';im.alt='';im.width=w;im.decoding='async';
const mid=Math.random()<.3;const x=mid?(W*.25+Math.random()*(W*.5-w)):side?(-w*.3+Math.random()*w*.35):(W-w*.7-Math.random()*w*.35);if(!mid)side=!side;
im.style.cssText='left:'+Math.round(x)+'px;top:'+Math.round(filled+Math.random()*120)+'px;transform:rotate('+(Math.random()*24-12).toFixed(1)+'deg);opacity:'+(.5+Math.random()*.3).toFixed(2);
L.appendChild(im);filled+=(mob?260:330)+Math.random()*160}};
const go=()=>{fill();new ResizeObserver(fill).observe(document.body)};
/* espera a página carregar: a decoração nunca atrasa o conteúdo */
if(document.readyState==='complete')setTimeout(go,300);else addEventListener('load',()=>setTimeout(go,300));})();
})();
