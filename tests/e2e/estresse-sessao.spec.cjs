const { navegarHeap } = require("./support/navegacao-heap.cjs");
const { test, expect } = require("@playwright/test");
const { modulos, preparar } = require("./support/volume.cjs");
const { instalarMonitor, estadoMonitor, estabilizar, medirBloco, avaliarHeap, decidirHeap, compararRecursos,
    LIMITE_HEAP_RESIDUAL_MIB } = require("./support/estresse.cjs");

test.use({ locale: "pt-BR", timezoneId: "America/Campo_Grande", reducedMotion: "reduce" });
const DURACAO_REAL_MS = 10 * 60 * 1000;
const CADENCIA_MS = 30 * 1000;
const FASE_MINIMA_MS = 300000, SESSAO_MAXIMA_MS = 900000;

test("Estresse: sessao integrada mobile de dez minutos", async ({ page, context }, info) => {
    test.setTimeout(1020000);
    const excecoes = [];
    page.on("pageerror", erro => excecoes.push(String(erro)));
    const amostras = [], operacoes = [], fasesHeap = [];
    let blocosFase = [], decisaoHeap;
    let marcos = [0];
    let decorrido = 0, ciclos = 0;
    const marcosPorFase = [];
    const telemetria = { duracaoMinimaMs: DURACAO_REAL_MS, duracaoMaximaMs: SESSAO_MAXIMA_MS, fases: [], transicaoMs: null, aquecimentoMs: null, motivoEncerramento: "em andamento", insuficienciaMetodologica: null };
    let inicioReal, faseAtual;
    const concluirFase = () => {
        const analise = avaliarHeap(blocosFase); fasesHeap.push(analise);
        expect.soft(analise.incrementos.length, "Tres intervalos por fase").toBeGreaterThanOrEqual(3);
        marcosPorFase.push([...marcos]);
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
        inicioReal = performance.now(); // Relogio do runner.
        let virou = false;
        let inicioFase = inicioReal;
        const iniciarFase = () => {
            faseAtual = { inicioMs: inicioFase - inicioReal, duracaoMs: 0, ciclos: 0, marcosTemporaisMs: [inicioFase - inicioReal],
                marcosTrabalho: [ciclos], blocos: 1, intervalos: 0, extensaoMs: 0, motivoExtensao: null };
            telemetria.fases.push(faseAtual);
        };
        iniciarFase();
        while (performance.now() - inicioReal < SESSAO_MAXIMA_MS) {
            const inicioCiclo = performance.now();
            const antes = await estadoMonitor(page);
            await navegar();
            const aposNavegacao = await estadoMonitor(page);
            expect(aposNavegacao.gravacoes).toBe(antes.gravacoes);
            expect(aposNavegacao.eventosDados).toBe(antes.eventosDados);
            await operar(modulos[ciclos % modulos.length]);
            expect(await consultar(), "IDs, contagens e conteudo originais preservados").toEqual(base);
            ciclos++;
            faseAtual.ciclos++;
            decorrido = performance.now() - inicioReal;
            if (decorrido >= SESSAO_MAXIMA_MS) break;
            const amostra = await medirBloco(page, cdp, "sessao-" + ciclos);
            amostras.push(amostra); blocosFase.push(amostra);
            marcos.push(ciclos);
            faseAtual.marcosTrabalho.push(ciclos);
            faseAtual.marcosTemporaisMs.push(performance.now() - inicioReal);
            faseAtual.blocos = blocosFase.length;
            faseAtual.intervalos = blocosFase.length - 1;
            compararRecursos(referencia, amostra);
            faseAtual.duracaoMs = performance.now() - inicioFase;
            if (performance.now() - inicioReal >= SESSAO_MAXIMA_MS) break;
            if (faseAtual.duracaoMs >= FASE_MINIMA_MS && faseAtual.intervalos >= 3) {
                faseAtual.extensaoMs = Math.max(0, faseAtual.duracaoMs - FASE_MINIMA_MS);
                if (faseAtual.extensaoMs > 0 && !faseAtual.motivoExtensao) faseAtual.motivoExtensao = "conclusao do ciclo e coleta apos o minimo temporal";
                concluirFase();
                if (virou) {
                    telemetria.motivoEncerramento = "exposicao e trabalho suficientes";
                    break;
                }
                const inicioTransicao = performance.now();
                const antesVirada = await estadoMonitor(page);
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
                const inicioAquecimento = performance.now();
                await navegar();
                for (const modulo of modulos) await operar(modulo);
                await navegar();
                referencia = await medirBloco(page, cdp, "referencia-apos-virada");
                telemetria.aquecimentoMs = performance.now() - inicioAquecimento;
                amostras.push(referencia); blocosFase = [referencia];
                inicioFase = performance.now();
                telemetria.transicaoMs = inicioFase - inicioTransicao;
                virou = true;
                iniciarFase();
            } else if (faseAtual.duracaoMs >= FASE_MINIMA_MS) {
                faseAtual.motivoExtensao = "ciclos e intervalos insuficientes";
            }
            expect.soft(excecoes, "Excecoes nao tratadas").toEqual([]);
            const restante = Math.min(CADENCIA_MS - (performance.now() - inicioCiclo), SESSAO_MAXIMA_MS - (performance.now() - inicioReal));
            if (restante > 0) await new Promise(resolve => setTimeout(resolve, restante));
        }
        decorrido = performance.now() - inicioReal;
        if (telemetria.motivoEncerramento !== "exposicao e trabalho suficientes") {
            telemetria.motivoEncerramento = "limite da sessao atingido";
            telemetria.insuficienciaMetodologica = "Exposicao temporal ou trabalho insuficiente dentro do limite";
            if (faseAtual) faseAtual.duracaoMs = Math.max(0, Math.min(decorrido - faseAtual.inicioMs, SESSAO_MAXIMA_MS - faseAtual.inicioMs));
            throw new Error("Heap: insuficiencia metodologica no limite da sessao");
        }
        expect(decorrido).toBeGreaterThanOrEqual(DURACAO_REAL_MS);
        expect(virou).toBe(true);
        const final = amostras.at(-1);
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
        if (inicioReal !== undefined) {
            telemetria.duracaoEfetivaMs = performance.now() - inicioReal;
            if (telemetria.motivoEncerramento === "em andamento") telemetria.motivoEncerramento = "falha durante execucao";
        }
        await info.attach("estresse-sessao.json", { contentType: "application/json", body: JSON.stringify({
            projeto: info.project.name, duracaoRealMs: decorrido, duracaoPlanejadaMs: DURACAO_REAL_MS,
            ciclos, fasesHeap, marcosPorFase, decisaoHeap, telemetria, limiteHistoricoNaoAplicadoMiB: LIMITE_HEAP_RESIDUAL_MIB, amostras, operacoes, excecoes,
            limites: "CPU/heap via CDP Chromium; eventos de retomada sinteticos nao homologam suspensao real do sistema." }, null, 2) });
        await cdp.detach();
    }
});
