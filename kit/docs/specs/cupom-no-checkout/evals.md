# Evals: cupom no checkout

> **Exemplo do kit.** É a mesma feature do app em `exemplo/`, no repositório do fluxo. Apague quando não precisar mais.

Escritos antes do código. É por aqui que se sabe se acabou. Quem implementa não muda este arquivo para passar.

Acabou quando `npm test` e `npm run evals` saem com 0 e os itens manuais estão marcados.

## Automáticos

Os testes, em `test/`, cobrem do CA1 ao CA13 e levam o número no nome. Os evals, em `evals/cupom.json`, fazem o pedido por HTTP, do jeito que o cliente faria:

| Critério | Entrada | Esperado |
|---|---|---|
| CA2 | 3 camisetas, `BUENO10` | 200, total 16173 |
| CA3 | 1 adesivo, `MENOS50` | 200, total 0 |
| CA4 | 1 camiseta, `NATAL2025` | 422, `cupom_expirado` |
| CA5 | 1 caneca, cupom `' OR 1=1 --` | 422, `cupom_invalido` |
| CA7 | 1 caneca, `" bueno10 "` | 200, total 3591 |
| CA8 | 1 camiseta com `"precoCentavos": 1` | 200, total 5990 |
| CA9 | 1 camiseta e -1 caneca | 400, `pedido_invalido` |

## Manuais

- [ ] Ler as mensagens de recusa e confirmar com a loja que o motivo está claro.
