#!/usr/bin/env bash
# Cria os usuários de menor permissão e a retenção. Pode rodar de novo sem estragar nada.
set -euo pipefail

es() { # es METODO caminho json
  curl -sS --fail-with-body -o /tmp/resposta -u "elastic:$ELASTIC_PASSWORD" -X "$1" \
    -H 'Content-Type: application/json' "http://elasticsearch:9200/$2" -d "$3" \
    || { echo "Falhou: $1 $2"; cat /tmp/resposta; exit 1; }
  echo "ok: $1 $2"
}

es POST _security/user/kibana_system/_password "{\"password\":\"$KIBANA_PASSWORD\"}"

# O Logstash só acrescenta documento em logs-app-*: não lê, não altera, não apaga.
es PUT _security/role/escreve_logs_app '{
  "cluster": ["monitor"],
  "indices": [{"names": ["logs-app-*"], "privileges": ["create_doc", "auto_configure"]}]}'
es PUT _security/user/logstash_app "{\"password\":\"$LOGSTASH_PASSWORD\",\"roles\":[\"escreve_logs_app\"]}"

# O agente de logs só lê.
es PUT _security/role/le_logs_app '{
  "indices": [{"names": ["logs-app-*"], "privileges": ["read"]}]}'
es PUT _security/user/agente_logs "{\"password\":\"$AGENTE_LOGS_PASSWORD\",\"roles\":[\"le_logs_app\"]}"

# Reaproveita os mapeamentos que já vêm no Elasticsearch e apaga log velho sozinho.
es PUT _index_template/logs-app "{
  \"index_patterns\": [\"logs-app-*\"], \"priority\": 500, \"data_stream\": {},
  \"composed_of\": [\"logs@mappings\", \"ecs@mappings\"],
  \"template\": {
    \"settings\": {\"number_of_replicas\": 0},
    \"lifecycle\": {\"data_retention\": \"$RETENCAO_LOGS\"}}}"
