# 5. Retroalimentar

A issue chegou. Ou ela é um bug pontual, e o próprio agente corrige, ou mexe no produto, e volta para o começo. E todo merge atualiza a documentação e o contexto, senão o próximo agente começa com informação velha.

```
issue ─┬─ bug-pontual ────────→ teste que reproduz → correção → etapa 3
       └─ mudanca-de-produto ─→ spec nova, na etapa 1
```

Tudo isso está na skill `/retroalimentar`. Ela precisa do [`gh`](https://cli.github.com/) com login feito e das labels criadas na [etapa 4](4-operar.md).

## Triagem

No Claude Code, na raiz do repositório:

```
/retroalimentar 42
```

O agente lê a issue, vai ao código e propõe uma das duas labels, com o motivo. **Você confirma.** Já existe uma label? Ele a respeita.

| Label | Quando | Exemplo |
|---|---|---|
| `bug-pontual` | o código não faz o que já foi combinado, e a correção é local | cupom inexistente derruba o checkout em vez de dar "cupom inválido" |
| `mudanca-de-produto` | falta decidir uma regra, ou a correção muda o combinado, uma API ou dado gravado | cliente quer usar dois cupons no mesmo pedido, e ninguém definiu se pode |

Na dúvida, é mudança de produto. Uma spec curta custa menos que uma regra inventada pelo agente.

A label é humana de propósito: a issue nasce de um log, e log é texto que qualquer usuário do seu app pode influenciar. Sem alguém no meio, esse texto escolheria o que o agente vai programar.

## Bug pontual

O agente escreve primeiro um teste que falha pelo mesmo motivo da issue. Só depois corrige. Se não conseguir reproduzir, ele para e diz, em vez de chutar. O PR passa pela [etapa 3](3-garantir.md) como qualquer outro.

A skill não aumenta a autonomia do agente. No nível 1 ele só sugere a correção; para editar, suba o nível como explica [2. Construir](2-construir.md).

## Mudança de produto

O agente não escreve código. Ele leva o problema para uma spec nova em `docs/specs/`, com a skill `/ideia-para-spec`, e o ciclo recomeça em [1. Planejar](1-planejar.md).

## A cada merge

Antes do merge, na branch do PR:

```
/retroalimentar merge
```

Ele lê o diff e procura o que ficou falso no `CLAUDE.md`, nas rules, no README, nas specs e no glossário. Decisão de arquitetura que mudou ganha uma ADR nova; a antiga fica, como histórico. Se nada ficou velho, ele não edita nada.

Rodar antes é melhor que depois: a documentação entra no mesmo PR e passa pela mesma revisão. Já fez o merge? `/retroalimentar merge <PR ou commit>` faz o mesmo em uma branch nova.

Esqueceu? Com o secret do Claude configurado, o workflow `contexto-no-merge.yml` lê cada merge e comenta no PR o que ficou velho (veja a [etapa 3](3-garantir.md)). Ele só avisa: quem corrige é a skill.
