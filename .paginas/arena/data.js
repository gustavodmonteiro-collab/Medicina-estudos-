/* ====== DADOS DA ARENA (todas as frases vêm das provas antigas, slides e monitoria) ====== */
const AREAS={
par:{nome:"Parasito",sub:"Malária · Prof.ª Cynara",prova:"Qui 03/12 · 40 itens V ou F"},
mic:{nome:"Micro",sub:"Virologia · Prof.ª Camila",prova:"Qui 03/12 · marque a incorreta"},
imu:{nome:"Imuno",sub:"Hipersensibilidade, imunodeficiências e transplantes",prova:"Sex 04/12 · caso clínico, assinale a correta"},
pat:{nome:"Pato",sub:"Neoplasias",prova:"Sex 04/12 · 10 questões, é correto afirmar"}
};

/* ---------- 🔗 LIGAÇÕES: [título, [[esquerda, direita], ...]] ---------- */
const LIG={
par:[["Espécie × marca registrada",[["P. falciparum","Sequestro por PfEMP1"],["P. vivax","Receptor Duffy"],["P. malariae","Febre quartã (72 h)"],["P. ovale","Raro no Brasil (comum na África)"]]],
 ["Forma × onde está",[["Esporozoíto","Glândula salivar do mosquito"],["Hipnozoíto","Hepatócito, dormente"],["Trofozoíto jovem (anel)","Dentro da hemácia"],["Oocisto","Parede do intestino médio do mosquito"],["Zigoto","Fecundação no estômago do mosquito"]]],
 ["Exame × para que serve",[["Gota espessa","Padrão, mede a parasitemia"],["Teste rápido","Não serve para controle de cura"],["Sorologia","Não usar na suspeita aguda"],["PCR","Alta sensibilidade, distingue espécie"]]],
 ["Droga × alvo",[["Cloroquina","Formas sanguíneas do vivax"],["Primaquina","Hipnozoíto e gametócito"],["Artesunato IV","Malária grave"],["Tafenoquina","Dose única se G6PD normal"],["ASMQ","1ª opção no falciparum"]]],
 ["Mecanismo × consequência",[["Hemozoína","Libera TNF, IL-1 e IL-6 (febre)"],["ICAM-1","Adesão no cérebro"],["CSA","Adesão na placenta"],["Imunocomplexos","Síndrome nefrótica (malariae)"]]]],
mic:[["Vírus × família",[["Influenza","Orthomyxoviridae"],["HIV","Retroviridae (Lentivírus)"],["Hepatite A","Picornaviridae"],["Hepatite B","Hepadnaviridae (DNA)"],["Hepatite C","Flaviviridae"]]],
 ["Hepatite × marca",[["Hepatite A","Imunidade para a vida toda"],["Hepatite B","Cronifica em 90% dos RN"],["Hepatite C","Sem vacina, mas tem cura"],["Hepatite D","Precisa do HBsAg"],["Hepatite E","Grave em gestantes"]]],
 ["Esquema × situação",[["Tenofovir + entricitabina","PrEP"],["Tenofovir + lamivudina + dolutegravir","TARV inicial e PEP"],["Oseltamivir","Influenza em grupo de risco, até 48 h"],["Vacina + imunoglobulina até 12 h","RN de mãe HBsAg positivo"]]],
 ["CD4 × doença típica",[["> 500","Herpes zoster"],["200 a 500","Tuberculose, candidíase oral"],["50 a 200","Neurotoxoplasmose, pneumocistose"],["< 50","CMV disseminado, Kaposi"]]],
 ["Exemplo × característica",[["Adenovírus","Não envelopado, fecal-oral"],["Influenza","Simetria helicoidal"],["Febre amarela","Vacina de vírus vivo atenuado"],["Raiva","Vacina de vírus inativado"]]]],
imu:[["Doença × tipo de hipersensibilidade",[["Anafilaxia por camarão","Tipo I"],["Anemia hemolítica autoimune","Tipo II"],["Doença do soro","Tipo III"],["Dermatite de contato por níquel","Tipo IV"]]],
 ["Doença × tipo (de novo, outras doenças)",[["Asma alérgica","Tipo I"],["Miastenia gravis","Tipo II"],["LES","Tipo III"],["Teste PPD","Tipo IV"]]],
 ["Imunodeficiência × defeito",[["Doença granulomatosa crônica","Oxidase dos fagócitos"],["LAD-1","Integrina β2 (CD18)"],["Chédiak-Higashi","LYST"],["SCID","Adenosina desaminase"],["Hiper-IgM","CD40L (CD154)"],["DiGeorge","Ausência de timo"]]],
 ["Rejeição × marca",[["Hiperaguda","Anticorpos pré-formados, minutos"],["Aguda celular","Tubulite e endotelite"],["Crônica","Vasculopatia do enxerto"],["DECH","Linfócitos do doador atacam"]]],
 ["Citocina × função",[["IL-4","Troca de isotipo para IgE"],["IL-5","Eosinófilos"],["IL-13","Muco"],["IFN-γ","Ativa macrófago"],["IL-17","Recruta neutrófilos"]]]],
pat:[["Gene × tumor",[["RET","Carcinoma de tireoide"],["RAS","Adenocarcinoma de pâncreas"],["BCR-ABL","Leucemia mieloide crônica"],["MYC","Linfoma de Burkitt"],["JAK2","Policitemia vera"],["APC","Polipose adenomatosa colônica"]]],
 ["Tecido × tumor maligno",[["Epitélio","Carcinoma"],["Músculo liso","Leiomiossarcoma"],["Tecido linfoide","Linfoma"],["Plasmócito","Mieloma"]]],
 ["Mama: achado × TNM",[["Tumor de 1,5 cm","T1"],["Tumor de 4 cm","T2"],["Tumor de 6 cm","T3"],["Infiltra a pele","T4"],["3 linfonodos axilares","N1"],["7 linfonodos axilares","N2"]]],
 ["Mecanismo × exemplo",[["Antígeno oncofetal","CEA e AFP"],["Checkpoint","PD-1 (pembrolizumabe)"],["Mucina","CA-125"],["Antígeno de diferenciação","CD20, HER2"]]],
 ["Primário × primeiro sítio de metástase",[["Boca","Linfonodos cervicais"],["Colo do útero","Linfonodos pélvicos"],["Mama","Linfonodos axilares"],["Pulmão","Linfonodos mediastinais"]]]]
};

