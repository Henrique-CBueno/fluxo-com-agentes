import type { Cupom } from "./cupom.ts";

// Dados fixos para o exemplo caber em poucos arquivos. No app de verdade, vêm do banco.
export const precos: ReadonlyMap<string, number> = new Map([
  ["camiseta", 5_990],
  ["caneca", 3_990],
  ["adesivo", 333],
]);

const lista: Cupom[] = [
  {
    codigo: "BUENO10",
    tipo: "percentual",
    valor: 10,
    minimoCentavos: 0,
    expiraEm: "2099-01-01T00:00:00Z",
  },
  {
    codigo: "MENOS50",
    tipo: "fixo",
    valor: 5_000,
    minimoCentavos: 0,
    expiraEm: "2099-01-01T00:00:00Z",
  },
  {
    codigo: "ACIMA100",
    tipo: "fixo",
    valor: 2_000,
    minimoCentavos: 10_000,
    expiraEm: "2099-01-01T00:00:00Z",
  },
  {
    codigo: "NATAL2025",
    tipo: "percentual",
    valor: 20,
    minimoCentavos: 0,
    expiraEm: "2025-12-26T03:00:00Z",
  },
];

export const cupons: ReadonlyMap<string, Cupom> = new Map(lista.map((c) => [c.codigo, c]));
