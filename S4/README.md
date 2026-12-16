# Plataforma S4 · Medicina UFC Sobral

Site de estudo do 4º semestre:
- aulas de M1, M2 e DP4, com resumo e questões;
- revisão espaçada (1 → 3 → 7 dias);
- simulados com cronômetro e nota;
- "Meus erros";
- calendário de provas;
- simulador de sons da semiologia (percussão, coração, pulmão, comparação A × B, quiz).

Funciona offline depois da primeira visita e pode ser instalado no celular.

## Publicar no GitHub Pages (grátis)

1. Junte este branch ao `main` (ou use o próprio branch no passo 2).
2. No GitHub, abra **Settings → Pages**:
   - em **Source**, escolha **Deploy from a branch**;
   - selecione `main` e a pasta `/ (root)`;
   - clique em **Save**.
3. Espere 1–2 minutos e abra `https://gustavodmonteiro-collab.github.io/Medicina-estudos-/S4/`.
   - No celular, use **Adicionar à Tela de Início** (iPhone) ou **Instalar app** (Android).

## Rodar no computador

```bash
cd S4 && python3 -m http.server 8000
# abra http://localhost:8000
```

## Estrutura

| Arquivo | O que tem |
|---|---|
| `index.html` | Casca da página: cabeçalho, menu e busca |
| `css/app.css` | Visual (tema escuro neon) |
| `js/data.js` | Módulos, aulas, professores e links do Notion. **Ids estáveis**: não renumere, o progresso salvo usa eles |
| `js/app.js` | Rotas (`#/m1/aula/09`, `#/sons/coracao`…), progresso, revisão, simulado, calendário, busca e backup |
| `sons.js` | Simulador de sons (Web Audio, sintetizado no navegador) |
| `js/deco.js` | Cérebros decorativos aleatórios |
| `conteudo/aulas.json` | Resumos e questões por aula (chave = id da aula) |
| `conteudo/treinos.json` | Slide Tests (Prof. Geison) |
| `sw.js`, `manifest.webmanifest`, `icons/` | App instalável e offline. Ao mudar arquivos, aumente a versão `V` no `sw.js` |

### Adicionar uma aula nova

1. Ponha a aula em `js/data.js`, no módulo certo.
2. Ponha o conteúdo em `conteudo/aulas.json`, com o mesmo id:
   ```json
   "m1-17": {"fonte":"…","secoes":[{"h":"Título","itens":["…"]}],"questoes":[{"q":"…","r":"…"}]}
   ```

## Onde ficam os dados

- O progresso fica no **navegador do aparelho** (localStorage).
- Para trocar de aparelho, use **Mais → Baixar backup** e depois **Importar**.
- Dentro do claude.ai, o progresso também sincroniza pela sua conta.

## Créditos

- Organizado por matéria (Farmacoclínica, AFP, Semiologia, Psicopatologia, ABS4). Base: material da veterana Eduarda (pastas do Google Drive "S4", 2021, e "S4 - Drive Gisele", 2025), mais o Notion público do S4 e o material do Prof. Geison. Os arquivos originais não estão no repositório; só resumos próprios com a fonte citada. Confira sempre com a aula.
- Fontes Inter e Kalam (SIL Open Font License).
