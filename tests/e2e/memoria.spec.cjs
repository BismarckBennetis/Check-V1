const { test, expect } = require("@playwright/test");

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

async function navegar(page) {

    for (const painel of paineis) {

        await page.locator(
            "#navegacao-global .botao-menu"
        ).filter({
            hasText: painel.nome
        }).click();

        await expect.poll(async () => {

            return page.locator(painel.seletor)
                .evaluate(elemento => {

                    const atual =
                        elemento.getBoundingClientRect();

                    const pai =
                        elemento.parentElement
                            .getBoundingClientRect();

                    const opacidade = Number(
                        getComputedStyle(elemento).opacity
                    );

                    return (
                        Math.abs(atual.left - pai.left) < 5 &&
                        opacidade > 0.98
                    );

                });

        }).toBe(true);

    }

}

/* COLETAR MÉTRICAS DE MEMÓRIA */

async function medir(cdp, etapa) {

    await cdp.send("HeapProfiler.collectGarbage");

    const heap = await cdp.send(
        "Runtime.getHeapUsage"
    );

    const dom = await cdp.send(
        "Memory.getDOMCounters"
    );

    const mib = bytes =>
        Number((bytes / 1024 / 1024).toFixed(3));

    return {
        Etapa: etapa,
        HeapUsadoMiB: mib(heap.usedSize),
        HeapAlocadoMiB: mib(heap.totalSize),
        Documentos: dom.documents,
        ElementosDOM: dom.nodes,
        Eventos: dom.jsEventListeners
    };

}

/* TESTE DE ESTABILIDADE DA MEMÓRIA */

test("Memória: estabilidade durante navegação", async ({
    page,
    context
}, testInfo) => {

    test.setTimeout(180000);

    await page.goto("/");

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    const cdp = await context.newCDPSession(page);

    const resultados = [];

    try {

        /* AQUECIMENTO INICIAL */

        await navegar(page);

        resultados.push(
            await medir(cdp, "Referência")
        );

        /* DEZ CICLOS COMPLETOS */

        for (let ciclo = 1; ciclo <= 10; ciclo++) {

            await navegar(page);

            if ([1, 5, 10].includes(ciclo)) {

                resultados.push(
                    await medir(cdp, `Ciclo ${ciclo}`)
                );

            }

        }

        console.log(
            "\nMEMÓRIA — " + testInfo.project.name
        );

        console.table(resultados);

        const inicial = resultados[0];
        const final = resultados.at(-1);

        const variacao = {
            HeapMiB: Number((
                final.HeapUsadoMiB -
                inicial.HeapUsadoMiB
            ).toFixed(3)),

            ElementosDOM:
                final.ElementosDOM -
                inicial.ElementosDOM,

            Eventos:
                final.Eventos -
                inicial.Eventos,

            Documentos:
                final.Documentos -
                inicial.Documentos
        };

        console.log("\nVARIAÇÃO FINAL:");

        console.table([variacao]);

        await testInfo.attach("memoria.json", {
            body: JSON.stringify({
                projeto: testInfo.project.name,
                resultados,
                variacao
            }, null, 2),

            contentType: "application/json"
        });

        expect(resultados).toHaveLength(4);

    } finally {

        await cdp.detach();

    }

});