/* ---------- 🕵️ CAÇA À PALAVRA TROCADA: [frase com [[errado]], certo, [distratores], explicação, fonte] ---------- */
const CACA={
par:[["O sequestro, com desaparecimento das formas maduras do sangue periférico, é uma forma de virulência do [[P. vivax]] e se dá pelo desenvolvimento de protuberâncias.","P. falciparum",["P. malariae","P. ovale"],"Knobs com PfEMP1 são do falciparum.","Socrative T32 · Q4"],
 ["O P. falciparum invade hemácias de qualquer idade, enquanto o P. vivax invade preferencialmente hemácias [[maduras]].","reticulócitos",["nucleadas","falciformes"],"O vivax invade reticulócitos. Quem invade as maduras é o malariae.","Socrative T32 · Q6"],
 ["Após invadir o hepatócito, o parasito perde o complexo apical e se arredonda. Essa forma é chamada de [[merozoíto]].","trofozoíto",["esporozoíto","gametócito"],"A forma arredondada é o trofozoíto. Ela vira esquizonte, que libera merozoítos.","Socrative T32 · Q12"],
 ["O Plasmodium falciparum está relacionado à febre terçã [[benigna]].","maligna",["quartã","contínua"],"Vivax e ovale causam a terçã benigna.","Socrative T32 · Q5"],
 ["Nos oocistos da parede gástrica do mosquito ocorre reprodução [[sexuada]].","assexuada (esporogonia)",["por fecundação","por exflagelação"],"A sexuada é a fecundação no estômago. No oocisto ocorre a esporogonia.","Socrative T32 · Q2"],
 ["Os casos mais fatais de malária estão relacionados com o [[P. vivax]].","P. falciparum",["P. ovale","P. malariae"],"O falciparum invade hemácias de qualquer idade e faz sequestro.","Socrative T32 · Q14"],
 ["A malária é uma infecção febril [[crônica]] causada por Plasmodium e transmitida pelo Anopheles.","aguda",["latente","assintomática"],"A malária é uma doença febril aguda.","Compilado · Q7"],
 ["Pacientes com traço falcêmico e talassemia são [[mais suscetíveis à]] malária.","mais protegidos contra a",["imunes a todas as espécies de","resistentes ao tratamento da"],"O K⁺ intracelular baixo mata o parasito.","Compilado · Q10"],
 ["O exame mais sensível e específico para malária é a pesquisa do parasito em [[esfregaço de sangue periférico]].","gota espessa",["sorologia","aspirado de medula"],"A gota espessa concentra mais sangue por campo.","Compilado · Q4"],
 ["O ciclo eritrocítico causa os sintomas, assim como a passagem pelo fígado, que é [[patogênica]].","assintomática",["hemorrágica","febril"],"A fase hepática não dá sintomas.","Compilado · Q17"],
 ["Os hipnozoítos são formas dormentes de [[P. falciparum e P. malariae]].","P. vivax e P. ovale",["P. knowlesi","P. falciparum e P. ovale"],"Só vivax e ovale formam hipnozoíto.","Padrão da prova"],
 ["Após a fase inicial, a febre da malária assume caráter [[contínuo]].","intermitente",["vespertino","ausente"],"A febre acompanha o ciclo eritrocítico: 48 h ou 72 h.","Compilado · Q14"]],
mic:[["Os vírus [[envelopados]] são mais estáveis ao ambiente e frequentemente transmitidos pela via fecal-oral.","não envelopados",["helicoidais","de DNA"],"O envelope é frágil. Os não envelopados (HAV, adenovírus, rotavírus) resistem.","Micro T?? · Q1"],
 ["O HIV é transmitido por via sexual, sanguínea, vertical, ocupacional e por [[picadas de insetos hematófagos]].","compartilhamento de agulhas",["contato casual","uso de banheiros"],"Insetos não transmitem HIV. Era o intruso da lista.","Micro T?? · Q2"],
 ["No Brasil, a mãe HIV positiva [[deve]] amamentar o recém-nascido.","não deve",["deve, só no 1º mês,","pode, se estiver com TARV,"],"No Brasil a amamentação é contraindicada (fórmula láctea para o RN).","Micro T37 · Q4"],
 ["O principal exame de triagem para o diagnóstico do HIV é o [[Western blot]].","ELISA",["PCR","cultura de células"],"Caiu nas três provas. O Western blot confirma.","Micro T??, T37 e T38"],
 ["Recomenda-se que a [[PrEP]] se inicie o mais breve possível após a exposição de risco, até 72 h.","PEP",["TARV","vacina"],"PrEP é antes. PEP é depois.","Micro T38 · Q5"],
 ["A principal forma de transmissão da hepatite C é [[sexual]], daí a prevenção com preservativo.","parenteral",["fecal-oral","vertical"],"A via sexual é pouco frequente na hepatite C.","Micro T37 · Q8"],
 ["O vírus A confere imunidade por toda a vida, [[assim como o vírus da hepatite C]].","o que não ocorre na hepatite C",["assim como o da hepatite D","assim como o da hepatite B crônica"],"A hepatite C não confere imunidade. A cauda era falsa.","Micro T37 · Q7"],
 ["O vírus da hepatite [[E]] cronifica em cerca de 80% dos acometidos.","C",["A","D"],"Quem cronifica em 80% é a C (parenteral).","Micro T38 · Q7"],
 ["[[Todos os pacientes]] com sintomas de gripe devem receber oseltamivir.","Só os pacientes de grupo de risco",["Nenhum paciente","Só os pacientes vacinados"],"Oseltamivir é para grupo de risco, até 48 h.","Micro T37 · Q6"],
 ["O HIV, quando liberado das células, [[já é infeccioso]].","precisa da protease para amadurecer",["precisa da integrase para sair","precisa do CD8 para entrar"],"O vírion recém-brotado é imaturo.","Micro T37 · Q1"],
 ["O genoma de RNA da Influenza é segmentado [[apenas no tipo A]].","nos tipos A, B e C",["apenas no tipo B","em nenhum tipo"],"A e B têm 8 segmentos, C tem 7.","Micro T?? · Q9"],
 ["A hepatite C tem maior chance de cronificar em [[crianças e recém-nascidos]].","qualquer idade (cerca de 80%)",["idosos","gestantes"],"Cronificar em 90% dos RN é a hepatite B.","Micro T37 · Q10"],
 ["O esquema inicial da TARV tem 2 inibidores de transcriptase reversa e 1 inibidor de [[protease]].","integrase",["neuraminidase","fusão"],"Tenofovir + lamivudina + dolutegravir. Atualização de 2026.","Slides da Prof.ª Camila"]],
imu:[["A reação tipo I é rápida no 2º contato porque a IgE já está fixada em [[linfócitos T citotóxicos]].","mastócitos e basófilos",["neutrófilos","hemácias"],"O 1º contato sensibiliza e a IgE fica nos receptores de mastócitos e basófilos.","Monitoria · Q1"],
 ["O papel central da IL-4 é [[inibir]] a troca de isotipo para IgE.","promover",["bloquear","reverter"],"IL-4 leva o linfócito B a produzir IgE.","Monitoria · Q2"],
 ["A IL-13 atua [[reduzindo]] a secreção de muco nas vias aéreas.","aumentando",["bloqueando","não alterando"],"IL-13 aumenta o muco na asma.","Monitoria · Q2"],
 ["Os linfócitos Th2 são ativados principalmente por [[IL-12 e IFN-γ]].","IL-4",["IL-17","TGF-β"],"IL-12 e IFN-γ induzem Th1.","Monitoria · Q2"],
 ["Na anafilaxia, a hipotensão e o edema de glote vêm de [[vasoconstrição]] generalizada.","vasodilatação e aumento da permeabilidade",["bradicardia","trombose"],"Liberação maciça de histamina pelos mastócitos.","Monitoria · Q4"],
 ["Na miastenia gravis, os anticorpos [[estimulam]] os receptores de acetilcolina.","bloqueiam",["destroem a mielina dos","fagocitam"],"Tipo II sem destruição: bloqueio funcional.","Monitoria · Q6"],
 ["O PPD é hipersensibilidade tipo [[I]], com endurado em 48 h.","IV",["II","III"],"Linfócitos T sensibilizados (CD4) e macrófagos.","Monitoria · Q9"],
 ["Na doença do soro, o tamanho dos imunocomplexos [[não influencia]] onde eles se depositam.","influencia",["anula","inverte"],"Complexos pequenos escapam da fagocitose.","Monitoria · Q7"],
 ["A rejeição hiperaguda é mediada por [[linfócitos T CD8]].","anticorpos pré-formados",["células NK","macrófagos"],"Ocorre em minutos a horas, com trombose do enxerto.","Aula de transplantes"],
 ["No início da infecção pelo HIV predomina o correceptor [[CXCR4]].","CCR5",["CD8","CD28"],"CCR5 no início, CXCR4 na fase avançada.","Aula de imunodeficiências"],
 ["Na DECH, os linfócitos [[do receptor]] atacam pele, fígado e intestino.","do doador",["maternos","do gêmeo"],"A DECH é o enxerto atacando o hospedeiro.","Aula de transplantes"],
 ["O déficit de C1-inibidor tem herança [[autossômica recessiva]].","autossômica dominante",["ligada ao X","mitocondrial"],"Ele é a exceção: os demais déficits do complemento são recessivos. A properdina é ligada ao X.","Aula de imunodeficiências"]],
pat:[["O centro da carcinogênese é o dano genético [[letal]].","não letal",["reversível","epigenético"],"Célula com dano letal morre e não forma tumor.","Pato AP1 T36 · Q7"],
 ["A carcinogênese se dá por [[ativação]] de genes supressores de tumor.","perda ou lesão",["duplicação","superexpressão"],"Supressores e genes de reparo são perdidos. Proto-oncogenes são ativados.","Pato AP1 T36 · Q7"],
 ["O tumor é formado pela expansão clonal de [[várias células]].","uma única célula",["células-tronco normais","células inflamatórias"],"Caiu duas vezes, na T38 Q4 e na Q7.","Pato AP1 T38"],
 ["O estadiamento possui [[menor]] valor clínico que a graduação.","maior",["igual","nenhum"],"A frase que mais volta: caiu em 3 formatos.","Pato AP1 T38 · Q8"],
 ["O gene RET está ligado ao carcinoma [[gástrico]].","de tireoide",["de pâncreas","de cólon"],"RAS está ligado ao pâncreas.","Pato AP1 T36 · Q8"],
 ["Os linfócitos T CD8 reconhecem antígenos tumorais em MHC de classe [[II]].","I",["III","IV"],"CD8 → MHC I. CD4 → MHC II.","Pato AP2 T37 · Q4"],
 ["A principal célula ativa diretamente contra os tumores é o linfócito T [[CD4]].","CD8",["regulatório","B"],"O citotóxico é o CD8.","Pato AP2 T37 · Q4"],
 ["O oncogene mais associado a neoplasias é o [[p53]].","RAS",["RB","APC"],"O p53 é supressor (o gene mais mutado, ~50% dos cânceres), não oncogene. O oncogene mais mutado é o RAS.","Pato AP1 T38 · Q6"],
 ["Receptores de fator de crescimento mutados [[precisam]] se ligar ao fator para haver carcinogênese.","não precisam",["precisam em dobro","dependem sempre"],"O receptor mutado se ativa sozinho.","Pato AP1 T36 · Q8"],
 ["A via de disseminação mais comum das neoplasias epiteliais é a [[hematogênica]].","linfática",["implante em cavidades","perineural"],"Carcinoma prefere a via linfática. Sarcoma, a hematogênica.","Pato AP1 T36 · Q10"],
 ["A caquexia [[é]] classificada como síndrome paraneoplásica.","não é",["sempre é","só às vezes é"],"A caquexia não é classificada como SPN.","Pato AP2 T37 · Q9"],
 ["A produção ectópica de ACTH é mais relacionada ao carcinoma [[escamoso]] de pulmão.","de pequenas células",["adenocarcinoma","de grandes células"],"O PTHrP é que é típico do escamoso.","Pato AP2 T37 · Q9"],
 ["A hipercalcemia por [[osteólise metastática]] é uma síndrome paraneoplásica.","PTHrP",["imobilização","vitamina D"],"A osteólise é efeito direto da metástase.","Slides de alterações clínicas"]]
};

