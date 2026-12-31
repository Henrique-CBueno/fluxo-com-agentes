---
paths:
  - "**/*.{test,spec}.{js,jsx,ts,tsx,mjs,cjs}"
  - "{test,tests,__tests__}/**/*"
---

# Testes

- O nome do teste cita o critério de aceite: `CA4: cupom vale até o instante anterior ao da expiração`.
- Veja o teste falhar pelo motivo certo antes de escrever o código que o faz passar.
- Teste o comportamento visível, com valores escritos à mão. Não repita no teste a conta que o código faz.
- Cubra os limites: zero, valor exato, um a mais, vazio, malformado.
- Relógio, sorteio e rede entram por parâmetro. Teste que passa só às vezes está quebrado.
- Mock só na fronteira do sistema (rede, relógio, serviço de fora).
