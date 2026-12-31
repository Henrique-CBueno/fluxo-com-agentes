#!/usr/bin/env node
// Agente de logs: lê erros no Elasticsearch, agrupa, pede um palpite ao Claude e abre issue.
// Sem --abrir ele só mostra o que faria.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import {
  agrupar, entradaParaIA, ESQUEMA_PALPITE, idDaIssue, INSTRUCOES, limpar, limparEvento, montarIssue, validarPalpite,
} from './regras.mjs';

const AJUDA = `Uso: node observabilidade/agente/agente-de-logs.mjs [opções]

  --abrir            abre as issues de verdade (sem isto, só simula)
  --minutos <n>      janela de busca, padrão 60
  --max <n>          máximo de issues novas por execução, padrão 3
  --repo <dono/nome> repositório das issues, padrão o da pasta atual
  --sem-ia           não chama o Claude; a issue sai sem palpite
  --modelo <nome>    modelo do Claude, padrão o da sua conta

Cada issue nova custa uma chamada de claude -p, também na simulação.`;

const LIMITE_EVENTOS = 1000;
const LIMITE_ISSUES = 1000;
const LABEL = 'agente-de-logs';

function parar(mensagem) {
  console.error(`Erro: ${mensagem}`);
  process.exit(1);
}

function lerOpcoes() {
  let v;
  try {
    v = parseArgs({
      options: {
        abrir: { type: 'boolean', default: false },
        minutos: { type: 'string', default: '60' },
        max: { type: 'string', default: '3' },
        repo: { type: 'string' },
        'sem-ia': { type: 'boolean', default: false },
        modelo: { type: 'string' },
        ajuda: { type: 'boolean', default: false },
      },
    }).values;
  } catch (erro) {
    parar(`${erro.message}\n\n${AJUDA}`);
  }
  if (v.ajuda) {
    console.log(AJUDA);
    process.exit(0);
  }
  for (const nome of ['minutos', 'max']) {
    if (!/^[1-9]\d{0,4}$/.test(v[nome])) parar(`--${nome} precisa ser um número inteiro maior que zero.`);
  }
  return { ...v, minutos: Number(v.minutos), max: Number(v.max) };
}

async function buscarErros(minutos) {
  const env = new URL('../.env', import.meta.url);
  if (existsSync(env)) process.loadEnvFile(env);
  const senha = process.env.AGENTE_LOGS_PASSWORD;
  if (!senha) parar('falta AGENTE_LOGS_PASSWORD. Rode observabilidade/preparar.sh ou defina a variável.');
  const url = new URL(process.env.ELASTICSEARCH_URL ?? `http://127.0.0.1:${process.env.ES_PORT ?? 9200}`);
  if (url.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(url.hostname)) {
    parar('Elasticsearch fora desta máquina só com https, senão a senha vai em texto aberto.');
  }
  const niveis = ['error', 'fatal', 'critical'].flatMap((n) => [n, n.toUpperCase()]);
  let resposta;
  try {
    resposta = await fetch(new URL('/logs-app-*/_search', url), {
      method: 'POST',
      signal: AbortSignal.timeout(30_000),
      headers: {
        'content-type': 'application/json',
        authorization: `Basic ${Buffer.from(`agente_logs:${senha}`).toString('base64')}`,
      },
      body: JSON.stringify({
        size: LIMITE_EVENTOS,
        track_total_hits: true,
        sort: [{ '@timestamp': 'desc' }],
        _source: false,
        fields: ['@timestamp', 'message', 'service', 'trace_id', 'error.type', 'error.message', 'error.stack_trace'],
        query: { bool: { filter: [
          { range: { '@timestamp': { gte: `now-${minutos}m` } } },
          { terms: { level: niveis } },
        ] } },
      }),
    });
  } catch (erro) {
    parar(`não consegui falar com o Elasticsearch em ${url.origin}: ${erro.cause?.code ?? erro.message}`);
  }
  if (!resposta.ok) parar(`o Elasticsearch respondeu ${resposta.status}: ${(await resposta.text()).slice(0, 300)}`);
  const { hits } = await resposta.json();
  if (hits.total.value > hits.hits.length) {
    console.warn(`Aviso: ${hits.total.value} erros na janela, li só os ${hits.hits.length} mais novos. As contagens são parciais.`);
  }
  return hits.hits.map((h) => limparEvento(h.fields ?? {}));
}

function gh(args, entrada) {
  const r = spawnSync('gh', args, { input: entrada, encoding: 'utf8', timeout: 60_000 });
  return { ok: r.status === 0, saida: r.stdout ?? '', erro: (r.error?.message ?? r.stderr ?? '').trim() };
}

