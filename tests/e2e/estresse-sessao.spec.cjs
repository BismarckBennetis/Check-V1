const { navegarHeap } = require("./support/navegacao-heap.cjs");
const { test, expect } = require("@playwright/test");
const { modulos, preparar } = require("./support/volume.cjs");
const { instalarMonitor, estadoMonitor, estabilizar, medirBloco, avaliarHeap, decidirHeap, compararRecursos,
    LIMITE_HEAP_RESIDUAL_MIB } = require("./support/estresse.cjs");

test.use({ locale: "pt-BR", timezoneId: "America/Campo_Grande", reducedMotion: "reduce" });
const DURACAO_REAL_MS = 10 * 60 * 1000;
const CADENCIA_MS = 30 * 1000;

test("Estresse: sessao integrada mobile de dez minutos", async ({ page, context }, info) => {
    test.setTimeout(DURACAO_REAL_MS + 120000); // Dez minutos reais + preparacao, GC e verificacao final.
    const excecoes = [];
    page.on("pageerror", erro => excecoes.push(String(erro)));
    const amostras = [], operacoes = [], fasesHeap = [];
    let blocosFase = [], decisaoHeap;
    let marcos = [0];
    let decorrido = 0, ciclos = 0;
    const marcosPorFase = [];
    const concluirFase = () => {
        const analise = avaliarHeap(blocosFase); fasesHeap.push(analise);
        expect.soft(analise.incrementos.length, "Tres intervalos por fase").toBeGreaterThanOrEqual(3);
        marcosPorFase.push([...marcos, ciclos]);
        marcos = [ciclos];
        if (analise.sinalPersistente) info.annotations.push({
            type: "heap-tendencia", description: blocosFase[0].etapa + ": " + analise.crescimentoBytes + " bytes"
        });
    };
    await page.clock.setFixedTime(new Date("2026-12-12T23:58:00-04:00"));
    await instalarMonitor(page);
    await page.goto("/");
    await preparar(page, 900);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    const cdp = await context.newCDPSession(page);
    const ids = modulos.map(m => m.id);
    const consultar = () => page.evaluate(ids => Object.fromEntries(ids.map(id => [id, window.CheckData.listar(id)])), ids);
    const base = await consultar();
    for (const lista of Object.values(base)) {
        expect(lista).toHaveLength(180);
        expect(new Set(lista.map(r => r.id)).size).toBe(180);
    }
    const navegar = async () => {
        await navegarHeap(page, cdp, modulos);
    };
    const operar = async modulo => {
        const antes = await estadoMonitor(page);
        const resultado = await page.evaluate(modulo => {
            const api = window.CheckData, data = window.CheckClock.obterEstado().dataLocal;
            const anterior = api.listar(modulo.id);
            const novo = api.adicionar(modulo.id, { ...modulo.dados, titulo: "Temporario da sessao", descricao: "Carga sintetica isolada",
                ...(modulo.id === "estudo" ? { dataInicio: data, dataPrazo: data } : { data }) });
            const aposCadastro = api.listar(modulo.id);
            const editado = api.atualizar(modulo.id, novo.id, { titulo: "Temporario editado" });
            api.remover(modulo.id, novo.id);
            return { cadastro: aposCadastro.length, idUnico: aposCadastro.filter(r => r.id === novo.id).length,
                editado: { id: editado.id, titulo: editado.titulo }, id: novo.id,
                preservados: JSON.stringify(api.listar(modulo.id)) === JSON.stringify(anterior) };
        }, modulo);
        await estabilizar(page);
        expect(resultado.cadastro).toBe(181);
        expect(resultado.idUnico).toBe(1);
        expect(resultado.editado).toEqual({ id: resultado.id, titulo: "Temporario editado" });
        expect(resultado.preservados).toBe(true);
        const depois = await estadoMonitor(page);
        expect(depois.gravacoes - antes.gravacoes).toBe(3);
        expect(depois.eventosDados - antes.eventosDados).toBe(3);
        operacoes.push({ modulo: modulo.id, gravacoes: 3, eventos: 3 });
    };
    try {
        // Aquecer todos os caminhos antes da referencia, sem manter os temporarios.
        await navegar();
        for (const modulo of modulos) await operar(modulo);
        await navegar();
        await page.evaluate(() => { window.dispatchEvent(new Event("pageshow")); document.dispatchEvent(new Event("visibilitychange")); });
        await estabilizar(page);
        let referencia = await medirBloco(page, cdp, "referencia-antes-da-virada");
        amostras.push(referencia); blocosFase = [referencia];
        expect(referencia.monitor.timersTempo).toBe(1);
        expect(referencia.monitor.assinaturasTempo).toBeGreaterThan(0);
        const inicioReal = performance.now(); // Relogio do runner, nao alterado por page.clock.
        let virou = false, proximaAmostra = 2 * 60000;
        while (performance.now() - inicioReal < DURACAO_REAL_MS) {
            const inicioCiclo = performance.now();
            const antes = await estadoMonitor(page);
            await navegar();
            const aposNavegacao = await estadoMonitor(page);
            expect(aposNavegacao.gravacoes).toBe(antes.gravacoes);
            expect(aposNavegacao.eventosDados).toBe(antes.eventosDados);
            await operar(modulos[ciclos % modulos.length]);
            expect(await consultar(), "IDs, contagens e conteudo originais preservados").toEqual(base);
            ciclos++;
            decorrido = performance.now() - inicioReal;
            if (!virou && decorrido >= DURACAO_REAL_MS / 2) {
                const fimFase = await medirBloco(page, cdp, "final-antes-da-virada");
                amostras.push(fimFase); blocosFase.push(fimFase);
                compararRecursos(referencia, fimFase); concluirFase();
                const antesVirada = await estadoMonitor(page);
                // Salto civil controlado; nao acelera os dez minutos reais do teste.
                await page.clock.setFixedTime(new Date("2026-12-13T00:01:00-04:00"));
                await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
                await expect.poll(async () => (await estadoMonitor(page)).data).toBe("2026-12-13");
                await page.evaluate(() => { window.dispatchEvent(new Event("pageshow")); document.dispatchEvent(new Event("visibilitychange")); });
                const aposVirada = await estadoMonitor(page);
                expect(aposVirada.eventosTempo - antesVirada.eventosTempo).toBe(1);
                expect(aposVirada.gravacoes).toBe(antesVirada.gravacoes);
                expect(aposVirada.eventosDados).toBe(antesVirada.eventosDados);
                expect(aposVirada.timersTempo).toBe(1);
                expect(aposVirada.assinaturasTempo).toBe(referencia.monitor.assinaturasTempo);
                expect(await consultar()).toEqual(base);
                // Aquecer a nova data antes de comparar estados equivalentes, nao comparar DOMs de dias distintos.
                await navegar();
                for (const modulo of modulos) await operar(modulo);
                await navegar();
                referencia = await medirBloco(page, cdp, "referencia-apos-virada");
                amostras.push(referencia); blocosFase = [referencia];
                virou = true;
            } else if (decorrido >= proximaAmostra) {
                const amostra = await medirBloco(page, cdp, "sessao-" + ciclos);
                marcos.push(ciclos);
                amostras.push(amostra); blocosFase.push(amostra); compararRecursos(referencia, amostra);
                proximaAmostra += 2 * 60000;
            }
            expect.soft(excecoes, "Excecoes nao tratadas").toEqual([]);
            // Cadencia intencional de uso: descanso real entre acoes permite exercitar timers e GC.
            // Nao e espera para satisfazer assercoes; acoes usam seus proprios sinais de conclusao.
            const restante = Math.min(CADENCIA_MS - (performance.now() - inicioCiclo), DURACAO_REAL_MS - (performance.now() - inicioReal));
            if (restante > 0) await new Promise(resolve => setTimeout(resolve, restante));
        }
        decorrido = performance.now() - inicioReal;
        expect(decorrido).toBeGreaterThanOrEqual(DURACAO_REAL_MS);
        expect(virou).toBe(true);
        const final = await medirBloco(page, cdp, "final-antes-do-reload");
        amostras.push(final); blocosFase.push(final); compararRecursos(referencia, final); concluirFase();
        expect(fasesHeap).toHaveLength(2);
        decisaoHeap = decidirHeap(fasesHeap, marcosPorFase, Buffer.byteLength(JSON.stringify(base)));
        expect.soft(decisaoHeap.reprovar, "Heap: crescimento material ou acumulativo na sessao").toBe(false);
        expect(final.monitor.callbacksTempo).toBeGreaterThan(0);
        expect(await consultar()).toEqual(base);
        await page.reload();
        await page.evaluate(() => document.fonts.ready);
        expect(await consultar()).toEqual(base);
        const retomada = await estadoMonitor(page);
        expect(retomada.timersTempo).toBe(1);
        expect(retomada.picoTimersTempo).toBe(1);
        expect(retomada.assinaturasTempo).toBe(referencia.monitor.assinaturasTempo);
        expect(retomada.gravacoes).toBe(0);
        expect(retomada.data).toBe("2026-12-13");
        expect(excecoes).toEqual([]);
        expect(retomada.rejeicao).toBeNull();
    } finally {
        await info.attach("estresse-sessao.json", { contentType: "application/json", body: JSON.stringify({
            projeto: info.project.name, duracaoRealMs: decorrido, duracaoPlanejadaMs: DURACAO_REAL_MS,
            ciclos, fasesHeap, marcosPorFase, decisaoHeap, limiteHistoricoNaoAplicadoMiB: LIMITE_HEAP_RESIDUAL_MIB, amostras, operacoes, excecoes,
            limites: "CPU/heap via CDP Chromium; eventos de retomada sinteticos nao homologam suspensao real do sistema." }, null, 2) });
        await cdp.detach();
    }
});
