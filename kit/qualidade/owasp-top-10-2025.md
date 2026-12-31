# OWASP Top 10:2025: lista de verificação

Copie para o PR quando a mudança mexer em entrada de dados, login, permissão, pagamento ou infraestrutura. Marque só o que você conferiu e diga onde; escreva "não se aplica" com o motivo.

A coluna "o kit pega" é o que as varreduras alcançam. O resto depende de teste escrito por você e de gente olhando. Fonte: [OWASP Top 10:2025](https://owasp.org/Top10/2025/).

| Risco | Confira | O kit pega |
|---|---|---|
| **A01** Broken Access Control | [ ] Usuário A recebe 403 ou 404 ao pedir o recurso do usuário B, com teste. [ ] Rota nova nasce fechada. [ ] URL vinda do usuário não faz o servidor chamar a rede interna (SSRF). | Quase nada. Escreva o teste. |
| **A02** Security Misconfiguration | [ ] Sem senha padrão, modo debug ou rota de teste em produção. [ ] CORS só para as origens necessárias. [ ] Cabeçalhos de segurança presentes. | ZAP: cabeçalhos das páginas visitadas |
| **A03** Software Supply Chain Failures | [ ] Dependência nova é mesmo necessária, mantida e com o nome certo. [ ] Lockfile no commit e `npm ci` no CI. [ ] Actions presas por SHA. | `dependencias`: falha conhecida e assinatura do registro |
| **A04** Cryptographic Failures | [ ] HTTPS em tudo. [ ] Senha com argon2, scrypt ou bcrypt. [ ] Nenhuma criptografia caseira. [ ] Dado sensível não aparece em log nem em URL. | gitleaks: segredo no código e no histórico; Semgrep: parte dos algoritmos fracos |
| **A05** Injection | [ ] SQL com parâmetro, nunca concatenado. [ ] Entrada não chega a shell, `eval` ou HTML sem tratamento. [ ] Texto de fora que vai para uma IA é dado, não instrução. | Semgrep: os padrões que ele conhece |
| **A06** Insecure Design | [ ] Preço, desconto e permissão são decididos no servidor. [ ] Há limite de tentativas e de uso. [ ] A spec diz o que acontece quando alguém abusa. | Nada. É a etapa 1. |
| **A07** Authentication Failures | [ ] Login com limite de tentativas. [ ] Sessão expira e é trocada no login. [ ] Cookie `HttpOnly`, `Secure` e `SameSite`. | ZAP: atributos dos cookies que ele viu |
| **A08** Software or Data Integrity Failures | [ ] Webhook com assinatura verificada. [ ] Nada de desserializar objeto vindo de fora. [ ] Deploy só sai da branch protegida. | Semgrep: parte |
| **A09** Security Logging and Alerting Failures | [ ] Login recusado e acesso negado ficam no log, com trace id. [ ] Log sem senha, token ou dado pessoal. [ ] Alguém é avisado. | Nada. É a etapa 4. |
| **A10** Mishandling of Exceptional Conditions | [ ] Erro não mostra stack ao cliente. [ ] Se a checagem de permissão ou o pagamento falhar, a operação é negada. [ ] Tempo limite e corpo grande têm resposta definida e testada. | ZAP: mensagem de erro exposta nas páginas visitadas |

Isto não é pentest. Pentest é uma pessoa autorizada tentando invadir o seu sistema, juntando falhas pequenas e abusando da regra de negócio. Contrate ou faça um antes de lidar com dinheiro ou dado pessoal, e quando a arquitetura mudar.
