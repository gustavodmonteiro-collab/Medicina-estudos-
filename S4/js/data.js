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
  ['Cefaleias','Quiz · mapas mentais Paulo Roberto (primárias e secundárias)'],
  ['Raciocínio Clínico','Resumo 2025 (Drive da Gisele)'],
  ['Anamnese e Exame Físico','Resumo 2025 (Drive da Gisele)']],
  links:[['Acervo do M1','#/acervo'],['Resumos originais de Semiologia','#/slides/sm-rs1'],['Cartas do Slide Test 1','#/cartas/st1']],
  pv:[['Slide Test 1 (Semiologia)','Aqui na plataforma: 11 provas, simulados e monitorias, com as imagens','#/slides/st1'],['Cartas com imagem do Slide Test 1','107 cartas, a imagem na frente e a resposta no verso, sem repetidas','#/cartas/st1'],['Atlas de Semiologia e Anki','Cartas e resumos com imagens aqui dentro; o atlas ainda falta trazer','#/acervo/atlas'],
      ['Quizzes de Semiologia M1','12 quizzes + compilado: o que já está aqui e o que falta','#/acervo/quiz-m1'],
      ['AP1 Farmacoclínica','9 provas de 2018.1 a 2024.1 e resumo da AP1','#/acervo/ap1-fc-m1'],['AP2 Farmacoclínica','7 provas de 2019.2 a 2024.1 + questões de anti-hipertensivos','#/acervo/ap2-fc-m1'],
      ['AP1 AFP','2022.2 (com correção) e 2024.1 · mapas mentais aqui dentro','#/acervo/ap1-afp-m1'],['AP2 AFP','2022.2 (com correção), 2023.2, 2024.1 e T38 + questões para revisão','#/acervo/ap2-afp-m1'],
      ['1º OSCE','Estações de 2024.1 com sorteio de rodada','#/acervo/osce1']]},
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
  links:[['Acervo do M2','#/acervo'],['Resumos originais de Semiologia','#/slides/sm-rs2'],['Cartas do Slide Test 2','#/cartas/st2']],
  pv:[['Slide Test 2 (Semiologia)','Aqui na plataforma: 5 provas e resumos, com as imagens','#/slides/st2'],['Cartas com imagem do Slide Test 2','40 cartas, a pergunta na frente e a resposta no verso','#/cartas/st2'],
      ['Quizzes das síndromes','11 quizzes (antigos e 2024.1)','#/acervo/quiz-m2'],
      ['AP1 Farmacoclínica','6 provas de 2019.2 a 2024.1 + compilado de questões','#/acervo/ap1-fc-m2'],['AP2 Farmacoclínica','8 provas de T28 a 2024.1 (com gabarito) + compilado','#/acervo/ap2-fc-m2'],
      ['AP1 e AP2 AFP','Prova de 2024, revisão, resumos e cartas de lâminas aqui dentro','#/acervo/afp-m2'],['2º OSCE','Estações 2023.1 e 2024.1 com sorteio de rodada','#/acervo/osce2']]},
 {id:'dp',name:'DP4',full:'Psicologia Médica e Psicopatologia',sub:'2ª parte (Psicopatologia), com o Prof. Rafael Nobre. Resumos a partir do “Resumo aulas psicopato” (Drive da Gisele, 2025). Leitura base: Cheniaux; para aprofundar, Dalgalarrondo. A 1ª parte (Psicologia Médica) ainda não tem fonte.',
  ls:[
  ['dp','Sensopercepção e Afetividade','Rafael Nobre','Slides 2024.1'],['dp','Pensamento e Juízo de Realidade','Rafael Nobre','Slides 2024.1'],['dp','Volição e Psicomotricidade','Rafael Nobre','Slides 2024.1 (vontade, psicomotricidade e linguagem)'],['dp','Síndromes Psicóticas','Rafael Nobre','Slides esquizofrenia e transtornos psicóticos'],['dp','Síndromes Depressivas e Maníacas','Rafael Nobre','Slides 2024.1'],['dp','Síndromes Conversivo-dissociativas e Somatoformes','Rafael Nobre','Slides síndromes neuróticas'],['dp','Síndromes Ansiosas','Rafael Nobre','Slides transtornos de ansiedade'],['dp','Transtornos de Personalidade','Rafael Nobre','Slides · relato de caso de transtorno dissociativo de identidade'],['dp','Linguagem e Memória','Rafael Nobre','Slides linguagem e memória'],['dp','Delirium e Demências','Rafael Nobre','Slides 2024.1']],
  se:[],links:[['Acervo de Psicopatologia','#/acervo'],['Cartas de termos do exame do estado mental','#/cartas/dp-em']],
  pv:[['Questões T34 e T35','38 questões clicáveis, com gabarito','#/provas/dp-t34-35'],['OSCE de Psicopatologia','Termos que caem, glossário e direcionamento da prova prática','#/acervo/osce-dp'],['Exame do estado mental','74 cartas de termos e o glossário original','#/acervo/em-dp'],['Anki','Cartas de termos aqui dentro no lugar do Anki','#/acervo/anki-dp']]},
 {id:'abs',name:'ABS4',full:'Assistência Básica à Saúde',sub:'Ainda sem conteúdo: mande o plano de ABS4 que eu adiciono as aulas aqui.',ls:[],se:[],links:[],pv:[]}
];
/* Material da veterana Eduarda (pastas do Google Drive "S4", 2021, e "S4 - Drive Gisele", 2025): onde cada aula aparece */
const DR={
 'm1-03':'AINEs (Resumo MT 2025; Paulo Roberto 2021)','m1-06':'Opioides (Resumo MT 2025; Paulo Roberto 2021)','m1-09':'Glicocorticoides (Resumo MT 2025; Paulo Roberto 2021)',
 'm1-11':'Hipertensão e Diuréticos (Resumo MT 2025); Anti-hipertensivos (Paulo Roberto 2021)','m1-14':'IC (Resumo MT 2025)','m1-16':'Anticoagulantes (Resumo MT 2025); Antiplaquetários e anticoagulantes (Paulo Roberto 2021)',
 'm2-01':'Antibióticos (Resumo MT 2025); Antibioticoterapia (Paulo Roberto 2021)','m2-04':'Antibióticos (Resumo MT 2025); Antibioticoterapia (Paulo Roberto 2021)','m2-05':'Antibióticos (Resumo MT 2025); Antibioticoterapia (Paulo Roberto 2021)',
 'm2-09':'Fármacos intestinais (Paulo Roberto 2021)','m2-10':'DRGE (Resumo MT 2025) e Diretrizes DRGE; Antisecretórios gástricos (Paulo Roberto 2021)',
 'm1-02':'Esôfago (Dani T38 2025; Paulo Roberto 2021)','m1-04':'Infecciosas (Resumo MT 2025); Febre, FOO e Sepse/Choque (Dani T38 2025)','m1-05':'Estômago (Dani T38 2025)',
 'm1-10':'Fígado e Vesícula (Dani T38 2025); Slide teste fígado/vesícula/pâncreas e Vesícula (Resumo MT 2025)','m1-12':'Coração (Dani T38 2025); Cardíacas (Resumo MT 2025)',
 'm1-13':'Pâncreas (Dani T38 2025; Resumo MT 2025)','m1-15':'Bexiga e genital masculino (Resumo MT 2025)','m1-17':'Anemias (Dani T38 2025; Resumo MT 2025)',
 'm2-02':'Ovário, útero e mama (Dani T38 2025); Genital feminino (Resumo MT 2025)','m2-03':'Ovário, útero e mama (Dani T38 2025); Mama (Resumo MT 2025)','m2-06':'Renais (Dani T38 2025; Resumo MT 2025)',
 'm2-07':'Tireoide (Dani T38 2025); Ossos, pâncreas endócrino e tireoide (Resumo MT 2025)','m2-08':'Ossos, pâncreas endócrino e tireoide (Resumo MT 2025)','m2-11':'SNC 1 e 2 (Dani T38 2025); SN partes I e II (Resumo MT 2025)',
 'm2-12':'Ossos, Pele e Neoplasias de pele (Dani T38 2025); Pele (Paulo Roberto 2021)','m2-15':'SNP (Dani T38 2025)'
};
/* Matérias: a plataforma é organizada por elas (as aulas continuam com os ids dos módulos) */
const DRIVE21='https://drive.google.com/drive/folders/1rTa3cIRtzyARgfP1LqvyuUDQEi7GyoeQ',DRIVE25='https://drive.google.com/drive/folders/1qlUZ4M9YSIMypiSFAHpcYsS713TBKzV7';
const MAT=[
 {id:'fc',name:'Farmacoclínica',c:'var(--fc)',sub:'Profa. Lissiana Magna, no M1 e no M2. Material da veterana: compilados de provas e resumos de 2025 (Drive da Gisele) e resumos de Farmacologia clínica de 2021 (Paulo Roberto, T30).',
  fontes:[['Compilados de provas (2025)','AP1 e AP2 do M1, AP1 e AP2 do M2, resumo AP1M1 e diretrizes de DRGE'],['Resumos MT (2025)','Anticoagulantes, IC, antidepressivos, opioides, diuréticos, hipertensão, AINEs, glicocorticoides, antibióticos, anticonvulsivantes e DRGE'],['Resumos Paulo Roberto (2021)','Antisecretórios gástricos, fármacos intestinais, AINEs, antiplaquetários e anticoagulantes, anticonvulsivantes, opioides, antibioticoterapia, glicocorticoides e anti-hipertensivos']],
  falta:'Prescrição Médica, Anticoncepcionais e Antiparkinsonianos não têm resumo nas pastas.'},
 {id:'afp',name:'Anatomofisiopatologia',c:'var(--afp)',sub:'Profs. Veruska e Marcondes, no M1 e no M2. Material da veterana: compilados de provas, provas práticas e resumos de 2025 (Dani T38 e MT) e resumos de 2021 (Paulo Roberto).',
  fontes:[['Compilados e provas práticas (2025)','AP1 e AP2 do M1 e do M2, provas práticas direcionadas e Slide Tests de Marcondes e Veruska'],['Resumos Dani T38 (2025)','Esôfago, estômago, fígado, vesícula, pâncreas, coração, vasos, SNC, SNP, pele, ossos, tireoide, anemias, renais, ovário/útero/mama, sepse e choque, febre e FOO'],['Resumos MT (2025)','Doenças pulmonares e vasculares, cardíacas, fígado/vesícula/pâncreas, sistema nervoso I e II, infecciosas, anemias, renais, genital feminino e masculino, mama, ossos e tireoide'],['Resumos Paulo Roberto (2021)','Esôfago e pele']],
  falta:'Doenças do Intestino não têm resumo nas pastas.'},
 {id:'sm',name:'Semiologia',c:'var(--sm)',sub:'Prof. Geison: Sintomas e Sinais no M1 e Grandes Síndromes no M2. Os resumos desta matéria foram refeitos a partir dos resumos de 2025 do Drive da Gisele.',
  fontes:[['Sinais e Sintomas (2025)','Raciocínio clínico, anamnese e exame físico, febre/dor/perda de peso, massas cervicais, manifestações pulmonares, sopros e dor torácica, dor abdominal/disfagia/exame do abdome, exame ortopédico, cefaleia e exame neurológico'],['Grandes Síndromes (2025)','Anemia, excesso de volume, insuficiência circulatória, hipertensão portal, icterícia e hepatoesplenomegalia, pleuropulmonares, diarreia/constipação/hemorragia'],['Semiologia Geral e Especializada; Atlas e Compilado do Slide Test (2025)','Para o Slide Test'],['Mapas mentais e resumo Paulo Roberto (2021)','Cefaleias primárias e secundárias, sons pulmonares, linfadenopatias e semiologia cardiovascular']],
  falta:'Aferição dos Sinais Vitais não tem resumo próprio nas pastas, por isso continua sem resumo aqui.'},
 {id:'dp',name:'Psicopatologia',c:'var(--dp)',sub:'DP4, 2ª parte, com o Prof. Rafael Nobre. As 10 aulas foram resumidas a partir do “Resumo aulas psicopato” (Drive da Gisele, 2025).',
  fontes:[['Resumo aulas psicopato (2025)','Base das 10 aulas: afetividade, sensopercepção, pensamento, volição, linguagem, memória, síndromes, personalidade, delirium e demências, atenção e consciência'],['Psicopatologia: compilado, provas UNINTA, direcionamento da prova prática e OSCE (2025)','Para treinar']],
  falta:'Psicologia Médica (1ª parte da DP4) não tem fonte nas pastas.'},
 {id:'abs',name:'ABS4',c:'var(--abs)',sub:'Assistência Básica à Saúde.',fontes:[],falta:'Nenhuma das pastas tem material de ABS4.'}
];
MOD.forEach(m=>{
  m.ls=m.ls.map((l,i)=>({id:m.id+'-'+String(i+1).padStart(2,'0'),n:i+1,a:l[0],t:l[1],p:l[2],m:l[3]}));
  m.se=m.se.map((l,i)=>({id:m.id+'-s'+String(i+1).padStart(2,'0'),n:i+1,a:'sm',t:l[0],p:GEISON,m:l[1]}));
  m.all=m.ls.concat(m.se);
  m.all.forEach(l=>{if(DR[l.id])l.dr=DR[l.id]});
});
const CHECK=['Jaleco','Crachá','Máscara','Calça e sapato fechado','Estetoscópio','Martelo de reflexos','Lanterna, fita métrica e esfigmo','Roteiro de anamnese impresso'];
const PRATICAS=[
 ['OSCE',['1º OSCE ao fim do M1 (anamnese e exame físico)','2º OSCE no M2','Estações antigas: 2023.1 (T34) e 2024.1 (T36)','Baralho Anki OSCE e “O que cai no OSCE com imagens”'],'#/acervo/osce1'],
 ['CBCR',['Relatório + apresentação em grupo','Exemplos de relatório e de slide','Sugestão de divisão de tarefas do grupo','Ir de jaleco e arrumado'],null],
 ['Materiais gerais',['Manual de Semiotécnica Médica','Exemplos de anamnese nota 10','Robbins — Perguntas e Respostas','Resumos e mapas mentais de AFP (Danielle Amaral, T38)'],'#/acervo/materiais']
];
/* Dicas do S4: experiência de um veterano, não regra oficial; nomes conforme ele escreveu */
const DICAS={autor:'Cícero (veterano, T3)',
 aviso:'É a experiência pessoal do Cícero na turma anterior, não regra da faculdade: professores, datas e formatos de prova podem mudar. Os nomes dos professores estão como ele escreveu e podem estar com a grafia errada.',
 geral:['O S4 cansa pelo ritmo, não pela dificuldade.','Ganha quem é organizado.','Chegue descansado.','Recado final: o S4 não reprova, mas não dá descanso.','O módulo 1 é o mais difícil.'],
 mat:[
  {id:'abs',profs:[{p:'Prof. Timbó',itens:['Aula leve.','Provas na própria aula, sem aviso: 2 questões abertas curtas sobre a aula (ex.: etilista com hematêmese → Mallory-Weiss) e 2 a 3 casos em equipe, com perguntas de sim/não até chegar ao diagnóstico.','No caso em equipe, a nota segue a ordem de entrega: 10; 9,2; 8,6; 8…']}],
   dicas:['Vá às aulas, mas sem gastar energia demais.','Treine perguntas que cortam hipóteses: cada sim/não deve eliminar metade das possibilidades.']},
  {id:'dp',profs:[{p:'1ª metade · Profa. Anied',itens:['Acolhedora; não gosta de celular nem de desatenção.','Nota por encenação.']},
   {p:'2ª metade · Rafael e Trícia',itens:['Prova teórica (~5 pontos), material de ~80 páginas.','Teste de slides nomeando achados psicopatológicos (2 a 3 pontos).','Logbook com as visitas.']}],
   dicas:['Guarde as faltas.','Estude bem antes da prova teórica: o material é longo.','Faça flashcards de termos psicopatológicos (ajudam no teste de slides).']},
  {id:'fc',profs:[{p:'Profa. Lician',nota:'Provavelmente a Profa. Lissiana Magna da lista de aulas.',itens:['Cobra o que fala em aula e a parte prática.','4 provas de dificuldade crescente; a última é só de antibióticos.']}],
   dicas:['Preste atenção na aula e anote o que ela enfatiza.','Deixe fôlego para a última prova (antibióticos).']},
  {id:'afp',profs:[{p:'Geral · Veruska e Marcondes (metade cada)',itens:['Segunda matéria mais difícil do S4 e a principal causa de noites viradas.','4 a 5 capítulos por prova.','Prova teórica com 10 + 10 questões (cerca de 60–70% da nota).','Slide teste com 5 + 5 questões, 1 minuto cada.','Neuro cobra mais coisa de fora do material.']},
   {p:'Prof. Marcondes',itens:['No slide teste, cobra casos e imagens da aula.','Cerca de 8 em 10 questões dele saem pelo material da turma.']},
   {p:'Profa. Veruska',itens:['No slide teste, cobra as lâminas dos slides dela.']}],
   dicas:['Monte um banco de lâminas desde o início do semestre.','Não deixe capítulo acumular: são 4 a 5 por prova.']},
  {id:'sm',profs:[{p:'Prof. Geison',itens:['Rígido: não muda datas.','Nota em média geométrica de quiz, CBCR, anamnese, slide teste e OSCE: uma nota baixa derruba tudo.']},
   {p:'Quiz',itens:['Quinta, 14h: 5 questões em 5 minutos no Socrative; cada erro vale −2.','Cobra o livro (Bates) além dos vídeos.']},
   {p:'CBCR',itens:['Relatório vale 80% e apresentação 20%.','O apresentador é sorteado na hora; cobra postura.']},
   {p:'Anamnese',itens:['Sextas, nos hospitais, registrada no logbook.']},
   {p:'OSCE',itens:['Cerca de 155 manobras; estude pelo “ossão”.']},
   {p:'Slide teste final',itens:['30 segundos por questão; epônimos com a grafia certa.']}],
   dicas:['Não deixe nenhuma nota baixa: na média geométrica ela puxa tudo para baixo.','Leia o Bates para o quiz, não só os vídeos.','Comece o OSCE 3 semanas antes.','Resolva slide testes antigos e treine a grafia dos epônimos.']}],
 faltam:[]};
