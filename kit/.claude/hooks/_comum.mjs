// Funções usadas pelos dois hooks. Só módulos do Node, nada para instalar.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, isAbsolute } from 'node:path';

export function lerEntrada() {
  try {
    return JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    // Código 1: o Claude Code mostra o erro e não bloqueia.
    console.error('Hook do fluxo: a entrada não é um JSON válido, nada foi verificado.');
    process.exit(1);
  }
}

export function dentroDe(pasta, arquivo) {
  const rel = relative(pasta, arquivo);
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
}

// Sobe de `inicio` até `limite` e devolve o primeiro package.json que tem o script.
export function acharScript(nome, inicio, limite) {
  for (let pasta = inicio; ; pasta = dirname(pasta)) {
    const caminho = join(pasta, 'package.json');
    if (existsSync(caminho)) {
      try {
        const comando = JSON.parse(readFileSync(caminho, 'utf8')).scripts?.[nome];
        // O `npm init` cria um "test" que só imprime erro: conta como ausente.
        if (comando && !comando.includes('no test specified')) return { pasta, comando };
      } catch {
        return { pasta, erro: `${caminho} não é um JSON válido` };
      }
    }
    if (pasta === limite || pasta === dirname(pasta)) return null;
  }
}

export function rodar(programa, args, { pasta, segundos, env = {} }) {
  const r = spawnSync(programa, args, {
    cwd: pasta,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: segundos * 1000,
    maxBuffer: 64 * 1024 * 1024,
  });
  let saida = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
  if (r.error?.code === 'ETIMEDOUT') saida += `\nPassou de ${segundos}s e foi interrompido.`;
  else if (r.error) saida += `\n${r.error.message}`;
  // O fim da saída costuma ter o resumo do erro.
  return { ok: r.status === 0 && !r.error, saida: saida.slice(-4000) };
}

export function responder(objeto) {
  process.stdout.write(JSON.stringify(objeto));
}
