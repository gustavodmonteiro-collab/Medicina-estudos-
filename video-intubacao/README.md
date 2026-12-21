# Vídeo explicativo narrado: Intubação Orotraqueal em 1 minuto

Vídeo educacional (pt-BR, 1920×1080, 30 fps, **60 s**) **com animações e narração**, para médicos e
estudantes da área da saúde. Resume a sequência rápida de intubação, da pré-oxigenação ao plano para falha.

- `intubacao-narrado-1min.mp4`: vídeo final, com narração e legendas sincronizadas.
- `intubacao-narrado-1min.srt`: legendas com tempos.
- `narracao.wav`: trilha de narração isolada.
- `build_narrado.py`: roteiro da narração; gera a voz, ajusta os tempos e escreve `index.html` e `narracao.wav`.
- `index.html`: código-fonte do vídeo narrado (gerado por `build_narrado.py`).
- `versao-completa.html`: versão estendida, com cerca de 13 min e 20 capítulos (anatomia, LEMON,
  SOAP-ME, Cormack-Lehane, videolaringoscopia, pós-intubação, complicações e referências), sem narração.
  O vídeo dela não foi renderizado.
- `render.js`: renderiza quadro a quadro (Playwright + ffmpeg).

A narração é sintética: voz `pf_dora` do modelo aberto Kokoro, rodando localmente, a 1,12× da velocidade normal.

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

## Narração com voz própria

O roteiro para gravar está em [`roteiro-narracao.md`](roteiro-narracao.md): 29 falas em 7 cenas,
gravadas em um arquivo por cena (`cena1` … `cena7`), com 2 s de pausa entre as falas.
Com os arquivos em `gravacao/`:

```bash
GRAVACAO_DIR=gravacao python build_narrado.py      # separa as falas e ajusta os tempos
AUDIO=narracao.wav node render.js video intubacao-narrado-1min.mp4 30 4
node render.js info                                # atualiza o .srt
```

O script confere se cada cena tem o número certo de falas e diz qual regravar se não tiver.
Se a leitura passar de 1 minuto, acelera até 10% sem mudar o tom (`MAX_TEMPO` muda o limite).
`python build_narrado.py --roteiro` regenera o roteiro a partir das falas definidas no script.

## Como gerar novamente

Requisitos: Node.js, Playwright com Chromium, ffmpeg e Python com `kokoro-onnx` e `soundfile`.
Os modelos (`kokoro-v1.0.onnx` e `voices-v1.0.bin`) estão em
github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0.

```bash
KOKORO_DIR=/caminho/dos/modelos python build_narrado.py     # voz + tempos + index.html
AUDIO=narracao.wav node render.js video intubacao-narrado-1min.mp4 30 4
node render.js info                                         # regenera o .srt
node render.js preview ./frames 10 35                       # quadros PNG nos segundos indicados
```

Para mudar uma fala, edite `SCRIPT` em `build_narrado.py`: cada passo tem a legenda e o texto falado.
O script ajusta a velocidade até 1,15× para caber em 60 s e para com erro se o roteiro ficar longo demais.
Para outra voz, use `VOICE=pm_alex` (masculina).

> Conteúdo educacional. Doses e condutas devem seguir os protocolos institucionais e o julgamento clínico.
> Fonte: Inter (SIL Open Font License, ver `fonts/LICENSE-Inter.txt`).
