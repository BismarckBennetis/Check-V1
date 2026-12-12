const { test, expect } = require("@playwright/test");

const REPETICOES = 5;

/* CALCULAR MEDIANA */

function mediana(valores) {

    const ordenados = valores
        .filter(valor => Number.isFinite(valor))
        .sort((a, b) => a - b);

    if (!ordenados.length) return null;

    const meio = Math.floor(ordenados.length / 2);

    return Math.round(
        ordenados.length % 2
            ? ordenados[meio]
            : (ordenados[meio - 1] + ordenados[meio]) / 2
    );

}

/* DESEMPENHO DE INICIALIZAÇÃO */

test("Desempenho: referência inicial", async ({
    browser
}, testInfo) => {

    test.setTimeout(180000);

    const resultados = [];

    const viewport = testInfo.project.use.viewport;

    for (let i = 0; i < REPETICOES; i++) {

        /* CONTEXTO NOVO E ISOLADO */

        const contexto = await browser.newContext({
            viewport,
            isMobile: true,
            hasTouch: true,
            deviceScaleFactor: 1
        });

        try {

            const page = await contexto.newPage();

            const falhas = [];

            page.on("requestfailed", request => {

                falhas.push({
                    recurso: request.url(),
                    erro: request.failure()?.errorText
                });

            });

            /* MONITORAR LCP */

            await page.addInitScript(() => {

                window.__lcp = null;

                const observer = new PerformanceObserver(
                    lista => {

                        for (const entrada of lista.getEntries()) {

                            window.__lcp = entrada.startTime;

                        }

                    }
                );

                observer.observe({
                    type: "largest-contentful-paint",
                    buffered: true
                });

            });

            /* CARREGAR O APLICATIVO */

            const resposta = await page.goto(
                "http://127.0.0.1:4173/",
                {
                    waitUntil: "load",
                    timeout: 30000
                }
            );

            expect(resposta.status()).toBe(200);

            await expect(
                page.locator("#navegacao-global")
            ).toBeVisible();

            await page.evaluate(async () => {

                await document.fonts.ready;

                await new Promise(resolve =>
                    requestAnimationFrame(() =>
                        requestAnimationFrame(resolve)
                    )
                );

            });

            /* COLETAR MÉTRICAS */

            const metricas = await page.evaluate(() => {

                const navegacao =
                    performance.getEntriesByType(
                        "navigation"
                    )[0];

                const recursos =
                    performance.getEntriesByType(
                        "resource"
                    );

                const fcp =
                    performance.getEntriesByName(
                        "first-contentful-paint"
                    )[0];

                const locais = recursos.filter(item =>

                    new URL(item.name).origin ===
                    location.origin

                );

                const arredondar = valor =>
                    Number.isFinite(valor)
                        ? Math.round(valor)
                        : null;

                return {

                    TTFB: arredondar(
                        navegacao.responseStart
                    ),

                    FCP: arredondar(
                        fcp?.startTime
                    ),

                    LCP: arredondar(
                        window.__lcp
                    ),

                    DOM: arredondar(
                        navegacao.domContentLoadedEventEnd
                    ),

                    LOAD: arredondar(
                        navegacao.loadEventEnd
                    ),

                    Requisicoes: recursos.length + 1,

                    TransferenciaKB: Math.round(
                        (
                            navegacao.transferSize +
                            recursos.reduce(
                                (total, item) =>
                                    total + item.transferSize,
                                0
                            )
                        ) / 1024
                    ),

                    ArquivosLocaisKB: Math.round(
                        (
                            navegacao.decodedBodySize +
                            locais.reduce(
                                (total, item) =>
                                    total + item.decodedBodySize,
                                0
                            )
                        ) / 1024
                    )

                };

            });

            /* AUDITORIA DO TAMANHO DOS RECURSOS */

if (i === 0) {

    const auditoria = await page.evaluate(() => {

        const entradas = [
            ...performance.getEntriesByType("navigation"),
            ...performance.getEntriesByType("resource")
        ];

        const kb = bytes =>
            Number((bytes / 1024).toFixed(2));

        return entradas.map(item => {

            const url = new URL(item.name);
            const local = url.origin === location.origin;

            return {

                Arquivo: local
                    ? url.pathname
                    : url.hostname + url.pathname,

                Origem: local
                    ? "Local"
                    : "Externa",

                OriginalKB: kb(item.decodedBodySize),

                CodificadoKB: kb(item.encodedBodySize),

                TransferidoKB: kb(item.transferSize)

            };

        }).sort((a, b) =>
            b.OriginalKB - a.OriginalKB
        );

    });

    console.log("\nAUDITORIA DOS RECURSOS:");

    console.table(auditoria);

}

            resultados.push({
                Execucao: i + 1,
                ...metricas,
                Falhas: falhas.length
            });

            if (falhas.length) {

                console.log(
                    "Falhas de carregamento:",
                    falhas
                );

            }

        } finally {

            await contexto.close();

        }

    }

    /* APRESENTAR RESULTADOS */

    console.log(
        "\nDESEMPENHO — " + testInfo.project.name
    );

    console.table(resultados);

    const resumo = {};

    for (const chave of [
        "TTFB",
        "FCP",
        "LCP",
        "DOM",
        "LOAD",
        "Requisicoes",
        "TransferenciaKB",
        "ArquivosLocaisKB"
    ]) {

        resumo[chave] = mediana(
            resultados.map(item => item[chave])
        );

    }

    console.log("\nMEDIANAS:");

    console.table([resumo]);

    /* REGISTRAR RESULTADOS NO RELATÓRIO */

    await testInfo.attach(
        "desempenho-inicial.json",
        {
            body: JSON.stringify({
                projeto: testInfo.project.name,
                resultados,
                resumo
            }, null, 2),

            contentType: "application/json"
        }
    );

    expect(resultados).toHaveLength(REPETICOES);

});