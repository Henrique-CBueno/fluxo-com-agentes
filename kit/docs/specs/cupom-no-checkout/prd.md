# PRD: cupom no checkout

> **Exemplo do kit.** É a mesma feature do app em `exemplo/`, no repositório do fluxo. Apague quando não precisar mais.

Status: aprovado (exemplo)

## Problema

A loja quer fazer promoção e hoje só consegue mudando o preço do produto, o que vale para todo mundo e não acaba sozinho. É a dor relatada pela loja; não medimos quanto se perde.

## O que muda para a pessoa usuária

No checkout, dá para mandar um código de cupom. Se ele vale, a resposta mostra subtotal, desconto e total. Se não vale, o pedido não fecha e a resposta diz o motivo.

## Critérios de aceite

Preços de exemplo: camiseta R$ 59,90, caneca R$ 39,90, adesivo R$ 3,33.

- **CA1.** Sem cupom, o total é a soma dos itens: 2 camisetas e 1 caneca dão R$ 159,70.
- **CA2.** Cupom percentual arredonda o desconto para baixo, em centavos: 10% de R$ 3,33 é R$ 0,33.
- **CA3.** Cupom fixo não deixa o total negativo: R$ 50 de desconto em uma caneca dá total zero, sem crédito.
- **CA4.** O cupom vale até o instante anterior ao da expiração. No instante exato, já é recusado como expirado.
- **CA5.** Cupom que não existe é recusado como inválido, e um código vazio também.
- **CA6.** Cupom com pedido mínimo vale a partir do valor exato do mínimo. Abaixo disso, é recusado com esse motivo.
- **CA7.** Maiúsculas e espaços em volta do código não importam.
- **CA8.** Preço mandado pelo cliente é ignorado.
- **CA9.** Produto desconhecido e pedido malformado são recusados.
- **CA10.** A API responde 200 no sucesso, 400 no pedido malformado, 413 no pedido grande demais e 422 na regra de negócio recusada.
- **CA11.** Erro inesperado vira 500 sem detalhe interno para o cliente; a stack vai para o log.
- **CA12.** Toda resposta leva cabeçalhos de segurança e um trace id.
- **CA13.** O log tem uma linha JSON por requisição, no formato combinado.

## Fora do escopo

- Mais de um cupom por pedido.
- Limite de usos por pessoa ou por cupom.
- Tela para criar cupom: nesta versão a lista é fixa.

## Em aberto

Nada.
