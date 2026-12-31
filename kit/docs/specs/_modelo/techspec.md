# Techspec: <nome>

PRD: [prd.md](prd.md) · ADRs: <links ou "nenhuma">

## Como vai funcionar

<O caminho da requisição ou do dado, em poucas frases. Cite arquivos reais.>

## Contratos

<API, evento, tabela ou formato que outra parte do sistema usa. Com exemplo.>

## Riscos

| Risco | O que fazemos |
|---|---|
| <o que pode dar errado em produção> | <prevenção, ou como voltar atrás> |

## Tarefas

A 1 deixa testes e evals escritos e falhando. Tarefas que rodam ao mesmo tempo não dividem arquivo.

| # | Tarefa | Fecha | Arquivos | Depende de | Estado |
|---|---|---|---|---|---|
| 1 | <testes e evals> | – | `<test/…>` | – | aberta |
| 2 | <…> | CA1 | `<src/…>` | 1 | aberta |
