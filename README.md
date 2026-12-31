# Meu fluxo com agentes

O material do vídeo do **bueno_dev**: o fluxo que eu uso com agentes de IA, em 5 etapas, com o diagrama e os arquivos para você copiar para o seu repositório. É o que tem funcionado para mim; adapte ao seu projeto.

<picture>
  <source media="(max-width: 600px)" srcset="diagrama/fluxo-vertical.png">
  <img src="diagrama/fluxo.png" alt="Circuito de cinco etapas: 1 Planejar, 2 Construir, 3 Garantir, 4 Operar, 5 Retroalimentar. Se reprovar na 3, volta para a 2. Mudança de produto na 5 volta para a 1.">
</picture>

Diagrama: [vertical](diagrama/fluxo-vertical.png) · [SVG](diagrama/fluxo.svg) · [HTML](diagrama/fluxo.html)

## Primeiro passo

Baixe o material e veja o que seria copiado. O segundo comando não grava nada no seu repositório:

```bash
git clone https://github.com/Henrique-CBueno/fluxo-com-agentes.git && cd fluxo-com-agentes
./instalar.sh --simular --etapas 1,2 /caminho/do/seu/repositorio
```

O instalador nunca sobrescreve arquivo seu. Se já existir um `CLAUDE.md`, por exemplo, a versão do kit vai para `CLAUDE.md.do-fluxo` e você junta as duas. No Windows, rode pelo WSL.

## Caminho de 10 minutos: só planejar e construir

Precisa de Claude Code e Node 22.

1. Rode o `./instalar.sh` acima sem `--simular`.
2. Junte os arquivos `.do-fluxo`, se houver. Sem juntar o `.claude/settings.json`, os hooks não rodam.
3. Preencha o `CLAUDE.md` com o que é o projeto e os comandos dele.
4. Abra o Claude Code no repositório e siga [1. Planejar](docs/1-planejar.md) com uma tarefa pequena.

O agente começa no nível 1: só sugere e não edita código. Quando você confiar no resultado, suba o nível como explica [2. Construir](docs/2-construir.md).

## Caminho completo

Rode `./instalar.sh /caminho/do/seu/repositorio`, sem `--etapas`, e ligue uma etapa por vez:

| Etapa | O que entra no seu repositório | Guia |
|---|---|---|
| 1 Planejar | contexto, regras, skills, modelos de PRD, techspec, ADR e evals | [docs/1-planejar.md](docs/1-planejar.md) |
| 2 Construir | hooks de lint, format e teste; três níveis de autonomia | [docs/2-construir.md](docs/2-construir.md) |
| 3 Garantir | portões de qualidade e segurança, revisão do PR por IA, changelog | [docs/3-garantir.md](docs/3-garantir.md) |
| 4 Operar | coleta de logs e agente que lê os erros e abre issue | [docs/4-operar.md](docs/4-operar.md) |
| 5 Retroalimentar | skill que transforma a issue em correção ou em spec nova | [docs/5-retroalimentar.md](docs/5-retroalimentar.md) |

Quer ver funcionando antes de mexer no seu projeto? A pasta [`exemplo/`](exemplo/) tem um checkout com cupom, o caso do vídeo.

## O que é obrigatório e o que custa

Preços conferidos em 30/12/2026, em dólar e sem impostos.

| Ferramenta | Etapa | Precisa? | Custo e conta |
|---|---|---|---|
| [Claude Code](https://code.claude.com/docs/en/overview) | todas | **sim** | conta paga na Anthropic; o plano Pro custa [US$ 20/mês](https://claude.com/pricing), e o gratuito não inclui |
| Node 22, git e bash | todas | **sim** | grátis, sem conta |
| [grill-with-docs](https://github.com/mattpocock/skills) | 1 | opcional | grátis (MIT); usa o seu plano do Claude |
| [Spec Kit](https://github.com/github/spec-kit) | 1 | opcional | grátis (MIT); precisa de Python 3.11+ e uv |
| [Graphify](https://github.com/Graphify-Labs/graphify) | 1 | opcional | grátis (Apache 2.0) na sua máquina; precisa de Python |
| [Orca](https://github.com/stablyai/orca) | 2 | opcional | grátis (MIT); os agentes que você abre nele têm custo próprio |
| [Cursor](https://cursor.com/help/account-and-billing/pricing) | 2 | opcional | conta própria; hoje é vendido como Grok Build, com plano gratuito limitado e pagos a partir de US$ 8/mês |
| [GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | 3 | para os portões no PR | conta no GitHub; grátis em repositório público, com cota mensal no privado |
| [Revisão do PR por IA](https://code.claude.com/docs/en/github-actions) | 3 | opcional | chave da API, paga por uso, ou token do seu plano do Claude |
| Docker e [Elastic](https://www.elastic.co/subscriptions) | 4 | só na etapa 4 | licença Basic grátis, rodando na sua máquina; reserve uns 4 GB de memória |

Fora do kit: pentest feito por gente, deploy (você preenche o seu) e coleta de traces e métricas. O Beats leva só os logs.

## O que é meu e o que é de terceiros

- **Meu (bueno_dev):** a ordem das etapas, os níveis de autonomia, o agente de logs, os textos, os modelos, os scripts e o diagrama.
- **De terceiros:** as ferramentas da tabela. Nenhuma vem copiada aqui; você instala da origem, e vale a licença de cada uma. A exceção é a fonte Barlow do diagrama, incluída sob a [licença OFL](diagrama/fontes/OFL.txt).

Os arquivos foram montados para este material, com ajuda de agentes de IA, a partir do fluxo que eu conto no vídeo. Não são cópia de um projeto meu.

As afirmações do vídeo sobre cada ferramenta estão em [docs/fontes-do-video.md](docs/fontes-do-video.md).

Mexeu no material? `bash testes/instalar.test.sh` testa o instalador (arquivo novo em `kit/` precisa entrar em `kit.lista.txt`), e `node diagrama/gerar.mjs` refaz o diagrama.

## Licença e contribuição

[MIT](LICENSE): pode usar, mudar e distribuir, inclusive em projeto comercial, mantendo o aviso de licença. Para sugerir melhoria, veja [CONTRIBUTING.md](CONTRIBUTING.md).
