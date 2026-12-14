// Diagnostico avulso: nao coletado pela configuracao regular da suite.
const { test, expect } = require("@playwright/test");
const { createHash } = require("node:crypto");
const { modulos, preparar } = require("../e2e/support/volume.cjs");
const { instalarMonitor, estabilizar, medirRecursos, LIMITE_HEAP_RESIDUAL_MIB } = require("../e2e/support/estresse.cjs");
test.use({ locale: "pt-BR", timezoneId: "America/Campo_Grande", reducedMotion: "reduce" });

test("Diagnostico avulso: estabilidade curta Mobile-360", async ({ page, context }, info) => {
    test.setTimeout(180000);
    const relatorio = { diagnosticoSomente: true, limiteExistenteMiB: LIMITE_HEAP_RESIDUAL_MIB,
        amostras: [], excecoes: [], observacao: "Sucesso desta coleta nao homologa os testes de recursos reprovados." };
    page.on("pageerror", erro => relatorio.excecoes.push(String(erro)));
    let cdp, baseDados, assinaturas, inicio = performance.now(), destacadosDisponiveis = true;
    const consultar = () => page.evaluate(ids => Object.fromEntries(ids.map(id => [id, window.CheckData.listar(id)])), modulos.map(m => m.id));
    const navegar = async () => {
        for (const modulo of modulos) {
            await page.locator("#navegacao-global .botao-menu").filter({ hasText: modulo.nome }).tap();
            await expect.poll(() => page.locator(modulo.seletor).evaluate(el =>
                Math.abs(el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left) < 5 &&
                Number(getComputedStyle(el).opacity) > .98)).toBe(true);
        }
        await estabilizar(page);
    };
    const coletar = async etapa => {
        // Contadores globais primeiro; inventario posterior pode alocar memoria de instrumentacao.
        const amostra = await medirRecursos(page, cdp, etapa);
        amostra.decorridoMs = performance.now() - inicio;
        relatorio.amostras.push(amostra); // Preservar mesmo se o inventario posterior falhar.
        amostra.conectado = await page.evaluate(modulos => {
            function contar(raiz) {
                const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_ALL);
                let total = 1; while (walker.nextNode()) total++;
                return total;
            }
            return { escopo: "DOM conectado light-DOM; nao inclui arvores internas do navegador ou shadow DOM",
                nos: contar(document), visibilidade: document.visibilityState, documentoComFoco: document.hasFocus(),
                foco: document.activeElement?.id || document.activeElement?.tagName,
                viewport: { largura: innerWidth, altura: innerHeight },
                paineis: modulos.map(m => {
                    const el = document.querySelector(m.seletor);
                    const retangulo = el.getBoundingClientRect();
                    return { id: m.id, nos: contar(el), html: el.outerHTML,
                        esquerda: retangulo.left, opacidade: getComputedStyle(el).opacity,
                        scrollTop: el.scrollTop, scrollLeft: el.scrollLeft };
                }) };
        }, modulos);
        for (const painel of amostra.conectado.paineis) {
            painel.hashHTML = createHash("sha256").update(painel.html).digest("hex");
            delete painel.html; // Nao acumular documentos completos no relatorio.
        }
        if (destacadosDisponiveis) {
            try {
                amostra.destacados = await cdp.send("DOM.getDetachedDomNodes");
            } catch (erro) {
                if (!/wasn't found|not found|not supported|Unknown method|Method not found/i.test(String(erro))) throw erro;
                destacadosDisponiveis = false;
                relatorio.limitacaoDestacados = String(erro);
            }
        }
        // Nao subtrair contadores CDP e light-DOM: seus universos sao diferentes.
        expect(await consultar()).toEqual(baseDados);
        expect(amostra.monitor.gravacoes).toBe(0);
        expect(amostra.monitor.eventosDados).toBe(0);
        expect(amostra.monitor.timersTempo).toBe(1);
        expect(amostra.monitor.picoTimersTempo).toBe(1);
        expect(amostra.monitor.assinaturasTempo).toBe(assinaturas);
        expect(amostra.monitor.rejeicao).toBeNull();
        expect(relatorio.excecoes).toEqual([]);
    };
    try {
        await page.clock.setFixedTime(new Date("2026-12-12T23:58:00-04:00"));
        await instalarMonitor(page);
        await page.goto("/");
        await preparar(page, 900);
        await page.reload();
        await page.evaluate(() => document.fonts.ready);
        cdp = await context.newCDPSession(page);
        baseDados = await consultar();
        for (const lista of Object.values(baseDados)) {
            expect(lista).toHaveLength(180);
            expect(new Set(lista.map(r => r.id)).size).toBe(180);
        }
        for (let ciclo = 0; ciclo < 3; ciclo++) await navegar();
        assinaturas = await page.evaluate(() => [...window.__estresse.assinaturas.values()].reduce((s, v) => s + v.size, 0));
        expect(assinaturas).toBeGreaterThan(0);
        for (const fase of ["antes", "apos"]) {
            if (fase === "apos") {
                const eventosAntes = await page.evaluate(() => window.__estresse.eventosTempo);
                await page.clock.setFixedTime(new Date("2026-12-13T00:01:00-04:00"));
                await page.evaluate(() => {
                    window.dispatchEvent(new Event("pageshow"));
                    document.dispatchEvent(new Event("visibilitychange"));
                });
                await expect.poll(() => page.evaluate(() => window.CheckClock.obterEstado().dataLocal)).toBe("2026-12-13");
                expect(await page.evaluate(() => window.__estresse.eventosTempo)).toBe(eventosAntes + 1);
                await coletar("apos-virada-antes-do-aquecimento");
                for (let ciclo = 0; ciclo < 3; ciclo++) await navegar();
            }
            for (let bloco = 0; bloco < 3; bloco++) {
                if (bloco > 0) for (let ciclo = 0; ciclo < 2; ciclo++) await navegar();
                await coletar(`${fase}-bloco-${bloco}-gc1`);
                await coletar(`${fase}-bloco-${bloco}-gc2`);
            }
        }
    } finally {
        relatorio.duracaoRealMs = performance.now() - inicio;
        await info.attach("estabilidade-curta.json", { contentType: "application/json", body: JSON.stringify(relatorio, null, 2) });
        if (cdp) await cdp.detach();
    }
});
