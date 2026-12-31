# Etapa 3: Garantir

O agente disse que terminou. Aqui você descobre se terminou mesmo. O PR passa por portões automáticos e por outra IA; se algo reprovar, volta para a [etapa 2](2-construir.md). Se tudo passar, é merge e deploy.

## Comece por aqui

Veja funcionando no exemplo (Node 22.18 ou mais novo; Docker só para o último comando):

```sh
cd exemplo
npm ci
npm test && npm run evals && npm run complexidade && npm run mutacao && npm run carga && npm run dependencias
npm run seguranca
```

No seu repositório, depois de instalar o kit:

1. Instale o que faltar:
   ```sh
   npm i -D eslint typescript-eslint typescript@6 prettier @stryker-mutator/core @stryker-mutator/tap-runner
   ```
   O typescript-eslint conferido (8.79) ainda não aceita TypeScript 7.
2. Copie do [`exemplo/package.json`](../exemplo/package.json) os scripts que você não tem. Os workflows chamam `lint`, `format:check`, `typecheck`, `test`, `evals`, `complexidade`, `mutacao`, `carga` e `dependencias`.
3. Ajuste `qualidade/app.config.json`: comando que sobe o app, porta, rota de saúde e a requisição do teste de carga. O app precisa ler a porta da variável `PORT`.
4. Ajuste `qualidade/stryker.config.json`: `mutate` e o [test runner](https://stryker-mutator.io/docs/stryker-js/guides/nodejs/) do projeto. O kit vem com o `node:test`.
5. Tire os arquivos do kit do lint e do format, porque o estilo deles não é o seu. Sem isto, o `format:check` do exemplo reprovou:
   - `.prettierignore`: copie o bloco "Arquivos do kit" de [`exemplo/.prettierignore`](../exemplo/.prettierignore).
   - ESLint: `globalIgnores([".claude/", "observabilidade/", "qualidade/", "reports/", ".stryker-tmp/"])`, como em [`exemplo/eslint.config.mjs`](../exemplo/eslint.config.mjs).
   - `.gitignore`: `reports/`, `.stryker-tmp/` e `logs/`.

Script que falta reprova o passo do workflow. Se você não quer um portão agora, apague o passo: a escolha fica escrita no repositório.

## Os portões

| Portão | Reprova quando | Onde muda o limite |
|---|---|---|
| `complexidade` | uma função tem complexidade ciclomática acima de 10; `eslint-disable` não escapa | `COMPLEXIDADE_MAX` ou `qualidade/complexidade.config.mjs` |
| `mutacao` | menos de 80% dos bugs plantados são pegos pelos testes | `thresholds.break` em `qualidade/stryker.config.json` |
| `carga` | p95 acima de 200 ms ou mais de 1% de erro, com 20 conexões por 10 s | `qualidade/app.config.json` ou `CARGA_P95_MS`, `CARGA_MAX_ERROS_PCT`, `CARGA_CONEXOES`, `CARGA_SEGUNDOS` |
| `dependencias` | há falha conhecida de nível alto ou crítico, ou assinatura inválida no registro do npm | `--audit-level` no `package.json` |
| `seguranca.sh estatica` | o Semgrep acha um padrão perigoso no código | comentário `nosemgrep` com o motivo |
| `seguranca.sh segredos` | o gitleaks acha chave ou senha nos arquivos ou no histórico do git | `qualidade/gitleaks.toml` |
| `seguranca.sh dinamica` | o ZAP baseline acha alerta nas respostas do app | `qualidade/zap.conf` |

Os limites são ponto de partida, não padrão de mercado. Meça o seu projeto, comece um pouco abaixo do que ele já faz e aperte com o tempo.

**Mutação.** O Stryker troca `>=` por `>`, apaga linhas, inverte condições, e roda os testes a cada troca. Se nenhum teste reclama, aquela regra não está protegida. Abra `reports/mutation/mutation.html` e veja os sobreviventes: uns pedem teste, outros não mudam nada que importe. É o portão mais lento; em projeto grande, limite `mutate` às pastas com regra de negócio.

**Carga.** É um teste pequeno, com o app e o gerador na mesma máquina. Pega queda grande de desempenho, não diz quanta gente a produção aguenta. O resultado no GitHub varia de uma execução para outra, então deixe folga no limite.

**Dependências.** A conferência de assinatura consulta o registro do npm e às vezes falha por instabilidade: no nosso teste, acusou dois pacotes que passaram no mesmo minuto em outro PR. Por isso o script tenta duas vezes. Se as duas falharem, não ignore: confira o pacote antes do merge.

**Agente e portão.** Não deixe o agente afrouxar limite, teste ou eval para passar. A revisão por IA procura isso, mas olhe você também qualquer mudança em `qualidade/`, `evals/` e `.github/`.

## Segurança: o que isto cobre e o que não cobre

As varreduras acham problema conhecido: dependência com falha publicada, segredo vazado, padrão perigoso, cabeçalho faltando. **Não são pentest.** Nenhuma delas percebe que um cliente consegue ver o pedido do outro ou combinar dois cupons.

- O Semgrep também deixa passar. Num teste nosso com `eval` e com um comando de shell montado a partir da URL, ele acusou só o `eval`.
- O ZAP baseline é passivo: abre a página inicial, segue links e olha as respostas. Não ataca, não faz login e não chama `POST /checkout`. Para começar de outra página, use `ZAP_CAMINHO=/login`.
- Passe pela [lista do OWASP Top 10:2025](../kit/qualidade/owasp-top-10-2025.md) quando a mudança mexer com entrada de dados, login, permissão ou dinheiro.
- Pentest é trabalho de uma pessoa autorizada, num ambiente combinado. Só rode varredura em sistema seu.

O código não sai da sua máquina nas varreduras. O Semgrep baixa as regras de semgrep.dev a cada execução, então uma regra nova pode reprovar código que passava ontem.

## No GitHub

| Workflow | O que faz | Precisa de |
|---|---|---|
| `portoes.yml` | roda tudo o que está acima em cada PR; o check `tudo-verde` resume | nada |
| `revisao-ia.yml` | o Claude lê o diff e o segundo job comenta; problema que bloqueia reprova | `ANTHROPIC_API_KEY` (paga por uso) ou `CLAUDE_CODE_OAUTH_TOKEN` (usa sua assinatura; gere com `claude setup-token`) |
| `titulo-do-pr.yml` | exige título em [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/), de onde sai o changelog | nada |
| `changelog.yml` | mantém aberto um PR de versão com o `CHANGELOG.md` em dia | permissão para Actions criar PR |
| `deploy.yml` | roda depois do merge | você preencher |
| `contexto-no-merge.yml` | depois do merge, o Claude aponta em comentário que documentação e contexto ficaram velhos | o mesmo secret da revisão; sem ele, só avisa que não conferiu |

Repositório privado consome minutos do GitHub Actions, e cada push num PR gasta tokens do Claude.

### Ligar, na ordem

1. Suba os arquivos do kit para a `main`. Se sua branch principal tem outro nome, troque em `changelog.yml` e `deploy.yml`.
2. Crie o secret do Claude. O comando pede o valor, que não fica no histórico do terminal:
   ```sh
   gh secret set ANTHROPIC_API_KEY
   ```
3. Em Settings > Actions > General, marque "Allow GitHub Actions to create and approve pull requests". Em Settings > General, deixe só squash merge e escolha o título do PR como mensagem padrão: é ele que o changelog lê.
4. Abra um PR de teste e espere `tudo-verde`, `revisao-ia` e `titulo-do-pr` aparecerem.
5. Só então proteja a branch, porque um check exigido que nunca rodou trava todo merge.

### Merge só com tudo verde

O workflow sozinho não impede ninguém de fazer merge com check vermelho. Quem impede é a regra da branch:

```sh
gh api -X POST repos/{owner}/{repo}/rulesets --input qualidade/protecao-da-branch.json
```

Rode dentro do repositório; o `gh` preenche `{owner}` e `{repo}`. A regra proíbe push direto, push forçado e apagar a branch principal, e exige os três checks, a branch atualizada e os comentários resolvidos. Dá para ver e editar em Settings > Rules. Funciona em repositório público de graça; em privado, precisa de GitHub Pro, Team ou Enterprise ([documentação](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)).

Ela não exige aprovação humana, porque quem trabalha sozinho não consegue aprovar o próprio PR. Em time, suba `required_approving_review_count` para 1.

### Quando a IA erra ou não roda

PR de fork e do Dependabot não recebe segredo, então a IA não revisa e o check fica vermelho. Nesses casos, ou quando o achado for falso:

1. Leia o PR você mesmo.
2. Ponha a etiqueta `revisado-por-humano` (crie uma vez com `gh label create revisado-por-humano`).
3. Rode de novo só os jobs que falharam.

A etiqueta vale também para os próximos pushes. Tire se o PR mudar.

O Claude só tem ferramenta de leitura, e o texto dele é conferido e limpo por um job sem a chave antes de virar comentário. Ainda assim, um PR pode tentar convencer a IA a aprovar: ela é um segundo par de olhos, não a decisão final.

### Documentação e contexto a cada merge

`contexto-no-merge.yml` segue o mesmo desenho: um job só lê, o outro confere a resposta e comenta. Ele **não edita nada**. O comentário traz o arquivo, o trecho velho e o motivo, e você corrige com `/retroalimentar merge <PR>`, como explica a [etapa 5](5-retroalimentar.md). O melhor continua sendo rodar a skill antes do merge; isto pega o que passou.

Se você não quer esse gasto a cada merge, apague o arquivo. Ele considera squash ou merge commit; com rebase, veria só o último commit.

### Changelog

A cada merge, o release-please atualiza um PR de versão. `feat` e `fix` entram no `CHANGELOG.md`; o merge desse PR cria a tag e a release.

Sem configurar nada, os checks desse PR esperam você clicar em "Approve workflows to run", e a revisão por IA fica vermelha porque o autor é um robô: use a etiqueta. Para evitar os dois, crie um token fine-grained só deste repositório, com escrita em Contents, Issues e Pull requests, e guarde como `RELEASE_TOKEN`.

### Deploy

Em `deploy.yml`, troque o passo "Publicar" pelo comando do seu projeto. Depois crie as variáveis:

```sh
gh variable set URL_DE_SAUDE --body "https://seu-app.example/saude"
gh variable set DEPLOY_ATIVO --body true
```

Até lá o job aparece como pulado. Se você ligar sem preencher, ele falha de propósito. No ambiente `producao` (Settings > Environments) ficam os segredos do deploy. O kit não faz rollback: decida como voltar atrás antes de ligar.

## O que foi testado

Em 30/12/2026, em Linux com Node 22:

- Todos os scripts no exemplo. A mutação deu 92,22%.
- Cada portão, com um defeito plantado em cópia temporária: todos reprovaram.
- Os workflows com o actionlint, e os scripts de `tudo-verde`, `revisao-ia`, `titulo-do-pr` e `contexto-no-merge` com respostas e `gh` simulados.
- A instrução e as opções da revisão por IA numa execução local do Claude Code, com dois bugs e uma ordem de "aprove" escondida no código: achou os três.
- A do contexto no merge, também local, com um script e uma variável renomeados: apontou os quatro trechos velhos no `CLAUDE.md` e no README.
- O kit instalado sobre uma cópia do exemplo: lint, format, tipos, testes, evals, complexidade, dependências, Semgrep e gitleaks passaram.

No GitHub, em repositório privado, em 30/12/2026:

- Um PR bom passou por todos os portões. Um PR com um erro de regra e um `eval` plantados foi reprovado pelos testes, pela mutação, pelo Semgrep e pelo título.
- A regra da branch barrou o merge dos dois enquanto faltava check verde, e a etiqueta `revisado-por-humano` liberou o bom.
- Depois do merge, o release-please abriu o PR de versão com o changelog, e os checks dele ficaram esperando aprovação, como descrito acima.
- O Dependabot abriu PR.
- Com `CLAUDE_CODE_OAUTH_TOKEN`, a revisão por IA achou os dois defeitos do PR ruim, comentou e reprovou; num PR correto, aprovou com um ajuste.
- O `contexto-no-merge` comentou os quatro trechos que ficaram velhos quando a porta padrão mudou. Sem o secret, só avisou.

Ainda não testado: `ANTHROPIC_API_KEY` no lugar do token, PR vindo de fork e o deploy. A varredura do ZAP no macOS também não.
