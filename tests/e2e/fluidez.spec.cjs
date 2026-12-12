const { test, expect } = require("@playwright/test");

/* PAINÉIS AVALIADOS */

const paineis = [
    "Estudo",
    "Rotina",
    "Compromisso",
    "Lembrete",
    "Financeiro"
];

/* INICIAR MONITORAMENTO */

async function iniciar(page) {

    await page.evaluate(() => {

        const estado = {
            ativo: true,
            inicio: performance.now(),
            anterior: null,
            intervalos: [],
            tarefasLongas: []
        };

        const observador = new PerformanceObserver(lista => {

            for (const entrada of lista.getEntries()) {

                estado.tarefasLongas.push(
                    entrada.duration
                );

            }

        });

        observador.observe({
            type: "longtask",
            buffered: false
        });

        function quadro(agora) {

            if (!estado.ativo) return;

            if (estado.anterior !== null) {

                estado.intervalos.push(
                    agora - estado.anterior
                );

            }

            estado.anterior = agora;

            estado.raf = requestAnimationFrame(quadro);

        }

        estado.observador = observador;
        estado.raf = requestAnimationFrame(quadro);

        window.__fluidezTeste = estado;

    });

}

/* FINALIZAR E CALCULAR MÉTRICAS */

async function finalizar(page, etapa) {

    return page.evaluate(etapa => {

        const estado = window.__fluidezTeste;

        estado.ativo = false;

        cancelAnimationFrame(estado.raf);

        for (const entrada of estado.observador.takeRecords()) {

            estado.tarefasLongas.push(
                entrada.duration
            );

        }

        estado.observador.disconnect();

        const intervalos = [...estado.intervalos]
            .sort((a, b) => a - b);

        const soma = intervalos.reduce(
            (total, valor) => total + valor,
            0
        );

        const arredondar = valor =>
            Number(valor.toFixed(2));

        const percentil = p =>
            intervalos[
                Math.ceil(intervalos.length * p) - 1
            ] ?? 0;

        const resultado = {

            Etapa: etapa,

            Quadros: intervalos.length,

            FPS: arredondar(
                soma > 0
                    ? intervalos.length * 1000 / soma
                    : 0
            ),

            Mediana_ms: arredondar(
                percentil(0.50)
            ),

            P95_ms: arredondar(
                percentil(0.95)
            ),

            Maximo_ms: arredondar(
                Math.max(0, ...intervalos)
            ),

            Acima33ms: intervalos.filter(
                valor => valor > 33.33
            ).length,

            Acima50ms: intervalos.filter(
                valor => valor > 50
            ).length,

            TarefasLongas:
                estado.tarefasLongas.length,

            MaiorTarefa_ms: arredondar(
                Math.max(0, ...estado.tarefasLongas)
            )

        };

        delete window.__fluidezTeste;

        return resultado;

    }, etapa);

}

/* DIAGNÓSTICO DE FLUIDEZ */

test("Fluidez: repouso e navegação", async ({
    page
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

    const resultados = [];

    /* CENÁRIO A — APLICATIVO EM REPOUSO */

    await iniciar(page);

    await page.waitForTimeout(10000);

    resultados.push(
        await finalizar(page, "Repouso")
    );

    /* CENÁRIO B — NAVEGAÇÃO CONTÍNUA */

    await iniciar(page);

    for (let ciclo = 0; ciclo < 4; ciclo++) {

        for (const nome of paineis) {

            await page.locator(
                "#navegacao-global .botao-menu"
            ).filter({
                hasText: nome
            }).click();

            await page.waitForTimeout(500);

        }

    }

    resultados.push(
        await finalizar(page, "Navegação")
    );

    /* CENÁRIO C — RECUPERAÇÃO */

    await iniciar(page);

    await page.waitForTimeout(5000);

    resultados.push(
        await finalizar(page, "Recuperação")
    );

    console.log(
        "\nFLUIDEZ — " + testInfo.project.name
    );

    console.table(resultados);

    await testInfo.attach("fluidez.json", {

        body: JSON.stringify({
            projeto: testInfo.project.name,
            resultados
        }, null, 2),

        contentType: "application/json"

    });

    expect(resultados).toHaveLength(3);

    for (const resultado of resultados) {

        expect(resultado.Quadros)
            .toBeGreaterThan(0);

    }

});