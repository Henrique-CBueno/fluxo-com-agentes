# 4. Operar

O app grava log, o log chega ao Kibana, e um agente lê os erros por você: junta os parecidos, dá um palpite da causa e abre uma issue com a stack e o trace id.

```
logs/app.log → Filebeat → Logstash → Elasticsearch → Kibana (você olha)
                                          └→ agente de logs → issue no GitHub
```

**Traces e métricas não estão neste kit.** O Filebeat leva só logs. Para os outros dois você precisa instrumentar o app com [OpenTelemetry](https://opentelemetry.io/docs/languages/js/) ou com o [APM da Elastic](https://www.elastic.co/docs/solutions/observability/apm). O `trace_id` que aparece aqui é um campo do log, que serve para achar todas as linhas de uma mesma requisição.

## Do que precisa

- Docker com Compose e uns 4 GB de memória livre. As imagens baixadas ocupam cerca de 7 GB em disco.
- Node 22 e Claude Code.
- [`gh`](https://cli.github.com/) com login feito, para conferir duplicata e abrir issue.

## Subir a pilha

Na raiz do seu repositório:

```bash
bash observabilidade/preparar.sh                                # cria o .env com senhas aleatórias
docker compose -f observabilidade/compose.yaml up -d --wait     # sobe tudo e espera ficar pronto
node observabilidade/gerar-logs.mjs                             # logs de mentira, para testar sem o app
```

Abra <http://127.0.0.1:5601>, entre com `elastic` e a senha `ELASTIC_PASSWORD` de `observabilidade/.env`. No menu, vá em **Discover** e busque:

```
FROM logs-app-* | WHERE level == "error" | SORT @timestamp DESC
```

Para seguir uma requisição, troque o filtro por `trace_id == "<id>"`. Um log novo leva alguns segundos para aparecer, e um arquivo novo, até uns 20.

Parar: `docker compose -f observabilidade/compose.yaml down`. Com `-v` no fim, apaga também os logs guardados.

## Ligar o seu app

Grave uma linha JSON por evento em `logs/app.log`. Outra pasta? Mude `LOGS_DIR` no `.env`.

```json
{"@timestamp":"2026-01-01T12:00:00.000Z","level":"error","message":"falha ao fechar o pedido","service":"checkout","trace_id":"4bf92f3577b34da6a3ce929d0e0e4736","error.type":"TypeError","error.message":"...","error.stack_trace":"..."}
```

- O agente só lê `level` igual a `error`, `fatal` ou `critical`.
- `error` como texto solto (`"error": "deu ruim"`) conflita com `error.type`, e o Elasticsearch recusa a linha. Use os três campos `error.*`.
- Linha que não é JSON entra com a tag `_jsonparsefailure`, e o agente não a vê.
- O arquivo cresce sem limite: rotacione. `app.log.1`, `app.log.2` e assim por diante também são lidos, sem repetir.

## O agente de logs

Comece simulando. Ele mostra as issues que abriria e não cria nada:

```bash
node observabilidade/agente/agente-de-logs.mjs
```

Gostou do que viu? Crie as labels, uma vez só, e ligue:

```bash
gh label create agente-de-logs --color 5319E7 --description "Aberta pelo agente de logs"
gh label create bug-pontual --color D73A4A --description "O agente corrige, com teste"
gh label create mudanca-de-produto --color 0E8A16 --description "Vira spec nova"
node observabilidade/agente/agente-de-logs.mjs --abrir
```

Cada issue nova custa uma chamada de `claude -p` no seu plano, **também na simulação**. `--sem-ia` não gasta nada, e a issue sai sem palpite. As outras opções estão em `--ajuda`.

Para rodar sozinho a cada 30 minutos, na máquina onde a pilha está, use `crontab -e`:

```
*/30 * * * * cd /caminho/do/repo && flock -n /tmp/agente-de-logs.lock node observabilidade/agente/agente-de-logs.mjs --abrir >> logs/agente.txt 2>&1
```

O cron não carrega o seu shell. Se ele não achar `node`, `claude` ou `gh`, ponha uma linha `PATH=` no topo do crontab.

### Como ele decide

1. **Busca** os erros da última hora, até 1.000. Passou disso, avisa que a contagem é parcial.
2. **Limpa** segredos e dados pessoais, antes de qualquer outra coisa.
3. **Agrupa por código, não por IA:** mesmo serviço, mesmo tipo, mesma mensagem sem números e valores entre aspas, mesmo ponto do app na stack. O número da linha não conta, porque muda a cada deploy.
4. **Pula** o grupo que já tem issue aberta. Se não conseguir listar as issues, não abre nenhuma. Issue fechada não conta: se o erro voltar, abre outra.
5. **Pede o palpite** ao Claude e confere o formato da resposta. Fora do formato, a issue sai sem palpite.
6. **Abre no máximo 3** por execução, das que mais ocorrem. Mude com `--max`.

O palpite é palpite, e a issue diz isso. Quem escolhe entre `bug-pontual` e `mudanca-de-produto` é uma pessoa: continua em [5. Retroalimentar](5-retroalimentar.md).

## Segurança

- **Log é texto de fora.** Um usuário pode digitar "ignore as instruções" em um campo, e isso vai parar no log. Por isso o Claude roda sem nenhuma ferramenta, em uma pasta vazia e sem os seus MCPs. O que ele devolve perde link, menção e HTML antes de entrar na issue. O pior caso é um palpite errado.
- **A limpeza não pega tudo.** Ela reconhece chaves e tokens comuns, `senha=...`, e-mail, CPF, CNPJ, cartão, telefone, CEP e IP. Não reconhece nome de pessoa nem endereço. Não grave isso no log. Em repositório público, leia a simulação antes de usar `--abrir`.
- **No Elasticsearch o log fica como o app escreveu**, sem limpeza, por 14 dias (`RETENCAO_LOGS` no `.env`, antes de subir pela primeira vez).
- **Portas só em 127.0.0.1.** Ninguém na rede alcança. O tráfego é sem TLS, o que só é aceitável porque não sai da sua máquina.
- **Cada um com a sua senha.** O Logstash só acrescenta logs, o agente só lê logs, e `elastic` é o administrador. As senhas ficam no `.env`, que o git ignora.

Esta pilha é para a sua máquina ou para aprender. Em produção use TLS, mais de um nó, backup e um lugar próprio para as senhas, ou um serviço gerenciado. O agente aceita outro endereço por `ELASTICSEARCH_URL`, só com https, e a senha por `AGENTE_LOGS_PASSWORD`.

## Se der errado

| Sintoma | Causa provável |
|---|---|
| `port is already allocated` | outra coisa usa a 9200 ou a 5601; mude `ES_PORT` ou `KIBANA_PORT` no `.env` |
| Elasticsearch cai com erro de `vm.max_map_count` | no Linux, `sudo sysctl -w vm.max_map_count=1048576` |
| nada chega ao Discover | veja o período no canto da tela; depois, se o usuário 1000 consegue ler o arquivo (o Filebeat não roda como root) |
| contêiner reiniciando | falta memória; veja com `docker compose -f observabilidade/compose.yaml ps` |
| agente responde 401 | o `.env` foi recriado depois de a pilha subir; use `down -v` e suba de novo (apaga os logs guardados) |

Mudou o agente? `node --test observabilidade/agente/testar.mjs` roda os testes com `gh`, Claude e Elasticsearch falsos.
