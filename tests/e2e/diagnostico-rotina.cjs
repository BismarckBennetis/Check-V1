/* Execucao exclusiva pelo operador: node tests/e2e/diagnostico-rotina.cjs <saida-exclusiva> */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { chromium, expect } = require('@playwright/test');
const { abrirPainel, modulos } = require('./support/checklist-mobile.cjs');
const root = path.resolve(__dirname, '../..');
const moduloId = process.argv[3] || 'rotina';
if (!['rotina', 'lembrete'].includes(moduloId)) throw new Error('Modulo diagnostico invalido');
const output = path.resolve(process.argv[2] || '');
const evidence = path.join(root, 'test-evidence') + path.sep;
if (!process.argv[2] || !output.startsWith(evidence)) throw new Error('Informe subdiretorio novo de test-evidence');
fs.mkdirSync(output, { recursive: false }); // Nunca reutilizar evidencias.
const report = { versao: moduloId === 'rotina' ? 'TEST-13.2.4.6' : 'TEST-13.2.5.1', modulo: moduloId, estado: 'iniciado', amostras: [], comparacoes: [], erros: [] };
const save = () => fs.writeFileSync(path.join(output, 'geometria-comparativa.json'), JSON.stringify(report, null, 2));
function trecho(file, inicio, fim) {
    const source = fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
    const a = source.indexOf(inicio), b = source.indexOf(fim, a);
    if (a < 0 || b < 0) throw new Error('Metodologia mudou: delimitadores ausentes em ' + file);
    return source.slice(a, b).trim();
}
// Reutiliza o codigo atual literalmente, sem editar fixtures, testes ou assercoes.
const prepararRegistros = new Function('return (' + trecho('visual.spec.cjs',
    'async function prepararRegistros(', '/* TEST-08.5') + ')')();
