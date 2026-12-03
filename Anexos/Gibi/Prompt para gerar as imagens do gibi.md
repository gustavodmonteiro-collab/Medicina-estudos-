# Prompt para gerar as imagens do gibi (M3)

Use este documento com uma IA de imagem (ChatGPT/DALL·E, Midjourney, Ideogram, Leonardo, Gemini etc.). Gere **uma imagem por personagem**, sempre com o mesmo estilo, e depois me envie os arquivos para eu colocar no gibi.

## 1. Prompt mestre (cole antes de cada personagem)

> Personagem de desenho animado infantil para um gibi educativo de medicina, estilo animação 2D moderna (parecido com Pixar 2D, "Cells at Work" e "Era uma vez a vida"), traço limpo com contorno preto grosso, cores vivas e chapadas com sombra suave, olhos grandes e expressivos, corpo arredondado e fofo, proporção "chibi". Personagem sozinho, de corpo inteiro, centralizado, olhando levemente para a frente, **fundo transparente** (ou branco liso), sem texto, sem letras, sem marca d'água. Formato quadrado 1024×1024, PNG.

Depois do prompt mestre, acrescente: **"Personagem: [descrição da tabela]. Expressão: [humor]."**

## 2. Regras para ficarem consistentes

- Mesmo estilo, mesma grossura de contorno e mesma iluminação em todos.
- Gere primeiro o **Zé** e use a imagem dele como referência de estilo para os outros (em muitas IAs: "use este personagem como referência de estilo").
- Não coloque o nome escrito na imagem: o gibi já escreve o nome embaixo.
- Mantenha as **cores** da tabela: elas ajudam a lembrar quem é quem.
- Vilões (Carcinógeno, Tumor, HIV, Vírus, Tuberculose) podem ser espinhosos e travessos, mas fofos, nunca assustadores.

## 3. Humores (opcional, para mais vida)

Para os personagens principais (Zé, Zé mutado, p53, RAS, T CD8, NK, Tumor, HIV, Patologista, Residente), gere também: **feliz, bravo, triste, surpreso, malvado e dormindo**.

## 4. Nome dos arquivos

- Uma imagem por personagem: `ch_<código>.png` (ex.: `ch_p53.png`).
- Com humores: `ch_<código>_<humor>.png`, com o humor em inglês: happy, angry, sad, wow, evil, sleep (ex.: `ch_tum_evil.png`).

## 5. Personagens

