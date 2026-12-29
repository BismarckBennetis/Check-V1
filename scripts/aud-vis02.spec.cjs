const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

for (const [cenario, cpu] of [["normal", 1], ["cpu-4x", 4]]) {
    for (const variante of ["antes", "depois"]) {
        test(`VIS-02 ${cenario} ${variante}`, async ({ page, context }, info) => {
            const base = path.join(process.env.VIS02_DIR, info.project.name, cenario, variante);
            fs.mkdirSync(base, { recursive: true });
            const pasta = fs.mkdtempSync(path.join(base, "execucao-"));
            fs.mkdirSync(pasta, { recursive: true });
            const cdp = await context.newCDPSession(page);
            const quadros = [];
            let erroCaptura = null;
            const errosPagina = [];
            page.on("pageerror", erro => errosPagina.push(erro.message));
            await page.emulateMedia({ reducedMotion: "no-preference" });
            await page.route("**/mobile-prontidao.js", async route => {
                const response = await route.fetch();
                if (variante === "antes") await route.fulfill({ response, body: "" });
                else await route.fulfill({ response });
            });
            await page.addInitScript(() => {
                const amostras = [];
                window.__vis02 = { amostras, origem: performance.timeOrigin };
                const text = el => el?.textContent.trim() || "";
                function visivel(el) {
                    if (!el?.getClientRects().length) return false;
                    for (let no = el; no; no = no.parentElement) {
                        const estilo = getComputedStyle(no);
                        if (estilo.visibility !== "visible" || Number(estilo.opacity) === 0) return false;
                    }
                    return true;
                }
                function medir() {
                    const cabecalho = document.querySelector("header.cabecalho");
                    const calendario = document.querySelector("#calendario-atual");
                    const financeiro = document.querySelector(".card-financeiro");
                    const simbolo = cabecalho?.querySelector(".logo-simbolo");
                    const reflexo = simbolo?.querySelector(".logo-reflexos");
                    const animacao = simbolo?.querySelector(".logo-reflexos-giro")
                        ?.getAnimations({ subtree: true })
                        .find(a => a.animationName === "check-logo-corrente");
                    const camadas = ["base", "mascara", "reflexos"].every(nome =>
                        performance.getEntriesByName(
                            new URL(`imagens/logo-checkin-${nome}.webp`, location.href).href
                        ).some(recurso => recurso.responseEnd > 0 && recurso.responseStatus === 200));
                    const ano = Number(calendario?.dataset.ano);
                    const mes = Number(calendario?.dataset.mes);
                    const dias = [...(calendario?.querySelectorAll(".calendario-dia") || [])];
                    const grade = Number.isInteger(ano) && Number.isInteger(mes) &&
                        text(calendario.querySelector(".calendario-titulo")) !== "" &&
                        text(calendario.querySelector(".calendario-ano")) === String(ano) &&
                        calendario.querySelector(".calendario-dias-semana").children.length === 7 &&
                        dias.length === new Date(ano, mes + 1, 0).getDate() &&
                        dias.every((dia, i) => text(dia) === String(i + 1));
                    const painel = text(financeiro);
                    const dados = text(financeiro?.querySelector(".financeiro-progresso-percentual")) === "0%" &&
                        text(financeiro?.querySelector(".financeiro-indicador-prioritaria strong")) === "Nenhuma" &&
                        !/Prime Video|2\.500,00|1\.204,90|599,90/.test(painel);
                    const tela = [cabecalho, calendario, financeiro, document.querySelector("#navegacao-global")]
                        .map(visivel);
                    const logo = camadas && visivel(reflexo) &&
                        getComputedStyle(simbolo).backgroundImage.includes("logo-checkin-base.webp") &&
                        getComputedStyle(reflexo).maskImage.includes("logo-checkin-mascara.webp");
                    const t = performance.now();
                    amostras.push({
                        t, tela, logo, grade, dados, camadas,
                        animacao: animacao?.playState === "running" ? animacao.currentTime : null,
                        completa: tela.every(Boolean) && logo && grade && dados
                    });
                    requestAnimationFrame(medir);
                }
                requestAnimationFrame(medir);
            });
            cdp.on("Page.screencastFrame", evento => {
                cdp.send("Page.screencastFrameAck", { sessionId: evento.sessionId })
                    .catch(erro => { erroCaptura = erro.message; });
                try {
                    const arquivo = `quadro-${String(quadros.length + 1).padStart(5, "0")}.png`;
                    fs.writeFileSync(path.join(pasta, arquivo), Buffer.from(evento.data, "base64"));
                    quadros.push({ arquivo, timestamp: evento.metadata.timestamp });
                } catch (erro) {
                    erroCaptura = erro.message;
                }
            });
            let dados = { amostras: [], origem: null };
            try {
                await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
                await cdp.send("Page.enable");
                await cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
                await page.goto("/", { waitUntil: "commit" });
                await page.waitForFunction(() => {
                    const a = window.__vis02?.amostras || [];
                    const primeiro = a.find(e => e.completa && Number.isFinite(e.animacao));
                    const ultimo = a.at(-1);
                    return primeiro && ultimo.completa && ultimo.animacao > primeiro.animacao + 150;
                }, null, { timeout: 15000 });
            } finally {
                await cdp.send("Page.stopScreencast").catch(() => {});
                dados = await page.evaluate(() => window.__vis02 || { amostras: [], origem: null })
                    .catch(() => dados);
                const primeiro = dados.amostras.find(e => e.completa);
                const parciais = dados.amostras.filter(e => e.tela.some(Boolean) && !e.completa);
                const timestamps = quadros.filter(q => Number.isFinite(q.timestamp));
                const quadroCompleto = primeiro && timestamps.find(q => q.timestamp * 1000 >= dados.origem + primeiro.t);
                const resumo = {
                    projeto: info.project.name, cenario, variante, cpu,
                    primeiroCompletoRafMs: primeiro?.t ?? null,
                    primeiroQuadroAposRaf: quadroCompleto?.arquivo ?? null,
                    primeiroQuadroAposRafMs: quadroCompleto ? quadroCompleto.timestamp * 1000 - dados.origem : null,
                    amostrasParciais: parciais.length,
                    logoIncompleto: parciais.filter(e => e.tela[0] && !e.logo).length,
                    calendarioIncompleto: parciais.filter(e => e.tela[1] && !e.grade).length,
                    dadosNaoInicializados: parciais.filter(e => e.tela[2] && !e.dados).length,
                    animacaoAvancou: dados.amostras.some(e => primeiro && e.completa &&
                        Number.isFinite(primeiro.animacao) && e.animacao > primeiro.animacao + 150),
                    quadros: quadros.length, erroCaptura, errosPagina
                };
                for (const [nome, valor] of Object.entries({ resumo, eventos: dados, quadros })) {
                    fs.writeFileSync(path.join(pasta, nome + ".json"), JSON.stringify(valor, null, 2));
                }
                expect(resumo.erroCaptura).toBeNull();
                expect(resumo.errosPagina).toEqual([]);
                expect(resumo.primeiroQuadroAposRaf).not.toBeNull();
                expect(resumo.animacaoAvancou).toBe(true);
                if (variante === "depois") expect(resumo.amostrasParciais).toBe(0);
            }
        });
    }
}
