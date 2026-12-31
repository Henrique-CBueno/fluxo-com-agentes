# <nome do projeto>

<!-- Troque tudo entre < > e apague o que não usar. Só fica aqui o que o agente erraria
     sem ler. Comentários como este não vão para o contexto. -->

<O que o sistema faz e para quem, em uma ou duas frases.>

## Comandos

| Comando | Para quê |
|---|---|
| `<npm ci>` | instalar |
| `<npm start>` | subir local, em <http://localhost:3000> |
| `npm test` | testes |
| `npm run lint` / `npm run typecheck` | lint / tipos |
| `npm run evals` | casos de aceite da spec, de ponta a ponta |

## Fluxo

1. **Planejar.** Mudança de produto começa por uma spec em `docs/specs/<nome>/`: `prd.md` (o quê e por quê), `techspec.md` (como, e as tarefas) e `evals.md` (como saber que acabou). Use `/ideia-para-spec`. Bug pontual não precisa de spec: comece por um teste que reproduz o erro.
2. **Construir.** Uma tarefa da techspec por vez, com `/executar-tarefa <spec> <número>`.
3. **Garantir.** Terminar a tarefa não é merge. PR passa pelos portões e por revisão; reprovou, volta para a 2.
4. **Operar.** Erro em produção vira issue com stack e trace id.
5. **Retroalimentar.** Bug pontual volta para a 2; mudança de produto volta para a 1. Todo merge atualiza a documentação e este arquivo (`/retroalimentar`, se estiver instalada).

`docs/adr/` guarda decisões difíceis de desfazer. Leia as da área antes de mudar a arquitetura; para contrariar uma, proponha uma ADR nova.

## O que não dá para ver no código

- <regra de negócio que surpreende. Ex.: dinheiro é sempre inteiro, em centavos.>
- <armadilha conhecida. Ex.: a tabela `orders` é lida por outro sistema; não renomeie coluna.>
- <o que não pode mudar sem falar com alguém.>

## Combinados

- Pronto = critérios de aceite da tarefa com teste, e `npm test`, lint, typecheck e evals verdes. Não rodou alguma coisa? Diga qual e por quê.
- Não apague nem afrouxe teste, eval ou regra de lint para passar. Se o teste está errado, explique e pergunte.
- Mude só o que a tarefa pede. Problema fora dela vai para o relatório.