/* ---------- 👆 DESLIZE V/F: [afirmativa, V=1/F=0, comentário] ---------- */
const VF={
par:[["Hipnozoítos de P. vivax e P. ovale causam recaídas tardias, de 45 dias a 6 meses.",1,"Fontes divergem: Socrative/Neves dizem 45 dias a 6 meses; o Guia MS 3ª ed. chama de recaída D29–D60. Na prova da Cynara, siga o slide."],["O P. malariae invade apenas reticulócitos.",0,"O malariae invade hemácias maduras."],["Na transfusão não há ciclo exoeritrocítico.",1,""],["A fecundação ocorre nas glândulas salivares do mosquito.",0,"A fecundação ocorre no intestino médio."],["O ritmo febril é determinado pelo ciclo esquizogônico eritrocítico.",1,""],["A sorologia é o exame de escolha na suspeita aguda.",0,"O exame de escolha é a gota espessa."],["Duffy-negativos são resistentes ao P. vivax.",1,""],["O TNF-α pode causar lesão endotelial e malária pulmonar e renal.",1,""],["A cloroquina elimina os hipnozoítos.",0,"Os hipnozoítos pedem primaquina."],["A primaquina é contraindicada na gestação.",1,""],["No Brasil a malária é estável, com imunidade coletiva.",0,"No Brasil a malária é instável."],["Gametócitos se multiplicam nas hemácias e causam a febre.",0,"Gametócitos não se dividem no homem."],["O P. falciparum produz gametócitos tardiamente.",1,""],["Os merozoítos invadem hepatócitos e hemácias.",0,"Os merozoítos invadem só hemácias."],["Gota espessa negativa não exclui malária por P. vivax.",1,""],["Na malária cerebral, os sinais focais são a regra.",0,"Os sinais focais são incomuns."],["Quimioprofilaxia não é indicada para viagens dentro do Brasil.",1,""],["O P. malariae tem o maior período de incubação.",1,"De 18 a 40 dias."]],
mic:[["Vírus são parasitas intracelulares obrigatórios.",1,""],["O envelope viral é totalmente produzido pelo vírus.",0,"A bicamada lipídica vem do hospedeiro."],["A hemaglutinina liga ao ácido siálico.",1,""],["Shift são mutações pontuais.",0,"Shift é rearranjo de segmentos. Mutações pontuais são o drift."],["Há tratamento, mas não há cura, para a hepatite B crônica.",1,""],["Há vacina para a hepatite C.",0,"Não existe vacina para a hepatite C."],["Mãe com hepatite B pode amamentar.",1,""],["A PEP dura 28 dias.",1,""],["Carga viral indetectável = intransmissível.",1,""],["O parto normal não oferece risco de transmissão do HIV.",0,"O parto é o momento de maior risco."],["Anticorpos anti-HA e anti-NA são protetores.",1,""],["O anti-HCV fica negativo após a cura.",0,"O anti-HCV fica positivo para sempre."],["A superinfecção pela hepatite D pode ser fulminante.",1,""],["A vacina da influenza é de vírus vivo.",0,"É de vírus inativado."],["O HBV é o único vírus hepatotrópico de DNA.",1,""],["Influenza A replica em aves, suínos e equinos.",1,""],["Dolutegravir é inibidor de protease.",0,"É inibidor de integrase."],["A janela imunológica vai até a detecção de anticorpos.",1,""]],
imu:[["A fase tardia da asma alérgica ainda é tipo I.",1,""],["Miastenia gravis é hipersensibilidade tipo III.",0,"É tipo II."],["Febre reumática é tipo II por mimetismo.",1,""],["A doença do soro surge 7 a 10 dias após o soro.",1,""],["No LES o complemento fica alto.",0,"C3 e C4 ficam baixos."],["IFN-γ dos Th1 ativa macrófagos.",1,""],["Defeito humoral predispõe a bactérias encapsuladas.",1,""],["Déficit de C5–C9 predispõe a Neisseria.",1,""],["Na deficiência de adesão há excesso de pus.",0,"Não se forma pus."],["Hiper-IgM: falta CD40L.",1,""],["SCID afeta só a imunidade celular.",0,"Afeta a humoral e a celular."],["Gêmeos idênticos nunca rejeitam.",1,""],["A rejeição crônica é a principal causa atual de perda do enxerto.",1,""],["A DECH ocorre no autotransplante.",0,"Não ocorre no autotransplante."],["HLA-B57 protege no HIV.",1,""],["A Nef aumenta o MHC I.",0,"A Nef reduz o MHC I."],["RN de mãe HIV+: diagnóstico por RT-PCR.",1,"Os anticorpos maternos duram de 12 a 15 meses."],["Esplenectomia é imunodeficiência primária.",0,"É secundária (adquirida)."]],
pat:[["O estadiamento vale mais que a graduação.",1,""],["Oncogenes são genes normais que sofreram mutação.",1,""],["Oncogenes induzem apoptose.",0,"Quem induz apoptose são os supressores."],["Fatores de crescimento costumam não estar mutados.",1,""],["APC diminui c-MYC e ciclina D1.",1,""],["bcl-2 é pró-apoptótico.",0,"bcl-2 é antiapoptótico."],["p21, p27 e p57 inibem CDKs.",1,""],["NK reconhece a perda de MHC I.",1,""],["Antígenos oncofetais existem em adultos normais.",0,"Existem em fetos e tumores."],["MMP-9 cliva o colágeno IV.",1,""],["A invasão sempre leva à metástase.",0,"Nem toda invasão leva à metástase."],["Mama T2 N1 M0 = estádio IIB.",1,""],["Qualquer M1 é estádio IV.",1,""],["Leiomioma é maligno.",0,"Leiomioma é benigno. O maligno é o leiomiossarcoma."],["Hipercalcemia por PTHrP é SPN.",1,""],["A neoplasia é reversível.",0,"A neoplasia é irreversível."],["Após quimio sem tumor residual: T0.",1,""],["Li-Fraumeni: TP53 germinativo.",1,""]]
};

