#!/usr/bin/env bash
# Varreduras de segurança. Precisa de Docker (e de Node para a dinâmica).
# Uso: bash qualidade/seguranca.sh estatica|segredos|dinamica|tudo
# Isto acha problema conhecido e configuração ruim. Não substitui pentest.
set -euo pipefail

SEMGREP=semgrep/semgrep:1.190.0@sha256:7addb2e70ff1a67e571b3b5ace219c6148b3cb0ba533008a6e1cf5d6ef164402
GITLEAKS=ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f
ZAP=ghcr.io/zaproxy/zaproxy:2.17.1@sha256:fe2488fefce791fb4cb8588a19b0a3b055f50c66fb6fb729e0f91e3a2c9d88d8

aqui=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
raiz=$(dirname "$aqui")

estatica() {
  echo "== Análise estática (Semgrep)"
  # As regras são baixadas de semgrep.dev a cada execução; o código não sai da máquina.
  docker run --rm -v "$raiz:/src:ro" -w /src "$SEMGREP" \
    semgrep scan --config p/default --config p/owasp-top-ten --config p/nodejs \
    --metrics=off --error --exclude node_modules --exclude .stryker-tmp --exclude reports .
}

segredos() {
  echo "== Segredos (gitleaks)"
  docker run --rm -v "$raiz:/src:ro" "$GITLEAKS" \
    dir /src --config /src/qualidade/gitleaks.toml --redact --verbose --no-banner
  if [[ -d "$raiz/.git" ]]; then
    echo "== Segredos no histórico do git"
    docker run --rm -v "$raiz:/src:ro" "$GITLEAKS" \
      git /src --config /src/qualidade/gitleaks.toml --redact --verbose --no-banner
  else
    echo "Aviso: $raiz não é a raiz de um clone do git; o histórico não foi verificado."
  fi
}

dinamica() {
  echo "== Checagem dinâmica (ZAP baseline)"
  if [[ -z "${ALVO_URL:-}" ]]; then
    (cd "$raiz" && exec node qualidade/com-app.mjs bash qualidade/seguranca.sh dinamica)
    return
  fi
  local pagina=$ALVO_URL${ZAP_CAMINHO:-/}
  # Varrer uma página de erro daria verde sem olhar nada.
  curl -fsS -o /dev/null --max-time 10 "$pagina" || {
    echo "$pagina não respondeu com sucesso. Aponte para uma página que exista: ZAP_CAMINHO=/login" >&2
    return 1
  }
  local rede=(--network host) alvo=$pagina
  if [[ $(uname) == Darwin ]]; then
    rede=()
    alvo=${alvo/127.0.0.1/host.docker.internal}
  fi
  # Só varredura passiva: navega e olha as respostas, sem atacar. Use apenas em app seu.
  docker run --rm ${rede[@]+"${rede[@]}"} -v "$aqui:/zap/wrk:ro" "$ZAP" \
    zap-baseline.py -t "$alvo" -c zap.conf -m 1
}

case "${1:-}" in
  estatica | segredos | dinamica) "$1" ;;
  tudo)
    falhou=0
    for etapa in estatica segredos dinamica; do
      bash "$0" "$etapa" || { echo "REPROVADO: $etapa"; falhou=1; }
    done
    exit "$falhou"
    ;;
  *)
    echo "Uso: bash qualidade/seguranca.sh estatica|segredos|dinamica|tudo" >&2
    exit 2
    ;;
esac
