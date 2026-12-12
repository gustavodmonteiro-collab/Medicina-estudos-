# Medicina-estudos-

Plataforma pessoal de estudo adaptativo para a residência médica (**ENARE · Clínica Médica**).

Funciona no celular como app instalável (PWA) e **100% offline**: os dados ficam no aparelho (IndexedDB).

## O que já tem (Fase 1, MVP)

- **Fila "Hoje"**: revisões vencidas + questões novas, ordenadas por prioridade e com tempo estimado.
  Também há um "bloco rápido" de 5 questões para os intervalos do plantão.
- **Prioridade por tema** = `incidência na prova × (0,2 + fraqueza) × (0,2 + esquecimento)`
  (ver `src/lib/priority.ts`). Temas fracos e esquecidos sobem; temas dominados descem sozinhos.
- **Repetição espaçada FSRS** (o algoritmo do Anki moderno) por questão: errou → volta logo;
  acertou no chute → volta cedo; acertou fácil → intervalo longo.
- **Diagnóstico de erro**: a cada erro você marca se foi conteúdo, leitura ou dúvida entre duas.
- **Simulado cronometrado**: refaça uma prova oficial inteira ou um misto sorteado (20/50/100), 3 min por questão,
  grade de navegação, "voltar depois", entrega automática ao fim do tempo e resultado por área. Continua de onde parou se o app fechar.
- **Raio-X das provas**: temas que mais caem nas provas oficiais (Progresso). A fila mistura essa incidência real (ENAMED com
  peso maior) com a estimativa inicial (`PRIORITY_CONFIG.pesoRaioX`).
- **Banco de questões**: filtros por área, tema, prova, situação e busca; o bloco prioriza as nunca feitas e as erradas; marcar como anulada; excluir.
- **Importação CSV/JSON** com prévia e relatório de erros por linha, sem duplicar ao reimportar.
- **Desempenho**: acerto geral e por área, questões por dia, sequência de dias, padrão de erros, temas.
- **Ajustes**: data da prova, ritmo diário, retenção desejada, peso das áreas, backup e restauração.
- **650 questões oficiais** com gabarito definitivo (botão em **Hoje** ou **Importar**):
  ENARE 2020/21 a 2024/25 (acesso direto) e ENAMED 2025 e 2026, usado pelo ENARE no acesso direto desde 2025/26.
- **26 questões de exemplo** (fictícias) para testar.

> Os pesos dos temas (`src/data/taxonomy.ts`) são **estimativas iniciais**, corrigidas pelo raio-X quando há provas oficiais carregadas.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes da lógica (importador, FSRS, prioridade, fila, banco)
npm run build      # gera dist/ (site estático + service worker)
npm run preview    # serve o build localmente
```

## Publicar (grátis) e instalar no celular

O `dist/` é um site estático. Qualquer uma destas opções funciona:

- **Netlify**: arraste a pasta `dist/` em app.netlify.com/drop.
- **Vercel**: importe o repositório; build `npm run build`, saída `dist`.
- **GitHub Pages**: publique o conteúdo de `dist/` (o app usa rotas com `#`, então não precisa de configuração extra).

No celular, abra o link e use **"Adicionar à tela inicial"**. Depois do primeiro acesso, funciona sem internet.

⚠️ Até a Fase 3 (sincronização com a nuvem), os dados ficam só no aparelho: use **Ajustes → Baixar backup** com frequência.

## Abrir como artefato no Claude

```bash
npm run build:artifact   # gera dist-artifact/residencia.html (página única)
```

Nessa versão não há modo offline, e o progresso é salvo na nuvem, numa área privada da conta
Claude (`src/cloud.ts`), igual em qualquer aparelho em que você abrir o artefato.

## Importar questões

Baixe o modelo em **Importar → Modelo CSV/JSON**. Colunas:

`instituicao, ano, area, tema, subtema, estilo, enunciado, A, B, C, D, E, gabarito, comentario, anulada`

- Obrigatórias: `area`, `tema`, `enunciado`, ao menos 2 alternativas e `gabarito`.
- `area`: Clínica Médica/CM, Cirurgia, GO, Pediatria, Preventiva.
- `tema` aceita nome parcial ("cardio" → Cardiologia). Tema desconhecido vira um tema novo.
- CSV com vírgula ou ponto e vírgula (padrão do Excel em português).

## Banco oficial (ENARE + ENAMED)

`src/data/enare-oficial.json` foi gerado a partir dos PDFs oficiais:

| Edição | Fonte | Questões no banco |
|---|---|---|
| ENARE 2020/21, 2021/22, 2022/23, 2023/24 | gov.br/ebserh (Instituto AOCP), caderno tipo 1 + gabarito pós-recursos | 90 + 92 + 98 + 97 |
| ENARE 2024/25 | FGV Conhecimento, acesso direto tipo 1 + gabarito definitivo | 96 |
| ENAMED 2025 e 2026 | INEP (download.inep.gov.br), caderno 1 + gabarito definitivo | 87 + 90 |

- Não existe ENARE 2019: a primeira edição foi a 2020/21.
- Ficaram de fora as **30 anuladas** e **20 que dependem de imagem** (ECG, foto, gráfico).
- **Área**: nas provas do ENARE vem do bloco da prova (20 por área). No ENAMED foi inferida pelo texto.
  **Tema**: classificado por palavras-chave. Pode haver erros de classificação.
- As questões oficiais não têm comentário. Os comentários das plataformas comerciais não foram copiados.
- Para refazer: `scripts/enare/` (Python + pdfplumber). Todos recebem a pasta de trabalho como argumento. Ordem: `cols.py` → `gab.py` → `parse.py` → `classify.py` → `build.py`.

## Estrutura

```
src/
  types.ts            modelo de dados
  data/taxonomy.ts    áreas, temas e pesos (ENARE)
  data/exemplos.json  questões fictícias de exemplo
  lib/importer.ts     CSV/JSON → questões (validação, ids estáveis)
  lib/srs.ts          FSRS (ts-fsrs)
  lib/priority.ts     fórmula de prioridade por tema
  lib/today.ts        montagem da fila do dia
  db.ts               IndexedDB (Dexie), respostas, backup
  pages/              Hoje, Sessão, Questões, Desempenho, Importar, Ajustes
tests/                Vitest
```

## Próximas fases

2. Raio-X das bancas (incidência real a partir das provas importadas), simulados cronometrados, painel ampliado
3. Login e sincronização com a nuvem (Supabase)
4. Preceptor de IA com RAG sobre o seu material, flashcards automáticos dos erros
5. Simulador preditivo de nota e áudio/vídeo offline
