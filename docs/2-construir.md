# 2. Construir

Entra uma spec aprovada, sai código com os critérios de aceite provados. Cada agente pega uma tarefa e repete: escreve, roda o teste, quebra, arruma, roda de novo.

## Uma tarefa, um agente

No Claude Code, na raiz do repositório:

```text
/executar-tarefa cupom-no-checkout 2
```

No nível 1 ele só propõe. Para escrever código, suba para o 2, que pede autorização a cada edição:

```bash
node .claude/autonomia/nivel.mjs 2
```

## Os hooks

Rodam mesmo se o agente esquecer. Precisam só de Node e dos scripts do seu `package.json`.

| Quando | O que roda | Se falhar | Se o script não existir |
|---|---|---|---|
| depois de cada edição | `format` e `lint` | o agente recebe o erro na hora | avisa você e o agente |
| antes de o agente encerrar | `test` | o agente volta a trabalhar, até 3 vezes seguidas; depois encerra e avisa você que está vermelho | avisa você |

Confira na sua máquina, sem gastar nada do plano:

```bash
node .claude/hooks/testar-hooks.mjs
```

O que convém saber:

- Se o seu script termina em `.` (`prettier --write .`, `eslint .`), o hook troca o ponto pelo arquivo editado. Se não, roda o script inteiro, e um `format` do projeto todo pode mexer em arquivo que não é da tarefa.
- Arquivo alterado por comando de terminal, e não pela ferramenta de edição, não passa pelo hook de lint. A etapa 3 pega.
- Se nada mudou desde a última vez verde, os testes não rodam de novo.
- Suíte com mais de 9 minutos: aponte o hook para um script mais rápido, em `.claude/hooks/antes-de-terminar.mjs`, e deixe a completa para a etapa 3.
- Já tinha um `.claude/settings.json`? Copie o bloco `hooks` do kit para o seu e depois rode o `nivel.mjs`.

## Quanto soltar o agente

| Nível | Na prática |
|---|---|
| 1 Sugere | propõe; só escreve em `docs/` e no `GLOSSARY.md`, com o seu ok |
| 2 Escreve e pede autorização | roda os testes sozinho; cada edição passa por você |
| 3 Age sozinho | edita, testa e faz commit; push, PR e pacote novo ainda passam por você |

Critério para subir, para descer e limites: [`.claude/autonomia/LEIAME.md`](../kit/.claude/autonomia/LEIAME.md).

## Várias tarefas ao mesmo tempo

Só compensa quando a techspec tem tarefas independentes. No exemplo do cupom, a 2 (`src/cupom.ts`) e a 3 (`src/log.ts`) podem andar juntas; a 4 espera a 2. Três regras valem com qualquer ferramenta:

1. Um dono por arquivo. Se duas tarefas mexem no mesmo, vão em sequência.
2. A tarefa 1 (testes e evals) entra na branch base antes de dividir.
3. Junte uma por vez e rode `npm test` e `npm run evals` depois de cada junção.

### Com o Orca

O [Orca](https://github.com/stablyai/orca) abre vários agentes, cada um no seu worktree, e um coordenador recebe os relatórios. Baixe em [orca.dev/download](https://orca.dev/download). Para o seu agente aprender a coordenar:

```bash
orca skills install --skill orchestration
```

Em algumas instalações de Linux o comando se chama `orca-ide`. O jeito simples é pedir ao agente aberto no Orca:

```text
/orchestration Leia docs/specs/cupom-no-checkout/techspec.md e distribua as tarefas abertas.
Respeite a coluna "Depende de". Cada tarefa em um worktree novo, a partir da minha branch.
Mande a 2 para o Claude Code e a 3 para o Cursor. Não faça merge: me traga os relatórios.
```

Por baixo, ele roda algo como:

```bash
orca orchestration worker-start --agent claude --worktree new-child --name cupom-desconto \
  --base-branch cupom-no-checkout --spec '/executar-tarefa cupom-no-checkout 2'

orca orchestration worker-start --agent cursor --worktree new-child --name cupom-log \
  --base-branch cupom-no-checkout --spec-file tarefa-3.md
```

O `--base-branch` importa: sem ele, o worktree sai da branch padrão do repositório, sem a sua spec.

### O que escrever para um agente que não é o Claude Code

Skills, rules, permissões e hooks do kit são do Claude Code. O Cursor lê [`AGENTS.md`](https://cursor.com/docs/rules) e tem permissões próprias. A documentação dele diz que [importa hooks do Claude](https://cursor.com/docs/reference/third-party-hooks), mas não testamos com os deste kit. Então ponha tudo na tarefa:

```markdown
Leia CLAUDE.md, .claude/rules/ e docs/specs/cupom-no-checkout/.
Siga .claude/skills/executar-tarefa/SKILL.md para a tarefa 3.
Mexa só em src/log.ts e no teste dele.
Antes de terminar, rode: npm run format, npm run lint, npm run typecheck e npm test.
No relatório: o que mudou, o que rodou com o resultado, o que não rodou e por quê.
```

### Sem o Orca

**Tarefas em sequência.** O caminho mais simples: `/executar-tarefa`, revise, commit, `/clear`, próxima.

**Dois terminais, dois worktrees.** Cada agente na sua pasta e na sua branch:

```bash
git worktree add ../loja-tarefa-2 -b cupom-tarefa-2
cd ../loja-tarefa-2 && npm ci && claude
```

**Subagentes na mesma sessão.** Bom para pesquisar ou revisar sem encher a conversa. Para escrever código em paralelo, peça um worktree para cada um:

```text
Use um subagente por tarefa, em worktrees separados, para as tarefas 2 e 3 de
docs/specs/cupom-no-checkout. Cada um segue a skill executar-tarefa.
```

O kit não traz subagentes prontos: os que já vêm no Claude Code dão conta disso.

## MCP: ferramentas de fora

O kit traz `.mcp.exemplo.json`, com o servidor do GitHub em modo só leitura. Ele não faz nada até você renomear:

```bash
mv .mcp.exemplo.json .mcp.json      # se já tem um .mcp.json, copie só o servidor
export GITHUB_MCP_PAT=...           # token fine-grained, só leitura, só deste repositório
claude
```

O token fica na variável de ambiente, nunca no arquivo. Confira a conexão com `/mcp`. Ligue só o servidor que a tarefa usa, e lembre que texto de issue ou de página pode trazer instrução maliciosa: comece sempre por leitura.

## Antes de ir para a etapa 3

- [ ] Cada critério de aceite da tarefa tem um teste com o número dele.
- [ ] `npm test`, lint, typecheck e evals passaram, e você viu a saída, não só o relato.
- [ ] O diff só tem o que a tarefa pedia, e nenhum teste foi afrouxado.

"Terminei" dito pelo agente não é merge. Agora ele passa pelos portões da [etapa 3](3-garantir.md). Reprovou, volta para cá.
