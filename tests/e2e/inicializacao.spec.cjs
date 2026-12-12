const { test, expect } = require("@playwright/test");

test("Check.ing inicia corretamente", async ({ page }) => {

    const resposta = await page.goto("/");

    expect(resposta.status()).toBe(200);

    await expect(
        page.locator("#navegacao-global")
    ).toBeVisible();

    await expect(
        page.locator("#navegacao-global .botao-menu")
    ).toHaveCount(6);

    await expect(
        page.locator(".grade-cards")
    ).toBeVisible();

});

test("Logo: preservar modo animado e estático", async ({ page }) => {

    await page.emulateMedia({
        reducedMotion: "no-preference"
    });

    await page.goto("/");

    const logo = page.locator(".logo-simbolo-original");
    const reflexos = page.locator(".logo-reflexos");

    await logo.evaluate(img => img.decode());

    await expect(logo).toHaveCSS("opacity", "0");
    await expect(reflexos).toBeVisible();

    await page.emulateMedia({
        reducedMotion: "reduce"
    });

    await expect(logo).toHaveCSS("opacity", "1");
    await expect(reflexos).toBeHidden();

    const dimensoes = await logo.evaluate(img => ({
        largura: img.naturalWidth,
        altura: img.naturalHeight
    }));

    expect(dimensoes.largura).toBeGreaterThanOrEqual(234);
    expect(dimensoes.altura).toBeGreaterThanOrEqual(234);

});