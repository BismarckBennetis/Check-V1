"use strict";

const fs = require("node:fs");
const path = require("node:path");

function medir() {
    const raiz = document.documentElement;
    const calendario = document.querySelector("#calendario-atual");
    const dias = [...(calendario?.querySelectorAll(".calendario-dia") || [])];
    const ano = Number(calendario?.dataset.ano);
    const mes = Number(calendario?.dataset.mes);
    const simbolo = document.querySelector(".logo-simbolo");
    const original = simbolo?.querySelector(".logo-simbolo-original");
    const reflexos = simbolo?.querySelector(".logo-reflexos");
    const estilo = document.body && getComputedStyle(document.body);
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animacao = simbolo?.getAnimations({ subtree: true })
        .find(item => item.animationName === "check-logo-corrente");
    const asset = performance.getEntriesByType("resource")
        .find(item => new URL(item.name).pathname === "/mobile-prontidao.js");

    return {
        mobile: matchMedia("(max-width: 652px)").matches,
        viewport: [innerWidth, innerHeight],
        scriptCarregado: Boolean(asset && asset.responseEnd > 0),
        visivel: estilo?.visibility === "visible" && Number(estilo.opacity) > 0,
        pendente: raiz.classList.contains("check-inicio-pendente"),
        contingencia: raiz.classList.contains("check-logo-estatico"),
        calendarioCompleto: ano > 0 && mes >= 0 && mes < 12 &&
            Boolean(calendario.querySelector(".calendario-titulo")?.textContent.trim()) &&
            calendario.querySelector(".calendario-dias-semana").children.length === 7 &&
            dias.length === new Date(ano, mes + 1, 0).getDate() &&
            dias.every((dia, i) => Number(dia.textContent) === i + 1),
        dadosInicializados: Boolean(window.CheckData && window.CheckClock?.obterEstado() &&
            document.querySelector(".financeiro-progresso")?.hasAttribute("aria-valuenow")),
        logoVisivel: Boolean(original?.naturalWidth && (reduzido
            ? getComputedStyle(original).opacity === "1"
            : reflexos && getComputedStyle(reflexos).display !== "none")),
        reduzido,
        animacaoMs: animacao?.playState === "running" ? animacao.currentTime : null
    };
}

async function executar(porta, pasta) {
    const resposta = await fetch(`http://127.0.0.1:${porta}/json/list`, {
        redirect: "error", signal: AbortSignal.timeout(2000)
    });
    if (!resposta.ok) throw new Error("DevTools indisponivel.");
    const alvos = (await resposta.json()).filter(alvo =>
        alvo.type === "page" && /^https:\/\/localhost\/(?:index\.html)?(?:[#?].*)?$/.test(alvo.url));
    if (alvos.length !== 1) throw new Error("WebView inicial ausente ou ambigua.");
    const endpoint = new URL(alvos[0].webSocketDebuggerUrl);
    if (endpoint.protocol !== "ws:" || endpoint.port !== porta ||
        !["localhost", "127.0.0.1"].includes(endpoint.hostname) ||
        !endpoint.pathname.startsWith("/devtools/page/")) {
        throw new Error("Endpoint CDP divergente.");
    }
    endpoint.hostname = "127.0.0.1";
    const ws = new WebSocket(endpoint);
    let id = 0;
    const comandos = new Map();
    ws.addEventListener("message", evento => {
        const msg = JSON.parse(evento.data);
        comandos.get(msg.id)?.(msg);
    });
    function enviar(method, params) {
        return new Promise((resolve, reject) => {
            const atual = ++id;
            const timer = setTimeout(() => {
                comandos.delete(atual);
                reject(new Error("Timeout CDP: " + method));
            }, 2000);
            comandos.set(atual, msg => {
                clearTimeout(timer);
                comandos.delete(atual);
                if (msg.error || msg.result?.exceptionDetails) reject(new Error("Falha CDP: " + method));
                else resolve(msg.result);
            });
            ws.send(JSON.stringify({ id: atual, method, params }));
        });
    }
    try {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Timeout da conexao CDP")), 2000);
            ws.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
            ws.addEventListener("error", () => { clearTimeout(timer); reject(new Error("Conexao CDP falhou")); }, { once: true });
        });
        const expression = `(async () => {
            const medir = ${medir.toString()};
            const antes = medir();
            await new Promise(resolve => {
                const inicio = performance.now();
                function quadro() {
                    if (performance.now() - inicio >= 150) resolve();
                    else requestAnimationFrame(quadro);
                }
                requestAnimationFrame(quadro);
            });
            return { antes, depois: medir() };
        })()`;
        const { result } = await enviar("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        const { antes, depois } = result.value;
        const animacaoPreservada = depois.reduzido
            ? depois.animacaoMs === null && depois.logoVisivel
            : Number.isFinite(antes.animacaoMs) && depois.animacaoMs > antes.animacaoMs;
        const aprovado = depois.mobile && depois.scriptCarregado && depois.visivel &&
            !depois.pendente && !depois.contingencia && depois.calendarioCompleto &&
            depois.dadosInicializados && depois.logoVisivel && animacaoPreservada;
        fs.writeFileSync(path.join(pasta, "cdp.json"),
            JSON.stringify({ aprovado, animacaoPreservada, antes, depois }, null, 2), { flag: "wx" });
        if (!aprovado) process.exitCode = 1;
    } finally {
        ws.close();
    }
}

const [, , porta, pasta] = process.argv;
if (!/^\d{1,5}$/.test(porta) || !pasta) throw new Error("Informe a porta ADB local e a pasta de evidencias.");
executar(porta, pasta).catch(erro => {
    console.error(erro.message);
    process.exitCode = 2;
});
