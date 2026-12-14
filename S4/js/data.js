/* Dados do S4: módulos, aulas, professores, materiais e links.
   Ids estáveis: m1-01…, m1-s01… (Semiologia). Não renumere: o progresso salvo usa esses ids. */
(function(){
const C={fc:'var(--fc)',afp:'var(--afp)',sm:'var(--sm)',dp:'var(--dp)'};
const A={fc:'Farmacoclínica',afp:'AFP',sm:'Semiologia',dp:'Psicopatologia'};
const N='https://majestic-lentil-dcc.notion.site/';
const L={m1:N+'M-dulo-Sintomas-e-Sinais-1091193b501180b7ad9ee48092916818',m2:N+'M-dulo-Grandes-S-ndromes-3a5262699dae4f42af2db130d8c22d86',dp:N+'M-dulo-Psicologia-M-dica-e-Psicopatologia-1091193b501180d6ba63f4ec39f1b8fc',
 r1:N+'Resumos-10c1193b5011802996eadb265fe42bc0',q1:N+'Quiz-10c1193b50118088822bed331b873a9c',st1:N+'Slide-Test-10c1193b5011804bb08ddde58561251c',
 r2:N+'Resumos-10d1193b5011805e9e37e3a6ea8f067f',q2:N+'Quiz-10d1193b50118040a9e3f15b048bcdc0',st2:N+'Slide-Test-10d1193b50118026a590f45a76caf3bf',osce:N+'OSCE-10c1193b501180eeb05df39d2d5e7842'};
const GEISON='Prof. Geison';
const MOD=[
 {id:'m1',name:'M1',full:'M1 — Sintomas e Sinais',sub:'Farmacoclínica, AFP e Semiologia. No hospital, o foco é a anamnese completa. Fecha com o 1º OSCE e o Slide Test 1.',
  ls:[
  ['fc','Prescrição Médica','Lissiana Magna','Slides 2024.1'],
  ['afp','Doenças da Cavidade Bucal e Esôfago','Veruska','Slides 2024.1 e 2025.1 · resumo Paulo Roberto · mapa mental Danielle'],
  ['fc','DAINEs (anti-inflamatórios)','Lissiana Magna','Slides 2024.1 · resumos Paulo Roberto e Amandha'],
  ['afp','Doenças Infecciosas e Parasitárias','Marcondes','Resumo hemocultura (Larissa) · mapa mental febre Danielle'],
  ['afp','Doenças do Estômago','Veruska','Slides 2024.1 e 2025.1 · mapa mental Danielle'],
  ['fc','Analgésicos Opioides','Lissiana Magna','Slides · resumos Paulo Roberto e Amandha · monitoria AINEs e opioides'],
  ['afp','Doenças do Intestino','Veruska','Slides 2024.1 e 2025.1'],
  ['fc','Glicocorticoides','Lissiana Magna','Slides pt. 1 e 2 · monitoria Guilherme Bento'],
  ['afp','Doenças do Fígado e da Vesícula Biliar','Veruska','Slides 2024.1 e 2025.1'],
  ['fc','Anti-hipertensivos','Lissiana Magna','Slides · resumos Paulo Roberto e Amandha · mapa mental e monitoria Guilherme Bento · lista de questões'],
  ['afp','Doenças Cardíacas','Marcondes','Slides · mapa mental coração Danielle'],
  ['afp','Doenças do Pâncreas','Veruska','Slides 2024.1 · resumo Danielle'],
  ['fc','Drogas Usadas na Insuficiência Cardíaca','Lissiana Magna','Slides'],
  ['afp','Doenças do Sistema Genital Masculino','Veruska','Slides bexiga e próstata 2024.1 e 2025.1 · mapa mental bexiga Danielle'],
  ['fc','Anticoagulantes e Antiplaquetários','Lissiana Magna','Slides · resumos Paulo Roberto e Amandha'],
  ['afp','Doenças Hematológicas (anemias)','Marcondes','Anotações de aula · resumo anemias Danielle']],
  se:[
  ['Aferição dos Sinais Vitais','Quiz'],
  ['Febre: fisiopatologia e propedêutica','Resumos Amandha'],
  ['Dor: fisiopatologia e propedêutica','Resumos Amandha'],
  ['Massas Cervicais e Linfadenopatias','Quiz com gabarito · resumo Amandha · mapa mental Paulo Roberto'],
  ['Dispneia e Tosse','Quiz · resumos Amandha'],
  ['Sons Pulmonares','Quiz · resumo Amandha · mapa mental Paulo Roberto'],
  ['Dor Torácica e Propedêutica Cardiovascular','Quizzes · resumo Paulo Roberto · resumo Amandha'],
  ['Sopros Cardíacos','Resumo Amandha'],
  ['Abdome e Dor Abdominal','Quiz · resumo Amandha'],
  ['Osteomioarticular: Artralgia e Lombalgia','Quizzes · resumo lombalgia Amandha'],
  ['Cefaleias','Quiz · mapas mentais Paulo Roberto (primárias e secundárias)']],
  links:[['Página do M1 no Notion',L.m1],['Resumos de Semiologia',L.r1],['Quizzes de Semiologia',L.q1]],
  pv:[['Slide Test 1 (Semiologia)','Slide Teste Geison 1-1 · T36 · T37 · simulados · Kahoot · monitorias · Atlas de Semiologia vol. 1 e 2 + Anki',L.st1],
      ['Quizzes de Semiologia M1','12 quizzes + compilado',L.q1],
      ['AP1 Farmacoclínica','9 provas de 2018.1 a 2024.1',L.m1],['AP2 Farmacoclínica','7 provas de 2019.2 a 2024.1 + questões de anti-hipertensivos',L.m1],
      ['AP1 AFP','2022.2 (com correção) e 2024.1',L.m1],['AP2 AFP','2022.2 (com correção), 2023.2, 2024.1 e T38 + questões para revisão',L.m1],
      ['1º OSCE','Estações 2024.1, rodízios e “O que cai no OSCE com imagens”',L.osce]]},
 {id:'m2',name:'M2',full:'M2 — Grandes Síndromes',sub:'Farmacoclínica, AFP e Semiologia das síndromes. No hospital entram exame físico e raciocínio clínico. Fecha com o 2º OSCE e o Slide Test 2.',
  ls:[
  ['fc','Betalactâmicos I e II','Lissiana','Slides I e II · resumo Paulo Roberto · monitoria · questões com gabarito'],
  ['afp','Doenças do Sistema Genital Feminino','Veruska','Slides corpo e colo uterino e ovário · resumo Danielle'],
  ['afp','Doenças da Mama','Veruska','Slides 2024.1 · resumo Danielle'],
  ['fc','Macrolídeos e Quinolonas','Lissiana','Slides 2024.1'],
  ['fc','Aminoglicosídeos e Outros Antibióticos','Lissiana','Slides 2024.1 · 3 resumos'],
  ['afp','Doenças Renais','Marcondes','Anotações de aula · resumo Danielle'],
  ['afp','Doenças da Tireoide','Veruska','Slides 2024.1 · resumos Amandha e Danielle'],
  ['afp','Pâncreas Endócrino','Veruska','Slides 2024.1 · resumo Danielle'],
  ['fc','Fármacos que Estimulam a Motilidade GI','Lissiana','Slides · resumos · monitoria Guilherme Bento'],
  ['fc','Drogas para Hiperacidez Gástrica','Lissiana','Slides'],
  ['afp','Doenças do SNC','Marcondes','Resumo Carlos Vinícius · anotações de aula'],
  ['afp','Ossos, Articulações, Tecidos Moles e Pele','Veruska','Slides ossos e pele (2024.1 e 2025.1) · resumo Paulo Roberto · resumo e mapa mental Danielle'],
  ['fc','Anticoncepcionais','Lissiana','Slides · lista de questões com gabarito'],
  ['fc','Antiparkinsonianos','Lissiana','Slides'],
  ['afp','Doenças do SNP','Marcondes','Anotações de aula']],
  se:[
  ['Síndrome Anêmica','Quizzes (antigo e 2024.1) · resumo Amandha'],
  ['Síndrome de Excesso de Volume','Quizzes (antigo e 2024.1) · resumo Amandha'],
  ['Síndrome de Insuficiência Circulatória','Quizzes (antigos e 2024.1) · resumo Amandha'],
  ['Hipertensão Portal e Ascite','Quiz 2024.1 · resumo Amandha'],
  ['Síndrome Ictérica e Hepatoesplenomegalia','Quiz 2024.1'],
  ['Síndromes Pleuropulmonares','Quiz 2024.1 · resumo Amandha'],
  ['Diarreia, Constipação e Hemorragias Digestivas','Quiz antigo']],
  links:[['Página do M2 no Notion',L.m2],['Resumos de Semiologia',L.r2],['Quizzes de Semiologia',L.q2]],
  pv:[['Slide Test 2 (Semiologia)','2023.2 · 2024.1 · Mega Resumão Slide Test 2',L.st2],
      ['Quizzes das síndromes','11 quizzes (antigos e 2024.1)',L.q2],
      ['AP1 Farmacoclínica','6 provas de 2019.2 a 2024.1 + compilado de questões',L.m2],['AP2 Farmacoclínica','8 provas de T28 a 2024.1 (com gabarito) + compilado',L.m2],
      ['AP1 e AP2 AFP','2024.1 (T36)',L.m2],['2º OSCE','Estações 2023.1 e 2024.1',L.osce]]},
 {id:'dp',name:'DP4',full:'Psicologia Médica e Psicopatologia',sub:'2ª parte (Psicopatologia), com o Prof. Rafael Nobre. Leitura base: Cheniaux; para aprofundar, Dalgalarrondo. A 1ª parte (Psicologia Médica) ainda falta.',
  ls:[
  ['dp','Sensopercepção e Afetividade','Rafael Nobre','Slides 2024.1'],['dp','Pensamento e Juízo de Realidade','Rafael Nobre','Slides 2024.1'],['dp','Volição e Psicomotricidade','Rafael Nobre','Slides 2024.1 (vontade, psicomotricidade e linguagem)'],['dp','Síndromes Psicóticas','Rafael Nobre','Slides esquizofrenia e transtornos psicóticos'],['dp','Síndromes Depressivas e Maníacas','Rafael Nobre','Slides 2024.1'],['dp','Síndromes Conversivo-dissociativas e Somatoformes','Rafael Nobre','Slides síndromes neuróticas'],['dp','Síndromes Ansiosas','Rafael Nobre','Slides transtornos de ansiedade'],['dp','Transtornos de Personalidade','Rafael Nobre','Slides · relato de caso de transtorno dissociativo de identidade'],['dp','Linguagem e Memória','Rafael Nobre','Slides linguagem e memória'],['dp','Delirium e Demências','Rafael Nobre','Slides 2024.1']],
  se:[],links:[['Página de DP4 no Notion',L.dp]],
  pv:[['OSCE de Psicopatologia','Gabaritos 2023.2 e 2024.1 + vídeo com questões',L.dp],['Exame do estado mental','Exemplos de EM, súmula e roteiro · logbook com caso do professor',L.dp],['Anki','Conceitos em Psicopatologia · OSCE Psicopatologia',L.dp]]},
 {id:'abs',name:'ABS4',full:'Assistência Básica à Saúde',sub:'Ainda sem conteúdo: mande o plano de ABS4 que eu adiciono as aulas aqui.',ls:[],se:[],links:[],pv:[]}
];
MOD.forEach(m=>{
  m.ls=m.ls.map((l,i)=>({id:m.id+'-'+String(i+1).padStart(2,'0'),n:i+1,a:l[0],t:l[1],p:l[2],m:l[3]}));
  m.se=m.se.map((l,i)=>({id:m.id+'-s'+String(i+1).padStart(2,'0'),n:i+1,a:'sm',t:l[0],p:GEISON,m:l[1]}));
  m.all=m.ls.concat(m.se);
});
const CHECK=['Jaleco','Crachá','Máscara','Calça e sapato fechado','Estetoscópio','Martelo de reflexos','Lanterna, fita métrica e esfigmo','Roteiro de anamnese impresso'];
const PRATICAS=[
 ['OSCE',['1º OSCE ao fim do M1 (anamnese e exame físico)','2º OSCE no M2','Estações antigas: 2023.1 (T34) e 2024.1 (T36)','Baralho Anki OSCE e “O que cai no OSCE com imagens”'],L.osce],
 ['CBCR',['Relatório + apresentação em grupo','Exemplos de relatório e de slide','Sugestão de divisão de tarefas do grupo','Ir de jaleco e arrumado'],null],
 ['Materiais gerais',['Manual de Semiotécnica Médica','Exemplos de anamnese nota 10','Robbins — Perguntas e Respostas','Resumos e mapas mentais de AFP (Danielle Amaral, T38)'],N+'S4-Mario-s-Notion-1091193b50118067a828fa05bfea038f']
];
window.S4DATA={C,A,N,L,MOD,CHECK,PRATICAS,NOTION_S4:N+'S4-Mario-s-Notion-1091193b50118067a828fa05bfea038f'};
})();
