const { test, expect } = require("@playwright/test");

/* CONFIGURAÇÃO VISUAL PADRONIZADA */

test.use({
    locale: "pt-BR",
    timezoneId: "America/Campo_Grande",
    reducedMotion: "reduce"
});

/* PAINÉIS PRINCIPAIS */

const PAINEIS = [
    {
        nome: "Financeiro",
        id: "financeiro",
        seletor: ".grade-cards > .card-financeiro"
    },
    {
        nome: "Estudo",
        id: "estudo",
        seletor: ".grade-cards > .card-estudo"
    },
    {
        nome: "Rotina",
        id: "rotina",
        seletor: "#painel-rotina"
    },
    {
        nome: "Compromisso",
        id: "compromisso",
        seletor: "#painel-compromisso"
    },
    {
        nome: "Lembrete",
        id: "lembrete",
        seletor: "#painel-lembrete"
    }
];

/* REFERÊNCIAS VISUAIS */

for (const painel of PAINEIS) {

    test(`Visual: ${painel.nome} vazio`, async ({ page }) => {

        await page.clock.setFixedTime(
            new Date("2026-12-12T12:00:00-04:00")
        );

        await page.goto("/");

        await page.locator(
            "#navegacao-global .botao-menu"
        ).filter({
            hasText: painel.nome
        }).click();

        const alvo = page.locator(painel.seletor);

        await expect(alvo).toBeVisible();

        await expect.poll(() =>
            alvo.evaluate(elemento => {

                const atual =
                    elemento.getBoundingClientRect();

                const pai =
                    elemento.parentElement.getBoundingClientRect();

                return (
                    Math.abs(atual.left - pai.left) < 5 &&
                    Number(getComputedStyle(elemento).opacity) > 0.98
                );

            })
        ).toBe(true);

        await page.evaluate(async () => {
            await document.fonts.ready;
        });

        await expect(page).toHaveScreenshot(
            `${painel.id}-vazio.png`,
            {
                animations: "disabled",
                caret: "hide",
                scale: "css",
                maxDiffPixels: 0
            }
        );

        /* CAPTURA INTEGRAL DO PAINEL */

await alvo.scrollIntoViewIfNeeded();

await expect(alvo).toHaveScreenshot(
    `${painel.id}-completo-vazio.png`,
    {
        animations: "disabled",
        caret: "hide",
        scale: "css",
        maxDiffPixels: 0
    }
);

    });

}

async function prepararRegistros(page, modulo) {

    await page.evaluate((modulo) => {

            const datas = [
                "2026-12-11",
                "2026-12-12",
                "2026-12-13"
            ];

            datas.forEach((data, i) => {

                const base = {
                    titulo: ["Registro pendente",
                             "Registro concluído",
                             "Registro futuro"][i],
                    descricao: "Teste visual"
                };

                const configuracoes = {

                    financeiro: {
                        tipo: "despesa",
                        tipoLancamento: "avista",
                        valorCentavos: 12550,
                        data,
                        pago: i === 1,
                        prioritaria: i === 0
                    },

                    estudo: {
                        tipo: "atividade",
                        assunto: "Matemática",
                        dataInicio: data,
                        dataPrazo: data,
                        horasDiarias: 2,
                        dias: [1, 3, 5],
                        concluida: i === 1,
                        prioritaria: i === 0
                    },

                    rotina: {
                        data,
                        horario: "09:00",
                        concluida: i === 1
                    },

                    compromisso: {
                        data,
                        horario: "14:30",
                        concluido: i === 1,
                        prioritario: i === 0
                    },

                    lembrete: {
                        data,
                        horario: "15:30",
                        concluido: i === 1
                    }

                };

                window.CheckData.adicionar(modulo, {
                    ...base,
                    ...configuracoes[modulo]
                });

            });

        }, modulo);

}

/* TEST-08.5 — PAINÉIS PREENCHIDOS */

