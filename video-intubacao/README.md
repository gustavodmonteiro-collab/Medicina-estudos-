# Vídeo explicativo: Intubação Orotraqueal em 1 minuto

Vídeo educacional (pt-BR, 1920×1080, 30 fps, **60 s**) para médicos e estudantes da área da saúde.
Resume a sequência rápida de intubação, da pré-oxigenação ao plano para falha.

- `intubacao-1min.mp4`: vídeo final, com legendas na própria imagem e sem narração.
- `intubacao-1min.srt`: as mesmas legendas, com tempos, para tradução ou narração.
- `index.html`: código-fonte do vídeo de 1 minuto.
- `versao-completa.html`: versão estendida, com cerca de 13 min e 20 capítulos (anatomia, LEMON,
  SOAP-ME, Cormack-Lehane, videolaringoscopia, pós-intubação, complicações e referências).
  O vídeo dela não foi renderizado; gere-o com o comando abaixo, se quiser.
- `render.js`: renderiza quadro a quadro (Playwright + ffmpeg).

## Roteiro (60 s)

| Tempo | Cena |
|---|---|
| 0–5 s | Abertura |
| 5–13 s | Sequência rápida: os 7 Ps na linha do tempo |
| 13–22 s | Pré-oxigenação: curvas de dessaturação e oxigenação apneica |
| 22–31 s | Fármacos: etomidato, cetamina, propofol, succinilcolina, rocurônio |
| 31–43 s | Laringoscopia direta animada: lâmina, tração, epiglote, tubo, cuff |
| 43–51 s | Confirmação por capnografia (traqueal × esofágico) |
| 51–60 s | Plano para falha A-B-C-D (DAS 2015) |

## Como gerar novamente

Requisitos: Node.js, Playwright com Chromium e ffmpeg.

```bash
node render.js info                          # duração + gera o .srt
node render.js preview ./frames 120 445      # quadros PNG nos segundos indicados
node render.js video intubacao-1min.mp4 30 4        # 30 fps, 4 processos
SRC=versao-completa.html node render.js video versao-completa.mp4   # versão longa
```

Para mudar um texto, edite a lista `<ol class="caps">` da cena em `index.html`.
O tempo de cada legenda vem do atributo `data-dur`; sem ele, é calculado pelo número de caracteres.

> Conteúdo educacional. Doses e condutas devem seguir os protocolos institucionais e o julgamento clínico.
> Fonte: Inter (SIL Open Font License, ver `fonts/LICENSE-Inter.txt`).