function issuesAbertas(opcoes) {
  const repo = opcoes.repo ? ['--repo', opcoes.repo] : [];
  const lista = gh(['issue', 'list', ...repo, '--label', LABEL, '--state', 'open',
    '--limit', String(LIMITE_ISSUES), '--json', 'number,body']);
  if (!lista.ok) {
    // Sem a lista não dá para saber o que é duplicata, então não abre nada.
    if (opcoes.abrir) parar(`não consegui listar as issues abertas: ${lista.erro}`);
    console.warn(`Aviso: não consegui listar as issues, a simulação não confere duplicatas. (${lista.erro.split('\n')[0]})`);
    return new Map();
  }
  const issues = JSON.parse(lista.saida);
  if (issues.length >= LIMITE_ISSUES && opcoes.abrir) parar(`há ${LIMITE_ISSUES} ou mais issues abertas do agente. Feche algumas antes.`);
  return new Map(issues.map((i) => [idDaIssue(i.body), i.number]).filter(([id]) => id));
}

function pedirPalpite(grupo, modelo) {
  // Pasta vazia, sem ferramentas, sem MCP e sem CLAUDE.md, hooks ou skills da máquina.
  const pasta = mkdtempSync(join(tmpdir(), 'agente-de-logs-'));
  try {
    const r = spawnSync('claude', [
      '-p', '--safe-mode', '--restricted', '--tools', '', '--strict-mcp-config', '--disallowedTools', 'mcp__*',
      '--no-session-persistence', '--output-format', 'json',
      '--json-schema', JSON.stringify(ESQUEMA_PALPITE), '--system-prompt', INSTRUCOES,
      ...(modelo ? ['--model', modelo] : []),
    ], { cwd: pasta, input: entradaParaIA(grupo), encoding: 'utf8', timeout: 180_000 });
    if (r.status !== 0) {
      console.warn(`Aviso: claude -p falhou: ${limpar(r.error?.message ?? (r.stderr || r.stdout)).slice(0, 300)}`);
      return null;
    }
    const palpite = validarPalpite(JSON.parse(r.stdout).structured_output);
    if (!palpite) console.warn('Aviso: a resposta do Claude veio fora do formato e foi descartada.');
    return palpite;
  } catch {
    console.warn('Aviso: não consegui ler a resposta do Claude.');
    return null;
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

const opcoes = lerOpcoes();
console.log(opcoes.abrir ? 'Modo real: vou abrir issues.' : 'Modo simulado: nada será aberto. Use --abrir para valer.');

const eventos = await buscarErros(opcoes.minutos);
const grupos = agrupar(eventos);
console.log(`${eventos.length} erros nos últimos ${opcoes.minutos} min, em ${grupos.length} grupos.`);

if (grupos.length > 0) {
  const abertas = issuesAbertas(opcoes);
  const novos = grupos.filter((g) => {
    if (abertas.has(g.id)) console.log(`- ${g.id}: ${g.total}x, já tem a issue #${abertas.get(g.id)} aberta.`);
    return !abertas.has(g.id);
  });
  let falhas = 0;

  for (const grupo of novos.slice(0, opcoes.max)) {
    const palpite = opcoes['sem-ia'] ? null : pedirPalpite(grupo, opcoes.modelo);
    const { titulo, corpo } = montarIssue(grupo, palpite);
    if (!opcoes.abrir) {
      console.log(`\n===== abriria: ${titulo}\n===== label: ${LABEL}\n${corpo}`);
      continue;
    }
    const repo = opcoes.repo ? ['--repo', opcoes.repo] : [];
    const criada = gh(['issue', 'create', ...repo, '--title', titulo, '--label', LABEL, '--body-file', '-'], corpo);
    if (criada.ok) console.log(`- ${grupo.id}: ${grupo.total}x, aberta ${criada.saida.trim()}`);
    else {
      falhas += 1;
      console.error(`- ${grupo.id}: não abriu. ${criada.erro}`);
    }
  }

  const resto = novos.slice(opcoes.max);
  if (resto.length > 0) {
    console.log(`\nFicaram ${resto.length} grupos de fora pelo limite de ${opcoes.max}. Eles entram na próxima execução se ainda estiverem na janela:`);
    for (const g of resto) console.log(`- ${g.id}: ${g.total}x ${g.exemplo.tipo}: ${g.exemplo.mensagem.replace(/\s+/g, ' ').slice(0, 100)}`);
  }
  if (falhas > 0) process.exitCode = 1;
}
