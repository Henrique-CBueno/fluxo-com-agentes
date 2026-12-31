import { logEmArquivo } from "./log.ts";
import { criarServidor } from "./servidor.ts";

const porta = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? "127.0.0.1";

const servidor = criarServidor({
  registrar: logEmArquivo(process.env.LOG_ARQUIVO ?? "logs/app.log"),
  erroDeProposito: process.env.ERRO_DE_PROPOSITO === "1",
});

servidor.listen(porta, host, () => console.log(`Checkout em http://${host}:${porta}`));

for (const sinal of ["SIGINT", "SIGTERM"] as const) {
  process.once(sinal, () => servidor.close());
}
