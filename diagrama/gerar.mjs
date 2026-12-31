#!/usr/bin/env node
// Gera fluxo.svg, fluxo.html, fluxo.png e fluxo-vertical.png a partir dos dados abaixo.
// Uso: node diagrama/gerar.mjs   (Node 18+; os PNG precisam do Chrome ou Chromium)
// Outro navegador: CHROME=/caminho/do/chrome node diagrama/gerar.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));

// ---------- conteúdo ----------
// linhas: PNG horizontal e SVG. largas: vertical, que tem mais largura por etapa.
const ETAPAS = [
  { nome: "Planejar", linhas: ["CLAUDE.md, rules, skills", "Graphify", "grill-with-docs → ADR", "Spec Kit → PRD e techspec", "Testes e evals antes"],
    largas: ["CLAUDE.md, rules, skills, Graphify", "grill-with-docs → ADR", "Spec Kit → PRD e techspec", "Testes e evals antes do código"] },
  { nome: "Construir", linhas: ["Orca distribui as tarefas", "Claude Code, Cursor, subagentes", "MCPs", "Lint e format em hook", "Sugere → pede → age sozinho"],
    largas: ["Orca distribui as tarefas", "Claude Code, Cursor, subagentes, MCPs", "Lint e format em hook", "Sugere → pede → age sozinho"] },
  { nome: "Garantir", linhas: ["Carga, complexidade", "Dependências, mutação", "Pentest, OWASP Top 10", "Outra IA revisa o PR", "GitHub Actions, changelog"],
    largas: ["Carga, complexidade, dependências, mutação", "Pentest, OWASP Top 10", "Outra IA revisa o PR", "GitHub Actions, changelog"] },
  { nome: "Operar", linhas: ["App gera log, trace e métrica", "Logs: Beats → Logstash →", "Elasticsearch → Kibana", "Agente lê os logs e abre issue"],
    largas: ["App gera log, trace e métrica", "Logs: Beats → Logstash → Elasticsearch → Kibana", "Agente lê os logs e abre issue"] },
  { nome: "Retroalimentar", linhas: ["Bug pontual: o agente corrige", "Todo merge atualiza a", "documentação e o contexto"],
    largas: ["Bug pontual: o agente corrige", "Todo merge atualiza documentação e contexto"] },
];
const DESCRICAO =
  "Fluxo em circuito com cinco etapas. " +
  ETAPAS.map((e, i) => `${i + 1} ${e.nome}: ${e.largas.join("; ")}.`).join(" ") +
  " Se reprovar na etapa 3, volta para a 2. Se passar, merge e deploy. Mudança de produto na etapa 5 volta para a 1, com spec nova.";

// ---------- aparência ----------
const COR = { noite: "#0A0D16", amarelo: "#FFD21F", claro: "#F6F2E4", apoio: "#B4BACB" };
const base64 = (arquivo) => readFileSync(join(AQUI, "fontes", arquivo)).toString("base64");
const ESTILO = `
@font-face{font-family:"Titulo Fluxo";font-weight:800;src:url(data:font/woff2;base64,${base64("titulo.woff2")}) format("woff2")}
@font-face{font-family:"Texto Fluxo";font-weight:600;src:url(data:font/woff2;base64,${base64("texto.woff2")}) format("woff2")}
.t{font-family:"Titulo Fluxo","Arial Narrow",Impact,sans-serif;font-weight:800}
.x{font-family:"Texto Fluxo",Arial,sans-serif;font-weight:600}`;

const escapa = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const texto = (x, y, s, { tam, cor = COR.claro, classe = "x", ancora = "start" }) =>
  `<text class="${classe}" x="${x}" y="${y}" font-size="${tam}" fill="${cor}" text-anchor="${ancora}">${escapa(s)}</text>`;
