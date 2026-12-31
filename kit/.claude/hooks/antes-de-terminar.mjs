// Stop: roda `npm test` antes de o agente encerrar.
// Falhou: devolve para o agente, no máximo MAX_TENTATIVAS vezes seguidas; depois
// deixa encerrar e avisa VOCÊ que os testes estão vermelhos.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { acharScript, lerEntrada, responder, rodar } from './_comum.mjs';

const MAX_TENTATIVAS = 3;
const SEGUNDOS = 540; // menor que o timeout do settings.json, para a falha ser relatada

const entrada = lerEntrada();

// No modo plan não há edição para testar. Com subagente rodando, o turno ainda não acabou.
const esperando = (entrada.background_tasks ?? []).some(
  (t) => ['subagent', 'teammate', 'workflow'].includes(t.type) && t.status === 'running',
);
if (entrada.permission_mode === 'plan' || esperando) process.exit(0);

const cwd = entrada.cwd ?? process.cwd();
const git = (args, pasta, env) => rodar('git', args, { pasta, segundos: 60, env });
const linha = (args, pasta) => {
  const r = git(args, pasta);
  return r.ok ? r.saida : null;
};

// Se o agente entrou num worktree do mesmo repositório, testa o worktree.
const projeto = process.env.CLAUDE_PROJECT_DIR ?? cwd;
const comum = (pasta) => linha(['rev-parse', '--path-format=absolute', '--git-common-dir'], pasta);
const topoCwd = linha(['rev-parse', '--show-toplevel'], cwd);
const topo = topoCwd && comum(cwd) === comum(projeto) && topoCwd !== linha(['rev-parse', '--show-toplevel'], projeto)
  ? topoCwd
  : projeto;

const script = acharScript('test', topo, topo);
if (!script || script.erro) {
  responder({
    systemMessage: `Hook do fluxo: os testes NÃO rodaram: ${script?.erro ?? `falta o script "test" no package.json de ${topo}`}.`,
  });
  process.exit(0);
}

const estado = join(tmpdir(), `fluxo-com-agentes-${process.getuid?.() ?? 'local'}`);
const id = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 24);
const arquivoVerde = join(estado, `verde-${id(topo)}`);
const arquivoTentativas = join(estado, `tentativas-${id(`${entrada.session_id}${topo}`)}`);
const ler = (caminho) => (existsSync(caminho) ? readFileSync(caminho, 'utf8') : '');

// Impressão digital do código: igual à da última vez verde, não testa de novo.
// Usa índice e objetos temporários, então não mexe no seu `git add`.
function impressao() {
  const objetos = linha(['rev-parse', '--path-format=absolute', '--git-path', 'objects'], topo);
  const indice = linha(['rev-parse', '--path-format=absolute', '--git-path', 'index'], topo);
  if (!objetos || !indice) return null;
  const tmp = mkdtempSync(join(tmpdir(), 'fluxo-git-'));
  try {
    const env = {
      GIT_INDEX_FILE: join(tmp, 'index'),
      GIT_OBJECT_DIRECTORY: join(tmp, 'objects'),
      GIT_ALTERNATE_OBJECT_DIRECTORIES: objetos,
    };
    mkdirSync(env.GIT_OBJECT_DIRECTORY);
    if (existsSync(indice)) copyFileSync(indice, env.GIT_INDEX_FILE);
    if (!git(['add', '-A', '.'], topo, env).ok) return null;
    const arvore = git(['write-tree'], topo, env);
    return arvore.ok ? arvore.saida : null;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const atual = impressao();
if (atual && ler(arquivoVerde) === atual) process.exit(0);

const r = rodar('npm', ['test', '--silent'], {
  pasta: resolve(script.pasta), segundos: SEGUNDOS, env: { CI: 'true' },
});

// Sem conseguir gravar o contador não há como limitar as voltas: nesse caso, não bloqueia.
let tentativa = MAX_TENTATIVAS + 1;
try {
  mkdirSync(estado, { recursive: true, mode: 0o700 });
  if (r.ok) {
    if (atual) writeFileSync(arquivoVerde, atual);
    rmSync(arquivoTentativas, { force: true });
  } else {
    // stop_hook_active falso = pedido novo seu: a contagem recomeça.
    tentativa = (entrada.stop_hook_active ? Number(ler(arquivoTentativas)) || 0 : 0) + 1;
    writeFileSync(arquivoTentativas, String(tentativa));
  }
} catch {
  tentativa = MAX_TENTATIVAS + 1;
}
if (r.ok) process.exit(0);

if (tentativa > MAX_TENTATIVAS) {
  responder({
    systemMessage: `ATENÇÃO: o agente encerrou com os testes FALHANDO. Não trate como pronto.\n${r.saida.slice(-1500)}`,
  });
  process.exit(0);
}
console.error(
  `npm test falhou (volta ${tentativa} de ${MAX_TENTATIVAS}). A tarefa não terminou.\n` +
    'Corrija o código, sem apagar nem afrouxar teste. Se a falha já existia antes da sua ' +
    `mudança, não conserte por conta própria: diga isso na resposta.\n\n${r.saida}`,
);
process.exit(2);
