const { test, expect } = require("@playwright/test");
const { estabilizar, instalarMonitor, medirBloco, compararRecursos, avaliarHeap } = require("./support/estresse.cjs");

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

        for (let aquecimento = 0; aquecimento < 3; aquecimento++) await navegar(page);
        await estabilizar(page);

        resultados.push(
            await medirBloco(page, cdp, "Referência")
        );

        /* DEZ CICLOS COMPLETOS */

        for (let ciclo = 1; ciclo <= 10; ciclo++) {

            await navegar(page);
            await estabilizar(page);

            if ([2, 4, 6, 8, 10].includes(ciclo)) {

                resultados.push(
                    await medirBloco(page, cdp, `Ciclo ${ciclo}`)
                );

            }

        }

        const analiseHeap = avaliarHeap(resultados);
        await testInfo.attach("memoria.json", {
            body: JSON.stringify({ projeto: testInfo.project.name, resultados, analiseHeap, excecoes }, null, 2),
            contentType: "application/json"
        });
        expect(resultados).toHaveLength(6);
        expect(excecoes).toEqual([]);
        for (const amostra of resultados.slice(1)) compararRecursos(resultados[0], amostra);
        expect.soft(analiseHeap.sinalPersistente,
            "Crescimento repetido superior a dispersao do controle requer diagnostico, nao prova vazamento").toBe(false);

    } finally {

        await cdp.detach();

    }

});
