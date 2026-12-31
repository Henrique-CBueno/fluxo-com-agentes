# Exemplo: cupom no checkout

O app do vídeo, no menor tamanho em que o fluxo inteiro ainda faz sentido. Node 22.18 ou mais novo, TypeScript sem compilação e nenhuma dependência em produção.

```sh
npm ci
npm start
curl -X POST localhost:3000/checkout \
  -d '{"itens":[{"sku":"camiseta","quantidade":2}],"cupom":"BUENO10"}'
# {"subtotalCentavos":11980,"descontoCentavos":1198,"totalCentavos":10782}
```

Os critérios de aceite, CA1 a CA13, estão no [PRD](../kit/docs/specs/cupom-no-checkout/prd.md), e o nome de cada teste diz qual ele cobre. Preços e cupons ficam em `src/catalogo.ts`.

| Comando                                                    | O que faz                                                   |
| ---------------------------------------------------------- | ----------------------------------------------------------- |
| `npm run lint`, `format:check`, `typecheck`                | ESLint, Prettier e TypeScript                               |
| `npm test`                                                 | testes dos critérios de aceite                              |
| `npm run evals`                                            | os casos de `evals/cupom.json` contra o servidor de verdade |
| `npm run complexidade`, `mutacao`, `carga`, `dependencias` | portões da [etapa 3](../docs/3-garantir.md)                 |
| `npm run seguranca`                                        | Semgrep, gitleaks e ZAP; precisa de Docker                  |

`qualidade/` é cópia de [`kit/qualidade/`](../kit/qualidade/), como fica no seu repositório depois de instalar.

## Provocar um erro para a etapa 4

```sh
ERRO_DE_PROPOSITO=1 npm start
curl localhost:3000/erro-de-proposito
tail -n 1 logs/app.log
```

Sem a variável, a rota não existe. O cliente recebe só o `trace_id`; a stack fica no log, uma linha JSON por evento.

| Variável            | Padrão         |
| ------------------- | -------------- |
| `PORT`              | `3000`         |
| `HOST`              | `127.0.0.1`    |
| `LOG_ARQUIVO`       | `logs/app.log` |
| `ERRO_DE_PROPOSITO` | desligada      |