for (const painel of PAINEIS) {

    test(`Visual: ${painel.nome} preenchido`, async ({ page }) => {

        await page.clock.setFixedTime(
            new Date("2026-12-12T12:00:00-04:00")
        );

        await page.goto("/");

        /* REGISTROS SINTÉTICOS */

        await prepararRegistros(page, painel.id);

        await page.locator(
            "#navegacao-global .botao-menu"
        ).filter({
            hasText: painel.nome
        }).click();

        const alvo = page.locator(painel.seletor);

        await expect(alvo).toBeVisible();

        await expect.poll(() =>
            alvo.evaluate(elemento => {

                const atual =
                    elemento.getBoundingClientRect();

                const pai =
                    elemento.parentElement.getBoundingClientRect();

                return (
                    Math.abs(atual.left - pai.left) < 5 &&
                    Number(getComputedStyle(elemento).opacity) > 0.98
                );

            })
        ).toBe(true);

        await page.evaluate(async () => {
            await document.fonts.ready;
        });

        await alvo.scrollIntoViewIfNeeded();

        await expect(alvo).toHaveScreenshot(
            `${painel.id}-completo-preenchido.png`,
            {
                animations: "disabled",
                caret: "hide",
                scale: "css",
                maxDiffPixels: 0
            }
        );

    });

}

/* TEST-08.6 — MEUS PLANOS */

for (const painel of PAINEIS) {

    test(`Visual: Meus Planos - ${painel.nome}`, async ({ page }) => {

        await page.clock.setFixedTime(
            new Date("2026-12-12T12:00:00-04:00")
        );

        await page.goto("/");

        await page.locator(
            "#navegacao-global .botao-menu"
        ).filter({
            hasText: painel.nome
        }).click();

        const principal = page.locator(painel.seletor);

        await expect.poll(() =>
            principal.evaluate(elemento => {

                const atual =
                    elemento.getBoundingClientRect();

                const pai =
                    elemento.parentElement.getBoundingClientRect();

                return (
                    Math.abs(atual.left - pai.left) < 5 &&
                    Number(getComputedStyle(elemento).opacity) > 0.98
                );

            })
        ).toBe(true);

        await principal.locator(".botao-detalhes").click();

        await expect(
            page.locator("#pagina-meus-planos")
        ).toBeVisible();

        const detalhes = page.locator(
            `.meus-planos-painel[data-painel="${painel.id}"]`
        );

        await expect(detalhes).toBeVisible();

        await page.evaluate(async () => {
            await document.fonts.ready;
        });

        const opcoes = {
            animations: "disabled",
            caret: "hide",
            scale: "css",
            maxDiffPixels: 0
        };

        /* ESTADO VAZIO */

       await expect.soft(detalhes).toHaveScreenshot(
            `meus-planos-${painel.id}-vazio.png`,
            opcoes
        );

        /* ESTADO PREENCHIDO */

        await prepararRegistros(page, painel.id);

        await expect(
            detalhes.getByText("Registro pendente", {
                exact: true
            }).first()
        ).toBeVisible();

        await expect.soft(detalhes).toHaveScreenshot(
            `meus-planos-${painel.id}-preenchido.png`,
            opcoes
        );

    });

}

/* TEST-08.7.1 — MENU LATERAL */

test("Visual: Menu lateral aberto", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date("2026-12-12T12:00:00-04:00")
    );

    await page.goto("/");

    await page.locator(
        "[data-menu-lateral-toggle]"
    ).click();

    const menu = page.locator("#painel-esquerdo");

    await expect(menu).toBeVisible();

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    await expect(page).toHaveScreenshot(
        "menu-lateral-aberto.png",
        {
            animations: "disabled",
            caret: "hide",
            scale: "css",
            maxDiffPixels: 0
        }
    );

});

/* TEST-08.7.2 — FORMULÁRIO FINANCEIRO */

