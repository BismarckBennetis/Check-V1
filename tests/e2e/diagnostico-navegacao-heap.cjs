// Operador inicia o servidor existente tests/e2e/server.cjs separadamente.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium, expect } = require('@playwright/test');
const { modulos, preparar } = require('./support/volume.cjs');
const { instalarMonitor, estadoMonitor, medirBloco, avaliarHeap, estabilizar } = require('./support/estresse.cjs');
const root = path.resolve(__dirname, '../..');
const opcoes = process.argv.slice(3);
if (opcoes.some(o => !['--invertida', '--snapshots', '--comparar-navegacao'].includes(o))) throw Error('Opcoes invalidas');
const compararNavegacao = opcoes.includes('--comparar-navegacao');
const snapshots = opcoes.includes('--snapshots');
if (compararNavegacao && snapshots) throw Error('Comparacao minima nao combina snapshots; executar series separadas');
const ordem = compararNavegacao ? (opcoes.includes('--invertida') ? ['cdp', 'atual'] : ['atual', 'cdp'])
    : opcoes.includes('--invertida') ? ['navegacao', 'ocioso'] : ['ocioso', 'navegacao'];
const output = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !output.startsWith(path.join(root, 'test-evidence') + path.sep)) throw Error('Informe diretorio exclusivo em test-evidence');
fs.mkdirSync(output);
const ciclos = 6, recuperacoes = 3, cadenciaMs = 5000;
const report = { etapa: compararNavegacao ? 'TEST-13.3.14' : snapshots ? 'TEST-13.3.13' : 'TEST-13.3.12', estado: 'iniciado', snapshots, compararNavegacao,
    serie: snapshots ? 'diagnostica-com-snapshots-nao-oficial' : 'sem-snapshots', ordem, ciclos, recuperacoes, cadenciaMs, carga: 900, modos: [],
    metodo: 'Referencia + seis ciclos + tres blocos de recuperacao, tres leituras pos-GC em cada bloco; sem CRUD na janela. Ordem registrada no relatorio; browser novo por modo.',
    interpretacaoPrevia: 'Usar avaliarHeap intacto e deltas observados; sinal nao prova vazamento. Plateau: examinar incrementos finais e dispersao, sem novo limiar de aprovacao. Recuperacao: queda e residual vs referencia, sem exigir retorno byte a byte. Sem inferencia estatistica em um par.' };
