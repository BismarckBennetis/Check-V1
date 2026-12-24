// Gera copias instrumentais; nao importa Playwright nem executa testes.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const originalPath = path.join(__dirname, 'estresse-sessao.spec.cjs');
const original = fs.readFileSync(originalPath, 'utf8').replace(/\r\n/g, '\n');
function trocar(source, antes, depois) {
    if (source.split(antes).length !== 2) throw Error('Cenario oficial mudou: marcador ausente/ambiguo: ' + antes.slice(0, 90));
    return source.replace(antes, depois);
}
function fonteIsolada() {
    return original.replace('require("./support/navegacao-heap.cjs")', 'require(' + JSON.stringify(path.join(__dirname, 'support/navegacao-heap.cjs')) + ')')
        .replace('require("./support/volume.cjs")', 'require(' + JSON.stringify(path.join(__dirname, 'support/volume.cjs')) + ')')
        .replace('require("./support/estresse.cjs")', 'require(' + JSON.stringify(path.join(__dirname, 'support/estresse.cjs')) + ')');
}
function gerar(sondas) {
    let source = fonteIsolada();
    source = trocar(source, '    const cdp = await context.newCDPSession(page);', `
    const cdp = await context.newCDPSession(page);
    const diagnostico = { modo: '${sondas ? 'sondas' : 'controle'}', eventos: [], browser: context.browser().version(), inicioRunner: Date.now(),
        fonteSHA256: '${crypto.createHash('sha256').update(original).digest('hex')}',
        limite: 'Sondas adicionam GC/CDP e tempo; controle tem os mesmos marcadores Node, sem medicoes adicionais. Nao equivalem a uma execucao sem observacao.' };
    const marcar = async (etapa, ciclo, modulo = null) => {
        const inicio = performance.now();
        const registro = { etapa, ciclo, modulo, timestampRunner: Date.now(), monotonicMs: inicio };
        diagnostico.eventos.push(registro);
        if (${sondas}) registro.bloco = await medirBloco(page, cdp, 'diagnostico-' + etapa + '-' + ciclo);
        registro.custoMs = performance.now() - inicio;
    };`);
    source = trocar(source, '            const antes = await estadoMonitor(page);\n            await navegar();', `
            const foco = ciclos + 1 >= 13 && ciclos + 1 <= 17;
            if (foco) await marcar('antes-navegacao', ciclos + 1, modulos[ciclos % modulos.length].id);
            const antes = await estadoMonitor(page);
            await navegar();
            if (foco) await marcar('apos-navegacao', ciclos + 1);`);
    source = trocar(source, '            await operar(modulos[ciclos % modulos.length]);', `
            if (foco) await marcar('antes-crud', ciclos + 1, modulos[ciclos % modulos.length].id);
            await operar(modulos[ciclos % modulos.length]);
            if (foco) await marcar('apos-crud', ciclos + 1, modulos[ciclos % modulos.length].id);`);
    source = trocar(source, '            ciclos++;', `
            if (foco) await marcar('apos-consulta-equivalencia', ciclos + 1);
            ciclos++;`);
    const warm = `                await navegar();
                for (const modulo of modulos) await operar(modulo);
                await navegar();
                referencia = await medirBloco(page, cdp, "referencia-apos-virada");`;
    source = trocar(source, warm, `
                await marcar('pos-virada-antes-aquecimento', ciclos);
                await navegar();
                await marcar('aquecimento-apos-navegacao', ciclos);
                for (const modulo of modulos) {
                    await marcar('aquecimento-antes-crud', ciclos, modulo.id);
                    await operar(modulo);
                    await marcar('aquecimento-apos-crud', ciclos, modulo.id);
                }
                await navegar();
                await marcar('aquecimento-final', ciclos);
                referencia = await medirBloco(page, cdp, "referencia-apos-virada");
                // Registrar a referencia existente, sem coleta extra neste marco.
                diagnostico.eventos.push({ etapa: 'referencia-oficial-pos-virada', ciclo: ciclos, timestampRunner: Date.now(), bloco: referencia });`);
    source = trocar(source, '    } finally {\n        if (inicioReal !== undefined) {', `    } finally {
        await info.attach('diagnostico-heap.json', { contentType: 'application/json', body: JSON.stringify(diagnostico, null, 2) });
        if (inicioReal !== undefined) {`);
    new vm.Script(source); // Somente compilacao, sem executar cenario ou navegador.
    return source;
}
function gerarPreVirada(transporte) {
    let copia = fonteIsolada();
    copia = trocar(copia, 'Estresse: sessao integrada mobile de dez minutos', 'Diagnostico pre-virada: ' + transporte);
    const leitura = 'ids => Object.fromEntries(ids.map(id => [id, window.CheckData.listar(id)]))';
    const consulta = '    const consultar = () => page.evaluate(' + leitura + ', ids);';
    const alternativa = transporte === 'playwright' ? 'consultar' : `async () => {
        const resposta = await cdp.send('Runtime.evaluate', {
            expression: '(${leitura})(' + JSON.stringify(ids) + ')', returnByValue: true
        });
        if (resposta.exceptionDetails || !resposta.result.value) throw Error('Consulta integral CDP falhou');
        return resposta.result.value;
    }`;
    copia = trocar(copia, consulta, consulta + '\n    const consultarCiclo = ' + alternativa + ';');
    copia = trocar(copia, '            expect(await consultar(), "IDs, contagens e conteudo originais preservados").toEqual(base);',
        '            expect(await consultarCiclo(), "IDs, contagens e conteudo originais preservados").toEqual(base);');
    copia = trocar(copia, '                concluirFase();\n                if (virou) {',
        '                concluirFase();\n                if (!virou) break;\n                if (virou) {');
    copia = trocar(copia, '        decorrido = performance.now() - inicioReal;\n        if (telemetria.motivoEncerramento',
        `        decorrido = performance.now() - inicioReal;
        if (!virou && fasesHeap.length === 1) {
            expect(faseAtual.duracaoMs).toBeGreaterThanOrEqual(FASE_MINIMA_MS);
            expect(faseAtual.blocos).toBeGreaterThanOrEqual(4);
            expect(faseAtual.intervalos).toBeGreaterThanOrEqual(3);
            expect(faseAtual.marcosTrabalho.every((n, i, a) => !i || n > a[i - 1])).toBe(true);
            expect(await consultar()).toEqual(base);
            telemetria.motivoEncerramento = 'diagnostico pre-virada concluido';
            telemetria.comparacao = 'inconclusiva ate verificar exposicao temporal e ciclos equivalentes no par CDP/Playwright';
            return;
        }
        if (telemetria.motivoEncerramento`);
    copia = trocar(copia, '    } finally {\n        if (inicioReal !== undefined) {',
        `    } finally {
        await info.attach('pre-virada.json', { contentType: 'application/json', body: JSON.stringify({
            transporte: '${transporte}', fonteSHA256: '${crypto.createHash('sha256').update(original).digest('hex')}',
            ciclos, decorrido, fasesHeap, marcosPorFase, telemetria, operacoes, excecoes,
            comparacao: 'inconclusiva ate verificar exposicao temporal e ciclos equivalentes no par CDP/Playwright'
        }, null, 2) });
        if (inicioReal !== undefined) {`);
    new vm.Script(copia);
    return copia;
}
const preVirada = process.argv.includes('--pre-virada');
const fontes = preVirada
    ? { 'heap-pre-cdp.spec.cjs': gerarPreVirada('cdp'), 'heap-pre-playwright.spec.cjs': gerarPreVirada('playwright') }
    : { 'heap-controle.spec.cjs': gerar(false), 'heap-sondas.spec.cjs': gerar(true) };
