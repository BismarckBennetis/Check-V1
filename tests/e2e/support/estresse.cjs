const { expect } = require("@playwright/test");

// Envelope anterior: maximo +0,088 MiB em memoria.json; resolucao de 0,001 MiB.
const LIMITE_HEAP_RESIDUAL_MIB = 0.089;

async function instalarMonitor(page) {
    await page.addInitScript(() => {
        const monitor = window.__estresse = { gravacoes: 0, eventosDados: 0, eventosTempo: 0,
            callbacksTempo: 0, picoTimersTempo: 0, timersTempo: new Set(), assinaturas: new Map() };
        const agendar = window.setTimeout.bind(window), cancelar = window.clearTimeout.bind(window);
        window.setTimeout = function (callback, atraso, ...args) {
            // Instrumentar apenas o callback do scheduler AT-01, sem acessar seu estado privado.
            const temporal = typeof callback === "function" && /atualizar\(["']minuto["']\)/.test(Function.prototype.toString.call(callback));
            let id;
            const executar = temporal ? function (...valores) {
                monitor.timersTempo.delete(id); monitor.callbacksTempo++;
                return callback.apply(this, valores);
            } : callback;
            id = agendar(executar, atraso, ...args);
            if (temporal) {
                monitor.timersTempo.add(id);
                monitor.picoTimersTempo = Math.max(monitor.picoTimersTempo, monitor.timersTempo.size);
            }
            return id;
        };
        window.clearTimeout = function (id) { monitor.timersTempo.delete(id); return cancelar(id); };
        const adicionar = EventTarget.prototype.addEventListener;
        const remover = EventTarget.prototype.removeEventListener;
        EventTarget.prototype.addEventListener = function (tipo, listener, opcoes) {
            if (this === window && tipo === "check:tempo-alterado" && listener) {
                const captura = typeof opcoes === "boolean" ? opcoes : !!opcoes?.capture;
                if (!monitor.assinaturas.has(listener)) monitor.assinaturas.set(listener, new Set());
                monitor.assinaturas.get(listener).add(captura);
            }
            return adicionar.call(this, tipo, listener, opcoes);
        };
        EventTarget.prototype.removeEventListener = function (tipo, listener, opcoes) {
            if (this === window && tipo === "check:tempo-alterado") {
                monitor.assinaturas.get(listener)?.delete(typeof opcoes === "boolean" ? opcoes : !!opcoes?.capture);
                if (monitor.assinaturas.get(listener)?.size === 0) monitor.assinaturas.delete(listener);
            }
            return remover.call(this, tipo, listener, opcoes);
        };
        // Os listeners de medicao nao entram na contagem de assinaturas do produto.
        adicionar.call(window, "check:tempo-alterado", () => monitor.eventosTempo++);
        adicionar.call(window, "check:dados-alterados", () => monitor.eventosDados++);
        adicionar.call(window, "unhandledrejection", evento => { monitor.rejeicao = String(evento.reason); });
        const gravar = Storage.prototype.setItem;
        Storage.prototype.setItem = function (chave, valor) {
            const resultado = gravar.call(this, chave, valor);
            if (this === localStorage && String(chave).startsWith("check:dados:")) monitor.gravacoes++;
            return resultado;
        };
    });
}

async function estadoMonitor(page) {
    return page.evaluate(() => {
        const m = window.__estresse;
        return { gravacoes: m.gravacoes, eventosDados: m.eventosDados, eventosTempo: m.eventosTempo,
            callbacksTempo: m.callbacksTempo, timersTempo: m.timersTempo.size, picoTimersTempo: m.picoTimersTempo,
            assinaturasTempo: [...m.assinaturas.values()].reduce((s, v) => s + v.size, 0), rejeicao: m.rejeicao || null,
            data: window.CheckClock.obterEstado().dataLocal };
    });
}

async function estabilizar(page) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function medirRecursos(page, cdp, etapa) {
    await estabilizar(page);
    await cdp.send("HeapProfiler.collectGarbage");
    const heap = await cdp.send("Runtime.getHeapUsage");
    const dom = await cdp.send("Memory.getDOMCounters");
    return { etapa, heapBytes: heap.usedSize, nos: dom.nodes, documentos: dom.documents,
        listeners: dom.jsEventListeners, monitor: await estadoMonitor(page) };
}

// Tres leituras sem trabalho entre elas medem a dispersao do proprio coletor.
// A primeira tambem permite observar residuos transitorios; nenhuma e descartada.
async function medirBloco(page, cdp, etapa) {
    const leituras = [];
    for (let i = 0; i < 3; i++) leituras.push(await medirRecursos(page, cdp, etapa + "-gc" + (i + 1)));
    return { ...leituras.at(-1), etapa, leituras };
}

function avaliarHeap(blocos) {
    const faixas = blocos.map(b => {
        const valores = b.leituras.map(l => l.heapBytes);
        return { etapa: b.etapa, minimo: Math.min(...valores), maximo: Math.max(...valores) };
    });
    // Dispersao de controle, fixada antes dos blocos de trabalho desta fase.
    const dispersaoControle = faixas[0].maximo - faixas[0].minimo;
    const incrementos = faixas.slice(1).map((f, i) => ({ etapa: f.etapa,
        minimoRetido: f.minimo - faixas[i].maximo }));
    const ultimos = incrementos.slice(-3);
    return { faixas, dispersaoControle, incrementos,
        sinalPersistente: ultimos.length === 3 && ultimos.every(i => i.minimoRetido > dispersaoControle),
        interpretacao: "Tres deslocamentos consecutivos entre faixas pos-GC, superiores a dispersao do controle: sinal para diagnostico, nao prova de vazamento nem estimativa estatistica." };
}

function compararRecursos(referencia, atual) {
    const leituras = atual.leituras || [atual];
    for (const chave of ["documentos", "listeners"]) {
        for (const leitura of leituras) expect.soft(leitura[chave], chave + ": estado equivalente").toBe(referencia[chave]);
    }
    expect.soft(Math.min(...leituras.map(l => l.nos)) - referencia.nos,
        "Nos adicionais persistem em todas as coletas consecutivas apos GC").toBeLessThanOrEqual(0);
    for (const leitura of leituras) {
        expect(leitura.monitor.timersTempo).toBe(1);
        expect(leitura.monitor.picoTimersTempo).toBe(1);
        expect(leitura.monitor.assinaturasTempo).toBe(referencia.monitor.assinaturasTempo);
        expect(leitura.monitor.rejeicao).toBeNull();
    }
}

module.exports = { instalarMonitor, estadoMonitor, estabilizar, medirRecursos, medirBloco, avaliarHeap, compararRecursos, LIMITE_HEAP_RESIDUAL_MIB };