| Código | Nome | Descrição visual | Bordão (para inspirar a expressão) |
|---|---|---|---|
| `ze` | Zé | célula epitelial redonda e fofa, rosa-claro, núcleo visível como uma bolinha mais escura, ar inocente | “Só divido quando mandam!” |
| `zem` | Zé mutado | a mesma célula Zé, mas roxa, com bordas espinhosas e irregulares, núcleo grande e escuro, sorriso travesso (é o Zé depois da mutação) | “Somos todos clones de uma célula só!” |
| `dna` | DNA | dupla hélice de DNA fofa com rosto, rosa-claro | — |
| `carc` | Carcinógeno | nuvem de fumaça cinza-escura e espinhosa, com caveira pequena no peito, vilão de desenho animado | “Dano NÃO letal: o pior tipo!” |
| `gf` | Fator de crescimento | envelope de carta verde com rosto, segurando uma mensagem "divida!" | “Eu não mudo: só grito mais alto!” |
| `ras` | RAS | piloto de corrida azul com capacete, pé grudado no acelerador de um carrinho | “Tô preso no GTP!” |
| `gap` | GAP | guarda de trânsito cinza com placa de PARE | “Desliga, RAS!” |
| `myc` | MYC | megafone laranja com rosto, gritando | “Burkitt é comigo!” |
| `her2` | HER2 | célula azul-clara cheia de antenas parabólicas | “Amplificado na mama!” |
| `p53` | p53 | policial azul com quepe e apito, ar sério e protetor (guardião do genoma) | “Ou conserta, ou morre!” |
| `rb` | RB | porteiro laranja segurando um portão com a placa "G1 → S" | “Daqui pra fase S você não passa!” |
| `apc` | APC | gari verde com carrinho de lixo | “Lixo pra fora, β-catenina!” |
| `bcat` | β-catenina | caixinha amarela com rosto, querendo entrar no núcleo | “Sem APC eu ligo c-MYC e ciclina D1!” |
| `bcl2` | bcl-2 | guarda-costas cinza com escudo grande | “Ninguém morre no meu turno!” |
| `bax` | BAX | bombinha vermelha fofa com pavio | “Eu abro a mitocôndria!” |
| `mito` | Mitocôndria | mitocôndria laranja (feijão com cristas) segurando uma bateria | “Citocromo c guardado aqui!” |
| `cd8` | T CD8 | linfócito T policial verde-azulado com distintivo e viatura | “Documento no MHC I, por favor!” |
| `cd4` | T CD4 | linfócito T azul-claro com rádio comunicador | “IFN-γ pro macrófago, IL-2 pra NK!” |
| `nk` | NK | célula NK laranja-avermelhada detetive com lupa | “Sem MHC I? Te pego!” |
| `tum` | Tumor | massa tumoral roxa e espinhosa usando uma máscara de teatro (PD-L1), vilão principal | “Meu PD-L1 te desliga!” |
| `pem` | Pembrolizumabe | anticorpo em forma de Y laranja usando luvas, herói | “Anti-PD-1: tira a máscara!” |
| `tgf` | TGF-β | nuvem cinza sonolenta soltando "zzz" | “Durmam todos!” |
| `plaq` | Plaquetas | três plaquetas rosadas pequenas de óculos escuros (seguranças) | “Fica no meio da gente!” |
| `ecad` | E-caderina | tubo de cola azul-claro com rosto | “Sem mim, ninguém fica grudado!” |
| `mmp` | MMP-9 | tesoura vermelha com rosto | “Corto o colágeno IV!” |
| `cd44` | CD44 | ímã verde com rosto | “Grudo no hialuronato!” |
| `mb` | Membrana basal | muro de tijolos amarelo-claro com rosto | — |
| `sent` | Linfonodo sentinela | castelinho verde-claro (linfonodo) com rosto | “Sou o primeiro da fila da linfa!” |
| `pato` | Patologista | patologista de jaleco branco com microscópio | “Estádio manda mais que grau!” |
| `tnf` | TNF | chama vermelha com rosto | “Caquexia NÃO é paraneoplásica!” |
| `acth` | ACTH ectópico | pílula amarela com rosto | “Pequenas células me fabricam!” |
| `pthrp` | PTHrP | osso amarelo-claro com rosto | “O escamoso me fabrica!” |
| `uv` | Raio UV | sol amarelo espinhoso com óculos escuros | “Dímero de pirimidina!” |
| `vir` | Vírus | vírus verde-limão espinhoso | “EBV é de DNA, viu?” |
| `hiv` | HIV | vírus HIV vermelho, esférico com espículas (gp120), com coroa, vilão | “Meu RNA vira DNA!” |
| `gp120` | gp120 | chave dourada com rosto | “Encaixo no CD4!” |
| `ccr5` | CCR5 | porta lilás com rosto | “Sem mim, ele não entra (no começo)!” |
| `d32` | Δ32 | cadeado cinza com rosto | “Dois de mim = MAIOR resistência!” |
| `dc` | Dendrítica | célula dendrítica rosa com braços longos, dirigindo um táxi | “Levo o vírus ao linfonodo pelo DC-SIGN!” |
| `tr` | Transcriptase reversa | lápis azul com rosto, meio desastrado (copia errado) | “Copio RNA em DNA... e erro muito!” |
| `int` | Integrase | peça de quebra-cabeça verde com rosto | “Colo o DNA viral: provírus!” |
| `prot` | Protease | tesoura rosa com rosto | “Sem mim, o vírion nasce imaturo!” |
| `tarv` | TARV | cápsula verde de remédio com capa de super-herói | “Dois anti-TR + um anti-integrase!” |
| `elisa` | ELISA | tubo de ensaio lilás com rosto | “Eu sou a triagem!” |
| `wb` | Western blot | gráfico de barras lilás com rosto | “Eu confirmo!” |
| `mae` | Mãe | gestante fofa estilizada como célula rosa-clara | “No parto o risco é maior!” |
| `bebe` | Bebê | bebê fofo com mamadeira | “Leite materno não: fórmula!” |
| `tb` | Tuberculose | bacilo marrom espinhoso | “HIV é meu maior aliado!” |
| `enx` | Rim do doador | rim (feijão) vermelho-claro com mala de viagem, estrangeiro | “Sou estrangeiro neste corpo!” |
| `apcd` | APC do doador | célula apresentadora verde com mala de viagem | “Levo o MHC INTACTO: via direta!” |
| `apcr` | APC do receptor | célula apresentadora laranja com casinha | “Eu processo o MHC: via indireta!” |
| `ln` | Linfonodo | castelinho verde-claro (linfonodo) | — |
| `mhc` | MHC (HLA) | crachá de identidade amarelo com rosto | “Polimórfico: a maior barreira!” |
| `acp` | Anticorpo pré-formado | anticorpo em Y vermelho segurando um tridente | “Hiperaguda: trombose em minutos!” |
| `gem` | Gêmeo idêntico | dois gêmeos idênticos fofos (células rosa) | “Iso: rejeição zero!” |
| `dech` | Linfócito do doador | linfócito azul com espada | “DECH: eu ataco o receptor!” |
| `neut` | Neutrófilo sem NADPH | neutrófilo cinza-claro com extintor vazio | “Engulo, mas não mato!” |
| `lad` | Neutrófilo sem CD18 | neutrófilo cinza grudado num ímã sem conseguir sair | “Não saio do vaso: sem pus!” |
| `ched` | Chédiak | célula branca com cabelo prateado e grânulos gigantes | “Grânulos gigantes e cabelo prateado!” |
| `bolha` | Menino da bolha | criança dentro de uma bolha de sabão | “SCID: sem B e sem T!” |
| `timo` | Timo ausente | contorno vazio com ponto de interrogação (timo ausente) | “DiGeorge: sem timo, sem paratireoide!” |
| `linb` | Linfócito B | linfócito B azul-claro com setas circulares (não troca de isotipo) | “Sem CD40L, fico só no IgM!” |
| `comp` | Complemento | explosão rosa (complemento) com rosto | “Sem C5–C9, a Neisseria volta!” |
| `stud` | Residente | residente de medicina amarelo com estetoscópio | — |

## 6. Capas (opcional)

- **"A Jornada de Zé"**: o Zé rosa de um lado e o Zé mutado roxo do outro, com o p53, o RAS e o Tumor de máscara ao fundo; clima de aventura. Formato 1200×630.
- **"Os Guardiões"**: a policial T CD8 e o T CD4 defendendo o corpo contra o HIV de coroa; um rim com mala de viagem chegando. Formato 1200×630.

## 7. Como me entregar

Envie os PNGs nesta conversa (pode ser em várias levas). Eu troco os desenhos atuais pelas imagens, mantendo o resto do gibi igual.