/* ---------- 🧩 SEQUÊNCIA: [título, [itens na ordem certa]] ---------- */
const SEQ={
par:[["Ciclo no homem",["Esporozoíto inoculado","Hepatócito: trofozoíto","Esquizonte tecidual","Merozoítos","Hemácia: anel","Esquizonte sanguíneo","Ruptura e febre"]],
 ["Ciclo no mosquito",["Gametócitos ingeridos","Exflagelação","Zigoto","Oocineto","Oocisto","Esporozoítos na glândula salivar"]],
 ["O paroxismo",["Mal-estar e cefaleia","Calafrio","Febre até 41 °C","Sudorese profusa","Fraqueza e alívio"]],
 ["Linha do tempo após o tratamento",["Recrudescência (até D28)","Recaída (D29 a D60)","Reinfecção (após D60)"]]],
mic:[["Replicação viral",["Adsorção","Penetração","Desnudamento","Transcrição","Tradução","Montagem","Liberação"]],
 ["Ciclo do HIV",["gp120 liga o CD4","Liga o correceptor","gp41 faz a fusão","Transcrição reversa","Integração (provírus)","Brotamento","Maturação pela protease"]],
 ["Entrada e saída do Influenza",["HA liga o ácido siálico","Endocitose","Desnudamento","Transcrição e tradução","Brotamento","NA libera os vírions"]],
 ["Fases do HIV",["Infecção aguda","Latência clínica","Sintomática inicial (CD4 > 500)","Intermediária (200 a 500)","Tardia (50 a 200)","Avançada (< 50)"]]],
imu:[["Hipersensibilidade tipo I",["1º contato com o alérgeno","Th2 e IL-4","IgE fixa em mastócitos","2º contato: ligação cruzada","Degranulação (histamina)","Fase tardia: eosinófilos"]],
 ["DTH (PPD)",["4 h: neutrófilos","12 h: linfócitos T e monócitos","18 a 24 h: fibrina e edema","48 h: endurado"]],
 ["Rejeições no tempo",["Hiperaguda (minutos)","Aguda (dias a semanas)","Crônica (meses a anos)"]],
 ["Entrada do HIV",["gp120 liga o CD4","Muda de conformação","Liga CCR5 ou CXCR4","gp41 expõe o peptídeo de fusão","Fusão das membranas"]]],
pat:[["Carcinogênese",["Iniciação (mutação)","Promoção","Progressão"]],
 ["Cascata da metástase",["Perde a E-caderina","MMP-9 degrada a MEC","Liga-se à nova MEC","Migração","Entra no vaso","Êmbolo com plaquetas","Para no leito capilar"]],
 ["Proliferação normal",["Fator de crescimento liga o receptor","Receptor ativado","Proteínas transdutoras","Sinal ao núcleo","Fatores de transcrição","Entrada no ciclo celular"]],
 ["Laudo → prognóstico (mama)",["Túbulos + atipia + mitoses","Grau (Elston)","Tamanho → T","Linfonodos → N","Metástase → M","Estádio","Sobrevida em 5 anos"]]]
};
