---
name: executar-tarefa
description: Executa uma tarefa de uma techspec no ciclo escreve, testa, corrige, até os critérios de aceite passarem. Use quando pedirem para fazer, implementar ou continuar uma tarefa de docs/specs/.
argument-hint: "[nome-da-spec] [número-da-tarefa]"
---

# Executar uma tarefa

Pedido: $ARGUMENTS

1. **Entenda.** Leia `prd.md`, `techspec.md` e `evals.md` em `docs/specs/<spec>/` e ache a tarefa. Sem número, pegue a primeira aberta com as dependências prontas. Se faltar dependência, ou se a spec se contradisser, pare e diga: não adivinhe regra de negócio.

2. **Veja o ponto de partida.** Rode `git status` e `npm test`. Já estava vermelho? Anote o que falhava, para não confundir com o que você quebrar.

3. **Repita, um critério de aceite por vez:**
   - escreva o teste e veja falhar pelo motivo certo;
   - escreva o mínimo de código que o faz passar;
   - rode o teste; falhou, leia o erro, ache a causa e corrija;
   - com tudo verde, limpe o que ficou ruim e rode de novo.

   Mexa só nos arquivos da tarefa. Precisa de outro? Pare e diga, porque ele pode ser de outro agente.

4. **Travou?** Se três correções seguidas não resolverem a mesma falha, pare de tentar variações. Relate o erro, o que tentou e a hipótese mais provável.

5. **Verifique o todo:** `npm test`, `npm run lint`, `npm run typecheck`, `npm run format:check` e, se a tarefa fecha CAs com eval, `npm run evals`. Leia o diff inteiro como se fosse de outra pessoa.

6. **Marque e relate.** Mude a tarefa para `feita` na techspec. No relatório: o que mudou, cada CA com o teste que o prova, o que rodou com o resultado, e o que não rodou com o motivo. Não faça push nem merge sem pedido.
