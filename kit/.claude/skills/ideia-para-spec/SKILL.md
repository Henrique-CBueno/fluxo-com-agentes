---
name: ideia-para-spec
description: Transforma uma ideia ou um plano já discutido em spec (PRD, techspec com tarefas e evals) em docs/specs/. Use quando pedirem uma spec, um PRD ou uma techspec, ou quando uma mudança de produto precisar de plano antes do código.
argument-hint: "[nome-da-spec] [a ideia, em uma frase]"
---

# Da ideia à spec

Pedido: $ARGUMENTS

Entrega: `prd.md`, `techspec.md` e `evals.md` em `docs/specs/<nome>/`, nome em kebab-case. Nada de código nesta skill.

1. **Leia o que já existe.** `CLAUDE.md`, `GLOSSARY.md` se houver, ADRs da área, specs vizinhas e o código que a mudança toca. Se houver grafo do Graphify em `graphify-out/`, consulte com `graphify query "<pergunta>"` antes de abrir arquivo por arquivo. Se a pasta da spec tiver `spec.md` ou `plan.md` do Spec Kit, eles são a fonte: reorganize, não invente por cima.

2. **Feche as dúvidas.** Liste o que falta decidir e que mudaria o que será construído. Muita coisa em aberto e a conversa ainda não passou por uma entrevista? Pare e sugira que a pessoa rode a `grill-with-docs` (só ela pode chamar). Poucas dúvidas: pergunte de uma vez, cada uma com a sua recomendação. O que dá para descobrir no código, descubra.

3. **Escreva o PRD** a partir de `docs/specs/_modelo/prd.md`. Cada critério de aceite tem número (`CA1`), entrada concreta e resultado observável. "Funciona bem" não é critério.

4. **Escreva os evals** a partir de `docs/specs/_modelo/evals.md`, antes da techspec: todo CA tem pelo menos uma verificação, e quem lê sabe qual comando rodar.

5. **Escreva a techspec** a partir de `docs/specs/_modelo/techspec.md`. A primeira tarefa deixa os testes e os evals escritos e falhando. Cada tarefa cabe em um PR pequeno e diz os CAs que fecha, os arquivos que pode mexer e de quais tarefas depende. Duas tarefas paralelas não dividem arquivo.

6. **ADR só quando precisa:** difícil de desfazer, surpreendente para quem chegar depois e com alternativa real. Os três ao mesmo tempo. Modelo em `docs/adr/0000-modelo.md`, próximo número livre.

7. **Confira e entregue.** Todo CA aparece em um eval e em uma tarefa. Não sobrou `< >` do modelo. Resuma em até dez linhas o que foi decidido, o que ficou de fora e o que ainda depende da pessoa, e peça a aprovação dela. Sem aprovação, a construção não começa.
