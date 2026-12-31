import { cupons, precos } from "./catalogo.ts";
import { calcularDesconto, type MotivoDaRecusa } from "./cupom.ts";

type Item = { sku: string; quantidade: number };
type Pedido = { itens: Item[]; cupom?: string };

export type Resumo = { subtotalCentavos: number; descontoCentavos: number; totalCentavos: number };
export type Resultado =
  | { ok: true; resumo: Resumo }
  | { ok: false; erro: MotivoDaRecusa | "pedido_invalido" | "produto_desconhecido" };

const MAXIMO_DE_ITENS = 50;
const QUANTIDADE_MAXIMA = 99;

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

function ehItem(valor: unknown): valor is Item {
  if (!ehObjeto(valor) || typeof valor.sku !== "string") return false;
  const quantidade = valor.quantidade;
  return (
    Number.isInteger(quantidade) &&
    Number(quantidade) >= 1 &&
    Number(quantidade) <= QUANTIDADE_MAXIMA
  );
}

function ehPedido(corpo: unknown): corpo is Pedido {
  if (!ehObjeto(corpo) || !Array.isArray(corpo.itens)) return false;
  if (corpo.itens.length < 1 || corpo.itens.length > MAXIMO_DE_ITENS) return false;
  if (corpo.cupom !== undefined && typeof corpo.cupom !== "string") return false;
  return corpo.itens.every(ehItem);
}

/** Preço e desconto saem do servidor; o que o cliente mandar além de sku e quantidade é ignorado. */
export function fecharPedido(corpo: unknown, agora: Date): Resultado {
  if (!ehPedido(corpo)) return { ok: false, erro: "pedido_invalido" };

  let subtotalCentavos = 0;
  for (const item of corpo.itens) {
    const preco = precos.get(item.sku);
    if (preco === undefined) return { ok: false, erro: "produto_desconhecido" };
    subtotalCentavos += preco * item.quantidade;
  }

  let descontoCentavos = 0;
  if (corpo.cupom !== undefined) {
    const cupom = cupons.get(corpo.cupom.trim().toUpperCase());
    const resultado = calcularDesconto(cupom, subtotalCentavos, agora);
    if (!resultado.ok) return { ok: false, erro: resultado.motivo };
    descontoCentavos = resultado.descontoCentavos;
  }

  const totalCentavos = subtotalCentavos - descontoCentavos;
  return { ok: true, resumo: { subtotalCentavos, descontoCentavos, totalCentavos } };
}
