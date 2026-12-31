// Sobe o app descrito em app.config.json, espera ficar de pé, roda um comando e derruba o app.
// Uso: node qualidade/com-app.mjs <comando> [argumentos]
// O app recebe a porta pela variável PORT. O comando recebe o endereço em ALVO_URL.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { setTimeout as esperar } from "node:timers/promises";

const config = JSON.parse(await readFile(new URL("app.config.json", import.meta.url), "utf8"));
const porta = Number(process.env.PORTA ?? config.porta);
const alvo = `http://127.0.0.1:${porta}`;
const [comando, ...argumentos] = process.argv.slice(2);
if (!comando) sair("Diga o comando a rodar com o app de pé.");

function sair(mensagem) {
  console.error(mensagem);
  process.exit(1);
}

const responde = () =>
  fetch(alvo + config.saude, { signal: AbortSignal.timeout(1000) }).then((r) => r.ok, () => false);
const ocupada = () =>
  fetch(alvo, { signal: AbortSignal.timeout(1000) }).then(() => true, () => false);

// Sem isto, o teste poderia medir outro programa que já estivesse na porta.
if (await ocupada()) sair(`Já tem algo respondendo em ${alvo}. Use outra porta: PORTA=3999`);

const app = spawn(config.comando[0], config.comando.slice(1), {
  env: { ...process.env, PORT: String(porta) },
  stdio: ["ignore", "ignore", "inherit"],
  detached: true,
});
let caiu = false;
app.on("error", (e) => {
  caiu = true;
  console.error(`Não consegui rodar "${config.comando.join(" ")}": ${e.message}`);
});
app.on("exit", () => (caiu = true));

// O app roda em grupo próprio: matar só o npm deixaria o node órfão.
function derrubar() {
  try {
    process.kill(-app.pid, "SIGTERM");
  } catch {
    // já saiu
  }
}
process.on("exit", derrubar);
for (const sinal of ["SIGINT", "SIGTERM"]) process.on(sinal, () => process.exit(130));

const prazo = Date.now() + 30_000;
while (!(await responde())) {
  if (caiu) sair("O app encerrou antes de responder.");
  if (Date.now() > prazo) sair(`O app não respondeu em ${alvo}${config.saude} em 30 s.`);
  await esperar(200);
}

const filho = spawn(comando, argumentos, { env: { ...process.env, ALVO_URL: alvo }, stdio: "inherit" });
filho.on("error", (e) => sair(`Não consegui rodar "${comando}": ${e.message}`));
const [codigo] = await once(filho, "exit");
if (caiu) sair("O app caiu durante o teste.");
process.exit(codigo ?? 1);
