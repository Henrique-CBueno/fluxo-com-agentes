#!/usr/bin/env bash
# Cria observabilidade/.env com senhas aleatórias e a pasta logs/. Não sobrescreve nada.
set -euo pipefail
cd "$(dirname "$0")"

if [ -e .env ]; then
  echo "observabilidade/.env já existe, mantido."
else
  senha() { od -An -N24 -tx1 /dev/urandom | tr -d ' \n'; }
  umask 077
  cat > .env <<FIM
STACK_VERSION=9.6.0
ELASTIC_PASSWORD=$(senha)
KIBANA_PASSWORD=$(senha)
LOGSTASH_PASSWORD=$(senha)
AGENTE_LOGS_PASSWORD=$(senha)
RETENCAO_LOGS=14d
ES_PORT=9200
KIBANA_PORT=5601
# Pasta com o app.log do seu app, relativa a observabilidade/
LOGS_DIR=../logs
FIM
  umask 022
  echo "Criado observabilidade/.env com senhas aleatórias. Não faça commit dele."
fi

# Se a pasta não existir, o Docker a cria como root e o app não consegue escrever.
pasta="$(sed -n 's/^LOGS_DIR=//p' .env)"
if [ ! -d "$pasta" ]; then
  mkdir -p "$pasta"
  echo '*' > "$pasta/.gitignore"
  echo "Criada a pasta de logs: $pasta"
fi
