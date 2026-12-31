#!/usr/bin/env bash
# Testa o instalar.sh em pasta temporária. Uso: bash testes/instalar.test.sh
set -uo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT
falhas=0; total=0

confere() { # confere "nome" comando...
  local nome="$1"; shift
  total=$((total + 1))
  if "$@" >/dev/null 2>&1; then echo "ok    $nome"; else echo "FALHA $nome"; falhas=$((falhas + 1)); fi
}
nao() { ! "$@"; }
retrato() { (cd "$1" && find . -type f -exec cksum {} + | LC_ALL=C sort); }
conteudo() { [ "$(cat "$1")" = "$2" ]; }
novo() { alvo="$TEMP/alvo $((++n))"; mkdir -p "$alvo"; }
roda() { bash "$P/instalar.sh" "$@" >"$TEMP/saida" 2>&1; codigo=$?; }
saiu() { [ "$codigo" -eq "$1" ]; }
n=0

# Kit de mentira, com nome com espaço, para não depender do conteúdo real.
P="$TEMP/material do fluxo"
mkdir -p "$P/kit/.claude/hooks" "$P/kit/.claude/skills/retroalimentar" "$P/kit/docs/specs/meu cupom" \
  "$P/kit/.github/workflows" "$P/kit/observabilidade/node_modules"
cp "$RAIZ/instalar.sh" "$P/"
echo kit > "$P/kit/CLAUDE.md"
echo '{}' > "$P/kit/.claude/settings.json"
echo '#!/bin/sh' > "$P/kit/.claude/hooks/format.sh"; chmod +x "$P/kit/.claude/hooks/format.sh"
echo r > "$P/kit/.claude/skills/retroalimentar/SKILL.md"
echo prd > "$P/kit/docs/specs/meu cupom/prd 1.md"
echo ci > "$P/kit/.github/workflows/ci.yml"
echo c > "$P/kit/observabilidade/compose.yaml"
echo CHAVE= > "$P/kit/observabilidade/.env.example"
echo '{}' > "$P/kit/.mcp.exemplo.json"
(cd "$P/kit" && find . -type f | sed 's|^\./||' | LC_ALL=C sort) > "$P/kit.lista.txt"
# Daqui para baixo: o que aparece em kit/ pelo uso e não pode ser copiado.
mkdir -p "$P/kit/logs" "$P/kit/observabilidade/logs"
echo segredo > "$P/kit/observabilidade/.env"
echo segredo > "$P/kit/.claude/settings.local.json"
echo lixo > "$P/kit/observabilidade/node_modules/x.js"
echo log | tee "$P/kit/logs/app.log" > "$P/kit/observabilidade/logs/app.log"

novo; roda "$alvo"
confere "instala em pasta vazia com espaço no nome" saiu 0
confere "copia arquivo com espaço no nome" conteudo "$alvo/docs/specs/meu cupom/prd 1.md" prd
confere "mantém o hook executável" test -x "$alvo/.claude/hooks/format.sh"
for f in .env.example ../.mcp.exemplo.json; do confere "copia $f" test -f "$alvo/observabilidade/$f"; done
for f in logs observabilidade/logs observabilidade/.env observabilidade/node_modules .claude/settings.local.json; do
  confere "não copia $f" nao test -e "$alvo/$f"
done
confere "copia exatamente o que está na lista" test "$(cd "$alvo" && find . -type f | sed 's|^\./||' | LC_ALL=C sort)" = "$(cat "$P/kit.lista.txt")"
confere "mostra o que ignorou" grep -q 'ignorado *observabilidade/.env ' "$TEMP/saida"
confere "avisa os scripts npm que faltam" grep -q 'faltam.* mutacao' "$TEMP/saida"
antes="$(retrato "$alvo")"; roda "$alvo"
confere "repetir não muda nada" test "$antes" = "$(retrato "$alvo")"
confere "repetir diz que não há o que gravar" grep -q '^0 para gravar, 9 já iguais, 0 em conflito' "$TEMP/saida"

