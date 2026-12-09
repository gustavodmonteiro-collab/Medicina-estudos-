# Rumo ao 800

App de estudo para o ENEM (questões oficiais 2018–2026, nota TRI, jogos, apostas 2026, fórmulas, Anki, caderno de erros).

## Vínculo com o artefato

| Campo | Valor |
|---|---|
| Artefato | **Rumo ao 800** |
| Link | https://claude.ai/artifact/9vrfyikmUkQeWLGH4cqXQ4 |
| Slug | `484e23fc-448a-473e-beee-3e03cda84381` |
| Versão sincronizada | `1796775972-5e73` |
| Visibilidade | pública |

Esta pasta espelha os arquivos do artefato (mesmos caminhos servidos). Os arquivos foram conferidos por SHA-256 com a versão acima.

## Arquivos

- `index.html`: o app inteiro (HTML, CSS e JS).
- `data/questoes.json`, `data/busca.json`, `data/explicacoes.json`, `data/formulas.json`, `data/apostas.json`, `data/arquivos.json`: dados.
- `data/img-apostas-CN-fig.json`, `data/img-apostas-CH-fig.json`: figuras das apostas.

### Não incluídos aqui

Os pacotes de imagens das provas (`data/img-20XX-d1.json`, `data/img-20XX-d2.json`, `data/img-apostas-CN.json`, `data/img-apostas-CH.json`, cerca de 180 MB no total, 5–16 MB cada) continuam só no artefato. Sem eles, rodando localmente, a imagem da questão não carrega. Tudo o mais funciona.

## Rodar localmente

```bash
cd rumo-ao-800
python3 -m http.server 8000
# abra http://localhost:8000
```

## Publicar alterações de volta no artefato

Edite os arquivos aqui e peça ao Claude para republicar a pasta `rumo-ao-800/` no artefato de slug `484e23fc-448a-473e-beee-3e03cda84381` (modo patch, para manter os pacotes de imagens que não estão no repositório).
