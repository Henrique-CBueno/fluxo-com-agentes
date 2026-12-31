// Roda os casos de cupom.json contra o servidor de verdade. Os casos vêm da spec e são escritos
// antes do código: quem implementa não mexe neles para fazer passar.
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { criarServidor } from "../src/servidor.ts";

type Caso = { nome: string; pedido: unknown; espera: Record<string, unknown> };

const casos: Caso[] = JSON.parse(await readFile(new URL("cupom.json", import.meta.url), "utf8"));
if (casos.length === 0) throw new Error("Nenhum caso em evals/cupom.json");

const servidor = criarServidor({ registrar: () => {} });
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const { port } = servidor.address() as AddressInfo;

let falhas = 0;
for (const caso of casos) {
  const resposta = await fetch(`http://127.0.0.1:${port}/checkout`, {
    method: "POST",
    body: JSON.stringify(caso.pedido),
  });
  const corpo = (await resposta.json()) as Record<string, unknown>;
  const obtido: Record<string, unknown> = { ...corpo, status: resposta.status };
  const passou = Object.entries(caso.espera).every(([campo, valor]) => obtido[campo] === valor);
  if (!passou) falhas++;
  console.log(`${passou ? "ok    " : "FALHOU"} ${caso.nome}`);
  if (!passou)
    console.log(
      `       esperado ${JSON.stringify(caso.espera)}\n       obtido   ${JSON.stringify(obtido)}`,
    );
}
servidor.close();
servidor.closeAllConnections();

console.log(`\n${casos.length - falhas} de ${casos.length} evals passaram`);
process.exitCode = falhas ? 1 : 0;
