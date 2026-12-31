import assert from "node:assert/strict";
import { test } from "node:test";
import { calcularDesconto, type Cupom } from "../src/cupom.ts";
import { fecharPedido } from "../src/checkout.ts";

// CA1 a CA8: os números são os critérios de aceite do README.
const AGORA = new Date("2026-06-01T12:00:00Z");
const fechar = (sku: string, quantidade: number, cupom?: string) =>
  fecharPedido({ itens: [{ sku, quantidade }], cupom }, AGORA);
const resumo = (subtotalCentavos: number, descontoCentavos: number) => ({
  ok: true,
  resumo: {
    subtotalCentavos,
    descontoCentavos,
    totalCentavos: subtotalCentavos - descontoCentavos,
  },
});

test("CA1: sem cupom, o total é a soma dos itens", () => {
  const itens = [
    { sku: "camiseta", quantidade: 2 },
    { sku: "caneca", quantidade: 1 },
  ];
  assert.deepEqual(fecharPedido({ itens }, AGORA), resumo(15_970, 0));
});

test("CA2: cupom percentual desconta e arredonda para baixo", () => {
  assert.deepEqual(fechar("camiseta", 1, "BUENO10"), resumo(5_990, 599));
  assert.deepEqual(fechar("adesivo", 1, "BUENO10"), resumo(333, 33));
});

test("CA3: cupom fixo nunca deixa o total negativo", () => {
  assert.deepEqual(fechar("camiseta", 1, "MENOS50"), resumo(5_990, 5_000));
  assert.deepEqual(fechar("caneca", 1, "MENOS50"), resumo(3_990, 3_990));
});

test("CA4: cupom vale até o instante anterior ao da expiração", () => {
  const cupom: Cupom = {
    codigo: "X",
    tipo: "fixo",
    valor: 100,
    minimoCentavos: 0,
    expiraEm: "2026-06-01T12:00:00Z",
  };
  const antes = new Date(AGORA.getTime() - 1);
  assert.deepEqual(calcularDesconto(cupom, 1_000, antes), { ok: true, descontoCentavos: 100 });
  assert.deepEqual(calcularDesconto(cupom, 1_000, AGORA), { ok: false, motivo: "cupom_expirado" });
  assert.deepEqual(fechar("caneca", 1, "NATAL2025"), { ok: false, erro: "cupom_expirado" });
});

test("CA5: cupom inexistente é recusado", () => {
  assert.deepEqual(fechar("caneca", 1, "NAOEXISTE"), { ok: false, erro: "cupom_invalido" });
  assert.deepEqual(fechar("caneca", 1, ""), { ok: false, erro: "cupom_invalido" });
});

test("CA6: pedido mínimo vale a partir do valor exato", () => {
  const cupom: Cupom = {
    codigo: "X",
    tipo: "fixo",
    valor: 100,
    minimoCentavos: 1_000,
    expiraEm: "2099-01-01T00:00:00Z",
  };
  assert.deepEqual(calcularDesconto(cupom, 1_000, AGORA), { ok: true, descontoCentavos: 100 });
  assert.deepEqual(fechar("camiseta", 1, "ACIMA100"), {
    ok: false,
    erro: "pedido_abaixo_do_minimo",
  });
  assert.deepEqual(fechar("camiseta", 2, "ACIMA100"), resumo(11_980, 2_000));
});

test("CA7: maiúsculas e espaços em volta do cupom não importam", () => {
  assert.deepEqual(fechar("camiseta", 1, "  bueno10 "), resumo(5_990, 599));
});

test("CA8: preço mandado pelo cliente é ignorado", () => {
  const itens = [{ sku: "camiseta", quantidade: 1, preco: 1, precoCentavos: 1 }];
  assert.deepEqual(fecharPedido({ itens }, AGORA), resumo(5_990, 0));
});

test("CA9: produto desconhecido e pedido malformado são recusados", () => {
  assert.deepEqual(fechar("foguete", 1), { ok: false, erro: "produto_desconhecido" });

  const item = { sku: "caneca", quantidade: 1 };
  const malformados = [
    undefined,
    null,
    "texto",
    {},
    { itens: "caneca" },
    { itens: [] },
    { itens: Array(51).fill(item) },
    { itens: [null] },
    { itens: [{ quantidade: 1 }] },
    { itens: [item, { sku: "caneca", quantidade: 0 }] },
    { itens: [{ sku: "caneca", quantidade: 1.5 }] },
    { itens: [{ sku: "caneca", quantidade: "1" }] },
    { itens: [{ sku: "caneca", quantidade: 100 }] },
    { itens: [item], cupom: 10 },
  ];
  for (const corpo of malformados) {
    assert.deepEqual(
      fecharPedido(corpo, AGORA),
      { ok: false, erro: "pedido_invalido" },
      JSON.stringify(corpo),
    );
  }
  assert.equal(fecharPedido({ itens: Array(50).fill(item) }, AGORA).ok, true);
  assert.equal(fechar("caneca", 99).ok, true);
});
