# O desconto é calculado só no servidor, em centavos inteiros

> **Exemplo do kit.** Não é uma decisão do seu projeto. Apague antes de escrever a sua primeira ADR.

O checkout recebe apenas produto, quantidade e código do cupom; preço e desconto saem do servidor, porque um valor calculado no cliente pode ser forjado. Todo valor é inteiro, em centavos, porque decimal de ponto flutuante perde centavo na soma. É difícil de voltar atrás: o contrato da API e os pedidos gravados passam a depender disso.

## Alternativas

- **O cliente calcula e o servidor confere.** A regra ficaria escrita em dois lugares, que uma hora divergem.
- **Decimal com duas casas.** Exigiria uma biblioteca e uma regra de arredondamento em cada conta.

## Consequências

- Para mostrar o total antes de fechar, a tela precisa consultar o servidor.
- Quem integra converte reais para centavos.
