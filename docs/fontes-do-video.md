# Fontes — 74 O fluxo que eu uso com agentes de IA

Conferidas em 30/12/2026.

O fluxo de 5 etapas é o relato do autor do canal. As fontes abaixo confirmam o que cada ferramenta faz; não provam que o fluxo dá resultado, e a fala só diz "o que tem funcionado pra mim".

| # | Afirmação no roteiro | Fonte | Trecho |
|---|---|---|---|
| P1 | CLAUDE.md dá contexto ao agente | [Claude Code, memória](https://code.claude.com/docs/en/memory) | "CLAUDE.md files are markdown files that give Claude persistent instructions for a project" |
| P2 | Rules dão contexto | [Cursor, Rules](https://cursor.com/docs/context/rules) | "Rules provide persistent, reusable context at the prompt level." |
| P3 | Skills | [Claude Code, skills](https://code.claude.com/docs/en/skills) | "Skills extend what Claude can do. Create a `SKILL.md` file with instructions" |
| P4 | Graphify monta um grafo que o agente consulta em vez de usar grep | [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | "Turn your codebase into a queryable knowledge graph. […] give your coding agent reusable context across sessions." / "you can query instead of grepping through files" |
| P5 | A ideia vira spec com o Spec Kit | [github/spec-kit](https://github.com/github/spec-kit) | "A specification carried through planning, implementation, and convergence" |
| P6 | Uma verificação define quando está pronto | [Claude Code, boas práticas](https://code.claude.com/docs/en/best-practices) | "A check that has to pass before anything counts as done" |
| P7 | A grill-with-docs enche de pergunta até o plano ficar claro | [mattpocock/skills](https://github.com/mattpocock/skills/blob/main/skills/engineering/grill-with-docs/SKILL.md) | "A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go." |
| P8 | Decisão difícil de voltar atrás vira ADR, com o porquê | [guia da grill-with-docs](https://github.com/mattpocock/skills/blob/main/docs/engineering/grill-with-docs.md) | "writes the vocabulary and the hard decisions into your repo" / "When a decision passes three gates, the skill writes it as an ADR." O primeiro critério do [formato](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/ADR-FORMAT.md) é "Hard to reverse". |
| P9 | ADR registra a escolha e o porquê | [adr.github.io](https://adr.github.io/) | "captures a single AD and its rationale" |
| C1 | Orca orquestra agentes | [stablyai/orca](https://github.com/stablyai/orca) | "Orchestrate Agents" / "create worktrees, start workers" |
| C3 | Subagentes recebem tarefas | [Claude Code, subagentes](https://code.claude.com/docs/en/sub-agents) | "specialized AI assistants that handle specific types of tasks" |
| C4 | Hooks rodam lint e format mesmo se o agente esquecer | [Claude Code, hooks](https://code.claude.com/docs/en/hooks-guide) | "certain actions always happen rather than relying on the LLM to choose to run them" |
| C5 | MCP servers ligam o agente às ferramentas | [Claude Code, MCP](https://code.claude.com/docs/en/mcp) | "MCP servers give Claude Code access to your tools, databases, and APIs." |
| C6 | Dá para graduar a autonomia | [Claude Code, modos de permissão](https://code.claude.com/docs/en/permission-modes) | "A permission mode sets which actions Claude can take in a session without asking you first." |
| G1 | Teste de mutação planta bug para ver se os testes pegam | [Stryker](https://stryker-mutator.io/docs/) | "Bugs, or mutants, are automatically inserted into your production code. Your tests are run for each mutant." |
| G2 | OWASP Top 10 | [OWASP Top 10:2025](https://owasp.org/Top10/2025/) | "a broad consensus about the most critical security risks to web applications" |
| G3 | GitHub Actions testa o pull request e faz deploy | [GitHub Docs](https://docs.github.com/en/actions/get-started/understand-github-actions) | "build and test every pull request to your repository, or deploy merged pull requests to production" |
| G4 | IA revisa o pull request | [Claude Code, GitHub Actions](https://code.claude.com/docs/en/github-actions) | "automatic review on every pull request" |
| O1 | Logs, traces e métricas | [OpenTelemetry, sinais](https://opentelemetry.io/docs/concepts/signals/) | A página lista os três como sinais |
| O2 | Beats e Logstash levam os logs ao Elasticsearch; Kibana mostra | [Elastic, Beats](https://www.elastic.co/docs/reference/beats) | "Beats can send data directly to Elasticsearch or through Logstash, […] before visualizing it in Kibana." |

## Opinião e desenho do autor

- "IA sem fluxo vira bagunça" e "o que tem funcionado pra mim" são opinião e experiência do autor, não dado.
- A ordem das etapas, a escada `sugere → pede aprovação → age sozinho`, o agente de logs, a issue automática e a atualização a cada merge são desenho do fluxo, não recurso pronto das ferramentas citadas.

## Não confirmado ou fora do roteiro

- **Traces por Beats:** a [página do Beats](https://www.elastic.co/beats) fala em "logs and metrics". Na Elastic, traces ficam na [área de APM](https://www.elastic.co/docs/solutions/observability/apm). O briefing não diz como eles são coletados, então a tela não liga traces ao Beats.
- **Origem de "vibe coding":** a busca atribui o termo a um post de Andrej Karpathy de 02/02/2025, mas o post original não abriu. Ficou fora da fala.
- **Graphify:** há mais de um projeto com esse nome. Assumimos o da Graphify-Labs, feito para agentes de código.
- **grill-with-docs:** o autor falou "grill-me-docs". Não achamos skill com esse nome exato; a que faz perguntas e grava ADRs é a `grill-with-docs`. Falta o autor confirmar.
- **Orca:** também há homônimos. Assumimos o da stablyai.
