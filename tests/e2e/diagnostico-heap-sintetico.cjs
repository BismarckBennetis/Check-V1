// Execucao exclusiva pelo operador; fora do inventario *.spec.cjs.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');
const { avaliarHeap, estabilizar } = require('./support/estresse.cjs');
const root = path.resolve(__dirname, '../..');
const output = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !output.startsWith(path.join(root, 'test-evidence') + path.sep)) throw Error('Informe diretorio exclusivo em test-evidence/');
fs.mkdirSync(output); // Nunca reutilizar/sobrescrever evidencias anteriores.
const quantidade = 1000, itensPorObjeto = 128, passos = 3;
const report = { etapa: 'TEST-13.3.8', estado: 'iniciado', quantidadePorPasso: quantidade, itensPorObjeto,
    passos, limiteObjetosRetidos: quantidade * passos, intervaloAntesBlocoMs: 100, leiturasPorBloco: 3,
    modos: [], limite: 'Sintetico, sem aplicacao. Predicado matematico nao prova validade estatistica. Objetos positivos limitados; bytes reais dependem de V8. Ordem fixa e GC/CDP interferem.' };
const save = () => fs.writeFileSync(path.join(output, 'resultado.json'), JSON.stringify(report, null, 2));
async function operar(page, modo, passo) {
    return page.evaluate(({ modo, passo, quantidade, itensPorObjeto }) => {
        let checksum = 0;
        if (modo !== 'ocioso') {
            const lote = Array.from({ length: quantidade }, (_, i) => ({ indice: passo * quantidade + i,
                dados: Array(itensPorObjeto).fill(passo * quantidade + i) }));
            for (const item of lote) checksum += item.dados[0];
            if (modo === 'retencao') window.__raizSintetica.push(lote);
            // No transitorio, lote sai de escopo; retornar somente escalares.
        }
        return { checksum, retidos: window.__raizSintetica.reduce((n, lote) => n + lote.length, 0) };
    }, { modo, passo, quantidade, itensPorObjeto });
}
async function medir(page, cdp, etapa) {
    // Tres leituras adjacentes pos-GC, como medirBloco oficial. Nao usar seu
    // monitor, que depende de CheckClock/dados reais da aplicacao.
    await new Promise(resolve => setTimeout(resolve, 100));
    const inicio = performance.now(), leituras = [];
    for (let i = 0; i < 3; i++) {
        await estabilizar(page);
        await cdp.send('HeapProfiler.collectGarbage');
        const heap = await cdp.send('Runtime.getHeapUsage');
        const dom = await cdp.send('Memory.getDOMCounters');
        leituras.push({ heapBytes: heap.usedSize, nos: dom.nodes, documentos: dom.documents,
            listeners: dom.jsEventListeners, timestampRunner: Date.now() });
    }
    return { etapa, leituras, custoMs: performance.now() - inicio };
}
async function main() {
    const browser = await chromium.launch({ headless: true });
    report.browser = browser.version();
    try {
        for (const modo of ['ocioso', 'transitorio', 'retencao']) {
            const context = await browser.newContext({ viewport: { width: 390, height: 844 },
                isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce' });
            const caso = { modo, estado: 'iniciado', operacoes: [], blocos: [], expectativa: modo === 'retencao'
                ? 'Crescimento durante retencao; queda apos liberar raiz' : 'Sem retencao deliberada; variacao residual possivel' };
            report.modos.push(caso); save();
            try {
                const page = await context.newPage();
                await page.goto('about:blank');
                await page.evaluate(() => { window.__raizSintetica = []; });
                const cdp = await context.newCDPSession(page);
                try {
                    // Aquecimento identico dos caminhos sinteticos em cada contexto.
                    await operar(page, 'transitorio', 0);
                    await operar(page, 'retencao', 0);
                    await page.evaluate(() => { window.__raizSintetica = []; });
                    caso.blocos.push(await medir(page, cdp, 'referencia'));
                    for (let passo = 1; passo <= passos; passo++) {
                        caso.operacoes.push({ passo, timestampRunner: Date.now(), ...await operar(page, modo, passo) });
                        caso.blocos.push(await medir(page, cdp, 'passo-' + passo)); save();
                    }
                    caso.analiseCrescimento = avaliarHeap(caso.blocos);
                    await page.evaluate(() => { window.__raizSintetica = []; });
                    caso.blocos.push(await medir(page, cdp, 'apos-liberacao-1'));
                    // Mesmo marco sem nova operacao em todos os controles.
                    caso.blocos.push(await medir(page, cdp, 'apos-liberacao-2'));
                    caso.analiseTrajetoriaCompleta = avaliarHeap(caso.blocos);
                    const minimo = b => Math.min(...b.leituras.map(l => l.heapBytes));
                    caso.recuperacao = { referencia: minimo(caso.blocos[0]), antesLiberacao: minimo(caso.blocos[3]),
                        aposLiberacao: minimo(caso.blocos.at(-1)),
                        quedaBytes: minimo(caso.blocos[3]) - minimo(caso.blocos.at(-1)),
                        residualVsReferencia: minimo(caso.blocos.at(-1)) - minimo(caso.blocos[0]) };
                    caso.estado = 'concluido'; save();
                } finally { await cdp.detach(); }
            } finally { await context.close(); }
        }
        report.estado = 'concluido';
    } finally { await browser.close(); }
}
main().catch(e => { report.estado = 'inconclusivo'; report.erro = e.stack; process.exitCode = 1; })
    .finally(() => { save(); console.log(path.join(output, 'resultado.json')); });
