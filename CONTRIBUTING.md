# Como contribuir

Achou um erro, uma configuração que envelheceu ou um jeito melhor? Abra uma issue ou mande um pull request.

- **Bug:** diga o sistema, a versão da ferramenta, o que você rodou e o que apareceu. Tire chaves e dados privados antes de colar logs.
- **Mudança pequena:** mande o PR direto.
- **Mudança grande** (ferramenta nova, etapa diferente): abra uma issue antes, para a gente combinar.

No PR, conte o que você rodou para conferir. As pastas e as interfaces entre elas estão em [CONTRATO.md](CONTRATO.md).

Testes:

```bash
bash testes/instalar.test.sh
cd exemplo && npm ci && npm test
```

Ao contribuir, você concorda que a sua contribuição sai com a mesma [licença MIT](LICENSE).
