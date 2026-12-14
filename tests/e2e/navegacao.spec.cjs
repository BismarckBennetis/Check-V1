const { test, expect } = require("@playwright/test");

const paineis = [
    { nome: "Financeiro", seletor: ".card-financeiro", id: "financeiro" },
    { nome: "Estudo", seletor: ".card-estudo", id: "estudo" },
    { nome: "Rotina", seletor: "#painel-rotina", id: "rotina" },
    { nome: "Compromisso", seletor: "#painel-compromisso", id: "compromisso" },
    { nome: "Lembrete", seletor: "#painel-lembrete", id: "lembrete" }
];

/* NAVEGAÇÃO PELOS BOTÕES SUPERIORES */

function botaoSuperior(page, nome) {
    return page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: nome });
}

/* VALIDAR POSICIONAMENTO REAL DO PAINEL */

async function validarPainel(page, painel) {

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeHidden();

    const carrossel = page.locator(".grade-cards");

    await expect(carrossel).toBeVisible();

    const destino = carrossel.locator(painel.seletor);

    await expect(destino).toBeVisible();

    await expect.poll(async () => {
        return destino.evaluate(elemento => {
            const faixa = elemento.parentElement;

            return Math.abs(
                elemento.getBoundingClientRect().left -
                faixa.getBoundingClientRect().left
            );
        });
    }).toBeLessThan(5);

    await expect.poll(async () => {
        return destino.evaluate(elemento =>
            Number(getComputedStyle(elemento).opacity)
        );
    }).toBeGreaterThan(0.98);
}

/* TESTES DOS CINCO PAINÉIS */

for (const painel of paineis) {

    test(`Navegação direta: ${painel.nome}`, async ({ page }) => {

        await page.goto("/");

        const origem = painel.id === "financeiro"
            ? paineis[4]
            : paineis[0];

        await botaoSuperior(page, origem.nome).click();
        await validarPainel(page, origem);

        await botaoSuperior(page, painel.nome).click();
        await validarPainel(page, painel);

    });

    test(`Meus Planos: retorno para ${painel.nome}`, async ({ page }) => {

        await page.goto("/");

        const origem = painel.id === "financeiro"
            ? paineis[4]
            : paineis[0];

        await botaoSuperior(page, origem.nome).click();
        await validarPainel(page, origem);

        await page.locator(
            `.grade-cards > ${origem.seletor} .botao-detalhes`
        ).click();

        await expect(
            page.locator("#pagina-meus-planos")
        ).toBeVisible();

        await expect(
            page.locator(`.meus-planos-painel[data-painel="${origem.id}"]`)
        ).toBeVisible();

        await botaoSuperior(page, painel.nome).click();

        await validarPainel(page, painel);

    });
}

/* ACESSO PELO MENU LATERAL */

test("MENU abre Meus Planos corretamente", async ({ page }) => {

    await page.goto("/");

    await page.locator("[data-menu-lateral-toggle]").click();

    await expect(
        page.locator("#painel-esquerdo")
    ).toBeVisible();

    await page.locator("[data-abrir-meus-planos]").click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    await botaoSuperior(page, "Financeiro").click();

    await validarPainel(page, paineis[0]);

});
