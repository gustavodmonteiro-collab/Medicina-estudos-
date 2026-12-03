# Rumo ao 800: banco de questões do ENEM

App de questões para o celular, feito para quem trabalha e quer fazer muitas questões em blocos curtos.

- **2.757 questões oficiais** do ENEM 2009–2023 (gabarito oficial INEP), cada uma com ano, número no caderno, área e matéria.
- **Treino** (corrige na hora) e **Simulado** (cronômetro, cartão-resposta, correção no final).
- Riscar alternativas, favoritar, **caderno de erros** (a questão sai quando você acerta de novo).
- Meta diária, sequência de dias, desempenho por área, matéria e ano. Prioridade de estudo pelas matérias com menor acerto.
- O progresso fica salvo no aparelho. Há backup por código (copiar e colar) para trocar de aparelho.

## Código de cada questão

`ENEM2019-M136` = prova de 2019, Matemática, questão 136. Línguas estrangeiras ganham sufixo: `ENEM2019-L001-ING`.
No JSON (`data/questoes.json`): `id, y (ano), n (número), a (área L/H/N/M), s (matéria), lg (idioma), c (texto-base), i (comando), o (alternativas), r (índice da correta)`.

A matéria é classificada automaticamente por palavras-chave (`scripts/build_data.py`). Pode ser refinada manualmente depois.

## Como gerar e rodar

```bash
git clone --depth 1 https://github.com/yunger7/enem-api.git /tmp/enem-api
python3 scripts/build_data.py /tmp/enem-api/public data/questoes.json
python3 scripts/pack_images.py /tmp/enem-api/public data/questoes.json data   # imagens em WebP, por ano
python3 scripts/build_site.py                                                # gera app.html
python3 -m http.server 8000   # abrir http://localhost:8000/app.html
```

Fonte das questões: provas e gabaritos do ENEM (INEP), compilados pelo projeto [enem-api](https://github.com/yunger7/enem-api) (GPL-2.0).
