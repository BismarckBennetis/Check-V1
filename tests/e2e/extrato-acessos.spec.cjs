const { test, expect } = require("@playwright/test");

test("Extrato: unificacao dos acessos Mobile", async ({ page }) => {
    const erros = [];
    page.on("pageerror", erro => erros.push(erro.message));

    await page.goto("/");
    await page.waitForFunction(() => window.CheckApp && window.CheckData);

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Financeiro" }).click();

    const principal = page.locator(".card-financeiro");
    const inicio = principal.locator(".botao-comprovantes:not(.botao-extrato)");

    await expect(inicio).toBeVisible();
    await expect(inicio.locator(":scope > span:not(.comprovantes-reflexo)")).toHaveText("Extrato");
    await expect(inicio.locator("svg")).toHaveAttribute("viewBox", "0 0 48 56");
    await expect(principal.locator(".botao-extrato")).toBeHidden();

    await inicio.click();

    const dialogo = page.locator(".comprovantes-dialog");
    await expect(dialogo).toBeVisible();
    await dialogo.locator("[data-voltar]").click();
    await expect(dialogo).toBeHidden();
    await expect(inicio).toBeFocused();

    await principal.locator(".botao-detalhes").click();

    const painel = page.locator('.meus-planos-painel[data-painel="financeiro"]');
    const extrato = painel.locator(".check-module-receipts");

    await expect(extrato).toBeVisible();
    await expect(extrato).toHaveText("Extrato");
    await expect(extrato.locator("svg")).toHaveCount(1);
    await expect(painel.locator(".check-module-statement")).toBeHidden();

    await extrato.click();
    await expect(dialogo).toBeVisible();
    await dialogo.locator("[data-voltar]").click();
    await expect(dialogo).toBeHidden();
    await expect(extrato).toBeFocused();

    expect(erros).toEqual([]);
});
