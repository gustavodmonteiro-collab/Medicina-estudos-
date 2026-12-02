/* ====== 🖼️ ATLAS VISUAL: desenhos com áreas tocáveis ====== */
const P2=(r,a,cx,cy)=>[cx+r*Math.cos(a),cy+r*Math.sin(a)].map(v=>v.toFixed(1));
function hex(cx,cy,r,rot=0){return Array.from({length:6},(_,i)=>P2(r,rot+i*Math.PI/3,cx,cy).join(",")).join(" ");}
function wav(x1,y,x2,amp,n){let d=`M${x1} ${y}`;const w=(x2-x1)/n;for(let i=0;i<n;i++)d+=` q ${w/2} ${i%2?amp:-amp} ${w} 0`;return d;}
function H(id,inner){return `<g class="hs" data-h="${id}">${inner}</g>`;}
function L(x,y,t,anchor="start"){return `<text class="lbl" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;}
function Lline(x1,y1,x2,y2){return `<line class="lbl ll" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;}

const ATLAS={
/* ---------- 1. estrutura ---------- */
estr:{area:"mic",t:"Anatomia do vírus",
 mem:"O envelope é \"emprestado\" da célula: vem do hospedeiro e é frágil, por isso esses vírus passam por secreções, sangue e sexo. Sem envelope, o vírus aguenta o ambiente e o ácido do estômago, por isso passa por via fecal-oral.",
 hot:{env:["Envelope","Bicamada lipídica que vem da membrana do HOSPEDEIRO. Frágil."],gp:["Glicoproteínas","Codificadas pelo VÍRUS. São os principais antígenos."],cap:["Capsídeo","Capa proteica feita de protômeros. Protege o genoma e define a simetria."],gen:["Ácido nucleico","DNA ou RNA, nunca os dois."],nu:["Vírus não envelopado","Resiste ao ambiente → fecal-oral (HAV, HEV, adenovírus, rotavírus)."]},
 q:[["Toque na parte que vem da membrana do hospedeiro","env"],["Toque nos principais antígenos virais","gp"],["Toque na capa proteica feita de protômeros","cap"],["Toque no material genético","gen"],["Toque no vírus que resiste ao ambiente e passa por via fecal-oral","nu"]],
 svg(){let sp="";for(let i=0;i<14;i++){const a=i*2*Math.PI/14;const [x1,y1]=P2(60,a,95,118),[x2,y2]=P2(74,a,95,118),[x3,y3]=P2(78,a,95,118);sp+=`<line class="k-mic" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="3"/><circle class="f-mic" cx="${x3}" cy="${y3}" r="5"/>`;}
  return `<svg viewBox="0 0 360 250">
  ${H("env",`<circle cx="95" cy="118" r="60" class="hit" stroke-width="16"/><circle cx="95" cy="118" r="60" class="k-ink" stroke-width="5" fill="none"/><circle cx="95" cy="118" r="55" class="k-mute" stroke-width="1.5" fill="none"/>`)}
  ${H("gp",`<circle cx="95" cy="118" r="76" class="hit" stroke-width="14"/>${sp}`)}
  ${H("cap",`<polygon points="${hex(95,118,40)}" class="f-soft k-mic" stroke-width="3"/>`)}
  ${H("gen",`<path d="${wav(72,118,118,7,6)}" class="k-pat" stroke-width="3.5" fill="none"/><rect x="66" y="104" width="58" height="28" class="hit2"/>`)}
  ${H("nu",`<polygon points="${hex(268,118,46,Math.PI/6)}" class="f-soft k-par" stroke-width="3"/><polygon points="${hex(268,118,46,Math.PI/6)}" class="hit3"/><path d="${wav(246,118,290,7,6)}" class="k-pat" stroke-width="3.5" fill="none"/>`)}
  ${L(95,22,"ENVELOPADO","middle")}${L(268,22,"NÃO ENVELOPADO","middle")}
  ${L(10,232,"frágil → respiratória, sexual, sangue")}${L(200,232,"resistente → fecal-oral")}
  ${L(95,246,"influenza, HIV, HBV, HCV","middle")}${L(268,246,"HAV, HEV, adeno, rotavírus","middle")}
  </svg>`;}},
/* ---------- 2. simetria ---------- */
sim:{area:"mic",t:"Simetria do capsídeo",
 mem:"Helicoidal = \"mola\": influenza, raiva, Ebola, hantavírus. Icosaédrica = \"bola de 20 faces\": adeno, herpes, pólio, HPV, rotavírus, HIV.",
 hot:{ico:["Icosaédrica","Adenovírus, herpes, poliovírus, HPV, rotavírus, HIV."],hel:["Helicoidal","Influenza, raiva, Ebola, hantavírus, mosaico do tabaco."]},
 q:[["Toque na simetria do vírus influenza","hel"],["Toque na simetria do adenovírus","ico"],["Toque na simetria do vírus da raiva","hel"],["Toque na simetria do herpesvírus","ico"],["Toque na simetria do Ebola","hel"],["Toque na simetria do poliovírus","ico"]],
 svg(){const c=[95,115],pts=Array.from({length:6},(_,i)=>P2(58,i*Math.PI/3-Math.PI/2,...c));
  let tri="";for(let i=0;i<6;i++){const a=pts[i],b=pts[(i+1)%6];tri+=`<polygon points="${c.join(",")} ${a.join(",")} ${b.join(",")}" class="${i%2?"f-soft":"f-soft2"} k-mic" stroke-width="2"/>`;}
  let coil="";for(let i=0;i<11;i++)coil+=`<ellipse cx="${210+i*12}" cy="115" rx="7" ry="30" class="k-par" stroke-width="3" fill="none"/>`;
  return `<svg viewBox="0 0 360 230">${H("ico",`<circle cx="95" cy="115" r="66" class="hit3"/>${tri}`)}${H("hel",`<rect x="195" y="75" width="150" height="80" class="hit3"/>${coil}<path d="M200 115 H340" class="k-pat" stroke-width="3" stroke-dasharray="4 4"/>`)}
  ${L(95,200,"ICOSAÉDRICA","middle")}${L(270,200,"HELICOIDAL","middle")}${L(95,218,"adeno · herpes · pólio · HPV · HIV","middle")}${L(270,218,"influenza · raiva · Ebola","middle")}</svg>`;}},
/* ---------- 3. influenza ---------- */
flu:{area:"mic",t:"Vírus influenza",
 mem:"HA = \"Hora de Acoplar\": gruda no ácido siálico e é o alvo da vacina. NA = \"Na hora de sair\": libera os vírions e é o alvo do oseltamivir. 8 segmentos = baralho que se embaralha (shift).",
 hot:{ha:["Hemaglutinina (HA)","Liga ao ácido siálico, aglutina hemácias, é o alvo dos anticorpos e da vacina. 15 subtipos (H1–H15)."],na:["Neuraminidase (NA)","Libera os vírions no brotamento, reduz a viscosidade do muco. Alvo do oseltamivir. 9 subtipos (N1–N9)."],seg:["8 segmentos de RNA","A e B têm 8 e C tem 7. Os segmentos permitem o rearranjo entre vírus humano, aviário e suíno, que é o SHIFT."],env:["Envelope","Vem do hospedeiro. Família Orthomyxoviridae."]},
 q:[["Toque na proteína que se liga ao ácido siálico","ha"],["Toque no alvo do oseltamivir","na"],["Toque no que permite o rearranjo que causa pandemias","seg"],["Toque na proteína que libera os vírions no brotamento","na"],["Toque no principal alvo da vacina","ha"],["Toque na estrutura que aglutina hemácias","ha"],["Toque na parte que vem da célula hospedeira","env"]],
 svg(){let ha="",na="";for(let i=0;i<16;i++){const a=i*2*Math.PI/16;const [x1,y1]=P2(70,a,180,118),[x2,y2]=P2(86,a,180,118);
   if(i%2===0){const [tx,ty]=P2(92,a,180,118);const [l1x,l1y]=P2(86,a-0.09,180,118),[l2x,l2y]=P2(86,a+0.09,180,118);ha+=`<line class="k-mic" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="3"/><polygon points="${tx},${ty} ${l1x},${l1y} ${l2x},${l2y}" class="f-mic"/>`;}
   else{const [bx,by]=P2(90,a,180,118);na+=`<line class="k-imu" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="3"/><rect x="${(bx-5).toFixed(1)}" y="${(by-5).toFixed(1)}" width="10" height="10" rx="2" class="f-imu"/>`;}}
  let seg="";for(let i=0;i<8;i++){const x=136+(i%4)*24,y=i<4?96:126;seg+=`<rect x="${x}" y="${y}" width="16" height="22" rx="7" class="${i%2?"f-pat":"f-par"}"/>`;}
  return `<svg viewBox="0 0 360 250">${H("env",`<circle cx="180" cy="118" r="70" class="hit" stroke-width="14"/><circle cx="180" cy="118" r="70" class="k-ink f-softc" stroke-width="5"/>`)}
  ${H("ha",`<circle cx="180" cy="118" r="90" class="hitd" stroke-width="12" stroke-dasharray="14 14"/>${ha}`)}${H("na",`<circle cx="180" cy="118" r="90" class="hitd" stroke-width="12" stroke-dasharray="14 14" stroke-dashoffset="14"/>${na}`)}
  ${H("seg",`<rect x="128" y="88" width="104" height="66" class="hit3"/>${seg}`)}
  ${L(8,24,"▲ HA: liga ao ácido siálico")}${L(352,24,"■ NA: libera os vírions","end")}${L(180,236,"8 segmentos de RNA (C tem 7) → shift","middle")}</svg>`;}},
/* ---------- 4. HIV ---------- */
hiv:{area:"mic",t:"Vírion do HIV",
 mem:"De fora para dentro: gp120 (\"chave\" do CD4) sobre gp41 (\"âncora\" da fusão) → matriz p17 → capsídeo cônico p24 → 2 fitas de RNA + 3 enzimas: TR (tenofovir, lamivudina), IN (dolutegravir) e PR (indinavir, ritonavir).",
 hot:{gp120:["gp120","Liga ao CD4 e ao correceptor (CCR5 ou CXCR4). Tem a alça V3, a mais variável."],gp41:["gp41","Expõe o peptídeo de fusão: funde o envelope à membrana."],env:["Envelope","Vem da célula hospedeira."],mat:["Matriz p17","Camada sob o envelope (gene gag)."],cap:["Capsídeo p24","Cônico. O antígeno p24 é detectado antes da soroconversão. Alvo do lenacapavir."],rna:["2 fitas de RNA +","Genoma de 9,2 kb, alta recombinação."],rt:["Transcriptase reversa","RNA → DNA. Alvo de tenofovir e lamivudina. Erra muito, daí a quasi-espécie."],in:["Integrase","Integra o DNA no genoma (provírus). Alvo do dolutegravir."],pr:["Protease","Amadurece o vírion depois do brotamento. Alvo de indinavir e ritonavir."]},
 q:[["Toque na glicoproteína que se liga ao CD4","gp120"],["Toque na proteína que faz a fusão","gp41"],["Toque no capsídeo (antígeno detectado antes da soroconversão)","cap"],["Toque na enzima alvo do tenofovir e da lamivudina","rt"],["Toque na enzima alvo do dolutegravir","in"],["Toque na enzima que amadurece o vírion após o brotamento","pr"],["Toque no genoma do HIV","rna"],["Toque na estrutura com a alça V3, a mais variável","gp120"],["Toque na camada de matriz (p17)","mat"]],
 svg(){let g1="",g4="";for(let i=0;i<10;i++){const a=i*2*Math.PI/10+.3;const [x1,y1]=P2(80,a,180,120),[x2,y2]=P2(92,a,180,120),[x3,y3]=P2(99,a,180,120);
   g4+=`<line class="k-imu" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="5" stroke-linecap="round"/>`;g1+=`<circle cx="${x3}" cy="${y3}" r="8" class="f-mic"/>`;}
  return `<svg viewBox="0 0 360 260">${H("env",`<circle cx="180" cy="120" r="80" class="hit" stroke-width="10"/><circle cx="180" cy="120" r="80" class="k-ink f-softc" stroke-width="5"/>`)}
  ${H("gp41",`<circle cx="180" cy="120" r="87" class="hit" stroke-width="8"/>${g4}`)}${H("gp120",`<circle cx="180" cy="120" r="99" class="hit" stroke-width="16"/>${g1}`)}
  ${H("mat",`<circle cx="180" cy="120" r="70" class="hit" stroke-width="10"/><circle cx="180" cy="120" r="70" class="k-par" stroke-width="3" stroke-dasharray="3 5" fill="none"/>`)}
  ${H("cap",`<path d="M150 70 L210 70 L232 172 L128 172 Z" class="hit" stroke-width="10" fill="none"/><path d="M150 70 L210 70 L232 172 L128 172 Z" class="k-pat f-soft" stroke-width="3.5"/>`)}
  ${H("rna",`<rect x="152" y="86" width="56" height="30" class="hit3"/><path d="${wav(156,94,204,5,6)}" class="k-pat" stroke-width="3" fill="none"/><path d="${wav(156,108,204,5,6)}" class="k-pat" stroke-width="3" fill="none"/>`)}
  ${H("rt",`<circle cx="152" cy="146" r="13" class="f-par"/><text x="152" y="150" text-anchor="middle" class="tin">TR</text>`)}
  ${H("in",`<circle cx="180" cy="134" r="13" class="f-imu"/><text x="180" y="138" text-anchor="middle" class="tin">IN</text>`)}
  ${H("pr",`<circle cx="208" cy="152" r="13" class="f-mic"/><text x="208" y="156" text-anchor="middle" class="tin">PR</text>`)}
  ${L(8,18,"● gp120 → CD4")}${L(352,18,"┃ gp41 → fusão","end")}${L(180,244,"capsídeo p24 · 2 RNA · TR · IN · PR","middle")}</svg>`;}},
/* ---------- 5. hepatites ---------- */
hep:{area:"mic",t:"As cinco hepatites",
 mem:"As VOGAIS (A e E) entram pela BOCA: fecal-oral, sem envelope, não cronificam. As CONSOANTES (B, C e D) entram pelo SANGUE e cronificam. B é a única de DNA (B de \"Bicho diferente\"). C de \"Cura, mas sem vaCina\". D de \"Dependente\" do B.",
 hot:{A:["Hepatite A","Picornaviridae, RNA, sem envelope. Fecal-oral, não cronifica, imunidade para a vida toda. Tem vacina."],B:["Hepatite B","Hepadnaviridae, ÚNICA DE DNA. Sexual e parenteral. Cronifica em 90% dos RN e 5% dos adultos. Vacina. Tem tratamento, sem cura."],C:["Hepatite C","Flaviviridae, RNA. Parenteral. Cronifica em 80%. SEM vacina, mas TEM cura (> 90%)."],D:["Hepatite D","RNA defectivo: usa o HBsAg do B. Superinfecção → fulminante (40% das fulminantes)."],E:["Hepatite E","Hepeviridae, RNA, sem envelope. Fecal-oral e carne de porco. Grave em GESTANTES."]},
 q:[["Toque na única de DNA","B"],["Toque na que cronifica em 90% dos recém-nascidos","B"],["Toque na que não tem vacina, mas tem cura","C"],["Toque na que precisa do HBsAg para existir","D"],["Toque na que é grave em gestantes","E"],["Toque na que dá imunidade para a vida toda e não cronifica","A"],["Toque na que cronifica em 80% em qualquer idade","C"],["Toque na ligada à carne de porco malcozida","E"],["Toque na responsável por 40% das hepatites fulminantes","D"]],
 svg(){const box=(x,y,id,cls,env,dna,via)=>{const cx=x+52,cy=y+46;let s="";
   if(env){for(let i=0;i<10;i++){const a=i*2*Math.PI/10;const [x1,y1]=P2(26,a,cx,cy),[x2,y2]=P2(32,a,cx,cy);s+=`<line class="k-ink" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="2.5"/>`;}s+=`<circle cx="${cx}" cy="${cy}" r="26" class="k-ink f-softc" stroke-width="3"/>`;}
   s+=`<polygon points="${hex(cx,cy,env?17:24,Math.PI/6)}" class="f-${cls} k-${cls}" fill-opacity=".25" stroke-width="2.5"/><text x="${cx}" y="${cy+8}" text-anchor="middle" class="big f-${cls}t">${id}</text>`;
   return H(id,`<rect x="${x}" y="${y}" width="104" height="122" rx="14" class="card-bg"/>${s}<text x="${cx}" y="${y+96}" text-anchor="middle" class="sm">${dna}</text><text x="${cx}" y="${y+112}" text-anchor="middle" class="sm b">${via}</text>`);};
  return `<svg viewBox="0 0 360 290">${box(6,8,"A","par",0,"RNA","boca")}${box(128,8,"B","pat",1,"DNA ★","sangue/sexo")}${box(250,8,"C","mic",1,"RNA","sangue")}${box(67,148,"D","imu",1,"RNA defectivo","sangue + B")}${box(189,148,"E","par",0,"RNA","boca/porco")}
  ${L(180,284,"vogais → boca · consoantes → sangue","middle")}</svg>`;}},
/* ---------- 6. HIV por CD4 ---------- */
cd4:{area:"mic",t:"HIV: o CD4 caindo",
 mem:"Descendo a escada do CD4: acima de 500 aparece a pele (zoster); de 200 a 500, o pulmão (TB) e a boca (cândida); de 50 a 200, o cérebro e o pulmão oportunistas (toxo, cripto, pneumocistose); abaixo de 50, tudo disseminado (CMV, Kaposi, linfoma).",
 hot:{ag:["Infecção aguda","Síndrome gripal em 3–6 semanas, viremia alta, queda transitória do CD4."],z500:["CD4 > 500","Sintomática inicial: herpes zoster, herpes simples recorrente, dermatite seborreica, linfadenopatia."],z200:["CD4 200–500","Intermediária: candidíase oral, sinusite, pneumonia, TUBERCULOSE."],z50:["CD4 50–200 (aids)","Pneumocistose, NEUROTOXOPLASMOSE, neurocriptococose, candidíase esofágica."],z0:["CD4 < 50","CMV disseminado, sarcoma de Kaposi, linfoma não Hodgkin, micobactérias atípicas, demência."]},
 q:[["Toque na faixa da neurotoxoplasmose","z50"],["Toque na faixa do CMV disseminado e do Kaposi","z0"],["Toque na faixa da tuberculose e da candidíase oral","z200"],["Toque na faixa do herpes zoster","z500"],["Toque no momento da síndrome gripal com viremia alta","ag"],["Toque na faixa da pneumocistose","z50"],["Toque na faixa do linfoma e das micobactérias atípicas","z0"]],
 svg(){const y=v=>20+(1000-v)*0.19;
  return `<svg viewBox="0 0 360 240">${H("z500",`<rect x="40" y="${y(1000)}" width="312" height="${y(500)-y(1000)}" class="band b1"/>`)}${H("z200",`<rect x="40" y="${y(500)}" width="312" height="${y(200)-y(500)}" class="band b2"/>`)}${H("z50",`<rect x="40" y="${y(200)}" width="312" height="${y(50)-y(200)}" class="band b3"/>`)}${H("z0",`<rect x="40" y="${y(50)}" width="312" height="${y(0)-y(50)}" class="band b4"/>`)}
  <path d="M40 ${y(1000)} C 52 ${y(1000)}, 54 ${y(560)}, 62 ${y(620)} S 80 ${y(820)}, 100 ${y(800)} S 230 ${y(380)}, 280 ${y(150)} S 340 ${y(20)}, 352 ${y(10)}" class="k-ink" stroke-width="3.5" fill="none"/>
  ${H("ag",`<circle cx="62" cy="${y(620)}" r="16" class="hit3"/><circle cx="62" cy="${y(620)}" r="6" class="f-pat"/>`)}
  <text x="34" y="${y(500)+4}" text-anchor="end" class="sm">500</text><text x="34" y="${y(200)+4}" text-anchor="end" class="sm">200</text><text x="34" y="${y(50)+4}" text-anchor="end" class="sm">50</text>
  ${L(200,y(820),"zoster · seborreica")}${L(170,y(380),"TB · cândida oral")}${L(118,y(140),"toxo · cripto · pneumocisto")}${L(60,y(18),"CMV · Kaposi · linfoma")}${L(70,y(640),"aguda")}
  <text x="196" y="236" text-anchor="middle" class="sm">anos sem tratamento →</text></svg>`;}},
/* ---------- 7. ciclo da malária ---------- */
mal:{area:"par",t:"Ciclo do Plasmodium",
 mem:"Lado HOMEM = tudo ASSEXUADO (esquizogonia): fígado silencioso, hemácia barulhenta (febre). Lado MOSQUITO = fecundação no ESTÔMAGO (sexuada) e esporogonia no OOCISTO (assexuada). Saliva → esporozoíto → fígado → merozoíto → hemácia → gametócito → mosquito.",
 hot:{spz:["Esporozoíto","Inoculado pela fêmea do Anopheles. Proteínas CS e TRAP. Vai ao hepatócito."],fig:["Fígado (pré-eritrocítico)","Trofozoíto → esquizonte tecidual. ASSINTOMÁTICO. ~1 semana (falciparum e vivax)."],hip:["Hipnozoíto","Dormente no hepatócito: só vivax e ovale. Causa recaída. Primaquina."],hem:["Hemácia","Merozoíto entra (Duffy no vivax, glicoforina no falciparum): anel → trofozoíto maduro → esquizonte. Hemozoína."],rup:["Ruptura = febre","Ruptura sincronizada a cada 48 h (terçã) ou 72 h (quartã, malariae). Libera merozoítos."],gam:["Gametócito","Não se divide no homem. É a forma que o mosquito precisa ingerir."],est:["Estômago do mosquito","pH alto → exflagelação (8 microgametas) → FECUNDAÇÃO (sexuada) → zigoto → oocineto."],ooc:["Oocisto","Na parede do intestino médio. ESPOROGONIA (assexuada) em 9–14 dias."],sal:["Glândula salivar","Esporozoítos chegam pela hemolinfa e são inoculados na picada."]},
 q:[["Toque onde ocorre a fecundação","est"],["Toque onde ficam os hipnozoítos","hip"],["Toque na fase que causa a febre","rup"],["Toque onde ocorre a esporogonia","ooc"],["Toque na forma que o mosquito inocula","spz"],["Toque na fase assintomática no homem","fig"],["Toque na forma que o mosquito precisa ingerir","gam"],["Toque onde o merozoíto entra usando o Duffy no vivax","hem"],["Toque onde os esporozoítos esperam a próxima picada","sal"]],
 svg(){const N=(id,x,y,cls,txt,icon)=>H(id,`<circle cx="${x}" cy="${y}" r="27" class="f-softc k-${cls}" stroke-width="3"/><text x="${x}" y="${y+6}" text-anchor="middle" class="ico">${icon}</text><text x="${x}" y="${y+42}" text-anchor="middle" class="lbl">${txt}</text>`);
  const A=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="k-mute arr" stroke-width="2.5" marker-end="url(#ah)"/>`;
  return `<svg viewBox="0 0 360 330"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" class="f-mute"/></marker></defs>
  <rect x="4" y="4" width="200" height="322" rx="16" class="zone z-h"/><rect x="214" y="4" width="142" height="322" rx="16" class="zone z-m"/>
  <text x="104" y="320" text-anchor="middle" class="sm b">HOMEM · assexuado</text><text x="285" y="320" text-anchor="middle" class="sm b">MOSQUITO</text>
  <path d="M262 52 C 214 10, 108 10, 82 50" class="k-mute arr" stroke-width="2.5" fill="none" marker-end="url(#ah)"/><text x="205" y="40" text-anchor="middle" class="sm">picada</text>
  ${N("spz",55,70,"par","esporozoíto","➶")}${N("hip",150,70,"mic","hipnozoíto","💤")}${N("fig",55,165,"par","fígado","🟫")}${N("gam",150,165,"imu","gametócito","🌙")}${N("hem",55,258,"pat","hemácia","🔴")}${N("rup",150,258,"pat","ruptura/febre","💥")}
  ${N("sal",285,70,"par","gl. salivar","💧")}${N("ooc",285,165,"imu","oocisto","🫧")}${N("est",285,258,"imu","estômago","⚤")}
  ${A(55,99,55,134)}<line x1="80" y1="152" x2="125" y2="88" class="k-mute arr" stroke-width="2.5" stroke-dasharray="4 4" marker-end="url(#ah)"/>${A(55,194,55,227)}${A(84,258,119,258)}${A(150,230,150,215)}${A(176,178,258,246)}${A(285,230,285,215)}${A(285,137,285,120)}
  </svg>`;}}
};
