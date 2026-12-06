# Arena AIS-4 (APM-2)

Página publicada: https://claude.ai/artifact/T6y1sC1bdgWRp4iHtuchu8

- `d0_head.js` a `d9_tail.js`: dados das 5 salas (questões, ligações, caça à palavra, V ou F, sequências e resumos).
- `d8_apost.js`: aba Apostila (gerada por `xml2html.py` a partir do Claude Doc da apostila).
- `build.py`: gera `index.html` a partir do modelo da Arena M3 (`.paginas/arena/tpl.html`, na branch da M3) e dos dados.
- Uso: `python3 build.py <caminho>/tpl.html` → `out/index.html`.

Fonte do conteúdo: apostila de revisão AIS-4 · APM-2. A sala "Sem slide" usa literatura clássica.
