const { test, expect } = require("@playwright/test");

const paineis = [
    "Estudo",
    "Rotina",
    "Compromisso",
    "Lembrete",
    "Financeiro"
];

/* COLETAR MÉTRICAS DO CHROMIUM */

async function coletar(cdp) {

    const resposta = await cdp.send(
        "Performance.getMetrics"
    );

    return Object.fromEntries(
        resposta.metrics.map(item => [
            item.name,
            item.value
        ])
    );

}

/* MEDIR PROCESSAMENTO */

async function medir(cdp, etapa, operacao) {

    const antes = await coletar(cdp);

    await operacao();

    const depois = await coletar(cdp);

    const diferenca = nome =>
        depois[nome] - antes[nome];

    const arredondar = valor =>
        Number(valor.toFixed(3));

    const duracao = diferenca("Timestamp");

    return {

        Etapa: etapa,

        Duracao_s: arredondar(duracao),

        OcupacaoThread_pct: arredondar(
            diferenca("TaskDuration") /
            duracao * 100
        ),

        Tarefas_ms: arredondar(
            diferenca("TaskDuration") * 1000
        ),

        JavaScript_ms: arredondar(
            diferenca("ScriptDuration") * 1000
        ),

        Layout_ms: arredondar(
            diferenca("LayoutDuration") * 1000
        ),

        Estilos_ms: arredondar(
            diferenca("RecalcStyleDuration") * 1000
        ),

        Layouts: diferenca("LayoutCount"),

        RecalculosCSS: diferenca("RecalcStyleCount")

    };

}

/* DIAGNÓSTICO DE PROCESSAMENTO */

test("CPU: repouso e navegação", async ({
    page,
    context
}, testInfo) => {

    test.setTimeout(120000);

    await page.emulateMedia({
        reducedMotion: "no-preference"
    });

    await page.goto("/");

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    await expect(
        page.locator("#navegacao-global")
    ).toBeVisible();

    const cdp = await context.newCDPSession(page);

    const resultados = [];

    try {

        await cdp.send("Performance.enable");

        /* A — REPOUSO COM ANIMAÇÕES */

        await page.waitForTimeout(1000);

        resultados.push(
            await medir(
                cdp,
                "Repouso animado",
                () => page.waitForTimeout(10000)
            )
        );

        /* B — REPOUSO COM MOVIMENTO REDUZIDO */

        await page.emulateMedia({
            reducedMotion: "reduce"
        });

        await page.waitForTimeout(1000);

        resultados.push(
            await medir(
                cdp,
                "Movimento reduzido",
                () => page.waitForTimeout(10000)
            )
        );

        /* RESTAURAR CONFIGURAÇÃO NORMAL */

        await page.emulateMedia({
            reducedMotion: "no-preference"
        });

        await page.waitForTimeout(1000);

        /* C — NAVEGAÇÃO CONTÍNUA */

        resultados.push(
            await medir(
                cdp,
                "Navegação",
                async () => {

                    for (
                        let ciclo = 0;
                        ciclo < 4;
                        ciclo++
                    ) {

                        for (const nome of paineis) {

                            await page.locator(
                                "#navegacao-global .botao-menu"
                            ).filter({
                                hasText: nome
                            }).click();

                            await page.waitForTimeout(500);

                        }

                    }

                }
            )
        );

        /* D — RECUPERAÇÃO */

        resultados.push(
            await medir(
                cdp,
                "Recuperação",
                () => page.waitForTimeout(10000)
            )
        );

        console.log(
            "\nPROCESSAMENTO — " +
            testInfo.project.name
        );

        console.table(resultados);

        await testInfo.attach("processamento.json", {

            body: JSON.stringify({
                projeto: testInfo.project.name,
                resultados
            }, null, 2),

            contentType: "application/json"

        });

        expect(resultados).toHaveLength(4);

        for (const resultado of resultados) {

            expect(
                Number.isFinite(
                    resultado.OcupacaoThread_pct
                )
            ).toBe(true);

            expect(resultado.Duracao_s)
                .toBeGreaterThan(0);

        }

    } finally {

        await cdp.send("Performance.disable");

        await cdp.detach();

    }

});