novo; echo meu > "$alvo/CLAUDE.md"; roda "$alvo"
confere "preserva arquivo existente" conteudo "$alvo/CLAUDE.md" meu
confere "grava a versão do kit ao lado" conteudo "$alvo/CLAUDE.md.do-fluxo" kit
confere "avisa do conflito" grep -q 'já existe CLAUDE.md -> vai para CLAUDE.md.do-fluxo' "$TEMP/saida"
antes="$(retrato "$alvo")"; roda "$alvo"
confere "repetir com conflito não cria outra cópia" test "$antes" = "$(retrato "$alvo")"
echo editado > "$alvo/CLAUDE.md.do-fluxo"; roda "$alvo"
confere "não sobrescreve um .do-fluxo editado" conteudo "$alvo/CLAUDE.md.do-fluxo" editado
confere "usa outro nome nesse caso" conteudo "$alvo/CLAUDE.md.do-fluxo.2" kit

novo; ln -s "$TEMP/fora" "$alvo/CLAUDE.md"; roda "$alvo"
confere "não escreve através de link quebrado" nao test -e "$TEMP/fora"

novo; echo meu > "$alvo/CLAUDE.md"; antes="$(retrato "$alvo")"; roda --simular "$alvo"
confere "--simular sai com 0" saiu 0
confere "--simular não grava nada" test "$antes" = "$(retrato "$alvo")"
confere "--simular não cria pastas" test "$(find "$alvo" -mindepth 1 | wc -l)" -eq 1
confere "--simular mostra o plano" grep -q 'novo *.github/workflows/ci.yml' "$TEMP/saida"

novo; roda --etapas 1,2 "$alvo"
confere "--etapas 1,2 traz CLAUDE.md e hooks" test -f "$alvo/CLAUDE.md" -a -f "$alvo/.claude/hooks/format.sh"
confere "--etapas 1,2 não traz 3, 4 e 5" nao test -e "$alvo/.github" -o -e "$alvo/observabilidade" -o -e "$alvo/.claude/skills"
novo; roda "$alvo" --etapas=5
confere "--etapas=5 traz só a skill da etapa 5" test "$(find "$alvo" -type f)" = "$alvo/.claude/skills/retroalimentar/SKILL.md"

novo
for lista in 6 '' '1,' abc '1 2'; do roda --etapas "$lista" "$alvo"; confere "recusa --etapas '$lista'" saiu 2; done
confere "recusa não grava nada" test -z "$(ls -A "$alvo")"
roda "$TEMP/nao existe"
confere "pasta inexistente é erro" saiu 2
confere "pasta inexistente não é criada" nao test -e "$TEMP/nao existe"
roda; confere "sem pasta é erro" saiu 2
roda --errada "$alvo"; confere "opção desconhecida é erro" saiu 2
roda "$P"; confere "recusa instalar no próprio material" saiu 2
novo; echo x > "$alvo/.github"; roda "$alvo"
confere "arquivo no lugar de pasta é erro, não sucesso" saiu 2
confere "e nada é gravado" test "$(find "$alvo" -mindepth 1)" = "$alvo/.github"
novo; mkdir "$TEMP/dotfiles"; ln -s "$TEMP/dotfiles" "$alvo/.claude"; roda "$alvo"
confere "pasta que é link para fora é erro" saiu 2
confere "e nada é gravado fora" test -z "$(ls -A "$TEMP/dotfiles")"

mv "$P/kit/CLAUDE.md" "$TEMP/guardado"; novo; roda "$alvo"
confere "arquivo da lista que falta no kit é erro" saiu 2
confere "e nada é gravado" test -z "$(ls -A "$alvo")"

# O kit de verdade: todo arquivo precisa ter etapa.
P="$RAIZ"; novo; roda --simular "$alvo"
confere "kit real: simulação funciona" saiu 0
confere "kit real: todo arquivo tem etapa" nao grep -q 'nenhuma etapa conhecida' "$TEMP/saida"
if git -C "$RAIZ" rev-parse --git-dir >/dev/null 2>&1; then
  (cd "$RAIZ/kit" && git -c core.quotePath=false ls-files -co --exclude-standard | LC_ALL=C sort) > "$TEMP/lista"
  confere "kit real: kit.lista.txt está em dia (comando para refazer no topo do instalar.sh)" cmp -s "$TEMP/lista" "$RAIZ/kit.lista.txt"
else
  echo "pulado  kit real: lista em dia (precisa de git)"
fi

echo; echo "$((total - falhas)) de $total passaram."
[ "$falhas" -eq 0 ]
