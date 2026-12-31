export type Cupom = {
  codigo: string;
  tipo: "percentual" | "fixo";
  /** Percentual inteiro (10 = 10%) ou valor em centavos. */
  valor: number;
  minimoCentavos: number;
  /** Instante em que o cupom deixa de valer. */
  expiraEm: string;
};

export type MotivoDaRecusa = "cupom_invalido" | "cupom_expirado" | "pedido_abaixo_do_minimo";

export type ResultadoDoCupom =
  { ok: true; descontoCentavos: number } | { ok: false; motivo: MotivoDaRecusa };

export function calcularDesconto(
  cupom: Cupom | undefined,
  subtotalCentavos: number,
  agora: Date,
): ResultadoDoCupom {
  if (!cupom) return { ok: false, motivo: "cupom_invalido" };
  if (agora >= new Date(cupom.expiraEm)) return { ok: false, motivo: "cupom_expirado" };
  if (subtotalCentavos < cupom.minimoCentavos) {
    return { ok: false, motivo: "pedido_abaixo_do_minimo" };
  }

  const desconto =
    cupom.tipo === "percentual" ? Math.floor((subtotalCentavos * cupom.valor) / 100) : cupom.valor;
  return { ok: true, descontoCentavos: Math.min(desconto, subtotalCentavos) };
}
