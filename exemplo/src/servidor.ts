import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { fecharPedido } from "./checkout.ts";
import { criarEvento, type Registrar } from "./log.ts";

export type Opcoes = {
  registrar: Registrar;
  /** Liga GET /erro-de-proposito, para ter o que ver na etapa 4. Nunca ligue em produção. */
  erroDeProposito?: boolean;
  agora?: () => Date;
};

type Resposta = { status: number; corpo: unknown };

const ROTAS = ["POST /checkout", "GET /saude"];
const LIMITE_DO_CORPO = 10_000;
const CABECALHOS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'; form-action 'none'",
  "cross-origin-resource-policy": "same-origin",
  "permissions-policy": "camera=(), geolocation=(), microphone=()",
  "x-content-type-options": "nosniff",
};

/** Reaproveita o trace do cabeçalho W3C traceparent; sem ele, cria um. */
function lerTraceId(req: IncomingMessage): string {
  const recebido = /^00-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/.exec(
    String(req.headers.traceparent),
  );
  return recebido?.[1] ?? randomBytes(16).toString("hex");
}

async function lerCorpo(req: IncomingMessage): Promise<string | undefined> {
  const partes: Buffer[] = [];
  let tamanho = 0;
  for await (const parte of req) {
    tamanho += parte.length;
    // Continua lendo sem guardar, para a resposta 413 chegar ao cliente.
    if (tamanho <= LIMITE_DO_CORPO) partes.push(parte);
  }
  return tamanho > LIMITE_DO_CORPO ? undefined : Buffer.concat(partes).toString("utf8");
}

function lerJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

async function checkout(req: IncomingMessage, agora: Date): Promise<Resposta> {
  const texto = await lerCorpo(req);
  if (texto === undefined) return { status: 413, corpo: { erro: "pedido_grande_demais" } };

  const resultado = fecharPedido(lerJson(texto), agora);
  if (resultado.ok) return { status: 200, corpo: resultado.resumo };
  return {
    status: resultado.erro === "pedido_invalido" ? 400 : 422,
    corpo: { erro: resultado.erro },
  };
}

function quebrarDeProposito(): never {
  const pedido = JSON.parse('{"itens":[]}') as { cupom: { codigo: string } };
  throw new Error(pedido.cupom.codigo);
}

async function rotear(req: IncomingMessage, opcoes: Opcoes): Promise<Resposta> {
  const rota = `${req.method} ${req.url?.split("?")[0]}`;
  if (rota === "POST /checkout") return checkout(req, opcoes.agora?.() ?? new Date());
  if (rota === "GET /") return { status: 200, corpo: { app: "checkout", rotas: ROTAS } };
  if (rota === "GET /saude") return { status: 200, corpo: { ok: true } };
  if (rota === "GET /erro-de-proposito" && opcoes.erroDeProposito) return quebrarDeProposito();
  return { status: 404, corpo: { erro: "rota_nao_encontrada" } };
}

export function criarServidor(opcoes: Opcoes): Server {
  const servidor = createServer(async (req, res) => {
    const traceId = lerTraceId(req);
    let resposta: Resposta;
    try {
      resposta = await rotear(req, opcoes);
      const nivel = resposta.status >= 400 ? "warn" : "info";
      opcoes.registrar(criarEvento(nivel, `requisição respondida com ${resposta.status}`, traceId));
    } catch (erro) {
      opcoes.registrar(criarEvento("error", "falha ao atender a requisição", traceId, erro));
      resposta = { status: 500, corpo: { erro: "erro_interno", trace_id: traceId } };
    }
    res.writeHead(resposta.status, { ...CABECALHOS, "x-trace-id": traceId });
    res.end(JSON.stringify(resposta.corpo));
  });
  servidor.requestTimeout = 10_000;
  return servidor;
}