function ampliador() {
    const dados = [];
    // Fora do runner, falha de fonte interrompe a coleta e preserva JSON inconclusivo.
    const verificar = Object.assign((...args) => expect(...args), { soft: (...args) => expect(...args) });
    const ampliar = new Function('ampliados', 'registrar', 'info', 'expect', 'return (' + trecho('checklist-mobile.spec.cjs',
        'async function ampliarTexto(', '\n    try {\n        for (const modulo') + ')')(
        dados, async () => {}, {}, verificar);
    return { ampliar, dados };
}
async function servidor(base, nome) {
    const child = spawn(process.execPath, [path.join(base, 'tests/e2e/server.cjs')], { cwd: base, windowsHide: true });
    const log = fs.createWriteStream(path.join(output, 'servidor-' + nome + '.log'), { flags: 'wx' });
    child.stdout.pipe(log, { end: false });
    child.stderr.pipe(log, { end: false });
    try {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Servidor sem prontidao em 10s')), 10000);
            child.once('error', e => { clearTimeout(timer); reject(e); });
            child.once('exit', code => { clearTimeout(timer); reject(new Error('Servidor encerrou: ' + code + '; conferir log/porta 4173')); });
            child.stdout.on('data', data => {
                if (data.toString().includes('Servidor de testes:')) { clearTimeout(timer); resolve(); }
            });
        });
    } catch (e) { if (child.exitCode === null) child.kill(); log.end(); throw e; }
    return async () => {
        if (child.exitCode === null && child.signalCode === null) {
            const ended = once(child, 'exit'); child.kill(); await ended;
        }
        log.end();
    };
}
async function medir(card) {
    return card.evaluate(panel => {
        const origin = panel.getBoundingClientRect();
        const props = ['display', 'position', 'box-sizing', 'width', 'height', 'min-width', 'max-width',
            'min-height', 'max-height', 'font-size', 'font-family', 'font-weight', 'line-height',
            'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-right',
            'margin-bottom', 'margin-left', 'gap', 'row-gap', 'column-gap', 'grid-template-rows',
            'grid-template-columns', 'grid-area', 'align-items', 'align-self', 'align-content',
            'justify-content', 'justify-self', 'white-space', 'overflow-wrap', 'overflow-x', 'overflow-y',
            'transform', 'translate', 'top', 'left', 'border-top-width', 'border-bottom-width'];
        const css = (el, pseudo) => {
            const s = getComputedStyle(el, pseudo);
            return Object.fromEntries(props.map(p => [p, s.getPropertyValue(p)]));
        };
        const inaccessible = new Set();
        function regras(el) {
            const found = [];
            function walk(rules, href, conditions = []) {
                for (const r of rules) {
                    if (r.media && !matchMedia(r.conditionText).matches) continue;
                    if (r.constructor.name === 'CSSSupportsRule' && !CSS.supports(r.conditionText)) continue;
                    if (r.selectorText) {
                        let matches = false;
                        try { matches = el.matches(r.selectorText); } catch {}
                        if (matches) {
                            const declarations = Object.fromEntries(props.filter(p => r.style.getPropertyValue(p))
                                .map(p => [p, { valor: r.style.getPropertyValue(p), prioridade: r.style.getPropertyPriority(p) }]));
                            if (Object.keys(declarations).length) found.push({ arquivo: href, seletor: r.selectorText, conditions, declarations });
                        }
                    } else if (r.cssRules) walk(r.cssRules, href, [...conditions, r.conditionText || r.cssText.split('{')[0]]);
                }
            }
            for (const sheet of document.styleSheets) {
                if (sheet.disabled || (sheet.media.mediaText && !matchMedia(sheet.media.mediaText).matches)) continue;
                try { walk(sheet.cssRules, sheet.href); } catch { inaccessible.add(sheet.href); }
            }
            return found;
        }
        const elementos = {};
        function add(key, el) {
            if (!el) { elementos[key] = { ausente: true }; return; }
            const r = el.getBoundingClientRect();
            elementos[key] = {
                rect: { x: r.x, y: r.y, width: r.width, height: r.height, painelX: r.x - origin.x, painelY: r.y - origin.y },
                clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, clientWidth: el.clientWidth, scrollWidth: el.scrollWidth,
                computed: css(el), inline: el.getAttribute('style'), regras: regras(el)
            };
            if (el.matches('.rotina-periodo-card h3, #painel-lembrete h3, #painel-lembrete h3 strong, #painel-lembrete .compromisso-agenda-data-texto')) {
                const s = getComputedStyle(el);
                const range = document.createRange(); range.selectNodeContents(el);
                const canvas = document.createElement('canvas').getContext('2d');
                canvas.font = s.font;
                canvas.fontKerning = s.fontKerning;
                if ('letterSpacing' in canvas) canvas.letterSpacing = s.letterSpacing;
                const metric = canvas.measureText(el.textContent);
                elementos[key].texto = {
                    valor: el.textContent, font: s.font, letterSpacing: s.letterSpacing, fontKerning: s.fontKerning,
                    linhasRange: [...range.getClientRects()].map(box => ({ x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height })),
                    canvasAvancoSemQuebra: metric.width,
                    canvasInkLeft: metric.actualBoundingBoxLeft, canvasInkRight: metric.actualBoundingBoxRight,
                    limite: 'Range mede fragmentos reais; canvas estima avanco sem quebra e nao substitui layout/shaping do DOM.'
                };
            }
            if (el.matches('.rotina-periodo-icone')) elementos[key].pseudoBefore = { content: getComputedStyle(el, '::before').content, computed: css(el, '::before') };
        }
        add('painel', panel);
        if (panel.id === 'painel-lembrete') {
            for (const [key, selector] of Object.entries({
                conteudo: '.lembrete-conteudo',
                hoje: '#card-lembrete-hoje', hojeCabecalho: '#card-lembrete-hoje > .compromisso-agenda-cabecalho',
                hojeTitulo: '#card-lembrete-hoje > .compromisso-agenda-cabecalho h3',
                hojeStrong: '#card-lembrete-hoje > .compromisso-agenda-cabecalho h3 strong',
                hojeData: '.compromisso-agenda-data-texto', hojeIcone: '#card-lembrete-hoje .compromisso-calendario-icone',
                hojeLista: '#lista-lembrete-hoje-1', hojeRegistro: '#lista-lembrete-hoje-1 .lembrete-tarefa',
                pendencias: '#card-lembrete-pendencias', pendenciasTitulo: '#card-lembrete-pendencias > h3',
                pendenciasLista: '#lista-lembrete-pendencias-1', pendenciasRegistro: '#lista-lembrete-pendencias-1 .lembrete-tarefa'
            })) add(key, panel.querySelector(selector));
            // Incluir ancestrais intermediarios: alturas/linhas herdadas podem restringir os cards.
            let ancestor = panel.querySelector('#card-lembrete-hoje')?.parentElement;
            for (let i = 0; ancestor && ancestor !== panel; i++, ancestor = ancestor.parentElement) add('ancestralHoje-' + i, ancestor);
            return { elementos, folhasInacessiveis: [...inaccessible], scroll: { x: scrollX, y: scrollY }, fontes: document.fonts.status };
        }
        add('grade', panel.querySelector('.rotina-conteudo'));
        add('periodos', panel.querySelector('.rotina-coluna-periodos'));
        for (const periodo of ['manha', 'tarde', 'noite']) {
            const card = panel.querySelector('.rotina-periodo-' + periodo);
            add(periodo, card);
            for (const [nome, selector] of [['titulo', 'h3'], ['icone', '.rotina-periodo-icone'], ['seta', '.rotina-periodo-seta']]) add(periodo + '-' + nome, card?.querySelector(selector));
        }
        for (const id of ['card-agenda-hoje', 'card-agenda-ontem', 'card-rotina-pendente']) {
            const el = panel.querySelector('#' + id); add(id, el);
            if (el) add(id + '-cabecalho', el.querySelector('.rotina-agenda-cabecalho, .rotina-card-cabecalho'));
        }
        return { elementos, folhasInacessiveis: [...inaccessible], scroll: { x: scrollX, y: scrollY }, fontes: document.fonts.status };
    });
}
async function coletar(browser, layout, estado, viewport, percentual) {
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 1,
        locale: 'pt-BR', timezoneId: 'America/Campo_Grande', reducedMotion: 'reduce', baseURL: 'http://127.0.0.1:4173' });
    try {
        const page = await context.newPage();
        await page.clock.setFixedTime(new Date('2026-12-12T12:00:00-04:00'));
        await page.goto('/');
        if (estado === 'preenchido') await prepararRegistros(page, moduloId);
        const card = await abrirPainel(page, modulos.find(m => m.id === moduloId));
        await expect.poll(() => card.evaluate(el => {
            const a = el.getBoundingClientRect(), b = el.parentElement.getBoundingClientRect();
            return Math.abs(a.left - b.left) < 5 && Number(getComputedStyle(el).opacity) > .98;
        })).toBe(true);
        await page.evaluate(() => document.fonts.ready);
        await card.scrollIntoViewIfNeeded();
        let fontes200;
        if (percentual === 200) {
            await page.addStyleTag({ content: '* { text-size-adjust: none; -webkit-text-size-adjust: none; }' });
            // Mesmo helper e assercoes de fontes; nao executa testes de homologacao.
            const { ampliar, dados } = ampliador();
            await ampliar(card, 'painel-' + moduloId);
            fontes200 = dados;
        }
        await page.evaluate(async () => {
            await document.fonts.ready;
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        });
        report.amostras.push({ layout, estado, viewport, percentual, fontes200, ...await medir(card) });
        save();
    } finally { await context.close(); }
}
async function main() {
    report.headPrincipal = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
    report.headReferencia = execFileSync('git', ['rev-parse', '3af1e93^{commit}'], { cwd: root, encoding: 'utf8' }).trim();
    report.statusInicial = execFileSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8' });
    report.metodo = 'Chromium; fixtures atuais identicas nas 3 condicoes; CSSOM em ordem de fonte, nao prova de regra vencedora; coordenadas relativas ao painel para comparar scroll';
    report.temporario = fs.mkdtempSync(path.join(os.tmpdir(), 'check-rotina-head-'));
    const archive = path.join(report.temporario, 'head.tar');
    const baseline = path.join(report.temporario, 'head'); fs.mkdirSync(baseline);
    execFileSync('git', ['archive', '--format=tar', '--output=' + archive, report.headReferencia], { cwd: root });
    execFileSync('tar', ['-xf', archive, '-C', baseline]);
    save();
    const browser = await chromium.launch({ headless: true });
    try {
        report.browser = browser.version();
        for (const [layout, base] of [['head', baseline], ['atual', root]]) {
            const stop = await servidor(base, layout);
            try {
                for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }])
                    for (const estado of ['vazio', 'preenchido'])
                        for (const percentual of layout === 'head' ? [100] : [100, 200]) await coletar(browser, layout, estado, viewport, percentual);
            } finally { await stop(); }
        }
        for (const atual of report.amostras.filter(a => a.layout === 'atual')) {
          for (const referencia of atual.percentual === 200 ? ['head', 'atual'] : ['head']) {
            const base = report.amostras.find(a => a.layout === referencia && a.percentual === 100 && a.estado === atual.estado && a.viewport.width === atual.viewport.width);
            const delta = {};
            for (const [key, a] of Object.entries(atual.elementos)) {
                const b = base.elementos[key]; if (!a.rect || !b?.rect) continue;
                delta[key] = Object.fromEntries(['width', 'height', 'painelX', 'painelY'].map(p => [p, +(a.rect[p] - b.rect[p]).toFixed(3)]));
            }
            report.comparacoes.push({ estado: atual.estado, width: atual.viewport.width, percentual: atual.percentual, referencia: referencia + '-100', delta });
          }
        }
        report.estado = 'concluido';
    } finally { await browser.close(); }
}
main().catch(e => { report.estado = 'inconclusivo'; report.erros.push(e.stack); process.exitCode = 1; })
    .finally(() => {
        report.logsBytes = Object.fromEntries(fs.readdirSync(output).filter(n => n.endsWith('.log'))
            .map(n => [n, fs.statSync(path.join(output, n)).size]));
        save(); console.log(path.join(output, 'geometria-comparativa.json'));
    });
