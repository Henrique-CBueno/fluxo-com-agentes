# Techspec: cupom no checkout

> **Exemplo do kit.** É a mesma feature do app em `exemplo/`, no repositório do fluxo. Apague quando não precisar mais.

PRD: [prd.md](prd.md) · ADRs: [0001](../../adr/0001-desconto-calculado-no-servidor.md)

## Como vai funcionar

`POST /checkout` valida o corpo, soma os preços do catálogo do servidor e, se veio cupom, calcula o desconto com uma função pura que recebe o cupom, o subtotal e o relógio. Todo valor é inteiro, em centavos.

## Contratos

```text
POST /checkout  {"itens": [{"sku": "camiseta", "quantidade": 3}], "cupom": "BUENO10"}
200             {"subtotalCentavos": 17970, "descontoCentavos": 1797, "totalCentavos": 16173}
422             {"erro": "cupom_expirado"}
```

Erros: 400 `pedido_invalido`; 413 `pedido_grande_demais`; 422 `cupom_invalido`, `cupom_expirado`, `pedido_abaixo_do_minimo` ou `produto_desconhecido`; 500 `erro_interno`, com o `trace_id`.

## Riscos

| Risco | O que fazemos |
|---|---|
| Cliente forja o preço ou o desconto | Os dois saem do servidor; o eval manda um preço falso |
| Centavo perdido em conta com decimal | Só inteiros, com arredondamento para baixo definido no CA2 |
| Fuso muda a hora em que o cupom vence | Expiração em UTC, relógio do servidor |

## Tarefas

| # | Tarefa | Fecha | Arquivos | Depende de | Estado |
|---|---|---|---|---|---|
| 1 | Testes e evals, falhando | – | `test/`, `evals/` | – | feita |
| 2 | Cálculo do desconto | CA2 a CA4, CA6 | `src/cupom.ts` | 1 | feita |
| 3 | Log em JSON | CA13 | `src/log.ts` | 1 | feita |
| 4 | Fechar o pedido: validação, preços e busca do cupom | CA1, CA5, CA7 a CA9 | `src/checkout.ts`, `src/catalogo.ts` | 2 | feita |
| 5 | Rota HTTP, erros e cabeçalhos | CA10 a CA12 | `src/servidor.ts`, `src/index.ts` | 3, 4 | feita |

A 2 e a 3 podem ir para agentes diferentes ao mesmo tempo.
