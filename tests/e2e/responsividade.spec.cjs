const { test, expect } = require("@playwright/test");

const paineis = [
    ".card-financeiro",
    ".card-estudo",
    "#painel-rotina",
    "#painel-compromisso",
    "#painel-lembrete"
];

test.beforeEach(async ({ page }) => {
    await page.goto("/");
});

/* TRANSPORDAMENTO HORIZONTAL DA PÁGINA */

test("Página não ultrapassa a largura da tela", async ({ page }) => {

    const excesso = await page.evaluate(() =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );

    expect(excesso).toBeLessThanOrEqual(2);

});

/* DIMENSÕES E POSIÇÃO DOS BOTÕES */

test("Seis botões permanecem dentro da tela", async ({ page }) => {

    const botoes = page.locator(
        "#navegacao-global .botao-menu"
    );

    await expect(botoes).toHaveCount(6);

    const largura = page.viewportSize().width;

    for (const botao of await botoes.all()) {

        await expect(botao).toBeVisible();

        const area = await botao.boundingBox();

        expect(area.x).toBeGreaterThanOrEqual(-1);

        expect(area.x + area.width)
            .toBeLessThanOrEqual(largura + 1);

    }

});

/* SOBREPOSIÇÃO ENTRE BOTÕES */

test("Botões superiores não se sobrepõem", async ({ page }) => {

    const botoes = page.locator(
        "#navegacao-global .botao-menu"
    );

    const areas = [];

    for (const botao of await botoes.all()) {
        areas.push(await botao.boundingBox());
    }

    for (let i = 0; i < areas.length; i++) {

        for (let j = i + 1; j < areas.length; j++) {

            const a = areas[i];
            const b = areas[j];

            const sobreposicao =
                a.x < b.x + b.width &&
                a.x + a.width > b.x &&
                a.y < b.y + b.height &&
                a.y + a.height > b.y;

            expect(
                sobreposicao,
                `Sobreposição entre botões ${i + 1} e ${j + 1}`
            ).toBe(false);

        }
    }

});

/* DIMENSÕES PADRONIZADAS DOS CINCO PAINÉIS */

for (const seletor of paineis) {

    test(`Dimensões mobile: ${seletor}`, async ({ page }) => {

        const carrossel = page.locator(".grade-cards");

        const painel = carrossel.locator(seletor);

        const dimensoes = await painel.evaluate(elemento => ({
            altura: elemento.offsetHeight,
            largura: elemento.offsetWidth,
            larguraCarrossel: elemento.parentElement.clientWidth
        }));

        if (seletor === "#painel-rotina" ||
            seletor === "#painel-lembrete") {
            expect(dimensoes.altura).toBeGreaterThanOrEqual(725);
        } else {
            expect(dimensoes.altura).toBe(725);
        }

        const ajusteEstudo =
    seletor === ".card-estudo" &&
    page.viewportSize().width <= 375
        ? 4
        : 0;

expect(dimensoes.largura).toBe(
    dimensoes.larguraCarrossel - ajusteEstudo
);

    });

}