/* frases do dia: só citações com obra e trecho indicados; traduções livres a partir do original */
const FRASES=[
 {t:'Quem tem um porquê para viver suporta quase qualquer como.',a:'Nietzsche',o:'Crepúsculo dos Ídolos',r:'“Máximas e flechas”, 12',i:'Seu porquê é chegar aonde pouca gente de onde você veio chegou. O como é diário e sem glamour.'},
 {t:'Da escola de guerra da vida: o que não me mata me fortalece.',a:'Nietzsche',o:'Crepúsculo dos Ídolos',r:'“Máximas e flechas”, 8',i:'O ritmo do S4 é a escola de guerra. Cansar não é perder.'},
 {t:'Que diz a tua consciência? — “Deves tornar-te quem tu és.”',a:'Nietzsche',o:'A Gaia Ciência',r:'§ 270',i:'Ninguém reservou esse lugar para você. Você vai se tornar o médico que decidiu ser.'},
 {t:'É preciso ter ainda caos dentro de si para poder dar à luz uma estrela dançante.',a:'Nietzsche',o:'Assim Falou Zaratustra',r:'Prólogo, 5',i:'Dia bagunçado também produz. Um bloco pequeno já conta.'},
 {t:'Minha fórmula para a grandeza no homem é amor fati: não querer nada de diferente, nem para a frente, nem para trás, nem por toda a eternidade.',a:'Nietzsche',o:'Ecce Homo',r:'“Por que sou tão esperto”, 10',i:'A origem não é desculpa nem vergonha: é o material com que você trabalha.'},
 {t:'O homem nada mais é do que aquilo que ele faz de si mesmo.',a:'Sartre',o:'O Existencialismo é um Humanismo',r:'conferência de 1945',i:'O que esperam de quem vem de onde você veio não decide nada. O que você faz hoje decide.'},
 {t:'O homem está condenado a ser livre.',a:'Sartre',o:'O Existencialismo é um Humanismo',r:'conferência de 1945',i:'Ninguém vai estudar por você, e ninguém pode te impedir.'},
 {t:'O importante não é o que fizeram de nós, mas o que nós mesmos fazemos do que fizeram de nós.',a:'Sartre',o:'Saint Genet, ator e mártir',r:'1952',i:'Você não escolheu o ponto de partida. Escolhe o próximo card.'},
 {t:'O que as pessoas mais temem? Dar um passo novo, dizer uma palavra nova, sua, é o que mais temem.',a:'Dostoiévski',o:'Crime e Castigo',r:'Parte I, cap. 1',i:'Ocupar um lugar que não foi feito para você é dar um passo novo. O medo vem junto; vá assim mesmo.'},
 {t:'Acima de tudo, não minta para si mesmo.',a:'Dostoiévski',o:'Os Irmãos Karamázov',r:'Livro II, cap. 2 (o stárets Zossima)',i:'Marque “Errei” quando errou: a revisão só funciona com honestidade.'}];
