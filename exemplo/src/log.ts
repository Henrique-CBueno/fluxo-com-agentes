import { createWriteStream, mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type Evento = {
  "@timestamp": string;
  level: "info" | "warn" | "error";
  message: string;
  service: string;
  trace_id: string;
  "error.type"?: string;
  "error.message"?: string;
  "error.stack_trace"?: string;
};

export type Registrar = (evento: Evento) => void;

export function criarEvento(
  level: Evento["level"],
  message: string,
  traceId: string,
  erro?: unknown,
): Evento {
  const evento: Evento = {
    "@timestamp": new Date().toISOString(),
    level,
    message,
    service: "checkout",
    trace_id: traceId,
  };
  if (erro === undefined) return evento;

  const e = erro instanceof Error ? erro : new Error(String(erro));
  return {
    ...evento,
    "error.type": e.name,
    "error.message": e.message,
    "error.stack_trace": e.stack ?? "",
  };
}

/** Uma linha JSON por evento. Falha ao gravar log aparece no terminal e não derruba o checkout. */
export function logEmArquivo(caminho: string): Registrar {
  mkdirSync(dirname(caminho), { recursive: true });
  const saida = createWriteStream(caminho, { flags: "a" });
  saida.on("error", (e) => console.error(`Não consegui gravar em ${caminho}: ${e.message}`));
  return (evento) => void saida.write(`${JSON.stringify(evento)}\n`);
}
