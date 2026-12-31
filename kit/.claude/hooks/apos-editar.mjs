// PostToolUse (Edit|Write): formata e passa o lint no arquivo que o agente editou.
// Falhou: sai com 2 e o agente recebe o erro. Script ausente: avisa, sem bloquear.
import { existsSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { acharScript, dentroDe, lerEntrada, responder, rodar } from './_comum.mjs';

const CODIGO = ['.js', '.cjs', '.mjs', '.jsx', '.ts', '.cts', '.mts', '.tsx'];
const FORMATAVEL = [...CODIGO, '.json', '.css', '.scss', '.html', '.md', '.yml', '.yaml'];
const SEGUNDOS = 60; // por script; o limite total fica no settings.json

const entrada = lerEntrada();
const cwd = entrada.cwd ?? process.cwd();
const arquivo = resolve(cwd, entrada.tool_input?.file_path ?? '');
const projeto = [process.env.CLAUDE_PROJECT_DIR, cwd].find((p) => p && dentroDe(p, arquivo));
if (!projeto || !existsSync(arquivo)) process.exit(0);

const falhas = [];
const avisos = [];

for (const [nome, extensoes] of [['format', FORMATAVEL], ['lint', CODIGO]]) {
  if (!extensoes.includes(extname(arquivo).toLowerCase())) continue;

  const script = acharScript(nome, dirname(arquivo), projeto);
  if (!script || script.erro) {
    avisos.push(`"${nome}" NÃO rodou: ${script?.erro ?? `falta o script "${nome}" no package.json`}.`);
    continue;
  }

  // "prettier --write ." vira "prettier --write <arquivo>": editar um arquivo não
  // reformata o repositório inteiro. Sem um "." único, o script roda como está.
  const ponto = /(?<=\s)\.\/?(?=\s|$)/g;
  const soUmPonto = script.comando.match(ponto)?.length === 1 && !/[&|;]/.test(script.comando);
  const r = soUmPonto
    ? rodar('npm', ['exec', '-c', script.comando.replace(ponto, '"$$FLUXO_ARQUIVO"')], {
        pasta: script.pasta, segundos: SEGUNDOS, env: { FLUXO_ARQUIVO: arquivo },
      })
    : rodar('npm', ['run', '--silent', nome], { pasta: script.pasta, segundos: SEGUNDOS });
  if (!r.ok) falhas.push(`"${nome}" falhou depois da edição de ${arquivo}:\n${r.saida}`);
}

if (falhas.length) {
  console.error([...falhas, ...avisos].join('\n\n'));
  process.exit(2);
}
if (avisos.length) {
  const texto = `Hook do fluxo: ${avisos.join(' ')}`;
  responder({
    systemMessage: texto,
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: texto },
  });
}