test("Visual: Formulario Financeiro", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date("2026-12-12T12:00:00-04:00")
    );

    await page.goto("/");

    await page.locator(
        "#navegacao-global .botao-menu"
    ).filter({ hasText: "Financeiro" }).click();

    const principal = page.locator(
        ".grade-cards > .card-financeiro"
    );

    await principal.locator(".botao-detalhes").click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    await page.getByRole("button", {
        name: "Adicionar novo registro financeiro",
        exact: true
    }).click();

    const formulario = page.locator(
        ".financeiro-novo-dialog"
    );

    await expect(formulario).toBeVisible();

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    await expect(page).toHaveScreenshot(
        "formulario-financeiro-aberto.png",
        {
            animations: "disabled",
            caret: "hide",
            scale: "css",
            maxDiffPixels: 0
        }
    );

});

/* TEST-08.7.3 — FORMULÁRIO ESTUDO */

test("Visual: Formulario Estudo", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date("2026-12-12T12:00:00-04:00")
    );

    await page.goto("/");

    await page.locator(
        "#navegacao-global .botao-menu"
    ).filter({ hasText: "Estudo" }).click();

    const principal = page.locator(
        ".grade-cards > .card-estudo"
    );

    await principal.locator(".botao-detalhes").click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    const painel = page.locator(
        '.meus-planos-painel[data-painel="estudo"]'
    );

    await expect(painel).toBeVisible();

    await painel.locator(".check-module-add").click();

    await expect(
        painel.locator(".check-module-form")
    ).toBeVisible();

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    await expect(page).toHaveScreenshot(
        "formulario-estudo-aberto.png",
        {
            animations: "disabled",
            caret: "hide",
            scale: "css",
            maxDiffPixels: 0
        }
    );

});
test("Visual: Formulario Rotina", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date("2026-12-12T12:00:00-04:00")
    );

    await page.goto("/");

    await page.locator(
        "#navegacao-global .botao-menu"
    ).filter({ hasText: "Rotina" }).click();

    const principal = page.locator(
        ".grade-cards > #painel-rotina"
    );

    await principal.locator(".botao-detalhes").click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    const painel = page.locator(
        '.meus-planos-painel[data-painel="rotina"]'
    );

    await expect(painel).toBeVisible();

    await painel.locator(".check-module-add").click();

    await expect(
        painel.locator(".check-module-dialog[open]")
    ).toBeVisible();

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    await expect(page).toHaveScreenshot(
        "formulario-rotina-aberto.png",
        {
            animations: "disabled",
            caret: "hide",
            scale: "css",
            maxDiffPixels: 0
        }
    );

});

test("Visual: Formulario Compromisso", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date("2026-12-12T12:00:00-04:00")
    );

    await page.goto("/");

    await page.locator(
        "#navegacao-global .botao-menu"
    ).filter({ hasText: "Compromisso" }).click();

    const principal = page.locator(
        ".grade-cards > #painel-compromisso"
    );

    await principal.locator(".botao-detalhes").click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    const painel = page.locator(
        '.meus-planos-painel[data-painel="compromisso"]'
    );

    await expect(painel).toBeVisible();

    await painel.locator(".check-module-add").click();

    await expect(
        painel.locator(".check-module-dialog[open]")
    ).toBeVisible();

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    await expect(page).toHaveScreenshot(
        "formulario-compromisso-aberto.png",
        {
            animations: "disabled",
            caret: "hide",
            scale: "css",
            maxDiffPixels: 0
        }
    );

});

test("Visual: Formulario Lembrete", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date("2026-12-12T12:00:00-04:00")
    );

    await page.goto("/");

    await page.locator(
        "#navegacao-global .botao-menu"
    ).filter({ hasText: "Lembrete" }).click();

    const principal = page.locator(
        ".grade-cards > #painel-lembrete"
    );

    await principal.locator(".botao-detalhes").click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    const painel = page.locator(
        '.meus-planos-painel[data-painel="lembrete"]'
    );

    await expect(painel).toBeVisible();

    await painel.locator(".check-module-add").click();

    await expect(
        painel.locator(".check-module-dialog[open]")
    ).toBeVisible();

    await page.evaluate(async () => {
        await document.fonts.ready;
    });

    await expect(page).toHaveScreenshot(
        "formulario-lembrete-aberto.png",
        {
            animations: "disabled",
            caret: "hide",
            scale: "css",
            maxDiffPixels: 0
        }
    );

});