if (process.argv[2] === '--validate') {
    console.log('Gerador e duas copias: sintaxe e marcadores validos; nenhum teste executado.');
} else {
    if (!process.argv[2]) throw Error('Informe diretorio exclusivo em test-evidence/');
    const dir = path.resolve(process.argv[2]);
    if (!dir.startsWith(path.join(root, 'test-evidence') + path.sep)) throw Error('Destino fora de test-evidence');
    fs.mkdirSync(dir); // Falha se existir; nunca sobrescrever evidencias.
    for (const [name, source] of Object.entries(fontes)) fs.writeFileSync(path.join(dir, name), source, { flag: 'wx' });
    const config = `const base = require(${JSON.stringify(path.join(root, 'playwright.config.cjs'))});
module.exports = { ...base, testDir: __dirname, testMatch: /heap-(${preVirada ? 'pre-cdp|pre-playwright' : 'controle|sondas'})[.]spec[.]cjs$/,
    projects: base.projects.filter(p => p.name === 'Mobile-390'), workers: 1, retries: 0, updateSnapshots: 'none',
    outputDir: require('node:path').join(__dirname, 'artefatos'),
    webServer: { ...base.webServer, cwd: ${JSON.stringify(root)}, reuseExistingServer: false } };`;
    new vm.Script(config);
    fs.writeFileSync(path.join(dir, 'playwright.config.cjs'), config, { flag: 'wx' });
    fs.writeFileSync(path.join(dir, 'manifesto.json'), JSON.stringify({ fonte: originalPath,
        sha256: crypto.createHash('sha256').update(original).digest('hex'), arquivos: Object.keys(fontes),
        duracaoOriginalMs: 600000, cargaOriginal: 900, cadenciaOriginalMs: 30000,
        diagnostico: preVirada ? { cadenciaMs: 30000, ordem: ['cdp', 'playwright'], comparacao: 'inconclusiva sem exposicao e ciclos equivalentes' } : null,
        limites: preVirada
            ? 'Par pre-virada nao oficial. Base inicial comum via page.evaluate; transporte varia apenas nos ciclos. Nao substitui a sessao de dez minutos.'
            : 'Cenarios diagnosticos separados, nao adicionados ao inventario oficial; carga/duracao planejadas e assercoes preservadas. Sondas podem reduzir ciclos dentro da mesma janela temporal.' }, null, 2), { flag: 'wx' });
    console.log(path.join(dir, 'playwright.config.cjs'));
}
