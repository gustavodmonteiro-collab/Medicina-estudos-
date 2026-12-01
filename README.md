# Medicina-estudos-

Repositório dedicado ao meu curso de medicina, com o completo de materiais de apoio.

Este repositório também é um **cofre do Obsidian**: a pasta inteira abre como cofre. Comece pela nota **Início**.

## Estrutura

| Pasta | Para quê |
|---|---|
| `Ciclo básico/` | Uma pasta por matéria (hoje: Parasitologia e Microbiologia), com uma nota por tema |
| `Ciclo clínico/` | Especialidades, quando chegar a hora |
| `Apresentações clínicas/` | Sintoma ou síndrome → diferenciais, sinais de alarme e primeira conduta |
| `Checklist/` | Lista de temas de cada matéria para marcar o que já estudou |
| `Erros/` | Caderno de erros: uma nota por questão errada |
| `Aulas/` | Anotações do dia a dia de aula |
| `Modelos/` | Modelos de nota (aula, erro, apresentação clínica, aula do dia) |
| `Anexos/` | Imagens e PDFs colados nas notas |

Cada nota de tema tem as propriedades `ciclo`, `materia`, `prioridade`, `status`, `revisar` e `referencia`, e as seções Reconhecer, Confirmar, Conduta, Rastrear e prevenir, Armadilhas, Base e Cartões.

## Como abrir no Obsidian

### No iPad (plugin Obsidian Git)
1. Instale o **Obsidian** pela App Store e crie um cofre vazio chamado `Medicina` (pode ser no iPad, fora do iCloud).
2. No GitHub, crie um token: *Settings → Developer settings → Personal access tokens → Fine-grained tokens*, com acesso só a este repositório e permissão **Contents: Read and write**. Copie o token.
3. No Obsidian: *Configurações → Plugins da comunidade → Ativar → Procurar* → instale e ative **Git** (de Vinzent).
4. Nas configurações do plugin Git, em *Authentication*, preencha seu usuário do GitHub e cole o token.
5. Abra a paleta de comandos (deslize para baixo na nota) e rode **Git: Clone an existing remote repo**. Cole o endereço `https://github.com/gustavodmonteiro-collab/Medicina-estudos-.git` e escolha clonar na raiz do cofre (`/`).
6. Quando ele perguntar o branch, use o branch onde está o cofre (veja abaixo). Se perguntar se deve clonar também a pasta `.obsidian`, responda que sim. Feche e reabra o Obsidian.
7. Daqui em diante: **Git: Pull** para baixar o que o Claude criou e **Git: Commit-and-sync** para enviar o que você escreveu.

### No computador
1. Instale o Obsidian (obsidian.md) e o **GitHub Desktop**.
2. No GitHub Desktop: *File → Clone repository* → escolha este repositório e troque para o branch do cofre.
3. No Obsidian: *Abrir pasta como cofre* → escolha a pasta clonada.

> Enquanto o cofre estiver no branch `claude/happy-bell-w1t22p`, clone esse branch. Depois de juntar ao `main`, use o `main`.
