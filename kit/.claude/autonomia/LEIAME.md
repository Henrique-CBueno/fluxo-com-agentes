# Três níveis de autonomia

O kit começa no nível 1. Quem muda é você, no terminal, na raiz do repositório:

```bash
node .claude/autonomia/nivel.mjs      # mostra o nível atual
node .claude/autonomia/nivel.mjs 2    # muda, e vale para a próxima sessão
```

O comando troca só o bloco `permissions` de `.claude/settings.json` e mantém as regras que você criou. O arquivo vai para o git, então subir de nível aparece no diff e o time vê.

| Nível | O agente faz sem perguntar | Pergunta antes | Não faz |
|---|---|---|---|
| **1 Sugere** | lê o projeto e propõe um plano | escrever em `docs/`, no `GLOSSARY.md` e em `.specify/` (do Spec Kit); rodar comando que não seja de leitura | editar código, commit, push |
| **2 Escreve e pede autorização** | roda testes, lint, typecheck e evals | cada edição, commit, push, PR e qualquer outro comando | – |
| **3 Age sozinho** | edita, roda os scripts do fluxo, cria branch e faz commit | push, PR, instalar pacote e qualquer comando fora da lista | – |

Em todos: não lê `.env`, não edita os hooks nem as próprias permissões, não faz `push --force`, `reset --hard`, merge de PR nem `npm publish`.

## Quando subir

Suba por tipo de tarefa, não por empolgação. Os números são um ponto de partida para você ajustar, não uma medida comprovada.

**Do 1 para o 2**, quando:
- nos últimos 5 planos, você aprovou sem corrigir a ideia principal;
- `npm test`, lint e evals existem e rodam limpos na sua máquina;
- `node .claude/hooks/testar-hooks.mjs` passa.

**Do 2 para o 3**, quando:
- nas últimas 10 tarefas, você autorizou as edições sem pedir para refazer;
- os PRs dessas tarefas passaram nos portões da etapa 3 sem você consertar à mão;
- a `main` está protegida: nada entra sem PR e sem verificação verde;
- você consegue desfazer um deploy ruim.

**Desça um nível** quando um erro do agente chegar à produção, quando ele mexer em teste para passar ou quando a área for nova para ele. Pagamento, autenticação, dado pessoal e migração de banco podem ficar no 2 para sempre.

## Limites

- As regras de comando comparam texto. `git push` é barrado; o mesmo push escrito de outro jeito pode não ser. Quem segura de verdade é a proteção da `main` no GitHub.
- Quem roda teste roda código escrito pelo agente. Para limitar disco e rede, ligue também o [sandbox](https://code.claude.com/docs/en/sandboxing).
- Vale para o Claude Code no terminal. A extensão do VS Code não lê do projeto o modo inicial, e o Cursor tem as permissões dele.
- No nível 3 também dá para abrir com `claude --permission-mode auto`, em que um classificador decide no lugar das perguntas. Nos níveis 1 e 2 esse modo fica desligado.