/* formatos de avaliação do S4 (relato do Cícero) viram modos de treino no simulado */
const FORMATOS={
 fc:{treinos:[{t:'Prova de Farmaco',d:'Questões das aulas; são 4 provas, de dificuldade crescente.',n:10,min:20},
   {t:'Última prova: antibióticos',d:'A última prova é só de antibióticos.',n:10,min:20,tema:'antibi'}],
  outros:['A professora cobra o que fala em aula e a parte prática: anote o que ela enfatiza.']},
 afp:{treinos:[{t:'Teórica (10 + 10)',d:'20 questões, cerca de 60–70% da nota.',n:20,min:0},
   {t:'Slide teste (5 + 5)',d:'10 questões, 1 minuto cada.',n:10,perq:60}],
  outros:['As imagens e lâminas do slide teste não estão na plataforma: monte seu banco de lâminas.']},
 sm:{treinos:[{t:'Quiz de quinta',d:'5 questões em 5 minutos; cada erro vale −2.',n:5,min:5,pen:2},
   {t:'Slide teste final',d:'30 segundos por questão; epônimos com a grafia certa.',n:18,perq:30,treino:'geison-st1'}],
  outros:['CBCR (relatório 80%, apresentação 20%), anamnese nos hospitais e OSCE (~155 manobras) são práticos: treine com colegas e com o roteiro.']},
 dp:{treinos:[{t:'Prova teórica',d:'Cerca de 5 pontos; material longo.',n:10,min:0},
   {t:'Teste de slides: nomeie o achado',d:'Lê a descrição e diz o termo psicopatológico (2 a 3 pontos).',n:10,perq:30,inverso:true}],
  outros:['A 1ª metade é avaliada por encenação e a 2ª tem logbook das visitas: não dá para simular aqui.']},
 abs:{treinos:[],outros:['Provas sem aviso na própria aula: 2 questões abertas curtas e 2 a 3 casos em equipe com perguntas de sim/não. Ainda não há conteúdo de ABS4 na plataforma.']}};
window.S4DATA={C,A,N,L,MOD,MAT,DICAS,FRASES,FORMATOS,DRIVE21,DRIVE25,CHECK,PRATICAS,NOTION_S4:N+'S4-Mario-s-Notion-1091193b50118067a828fa05bfea038f'};
})();