const save = () => fs.writeFileSync(path.join(output, 'resultado.json'), JSON.stringify(report, null, 2));
async function capturarHeap(cdp, caso, marco) {
    const arquivo = path.join(output, caso.modo + '-' + marco + '.heapsnapshot');
    const registro = { marco, arquivo: path.basename(arquivo), estado: 'iniciado', timestampRunner: Date.now(),
        identidade: 'Mesma pagina/processo/sessao CDP e tracking entre capturas; validar IDs sobreviventes na analise, nunca comparar IDs entre bracos.' };
    (caso.snapshots ||= []).push(registro); save();
    const fd = fs.openSync(arquivo, 'wx'), inicio = performance.now();
    let erroEscrita;
    const receber = ({ chunk }) => {
        if (erroEscrita) return;
        try {
            const bytes = Buffer.from(chunk, 'utf8');
            let offset = 0;
            while (offset < bytes.length) {
                const escritos = fs.writeSync(fd, bytes, offset, bytes.length - offset);
                if (!escritos) throw Error('Escrita de snapshot interrompida');
                offset += escritos;
            }
        } catch (e) { erroEscrita = e; }
    };
    cdp.on('HeapProfiler.addHeapSnapshotChunk', receber);
    try {
        await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
        if (erroEscrita) throw erroEscrita;
        registro.estado = 'concluido';
    } catch (e) { registro.estado = 'inconclusivo'; registro.erro = String(e); throw e; }
    finally {
        cdp.off('HeapProfiler.addHeapSnapshotChunk', receber);
        fs.closeSync(fd); registro.bytes = fs.statSync(arquivo).size;
        registro.custoMs = performance.now() - inicio; save();
    }
}
async function navegar(page) {
    for (const modulo of modulos) {
        await page.locator('#navegacao-global .botao-menu').filter({ hasText: modulo.nome }).tap();
        await expect.poll(() => page.locator(modulo.seletor).evaluate(el =>
            Math.abs(el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left) < 5 &&
            Number(getComputedStyle(el).opacity) > .98)).toBe(true);
    }
}
const minimo = b => Math.min(...b.leituras.map(l => l.heapBytes));
async function avaliarCDP(cdp, expression) {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true });
    if (r.exceptionDetails) throw Error('Avaliacao CDP falhou');
    return r.result.value;
}
async function navegarCDP(page, cdp) {
    for (const modulo of modulos) {
        const ponto = await avaliarCDP(cdp, `(() => {
            const b = [...document.querySelectorAll('#navegacao-global .botao-menu')].find(b => b.querySelector('.botao-texto')?.textContent.trim() === ${JSON.stringify(modulo.nome)});
            if (!b || b.disabled) return null;
            const r = b.getBoundingClientRect(), x = r.x + r.width/2, y = r.y + r.height/2;
            return r.width && r.height && b.contains(document.elementFromPoint(x,y)) ? {x,y} : null;
        })()`);
        if (!ponto) throw Error('Destino CDP nao acionavel: ' + modulo.id);
        // Mesmo touchscreen nativo do locator.tap, sem chamada direta a API da aplicacao.
        await page.touchscreen.tap(ponto.x, ponto.y);
        const limite = performance.now() + 5000;
        for (;;) {
            const pronto = await avaliarCDP(cdp, `(() => { const e=document.querySelector(${JSON.stringify(modulo.seletor)});
                return !!e && Math.abs(e.getBoundingClientRect().left-e.parentElement.getBoundingClientRect().left)<5 && Number(getComputedStyle(e).opacity)>.98; })()`);
            if (pronto) break;
            if (performance.now() >= limite) throw Error('Transicao CDP nao concluiu: ' + modulo.id);
            await new Promise(r => setTimeout(r, 100));
        }
    }
}
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
async function auditar(page, etapa) {
    const dados = await page.evaluate(ids => {
        const carga = {}, armazenamento = {}, renderizados = {};
        for (const id of ids) {
            const lista = window.CheckData.listar(id);
            const raw = localStorage.getItem('check:dados:' + id);
            const registros = JSON.parse(raw).registros;
            if (lista.length !== 180 || new Set(lista.map(r => r.id)).size !== 180 ||
                registros.length !== 180 || new Set(registros.map(r => r.id)).size !== 180 ||
                JSON.stringify(lista) !== JSON.stringify(registros)) throw Error('Carga/API/armazenamento divergente: ' + id);
            // IDs e timestamps gerados diferem legitimamente entre contextos.
            carga[id] = lista.map(({ id, criadoEm, atualizadoEm, ...registro }) => registro);
            armazenamento[id] = { registros: registros.length, idsUnicos: new Set(registros.map(r => r.id)).size,
                bytes: new TextEncoder().encode(raw).length };
            const panel = document.querySelector(id === 'financeiro' || id === 'estudo' ? '.card-' + id : '#painel-' + id);
            if (!panel) throw Error('Painel ausente: ' + id);
            const listas = [...panel.querySelectorAll('[role="list"],ul,ol,.lembrete-lista-tarefas,.rotina-lista-horarios,.rotina-lista-pendencias,.compromisso-lista-eventos,.compromisso-lista-pendentes')];
            renderizados[id] = { nos: panel.querySelectorAll('*').length, listas: listas.map(el => ({
                seletor: el.id || el.className, filhos: el.children.length,
                registros: el.querySelectorAll(':scope > li, :scope > article, :scope > [role="listitem"]').length })) };
        }
        return { carga, armazenamento, renderizados, total: Object.values(armazenamento).reduce((n, x) => n + x.registros, 0),
            domTotal: document.querySelectorAll('*').length, recursos: performance.getEntriesByType('resource').map(e => e.name) };
    }, modulos.map(m => m.id));
    if (dados.total !== 900) throw Error('Total diferente de 900');
    const signature = hash(JSON.stringify(dados.carga)); delete dados.carga;
    return { etapa, signature, ...dados };
}
async function recursos(page, caso) {
    const inventario = await page.evaluate(() => {
        const local = urls => [...new Set(urls.filter(url => new URL(url).origin === location.origin))].sort();
        return { html: location.href,
            scriptsDOM: local([...document.scripts].filter(s => s.src).map(s => s.src)),
            estilosDOM: local([...document.querySelectorAll('link[rel~="stylesheet"][href]')].map(s => s.href)),
            timing: local(performance.getEntriesByType('resource').map(e => e.name).filter(url => /\.(js|css)(\?|$)/.test(url))) };
    });
    caso.inventarioRecursos = inventario; save();
    if (!inventario.scriptsDOM.length || !inventario.estilosDOM.length) throw Error('Inventario DOM JS/CSS vazio; coleta bloqueada');
    const urls = [...new Set([inventario.html, ...inventario.scriptsDOM, ...inventario.estilosDOM, ...inventario.timing])];
    const paths = new Set(urls.map(url => new URL(url).pathname));
    for (const obrigatorio of ['/script.js', '/mobile.js', '/style.css', '/tema-dark.css', '/mobile.css'])
        if (!paths.has(obrigatorio)) throw Error('Recurso obrigatorio ausente: ' + obrigatorio);
    const records = [];
    for (const url of urls) {
        const parsed = new URL(url), relative = decodeURIComponent(parsed.pathname === '/' ? '/index.html' : parsed.pathname);
        const local = path.resolve(root, '.' + relative);
        if (!local.startsWith(root + path.sep)) throw Error('Recurso fora da raiz');
        const response = await page.request.get(url);
        if (!response.ok()) throw Error('Recurso indisponivel: ' + url);
        const servido = hash((await response.text()).replace(/\r\n?/g, '\n'));
        const esperado = hash(fs.readFileSync(local, 'utf8').replace(/\r\n?/g, '\n'));
        records.push({ recurso: relative, servido, esperado });
        if (servido !== esperado) throw Error('Servidor divergente: ' + relative);
    }
    return records.sort((a, b) => a.recurso.localeCompare(b.recurso));
}
async function main() {
    const preparados = [], browsers = [];
    try {
    for (const modo of ordem) {
        const caso = { modo, estado: 'iniciado', blocos: [], marcos: [], excecoes: [] }; report.modos.push(caso); save();
        const browser = await chromium.launch({ headless: true });
        browsers.push(browser);
            caso.browser = browser.version();
            const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true,
                hasTouch: true, deviceScaleFactor: 1, locale: 'pt-BR', timezoneId: 'America/Campo_Grande', reducedMotion: 'reduce' });
            const page = await context.newPage();
            page.on('pageerror', e => caso.excecoes.push(String(e)));
            await page.clock.setFixedTime(new Date('2026-12-12T23:58:00-04:00'));
            await instalarMonitor(page);
            if (compararNavegacao) await page.addInitScript(() => {
                window.__diagEventosNav = { touchstart: 0, touchend: 0, click: 0, sequencia: [] };
                for (const tipo of ['touchstart', 'touchend', 'click']) document.addEventListener(tipo, e => {
                    const b = e.target.closest?.('#navegacao-global .botao-menu');
                    if (!b) return;
                    window.__diagEventosNav[tipo]++;
                    if (tipo === 'click') window.__diagEventosNav.sequencia.push(b.querySelector('.botao-texto')?.textContent.trim());
                });
            });
            await page.goto('http://127.0.0.1:4173/');
            await preparar(page, 900);
            caso.auditorias = [await auditar(page, 'antes-reload')];
            await page.reload();
            await page.evaluate(() => document.fonts.ready);
            caso.auditorias.push(await auditar(page, 'apos-reload-antes-virada'));
            await navegar(page);
            await page.clock.setFixedTime(new Date('2026-12-13T00:01:00-04:00'));
            await page.evaluate(() => { window.dispatchEvent(new Event('pageshow')); document.dispatchEvent(new Event('visibilitychange')); });
            await expect.poll(async () => (await estadoMonitor(page)).data).toBe('2026-12-13');
            await navegar(page); await navegar(page); await estabilizar(page);
            caso.auditorias.push(await auditar(page, 'apos-virada-aquecimento'));
            caso.recursos = await recursos(page, caso);
            save();
            preparados.push({ modo, caso, context, page });
    }
    const assinatura = p => JSON.stringify({ browser: p.caso.browser, recursos: p.caso.recursos,
        auditorias: p.caso.auditorias.map(a => ({ etapa: a.etapa, signature: a.signature,
            renderizados: a.renderizados, total: a.total, domTotal: a.domTotal })) });
    if (preparados.length !== 2 || assinatura(preparados[0]) !== assinatura(preparados[1])) throw Error('Equivalencia entre bracos nao comprovada; coleta bloqueada');
    report.equivalenciaConfirmada = true; save();
    for (const { modo, caso, context, page } of preparados) {
            const atual = await auditar(page, 'revalidacao-pre-coleta');
            const previo = caso.auditorias.at(-1);
            if (atual.signature !== previo.signature || JSON.stringify(atual.renderizados) !== JSON.stringify(previo.renderizados)) throw Error('Carga/DOM mudou antes da coleta');
            const cdp = await context.newCDPSession(page);
            try {
                const eventosBase = compararNavegacao ? await avaliarCDP(cdp, 'window.__diagEventosNav') : null;
                if (snapshots) {
                    await cdp.send('HeapProfiler.enable');
                    await cdp.send('HeapProfiler.startTrackingHeapObjects', { trackAllocations: false });
                }
                caso.blocos.push(await medirBloco(page, cdp, 'referencia-pos-virada'));
                if (snapshots) await capturarHeap(cdp, caso, 'referencia');
                const base = caso.blocos[0].monitor;
                for (let i = 1; i <= ciclos + recuperacoes; i++) {
                    const inicio = performance.now(), timestampRunner = Date.now();
                    if (i <= ciclos && modo !== 'ocioso') {
                        if (modo === 'cdp') await navegarCDP(page, cdp); else await navegar(page);
                        if (compararNavegacao) {
                            const eventos = await avaliarCDP(cdp, 'window.__diagEventosNav');
                            const esperados = i * modulos.length;
                            const sequencia = Array.from({ length: i }, () => modulos.map(m => m.nome)).flat();
                            if (['click', 'touchstart', 'touchend'].some(k => eventos[k] - eventosBase[k] !== esperados) ||
                                JSON.stringify(eventos.sequencia.slice(eventosBase.sequencia.length)) !== JSON.stringify(sequencia))
                                throw Error('Eventos/ordem nao equivalentes; comparacao bloqueada');
                            (caso.eventosComparativos ||= []).push({ ciclo: i, eventos });
                        }
                    }
                    const acaoMs = performance.now() - inicio;
                    // Marcos a pelo menos 5s do inicio de cada ciclo nos dois modos.
                    const restante = cadenciaMs - (performance.now() - inicio);
                    if (restante > 0) await new Promise(r => setTimeout(r, restante));
                    const b = await medirBloco(page, cdp, i <= ciclos ? 'ciclo-' + i : 'recuperacao-' + (i - ciclos));
                    caso.blocos.push(b);
                    caso.marcos.push({ i, timestampRunner, acaoMs, duracaoMs: performance.now() - inicio,
                        atrasoAcaoMs: Math.max(0, acaoMs - cadenciaMs), navegacoes: modo !== 'ocioso' && i <= ciclos ? modulos.length : 0,
                        deltaMinimo: minimo(b) - minimo(caso.blocos.at(-2)), gravacoesDelta: b.monitor.gravacoes - base.gravacoes,
                        eventosDadosDelta: b.monitor.eventosDados - base.eventosDados });
                    save();
                }
                caso.analiseJanela = avaliarHeap(caso.blocos.slice(0, ciclos + 1));
                caso.analiseCompleta = avaliarHeap(caso.blocos);
                caso.recuperacao = { quedaBytes: minimo(caso.blocos[ciclos]) - minimo(caso.blocos.at(-1)),
                    residualVsReferencia: minimo(caso.blocos.at(-1)) - minimo(caso.blocos[0]),
                    incrementosFinais: caso.marcos.slice(-3).map(m => m.deltaMinimo) };
                caso.semCRUD = caso.marcos.every(m => m.gravacoesDelta === 0 && m.eventosDadosDelta === 0);
                if (compararNavegacao) {
                    const final = await auditar(page, 'validacao-final');
                    caso.auditorias.push(final);
                    if (!caso.semCRUD || final.signature !== previo.signature || caso.excecoes.length)
                        throw Error('Carga/eventos/excecoes nao equivalentes; nao interpretar comparacao');
                }
                if (snapshots) await capturarHeap(cdp, caso, 'final-recuperacao');
                caso.estado = 'concluido'; save();
            } finally { await cdp.detach(); }
    }
    report.estado = 'concluido';
    } finally { for (const browser of browsers) await browser.close(); }
}
main().catch(e => { report.estado = 'inconclusivo'; report.erro = e.stack; process.exitCode = 1; })
    .finally(() => { save(); console.log(path.join(output, 'resultado.json')); });
