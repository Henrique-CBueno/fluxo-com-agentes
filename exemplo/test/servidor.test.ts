import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { setTimeout as esperar } from "node:timers/promises";
import { criarEvento, logEmArquivo, type Evento } from "../src/log.ts";
import { criarServidor, type Opcoes } from "../src/servidor.ts";

async function subir(t: TestContext, opcoes: Partial<Opcoes> = {}) {
  const eventos: Evento[] = [];
  const servidor = criarServidor({ registrar: (e) => eventos.push(e), ...opcoes });
  servidor.listen(0, "127.0.0.1");
  await once(servidor, "listening");
  t.after(() => {
    servidor.close();
    servidor.closeAllConnections();
  });
  const url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const comprar = (corpo: string) => fetch(`${url}/checkout`, { method: "POST", body: corpo });
  return { url, eventos, comprar };
}

const pedido = (cupom?: string) =>
  JSON.stringify({ itens: [{ sku: "camiseta", quantidade: 1 }], cupom });

test("CA10: checkout responde 200, 400, 413 e 422 conforme o caso", async (t) => {
  const { comprar, eventos } = await subir(t);

  const certo = await comprar(pedido("BUENO10"));
  assert.equal(certo.status, 200);
  assert.deepEqual(await certo.json(), {
    subtotalCentavos: 5_990,
    descontoCentavos: 599,
    totalCentavos: 5_391,
  });

  const casos: [string, number, string][] = [
    ["{quebrado", 400, "pedido_invalido"],
    [pedido("NAOEXISTE"), 422, "cupom_invalido"],
    [pedido("x".repeat(10_000)), 413, "pedido_grande_demais"],
  ];
  for (const [corpo, status, erro] of casos) {
    const resposta = await comprar(corpo);
    assert.equal(resposta.status, status);
    assert.deepEqual(await resposta.json(), { erro });
  }
  assert.deepEqual(
    eventos.map((e) => [e.level, e.message]),
    [
      ["info", "requisição respondida com 200"],
      ["warn", "requisição respondida com 400"],
      ["warn", "requisição respondida com 422"],
      ["warn", "requisição respondida com 413"],
    ],
  );
});

test("CA10: a validade do cupom usa o relógio do servidor", async (t) => {
  const { comprar } = await subir(t, { agora: () => new Date("2025-12-20T00:00:00Z") });
  assert.equal((await comprar(pedido("NATAL2025"))).status, 200);
});

test("CA11: erro inesperado vira 500 sem detalhe para o cliente e com stack no log", async (t) => {
  const { url, eventos } = await subir(t, { erroDeProposito: true });
  const traceId = "0af7651916cd43dd8448eb211c80319c";
  const resposta = await fetch(`${url}/erro-de-proposito`, {
    headers: { traceparent: `00-${traceId}-b7ad6b7169203331-01` },
  });

  assert.equal(resposta.status, 500);
  assert.equal(resposta.headers.get("x-trace-id"), traceId);
  assert.deepEqual(await resposta.json(), { erro: "erro_interno", trace_id: traceId });

  const [evento] = eventos;
  assert.equal(evento?.level, "error");
  assert.equal(evento?.message, "falha ao atender a requisição");
  assert.equal(evento?.trace_id, traceId);
  assert.equal(evento?.["error.type"], "TypeError");
  assert.match(evento?.["error.message"] ?? "", /undefined/);
  assert.match(evento?.["error.stack_trace"] ?? "", /quebrarDeProposito/);
});

test("CA11: a rota de erro só existe quando ligada", async (t) => {
  const { url } = await subir(t);
  const resposta = await fetch(`${url}/erro-de-proposito`);
  assert.equal(resposta.status, 404);
  assert.deepEqual(await resposta.json(), { erro: "rota_nao_encontrada" });
});

test("CA12: a raiz lista as rotas públicas", async (t) => {
  const { url } = await subir(t);
  const resposta = await fetch(url);
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), {
    app: "checkout",
    rotas: ["POST /checkout", "GET /saude"],
  });
});

test("CA12: toda resposta leva cabeçalhos de segurança e um trace_id novo", async (t) => {
  const { url } = await subir(t);
  const resposta = await fetch(`${url}/saude?x=1`, { headers: { traceparent: "lixo" } });
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), { ok: true });
  assert.match(resposta.headers.get("x-trace-id") ?? "", /^[0-9a-f]{32}$/);
  assert.match(resposta.headers.get("content-type") ?? "", /^application\/json/);
  assert.match(resposta.headers.get("content-security-policy") ?? "", /default-src 'none'/);
  assert.equal(resposta.headers.get("x-content-type-options"), "nosniff");
  assert.equal(resposta.headers.get("cache-control"), "no-store");
  assert.equal(resposta.headers.get("cross-origin-resource-policy"), "same-origin");
  assert.match(resposta.headers.get("permissions-policy") ?? "", /camera=\(\)/);
});

test("CA13: o log é uma linha JSON por evento, no formato combinado", async (t) => {
  const pasta = await mkdtemp(join(tmpdir(), "checkout-"));
  t.after(() => rm(pasta, { recursive: true }));
  const arquivo = join(pasta, "logs", "app.log");

  const registrar = logEmArquivo(arquivo);
  registrar(criarEvento("info", "tudo certo", "a".repeat(32)));
  registrar(criarEvento("error", "quebrou", "b".repeat(32), "texto\ncom quebra"));

  let linhas: string[] = [];
  for (let i = 0; i < 50 && linhas.length < 3; i++) {
    await esperar(20);
    linhas = (await readFile(arquivo, "utf8").catch(() => "")).split("\n");
  }
  assert.equal(linhas.length, 3);
  const [info, erro] = linhas.slice(0, 2).map((l) => JSON.parse(l));
  assert.deepEqual(Object.keys(info), ["@timestamp", "level", "message", "service", "trace_id"]);
  assert.equal(info.service, "checkout");
  assert.ok(!Number.isNaN(Date.parse(info["@timestamp"])));
  assert.equal(erro["error.type"], "Error");
  assert.equal(erro["error.message"], "texto\ncom quebra");
  assert.match(erro["error.stack_trace"], /^Error: texto/);
});
