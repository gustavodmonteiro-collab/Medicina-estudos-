/* Obras de arte da Plataforma S4.
   Todas em domínio público; imagens tiradas do Wikimedia Commons (não do Pinterest).
   pin: de onde veio a ideia. "Seu pin" = a obra é a que ele guardou. "No lugar de" = o pin não tinha autor antigo
   (ilustração moderna ou feita por IA), então entrou uma obra antiga do mesmo clima.
   l = cor de destaque no modo claro (contraste ≥ 4,5 com branco), d = no modo escuro. pos = enquadramento da faixa. */
const OBRAS=[
 {id:'socrates',t:'A Morte de Sócrates',a:'Jacques-Louis David',y:'1787',loc:'Metropolitan Museum of Art, Nova York',img:'obras/socrates.webp',pos:'50% 40%',l:'#9d3f25',d:'#e47758',cor:'vermelho do manto',
  pin:'No lugar do pin de Sócrates conversando à beira do rio (imagem moderna, sem autor antigo)',
  med:'Sócrates morreu de cicuta (Conium maculatum). A coniina bloqueia receptores nicotínicos e dá a paralisia que sobe das pernas, como Platão descreve no Fédon.'},
 {id:'criacao',t:'A Criação de Adão',a:'Michelangelo Buonarroti',y:'c. 1511–1512',loc:'Capela Sistina, Vaticano',img:'obras/criacao.webp',pos:'50% 32%',l:'#3b689b',d:'#6598d2',cor:'azul do céu e da montanha',
  pin:'Seu pin das duas mãos (montagem feita a partir deste afresco)',
  med:'Em 1990, o médico Frank Meshberger publicou no JAMA que o manto em volta de Deus tem o contorno de um cérebro em corte sagital, com sulcos, hipófise e artéria vertebral.'},
 {id:'bocklin',t:'Autorretrato com a Morte tocando violino',a:'Arnold Böcklin',y:'1872',loc:'Alte Nationalgalerie, Berlim',img:'obras/bocklin.webp',pos:'50% 22%',l:'#2f744f',d:'#51c888',cor:'verde da ponta do pincel',
  pin:'Seu pin (recorte deste autorretrato)',
  med:'O pintor para o pincel para escutar o que vem de trás. É a postura da ausculta: parar, calar e ouvir antes de concluir.'},
 {id:'courbet',t:'O Desesperado',a:'Gustave Courbet',y:'1843–1845',loc:'Coleção particular',img:'obras/courbet.webp',pos:'50% 36%',l:'#49508d',d:'#8b92d0',cor:'azul-escuro do lenço',
  pin:'Um dos olhares da sua montagem de olhos',
  med:'Olhos arregalados, sobrancelhas erguidas, mãos no cabelo: um retrato de angústia que serve de exercício para descrever afeto e expressão no exame psíquico.'},
 {id:'diogenes',t:'Diógenes',a:'Jean-Léon Gérôme',y:'1860',loc:'Walters Art Museum, Baltimore',img:'obras/diogenes.webp',pos:'50% 45%',l:'#9c6011',d:'#f49a25',cor:'âmbar da lanterna',
  pin:'No lugar do pin de Alexandre e Diógenes (arte digital de um artista atual, com dono)',
  med:'O nome dele virou a síndrome de Diógenes: autonegligência, acúmulo de objetos e isolamento, quadro que a atenção básica costuma descobrir na visita domiciliar.'},
 {id:'hercules',t:'A Apoteose de Hércules',a:'François Lemoyne',y:'1733–1736',loc:'Salão de Hércules, Palácio de Versalhes',img:'obras/hercules.webp',pos:'50% 50%',l:'#4b698b',d:'#7499c3',cor:'azul do céu aberto',
  pin:'Seu pin do teto de Versalhes',med:''},
 {id:'pozzo',t:'Triunfo de Santo Inácio',a:'Andrea Pozzo',y:'1691–1694',loc:'Igreja de Sant’Ignazio, Roma',img:'obras/pozzo.webp',pos:'50% 50%',l:'#97640c',d:'#f9a91f',cor:'ouro da arquitetura pintada',
  pin:'No lugar do pin do teto barroco (imagem sem autor antigo, parece feita por IA)',
  med:'O teto é plano. A ilusão de profundidade só fecha de um ponto marcado no chão da igreja: um lembrete de como a percepção visual monta o espaço.'},
 {id:'cabanel',t:'O Anjo Caído',a:'Alexandre Cabanel',y:'1847',loc:'Musée Fabre, Montpellier',img:'obras/cabanel.webp',pos:'30% 22%',l:'#a54827',d:'#e27750',cor:'ruivo do cabelo',
  pin:'O último olhar da sua montagem de olhos',
  med:'O olhar de raiva contida, com a lágrima no canto do olho, é dos mais copiados da pintura acadêmica.'},
 {id:'nero',t:'O Remorso do Imperador Nero após o Assassinato de sua Mãe',a:'John William Waterhouse',y:'1878',loc:'Coleção particular',img:'obras/nero.webp',pos:'50% 55%',l:'#b8381e',d:'#ee6d53',cor:'vermelho da túnica',
  pin:'No lugar do seu pin do romano debruçado sobre o mármore (pintura do século XIX que não consegui identificar com certeza)',
  med:'Culpa e remorso aparecem na psicopatologia dentro da afetividade: vale treinar a diferença entre culpa proporcional e culpa delirante.'},
 {id:'icaro',t:'O Lamento por Ícaro',a:'Herbert James Draper',y:'1898',loc:'Tate Britain, Londres',img:'obras/icaro.webp',pos:'50% 0%',l:'#8e5529',d:'#d78242',cor:'âmbar das asas',
  pin:'No lugar do pin de Ícaro em gravura (ilustração moderna, sem autor antigo)',med:''},
 {id:'fausto',t:'Fausto e Mefistófeles',a:'Eugène Delacroix',y:'1827–1828',loc:'Wallace Collection, Londres',img:'obras/fausto.webp',pos:'50% 40%',l:'#9c281c',d:'#ed6d5e',cor:'vermelho da cortina',
  pin:'No lugar do pin do homem à mesa com o demônio (imagem sem autor antigo, parece feita por IA)',
  med:'No Fausto de Goethe, o doutor abre a peça lamentando ter estudado filosofia, direito, medicina e teologia, e mesmo assim não saber nada.'}
];
/* Uma obra fixa por sala: vira o gancho de memória da matéria */
const SALA_OBRA={fc:'socrates',afp:'criacao',sm:'bocklin',dp:'courbet',abs:'diogenes'};
const OBRABY=Object.fromEntries(OBRAS.map(o=>[o.id,o]));