const trilho = (d) => `<path d="${d}" fill="none" stroke="${COR.amarelo}" stroke-width="12" stroke-linejoin="round"/>`;
const volta = (d) => `<path d="${d}" fill="none" stroke="${COR.claro}" stroke-width="6" stroke-dasharray="16 12"/>`;
// Ponta de seta em (x,y); graus: 0 direita, 90 baixo, 180 esquerda, 270 cima.
const seta = (x, y, graus, cor, t = 24) =>
  `<path d="M${-t} ${-t} L${t} 0 L${-t} ${t} Z" transform="translate(${x} ${y}) rotate(${graus})" fill="${cor}"/>`;
const no = (x, y, n, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${COR.amarelo}" stroke="${COR.noite}" stroke-width="10"/>` +
  texto(x, y + r * 0.44, String(n), { tam: r * 1.3, cor: COR.noite, classe: "t", ancora: "middle" });
const bloco = (x, y, etapa, { nome, linha, passo, campo = "linhas" }) =>
  texto(x, y, etapa.nome.toUpperCase(), { tam: nome, cor: COR.amarelo, classe: "t" }) +
  etapa[campo].map((l, i) => texto(x, y + passo * (i + 1) + 4, l, { tam: linha })).join("");
const moldura = (l, a, id, miolo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l} ${a}" width="${l}" height="${a}" role="img" aria-labelledby="${id}-t ${id}-d">
<title id="${id}-t">Meu fluxo com agentes, bueno_dev</title><desc id="${id}-d">${escapa(DESCRICAO)}</desc>
<style>${ESTILO}</style><rect width="${l}" height="${a}" fill="${COR.noite}"/>
${miolo.join("\n")}
</svg>`;

// ---------- horizontal: 1, 2, 3 em cima; 5 e 4 embaixo ----------
function horizontal() {
  const cima = 270, baixo = 745, esq = 60, dir = 1540, x = [130, 610, 1130], x4 = 960, x5 = 270;
  const t = { nome: 66, linha: 30, passo: 40 };
  return moldura(1600, 1060, "h", [
    texto(60, 100, "MEU FLUXO COM AGENTES", { tam: 92, classe: "t" }),
    texto(1540, 100, "bueno_dev", { tam: 40, cor: COR.amarelo, ancora: "end" }),
    trilho(`M${x[0]} ${cima} H${dir - 60} Q${dir} ${cima} ${dir} ${cima + 60} V${baixo - 60} Q${dir} ${baixo} ${dir - 60} ${baixo} H${x5}`),
    volta(`M${x5} ${baixo} H${esq + 60} Q${esq} ${baixo} ${esq} ${baixo - 60} V${cima + 60} Q${esq} ${cima} ${esq + 60} ${cima}`),
    volta(`M${x[2]} ${cima - 36} V${cima - 60} Q${x[2]} ${cima - 90} ${x[2] - 30} ${cima - 90} H${x[1] + 30} Q${x[1]} ${cima - 90} ${x[1]} ${cima - 60} V${cima - 74}`),
    seta(x[1], cima - 70, 90, COR.claro, 16),
    `<rect x="700" y="${cima - 114}" width="340" height="48" fill="${COR.noite}"/>`,
    texto(870, cima - 80, "Reprovou: volta para a 2", { tam: 30, ancora: "middle" }),
    seta(390, cima, 0, COR.amarelo), seta(890, cima, 0, COR.amarelo), seta(dir, 500, 90, COR.amarelo), seta(640, baixo, 180, COR.amarelo),
    seta(esq, 500, 270, COR.claro, 16),
    ...x.map((v, i) => no(v, cima, i + 1, 44) + bloco(v - 30, cima + 110, ETAPAS[i], t)),
    no(x4, baixo, 4, 44), bloco(x4 - 30, baixo + 110, ETAPAS[3], { ...t, passo: 38 }),
    no(x5, baixo, 5, 44), bloco(x5 - 30, baixo + 110, ETAPAS[4], { ...t, passo: 38 }),
    texto(1510, baixo - 28, "Passou: merge e deploy", { tam: 30, cor: COR.amarelo, ancora: "end" }),
    texto(90, baixo - 62, "Mudança de produto:", { tam: 30 }),
    texto(90, baixo - 26, "spec nova", { tam: 30 }),
  ]);
}

// ---------- vertical: trilho desce pela esquerda e volta pela direita ----------
function vertical() {
  const x = 90, dir = 1020, y = [215, 450, 685, 920, 1115], fim = 1290;
  const t = { nome: 62, linha: 33, passo: 39, campo: "largas" };
  return moldura(1080, 1350, "v", [
    texto(46, 108, "MEU FLUXO COM AGENTES", { tam: 84, classe: "t" }),
    texto(1034, 108, "bueno_dev", { tam: 38, cor: COR.amarelo, ancora: "end" }),
    trilho(`M${x} ${y[0]} V${y[4]}`),
    volta(`M${x} ${y[4]} V${fim - 50} Q${x} ${fim} ${x + 50} ${fim} H${dir - 50} Q${dir} ${fim} ${dir} ${fim - 50} V${y[0] + 50} Q${dir} ${y[0]} ${dir - 50} ${y[0]} H480`),
    seta(470, y[0], 180, COR.claro, 18), seta(dir, 600, 270, COR.claro, 18),
    volta(`M520 ${y[2]} H870 Q910 ${y[2]} 910 ${y[2] - 40} V${y[1] + 40} Q910 ${y[1]} 870 ${y[1]} H550`),
    seta(538, y[1], 180, COR.claro, 18),
    ...[0, 1, 2, 3].map((i) => seta(x, (y[i] + y[i + 1]) / 2, 90, COR.amarelo)),
    ...y.map((v, i) => no(x, v, i + 1, 44) + bloco(170, v + 22, ETAPAS[i], t)),
    texto(885, 600, "Reprovou:", { tam: 33, ancora: "end" }),
    texto(885, 638, "volta para a 2", { tam: 33, ancora: "end" }),
    texto(985, 863, "Passou: merge e deploy", { tam: 33, cor: COR.amarelo, ancora: "end" }),
    `<rect x="260" y="${fim - 24}" width="560" height="48" fill="${COR.noite}"/>`,
    texto(540, fim + 11, "Mudança de produto: spec nova na 1", { tam: 33, ancora: "middle" }),
  ]);
}

const h = horizontal();
const v = vertical();
writeFileSync(join(AQUI, "fluxo.svg"), h + "\n");
writeFileSync(join(AQUI, "fluxo.html"), `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Meu fluxo com agentes, bueno_dev</title>
<style>html{background:${COR.noite}}body{margin:0;min-height:100vh;display:grid;place-items:center}
svg{display:block;width:100%;height:auto;max-width:1600px}.v{display:none}
@media (max-width:800px){.h{display:none}.v{display:block}}</style></head>
<body><main><div class="h">${h}</div><div class="v">${v}</div></main></body></html>
`);

// ---------- PNG ----------
const chrome = [process.env.CHROME, "google-chrome", "chromium", "chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
  .filter(Boolean).find((c) => spawnSync(c, ["--version"]).status === 0);
if (!chrome) {
  console.error("SVG e HTML gerados. PNG não: não achei Chrome nem Chromium (use CHROME=/caminho).");
  process.exit(1);
}
const temp = mkdtempSync(join(tmpdir(), "fluxo-"));
try {
  for (const [svg, l, a, escala, saida] of [[h, 1600, 1060, 2, "fluxo.png"], [v, 1080, 1350, 1, "fluxo-vertical.png"]]) {
    const pagina = join(temp, "p.html");
    writeFileSync(pagina, `<!doctype html><meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>${svg}`);
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${join(temp, "perfil")}`,
      `--window-size=${l},${a}`, `--force-device-scale-factor=${escala}`, "--virtual-time-budget=2000",
      `--screenshot=${join(AQUI, saida)}`, pathToFileURL(pagina).href], { stdio: "ignore" });
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log("Gerados: fluxo.svg, fluxo.html, fluxo.png, fluxo-vertical.png");
