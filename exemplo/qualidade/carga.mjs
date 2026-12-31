// Teste de carga pequeno, sem dependências. Reprova se o p95 ou a taxa de erro passar do limite.
// Limites em app.config.json; variáveis de ambiente mudam só uma execução:
// CARGA_SEGUNDOS, CARGA_CONEXOES, CARGA_P95_MS, CARGA_MAX_ERROS_PCT.
import { readFile } from "node:fs/promises";

const { carga } = JSON.parse(await readFile(new URL("app.config.json", import.meta.url), "utf8"));

function numero(variavel, padrao) {
  const valor = Number(process.env[variavel] ?? padrao);
  if (!Number.isFinite(valor) || valor < 0) throw new Error(`${variavel} precisa ser um número`);
  return valor;
}
const segundos = numero("CARGA_SEGUNDOS", carga.segundos);
const conexoes = numero("CARGA_CONEXOES", carga.conexoes);
const p95Ms = numero("CARGA_P95_MS", carga.p95Ms);
const maxErrosPct = numero("CARGA_MAX_ERROS_PCT", carga.maxErrosPct);

if (!process.env.ALVO_URL) throw new Error("Falta ALVO_URL, por exemplo http://127.0.0.1:3000");
const url = new URL(carga.caminho, process.env.ALVO_URL);
const opcoes = {
  method: carga.metodo,
  headers: carga.corpo ? { "content-type": "application/json" } : {},
  body: carga.corpo ? JSON.stringify(carga.corpo) : undefined,
};

const tempos = [];
let erros = 0;
const fim = performance.now() + segundos * 1000;

async function cliente() {
  while (performance.now() < fim) {
    const inicio = performance.now();
    try {
      const resposta = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(10_000) });
      await resposta.arrayBuffer();
      if (!resposta.ok) erros++;
    } catch {
      erros++;
    }
    tempos.push(performance.now() - inicio);
  }
}
await Promise.all(Array.from({ length: conexoes }, cliente));

if (tempos.length === 0) throw new Error("Nenhuma requisição foi feita: confira segundos e conexões");
tempos.sort((a, b) => a - b);
const percentil = (p) => tempos[Math.ceil(tempos.length * p) - 1];
const errosPct = (erros / tempos.length) * 100;

console.log(`${carga.metodo} ${url}: ${conexoes} conexões por ${segundos} s`);
console.log(`requisições: ${tempos.length} (${Math.round(tempos.length / segundos)}/s)`);
console.log(`p50 ${percentil(0.5).toFixed(1)} ms, p95 ${percentil(0.95).toFixed(1)} ms (limite ${p95Ms} ms)`);
console.log(`erros: ${errosPct.toFixed(2)}% (limite ${maxErrosPct}%)`);

if (percentil(0.95) > p95Ms || errosPct > maxErrosPct) {
  console.error("REPROVADO: passou do limite");
  process.exit(1);
}
console.log("APROVADO");
