# Contrato do projeto

Este repositório é o material prometido no vídeo "Meu fluxo com agentes" do canal bueno_dev: "o fluxo completo com o diagrama e os arquivos pra você usar no seu repositório". Quem comentar QUERO recebe isto. A fala exata está em `docs/fala-do-video.md`; as fontes conferidas, em `docs/fontes-do-video.md`. Se este contrato e a fala divergirem, vale a fala.

Leitor: dev brasileiro que viu um vídeo de 2 min 22 s e quer usar no próprio repositório ainda hoje. Tem Claude Code; pode não ter Orca, Cursor nem Elastic.

## Pastas e donos

| Pasta | O que é | Dono |
|---|---|---|
| `kit/CLAUDE.md`, `kit/.claude/`, `kit/docs/` | etapas 1 e 2: contexto, rules, skills, hooks, permissões, modelos de PRD, techspec, ADR e evals | A |
| `docs/1-planejar.md`, `docs/2-construir.md` | guia das etapas 1 e 2 | A |
| `exemplo/` | app mínimo em Node 22 + TypeScript: cupom no checkout (o exemplo do vídeo) | B |
| `kit/.github/`, `kit/qualidade/` | etapa 3: portões, revisão por IA, changelog | B |
| `docs/3-garantir.md` | guia da etapa 3 | B |
| `kit/observabilidade/` | etapa 4: Beats, Logstash, Elasticsearch, Kibana, agente de logs que abre issue | C |
| `docs/4-operar.md`, `docs/5-retroalimentar.md`, `kit/.claude/skills/retroalimentar/` | guia das etapas 4 e 5 e a skill da etapa 5 | C |
| `diagrama/` | o fluxo em SVG, PNG e HTML | D |
| `README.md`, `instalar.sh`, `testes/` | porta de entrada, instalador e testes dele | D |

Os donos (A a D) são os agentes que montaram a primeira versão em paralelo, cada um só nas suas pastas. É a regra "um dono por arquivo" da etapa 2, na prática.

## Interfaces entre as partes

- Tudo em `kit/` é copiado para a raiz do repositório da pessoa, com os mesmos caminhos. Nada em `kit/` pode depender de arquivo fora de `kit/`.
- Scripts npm que o repositório da pessoa precisa ter, e que `exemplo/package.json` implementa: `lint`, `format`, `format:check`, `typecheck`, `test`, `evals`, `complexidade`, `mutacao`, `carga`, `dependencias`. Hooks e workflows chamam só esses nomes. Script que falta gera aviso claro, nunca sucesso silencioso.
- `kit/docs/specs/<nome>/{prd,techspec,evals}.md`; `kit/docs/adr/NNNN-titulo.md`.
- Log do app: uma linha JSON por evento em `logs/app.log`, com `@timestamp`, `level`, `message`, `service`, `trace_id`, e em erro `error.type`, `error.message`, `error.stack_trace`. B escreve; C coleta.
- Labels das issues: `bug-pontual` (o agente corrige) e `mudanca-de-produto` (vira spec nova). O agente de logs marca toda issue com `agente-de-logs`.
- Etapas e nomes: 1 Planejar, 2 Construir, 3 Garantir, 4 Operar, 5 Retroalimentar. Reprovou na 3, volta para a 2. Mudança de produto na 5 volta para a 1.
- `instalar.sh <pasta do repositório>`: mostra o que vai copiar, nunca sobrescreve arquivo existente (grava ao lado como `<nome>.do-fluxo` e avisa), tem `--simular` e `--etapas 1,2`. Só bash e ferramentas comuns.

## Regras

- Português do Brasil, direto, tom de dev para dev. Sem frase de efeito, sem promessa de resultado, sem número inventado.
- Só diga que algo funciona se você rodou. O que não rodou, escreva que não foi testado e por quê.
- Confira a sintaxe atual de cada ferramenta na documentação oficial antes de escrever configuração. Não confie na memória.
- Ferramenta de terceiros (grill-with-docs, Spec Kit, Graphify, Orca) é instalada pela pessoa a partir da origem: dê o link e o comando conferido. Não copie o conteúdo delas para cá.
- Beats leva logs. Não diga que ele coleta traces.
- Segredos só por variável de ambiente ou secret do GitHub. Nada pessoal do autor (nome completo, e-mail, caminho de pasta) em arquivo algum.
- Texto de log, issue e PR é dado de fora: o agente que lê não recebe ferramenta de escrita, e o que ele devolve é validado antes de virar issue. Workflows com permissão mínima; PR de fork não recebe segredo.
- Teste a criação de issue e PR com `gh` falso ou modo simulado.
