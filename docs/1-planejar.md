# 1. Planejar

Antes de sair código, sai uma spec: o que muda, como, e como saber que acabou. A etapa termina quando você aprova três arquivos em `docs/specs/<nome>/`.

```text
ideia → contexto → perguntas (grill-with-docs) → PRD e techspec → testes e evals → você aprova
```

Bug pontual não passa por aqui. Vá direto para a [etapa 2](2-construir.md) com um teste que reproduz o erro.

## Hoje, em meia hora

Com o kit copiado para o seu repositório:

1. Preencha o `CLAUDE.md`: comandos, armadilhas e o que não se vê no código. Apague o resto.
2. Leia `.claude/rules/` e corte o que não vale para você. `seguranca.md` entra em toda sessão; `testes.md`, só quando o agente mexe em teste.
3. Abra o Claude Code **na raiz do repositório** e aceite a pergunta de confiança. Sem isso, as regras de `allow` do kit são ignoradas. Fora da raiz, os hooks não são encontrados.
4. Escolha uma mudança pequena e rode:

   ```text
   /ideia-para-spec cupom-no-checkout Quero aceitar cupom de desconto no checkout
   ```

O kit começa no nível 1: a sessão abre em modo de plano. Quando o agente mostrar o plano, aprove com a opção de revisar as edições à mão. A partir daí ele consegue gravar em `docs/` e no `GLOSSARY.md`, e continua sem poder editar código. Os níveis estão na [etapa 2](2-construir.md#quanto-soltar-o-agente).

Isso já funciona sem instalar mais nada. As três ferramentas abaixo são as do vídeo, e cada uma é opcional.

## As ferramentas do vídeo

### grill-with-docs: perguntas até o plano fechar

[mattpocock/skills](https://github.com/mattpocock/skills). No terminal:

```bash
claude plugin install mattpocock-skills@claude-plugins-official
```

Na sessão, antes da `/ideia-para-spec`:

```text
/mattpocock-skills:grill-with-docs Quero aceitar cupom de desconto no checkout
```

Só você consegue chamar essa skill; o agente não a aciona sozinho. Ela grava termos em `GLOSSARY.md` e decisões difíceis de desfazer em `docs/adr/`. O resto do que vocês combinarem fica só na conversa, então rode a `/ideia-para-spec` **na mesma sessão**.

### Spec Kit: PRD e techspec

[github/spec-kit](https://github.com/github/spec-kit). Precisa de Python 3.11+ e [uv](https://docs.astral.sh/uv/). Faça commit antes: o `--force` pode trocar arquivos dele que já existam.

```bash
uv tool install specify-cli
specify init --here --force --integration claude
```

Na sessão, diga a pasta para os arquivos caírem junto com os do kit:

```text
/speckit-specify Aceitar cupom de desconto no checkout. SPECIFY_FEATURE_DIRECTORY=docs/specs/cupom-no-checkout
/speckit-plan Usar o servidor HTTP que já existe
/ideia-para-spec cupom-no-checkout
```

Os dois primeiros geram `spec.md` e `plan.md`. A última organiza isso em `prd.md` e `techspec.md` e acrescenta `evals.md`. Dali em diante valem os três do kit; apague os outros para não ter duas versões da mesma spec.

### Graphify: o grafo do projeto

[Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify). Precisa de Python 3.11.5 a 3.14. O pacote oficial tem dois "y":

```bash
uv tool install graphifyy
graphify install --project
```

Para montar o grafo do código, sem gastar o plano, rode `graphify update .` no terminal. `/graphify .`, na sessão, inclui também os documentos e usa o modelo. A instalação acrescenta uma seção ao seu `CLAUDE.md` e hooks ao `.claude/settings.json`, sem apagar os do kit. Compensa em repositório grande; num pequeno, o agente lê os arquivos direto.

## O que cada arquivo responde

| Arquivo | Pergunta | Está bom quando |
|---|---|---|
| [`prd.md`](../kit/docs/specs/cupom-no-checkout/prd.md) | o que muda e por quê? | cada critério de aceite tem entrada e resultado concretos |
| [`techspec.md`](../kit/docs/specs/cupom-no-checkout/techspec.md) | como, e em que tarefas? | cada tarefa cabe em um PR e diz em que arquivos mexe |
| [`evals.md`](../kit/docs/specs/cupom-no-checkout/evals.md) | como sei que acabou? | todo critério tem uma verificação que alguém consegue rodar |
| [ADR](../kit/docs/adr/0001-desconto-calculado-no-servidor.md) | por que assim? | a decisão é difícil de desfazer, surpreende e tinha alternativa |

Os links mostram o exemplo do cupom preenchido. Os modelos em branco estão em `docs/specs/_modelo/` e `docs/adr/0000-modelo.md`. Os exemplos vão junto para o seu repositório: apague quando não precisar mais, para o agente não tratar como regra sua.

## Teste ou eval?

- **Teste** (`npm test`): confere uma parte do código, roda em segundos e a cada volta do agente.
- **Eval** (`npm run evals`): confere o resultado inteiro, do jeito que quem usa vê. Se a feature tem IA, é aqui que entram os casos com nota mínima.

Os dois nascem antes do código, na tarefa 1 da techspec, e falhando. Quem implementa não muda eval para passar.

## Antes de ir para a etapa 2

- [ ] Você leu o PRD e concorda com o que ficou **fora** do escopo.
- [ ] "Em aberto" está vazio.
- [ ] Todo critério de aceite aparece em um eval e em uma tarefa.
- [ ] Tarefas paralelas não dividem arquivo.
