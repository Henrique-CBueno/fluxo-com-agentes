#!/usr/bin/env node
// Mostra ou troca o nível de autonomia do agente. Quem roda é você, no terminal:
//   node .claude/autonomia/nivel.mjs      mostra o nível atual
//   node .claude/autonomia/nivel.mjs 2    muda para o nível 2
// Troca só `permissions` no settings.json. Regras que você criou são mantidas.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const aqui = dirname(fileURLToPath(import.meta.url));
const ARQUIVOS = { 1: '1-sugere.json', 2: '2-pede.json', 3: '3-sozinho.json' };
const LISTAS = ['allow', 'ask', 'deny'];
const CHAVES = ['defaultMode', 'disableAutoMode', 'disableBypassPermissionsMode'];
const ler = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'));

const niveis = Object.fromEntries(
  Object.entries(ARQUIVOS).map(([n, arquivo]) => [n, ler(join(aqui, arquivo)).permissions]),
);
const destino = join(aqui, '..', 'settings.json');
const settings = existsSync(destino) ? ler(destino) : {};
const atual = settings.permissions ?? {};

const doFluxo = (lista) => new Set(Object.values(niveis).flatMap((p) => p[lista] ?? []));
const proprias = Object.fromEntries(
  LISTAS.map((l) => [l, (atual[l] ?? []).filter((regra) => !doFluxo(l).has(regra))]),
);

function montar(n) {
  const novo = { ...atual };
  for (const chave of [...CHAVES, ...LISTAS]) delete novo[chave];
  for (const chave of CHAVES) if (niveis[n][chave]) novo[chave] = niveis[n][chave];
  for (const l of LISTAS) {
    const regras = [...(niveis[n][l] ?? []), ...proprias[l]];
    if (regras.length) novo[l] = regras;
  }
  return novo;
}

const pedido = process.argv[2];
if (pedido === undefined) {
  const n = Object.keys(niveis).find((k) => isDeepStrictEqual(montar(k), atual));
  console.log(n ? `Nível ${n} (${ARQUIVOS[n]})` : 'As permissões do settings.json não batem com nenhum nível.');
} else if (!niveis[pedido]) {
  console.error('Use 1 (sugere), 2 (escreve e pede autorização) ou 3 (age sozinho).');
  process.exit(1);
} else {
  writeFileSync(destino, `${JSON.stringify({ ...settings, permissions: montar(pedido) }, null, 2)}\n`);
  console.log(`Nível ${pedido} gravado em .claude/settings.json. Abra uma sessão nova do Claude Code.`);
  const mantidas = LISTAS.flatMap((l) => proprias[l].map((regra) => `${l}: ${regra}`));
  if (mantidas.length) console.log(`Regras suas mantidas:\n  ${mantidas.join('\n  ')}`);
  if (!settings.hooks) console.log('Atenção: este settings.json não tem os hooks do fluxo.');
}
