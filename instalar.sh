#!/usr/bin/env bash
# Copia o kit para o seu repositório sem sobrescrever nada.
set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
KIT="$AQUI/kit"
# Só o que está nesta lista é copiado. Assim .env, logs, node_modules e qualquer outro
# arquivo que apareça em kit/ depois ficam de fora, com ou sem git. Para refazer a lista:
#   (cd kit && git -c core.quotePath=false ls-files -co --exclude-standard | LC_ALL=C sort) > kit.lista.txt
LISTA="$AQUI/kit.lista.txt"

ajuda() {
  cat <<'FIM'
Uso: ./instalar.sh [--simular] [--etapas 1,2] <pasta do repositório>

  --simular        mostra o que faria e não grava nada
  --etapas LISTA   só as etapas da lista, separadas por vírgula (padrão: 1,2,3,4,5)
                   1 Planejar  2 Construir  3 Garantir  4 Operar  5 Retroalimentar
  --ajuda          mostra este texto

Arquivo que já existe nunca é sobrescrito: a versão do kit é gravada ao lado,
como <nome>.do-fluxo, para você comparar e juntar.
FIM
}

erro() { printf 'Erro: %s\n' "$1" >&2; exit 2; }

# Etapas a que cada caminho do kit pertence. Vazio = caminho não mapeado.
etapas_do_arquivo() {
  case "$1" in
    .claude/skills/retroalimentar/*) echo 5 ;;
    CLAUDE.md|docs/*|.claude/rules/*|.claude/skills/*) echo 12 ;;
    .claude/*|.mcp*) echo 2 ;;
    .github/*|qualidade/*) echo 3 ;;
    observabilidade/*) echo 4 ;;
    *) echo "" ;;
  esac
}

existe() { [ -e "$1" ] || [ -L "$1" ]; }

# Recusa gravar se algum pedaço do caminho é arquivo, ou link que leva para fora do repositório.
confere_pasta() {
  local pasta real
  pasta="$(dirname "$1")"
  while ! existe "$pasta"; do pasta="$(dirname "$pasta")"; done
  [ -d "$pasta" ] || erro "$pasta existe e não é uma pasta. Nada foi gravado."
  real="$(cd "$pasta" && pwd -P)"
  case "$real/" in "$destino"/*) ;; *) erro "$pasta é um link para fora do repositório ($real). Nada foi gravado." ;; esac
}

simular=0
etapas=1,2,3,4,5
destino=""
while [ $# -gt 0 ]; do
  case "$1" in
    --simular) simular=1 ;;
    --etapas) [ $# -ge 2 ] || erro "--etapas precisa de uma lista, como 1,2"; etapas="$2"; shift ;;
    --etapas=*) etapas="${1#*=}" ;;
    --ajuda|-h|--help) ajuda; exit 0 ;;
    -*) erro "opção desconhecida: $1 (veja --ajuda)" ;;
    *) [ -z "$destino" ] || erro "informe uma pasta só (se o nome tem espaço, use aspas)"; destino="$1" ;;
  esac
  shift
done

[ -n "$destino" ] || { ajuda >&2; exit 2; }
[[ "$etapas" =~ ^[1-5](,[1-5])*$ ]] || erro "--etapas aceita números de 1 a 5 separados por vírgula: '$etapas'"
[ -d "$KIT" ] || erro "não achei a pasta kit/ ao lado deste script"
[ -s "$LISTA" ] || erro "não achei kit.lista.txt ao lado deste script; baixe o material de novo"
[ -d "$destino" ] || erro "a pasta não existe: $destino"
destino="$(cd "$destino" && pwd -P)"
case "$destino/" in "$AQUI"/|"$KIT"/*) erro "o destino é o próprio material; aponte para o seu repositório" ;; esac
[ -w "$destino" ] || erro "sem permissão de escrita em $destino"

printf 'Destino: %s\nEtapas: %s\n' "$destino" "$etapas"
[ -e "$destino/.git" ] || echo "Aviso: a pasta não é a raiz de um repositório git; sem ele fica mais difícil desfazer."
echo

# Primeiro monta e mostra o plano; só depois grava.
origens=(); alvos=(); conflitos=0; iguais=0
while IFS= read -r rel || [ -n "$rel" ]; do
  arquivo="$KIT/$rel"
  [ -f "$arquivo" ] || erro "falta kit/$rel; baixe o material de novo. Nada foi gravado."
  donas="$(etapas_do_arquivo "$rel")"
  if [ -z "$donas" ]; then
    echo "Aviso: $rel não pertence a nenhuma etapa conhecida e não será copiado." >&2
    continue
  fi
  [[ "$etapas" == *["$donas"]* ]] || continue

  alvo="$destino/$rel"
  confere_pasta "$alvo"
  if ! existe "$alvo"; then
    printf '  novo      %s\n' "$rel"
  elif [ -f "$alvo" ] && cmp -s "$arquivo" "$alvo"; then
    iguais=$((iguais + 1)); continue
  else
    # Acha um nome livre; se a mesma versão já foi gravada ao lado, não repete.
    base="$alvo.do-fluxo"; alvo="$base"; n=2
    while existe "$alvo" && ! { [ -f "$alvo" ] && cmp -s "$arquivo" "$alvo"; }; do
      alvo="$base.$n"; n=$((n + 1))
    done
    conflitos=$((conflitos + 1))
    if existe "$alvo"; then
      printf '  pendente  %s (compare com %s)\n' "$rel" "${alvo#"$destino"/}"; continue
    fi
    printf '  já existe %s -> vai para %s\n' "$rel" "${alvo#"$destino"/}"
  fi
  origens+=("$arquivo"); alvos+=("$alvo")
done < "$LISTA"

# Mostra o que ficou de fora, para ninguém achar que um arquivo novo foi junto.
while IFS= read -r arquivo; do
  rel="${arquivo#"$KIT"/}"
  grep -Fxq -- "$rel" "$LISTA" || printf '  ignorado  %s (fora de kit.lista.txt)\n' "$rel"
done < <(find "$KIT" -name node_modules -prune -o -type f -print | LC_ALL=C sort)

total=${#origens[@]}
printf '\n%d para gravar, %d já iguais, %d em conflito.\n' "$total" "$iguais" "$conflitos"

if [ "$simular" -eq 1 ]; then
  echo "Simulação: nada foi gravado."
  exit 0
fi

i=0
while [ "$i" -lt "$total" ]; do
  mkdir -p "$(dirname "${alvos[$i]}")" || erro "não consegui criar a pasta de ${alvos[$i]}; $i de $total arquivos gravados"
  # Confere de novo antes de gravar: o arquivo pode ter surgido depois do plano.
  existe "${alvos[$i]}" && erro "${alvos[$i]} apareceu durante a cópia; rode de novo. $i de $total arquivos gravados"
  cp -p "${origens[$i]}" "${alvos[$i]}" || erro "falhou ao gravar ${alvos[$i]}; $i de $total arquivos gravados"
  i=$((i + 1))
done
echo "Gravados: $total."

if [ "$conflitos" -gt 0 ]; then
  echo
  echo "Os arquivos .do-fluxo não têm efeito sozinhos. Junte cada um ao seu original e apague:"
  echo "  o .claude/settings.json liga os hooks; sem juntar, eles não rodam."
fi

# Os hooks e os portões chamam estes scripts npm do seu projeto.
precisa=""
case "$etapas" in *2*) precisa="lint format test" ;; esac
case "$etapas" in *3*) precisa="lint format:check typecheck test evals complexidade mutacao carga dependencias" ;; esac
faltam=""
for s in $precisa; do
  grep -Eq "\"$s\"[[:space:]]*:" "$destino/package.json" 2>/dev/null || faltam="$faltam $s"
done
if [ -n "$faltam" ]; then
  echo
  echo "Scripts npm que faltam no package.json:$faltam"
  echo "  Veja como cada um fica em $AQUI/exemplo/package.json"
fi

echo
echo "Próximo passo: preencha o CLAUDE.md e siga $AQUI/docs/1-planejar.md"
