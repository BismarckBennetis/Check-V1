const { navegarHeap } = require("./support/navegacao-heap.cjs");
const { test, expect } = require("@playwright/test");
const { estabilizar, instalarMonitor, medirBloco, compararRecursos, avaliarHeap, decidirHeap } = require("./support/estresse.cjs");

/* PAINÉIS AVALIADOS */

const paineis = [
    {
        nome: "Estudo",
        seletor: ".card-estudo"
    },
    {
        nome: "Rotina",
        seletor: "#painel-rotina"
    },
    {
        nome: "Compromisso",
        seletor: "#painel-compromisso"
    },
    {
        nome: "Lembrete",
        seletor: "#painel-lembrete"
    },
    {
        nome: "Financeiro",
        seletor: ".card-financeiro"
    }
];

/* CICLO DE NAVEGAÇÃO */

async function navegar(page, cdp) {
    // Preservar click nativo do cenario curto.
    await navegarHeap(page, cdp, paineis, "click");
}

/* COLETAR MÉTRICAS DE MEMÓRIA */

/* TESTE DE ESTABILIDADE DA MEMÓRIA */

test("Memória: estabilidade durante navegação", async ({
    page,
    context
}, testInfo) => {

    test.setTimeout(180000);

    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await instalarMonitor(page);
    const excecoes = [];
    page.on("pageerror", erro => excecoes.push(String(erro)));
    await page.goto("/");

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    const cdp = await context.newCDPSession(page);

    const resultados = [];

    try {

        /* AQUECIMENTO INICIAL */

        for (let aquecimento = 0; aquecimento < 3; aquecimento++) await navegar(page, cdp);
        await estabilizar(page);

        resultados.push(
            await medirBloco(page, cdp, "Referência")
        );

        /* DEZ CICLOS COMPLETOS */

        for (let ciclo = 1; ciclo <= 10; ciclo++) {

            await navegar(page, cdp);
            await estabilizar(page);

            if ([2, 4, 6, 8, 10].includes(ciclo)) {

                resultados.push(
                    await medirBloco(page, cdp, `Ciclo ${ciclo}`)
                );

            }

        }

        const analiseHeap = avaliarHeap(resultados);
        const decisaoHeap = decidirHeap([analiseHeap], [[0, 2, 4, 6, 8, 10]]);
        if (analiseHeap.sinalPersistente) testInfo.annotations.push({
            type: "heap-tendencia", description: "Navegacao: " + analiseHeap.crescimentoBytes + " bytes"
        });
        await testInfo.attach("memoria.json", {
            body: JSON.stringify({ projeto: testInfo.project.name, resultados, analiseHeap, decisaoHeap, excecoes }, null, 2),
            contentType: "application/json"
        });
        expect(resultados).toHaveLength(6);
        expect(excecoes).toEqual([]);
        for (const amostra of resultados.slice(1)) compararRecursos(resultados[0], amostra);
        expect.soft(decisaoHeap.reprovar, "Heap: crescimento material ou acumulativo na navegacao").toBe(false);

    } finally {

        await cdp.detach();

    }

});
