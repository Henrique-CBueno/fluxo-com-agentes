// Confere os hooks na sua máquina, num projeto temporário: node .claude/hooks/testar-hooks.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));

// Lint de mentira: reprova quem tem "RUIM". Format de mentira: grava um carimbo.
const LINT = `const fs=require('fs');const a=process.argv[2];
fs.appendFileSync('lint.log',a+'\\n');
if(a!=='.'&&fs.readFileSync(a,'utf8').includes('RUIM')){console.error('erro de lint');process.exit(1)}`;
const FORMAT = `const fs=require('fs');const a=process.argv[2];
if(a==='.')fs.writeFileSync('formatou-tudo','');else fs.appendFileSync(a,'// ok\\n')`;
const TESTE = `const fs=require('fs');fs.appendFileSync('.git/rodadas','x');
if(fs.readFileSync('app.js','utf8').includes('RUIM')){console.error('1 teste falhou');process.exit(1)}`;
const SCRIPTS = { lint: 'node lint.cjs .', format: 'node format.cjs .', test: 'node teste.cjs' };

function projeto(t, scripts = SCRIPTS) {
  const pasta = mkdtempSync(join(tmpdir(), 'fluxo teste '));
  const estado = mkdtempSync(join(tmpdir(), 'fluxo-estado-'));
  t.after(() => [pasta, estado].forEach((p) => rmSync(p, { recursive: true, force: true })));
  const gravar = (nome, texto) => {
    mkdirSync(dirname(join(pasta, nome)), { recursive: true });
    writeFileSync(join(pasta, nome), texto);
    return join(pasta, nome);
  };
  gravar('package.json', JSON.stringify({ scripts }));
  gravar('lint.cjs', LINT);
  gravar('format.cjs', FORMAT);
  gravar('teste.cjs', TESTE);
  gravar('app.js', 'const a = 1;\n');
  const git = (...args) => assert.equal(spawnSync('git', args, { cwd: pasta }).status, 0, `git ${args}`);
  git('init', '-q');
  const rodar = (hook, dados) => {
    const r = spawnSync('node', [join(aqui, hook)], {
      cwd: pasta, encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: pasta, TMPDIR: estado },
      input: JSON.stringify({ session_id: pasta, cwd: pasta, permission_mode: 'default', ...dados }),
    });
    return { codigo: r.status, erro: r.stderr, json: r.stdout ? JSON.parse(r.stdout) : null };
  };
  return {
    pasta, gravar, git,
    ler: (nome) => readFileSync(join(pasta, nome), 'utf8'),
    editar: (arquivo) => rodar('apos-editar.mjs', {
      hook_event_name: 'PostToolUse', tool_name: 'Edit', tool_input: { file_path: arquivo },
    }),
    parar: (dados = {}) => rodar('antes-de-terminar.mjs', {
      hook_event_name: 'Stop', stop_hook_active: false, background_tasks: [], ...dados,
    }),
  };
}

test('edição que passa: formata só o arquivo e não diz nada', (t) => {
  const p = projeto(t);
  const r = p.editar(join(p.pasta, 'app.js'));
  assert.deepEqual([r.codigo, r.erro, r.json], [0, '', null]);
  assert.match(p.ler('app.js'), /\/\/ ok/);
  assert.throws(() => p.ler('formatou-tudo'));
});

test('edição que falha no lint: sai com 2 e mostra o erro', (t) => {
  const p = projeto(t);
  const r = p.editar(p.gravar('app.js', 'RUIM\n'));
  assert.equal(r.codigo, 2);
  assert.match(r.erro, /"lint" falhou[\s\S]*erro de lint/);
});

test('edição sem os scripts: avisa você e o agente, sem bloquear', (t) => {
  const p = projeto(t, {});
  const r = p.editar(join(p.pasta, 'app.js'));
  assert.equal(r.codigo, 0);
  assert.match(r.json.systemMessage, /"format" NÃO rodou[\s\S]*"lint" NÃO rodou/);
  assert.equal(r.json.hookSpecificOutput.additionalContext, r.json.systemMessage);
});

test('nome com espaço, aspas e $: chega inteiro ao lint', (t) => {
  const p = projeto(t);
  const arquivo = p.gravar('pasta com espaço/tela "nova" $(touch invadiu).js', 'const a = 1;\n');
  assert.equal(p.editar(arquivo).codigo, 0);
  assert.equal(p.ler('lint.log'), `${arquivo}\n`);
  assert.throws(() => p.ler('invadiu'));
  p.gravar('pasta com espaço/b c.js', 'RUIM');
  assert.equal(p.editar(join(p.pasta, 'pasta com espaço/b c.js')).codigo, 2);
});

test('arquivo fora do projeto é ignorado', (t) => {
  const p = projeto(t);
  assert.deepEqual(p.editar(join(tmpdir(), 'outro.js')), { codigo: 0, erro: '', json: null });
});

test('fim com testes verdes: encerra, e só testa de novo se o código mudar', (t) => {
  const p = projeto(t);
  assert.equal(p.parar().codigo, 0);
  assert.equal(p.parar().codigo, 0);
  assert.equal(p.ler('.git/rodadas'), 'x');
  p.git('add', '-A');
  p.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'x');
  p.parar();
  assert.equal(p.ler('.git/rodadas'), 'x', 'commit sem mudança não repete');
  p.gravar('novo.js', '1');
  p.parar();
  assert.equal(p.ler('.git/rodadas'), 'xx');
});

test('fim com teste vermelho: devolve 3 vezes, depois solta avisando você', (t) => {
  const p = projeto(t);
  p.gravar('app.js', 'RUIM');
  for (const ativo of [false, true, true]) {
    const r = p.parar({ stop_hook_active: ativo });
    assert.equal(r.codigo, 2);
    assert.match(r.erro, /1 teste falhou/);
  }
  const r = p.parar({ stop_hook_active: true });
  assert.equal(r.codigo, 0);
  assert.match(r.json.systemMessage, /testes FALHANDO/);
  assert.equal(p.parar().codigo, 2, 'pedido novo recomeça a contagem');
  p.gravar('app.js', 'consertado');
  assert.equal(p.parar({ stop_hook_active: true }).codigo, 0);
});

test('fim sem script "test", ou com o do npm init: avisa e não bloqueia', (t) => {
  for (const scripts of [{}, { test: 'echo "Error: no test specified" && exit 1' }]) {
    const r = projeto(t, scripts).parar();
    assert.equal(r.codigo, 0);
    assert.match(r.json.systemMessage, /testes NÃO rodaram/);
  }
});

test('modo plan e subagente rodando: não testa', (t) => {
  const p = projeto(t);
  p.gravar('app.js', 'RUIM');
  assert.equal(p.parar({ permission_mode: 'plan' }).codigo, 0);
  assert.equal(p.parar({ background_tasks: [{ type: 'subagent', status: 'running' }] }).codigo, 0);
});
