const { test, expect } = require("@playwright/test");

test("VIS-02: primeiro quadro espera dados e composição do logo", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

    let liberarBootstrap;
    const bootstrap = new Promise(resolve => { liberarBootstrap = resolve; });
    let liberarMascara;
    const mascara = new Promise(resolve => { liberarMascara = resolve; });
    await page.route("**/script.js", async route => {
        await bootstrap;
        await route.continue();
    });
    await page.route("**/logo-checkin-mascara.webp", async route => {
        await mascara;
        await route.continue();
    });

    const corpo = page.locator("body");
    const titulo = page.locator("#calendario-atual .calendario-titulo");
    const percentual = page.locator(".financeiro-progresso-percentual").first();
    try {
        await page.goto("/", { waitUntil: "commit" });
        await expect(titulo).toBeAttached();
        await expect(titulo).toHaveText("");
        await expect(corpo).toHaveCSS("opacity", "0");

        liberarBootstrap();
        await expect(titulo).not.toHaveText("");
        await expect(percentual).toHaveText("0%");
        await expect(corpo).toHaveCSS("opacity", "0");

        liberarMascara();
        await expect(corpo).toHaveCSS("opacity", "1");
        await expect(page.locator("#calendario-atual .calendario-dias")).not.toBeEmpty();
        await expect(page.locator(".logo-reflexos")).toBeVisible();
    } finally {
        liberarBootstrap();
        liberarMascara();
    }
});

test("VIS-02: falha de camada revela a interface com o logo estático", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.route("**/logo-checkin-mascara.webp", route => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toHaveCSS("opacity", "1");
    await expect(page.locator(".logo-simbolo-original")).toHaveCSS("opacity", "1");
    await expect(page.locator(".logo-reflexos")).toBeHidden();
    await expect(page.locator("#calendario-atual .calendario-titulo")).not.toHaveText("");
});

test("VIS-02: camada sem resposta não bloqueia a interface", async ({ page }) => {
    await page.clock.install();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    let liberarMascara;
    const mascara = new Promise(resolve => { liberarMascara = resolve; });
    await page.route("**/logo-checkin-mascara.webp", async route => {
        await mascara;
        await route.continue();
    });

    const corpo = page.locator("body");
    try {
        await page.goto("/", { waitUntil: "domcontentloaded" });
        await expect(corpo).toHaveCSS("opacity", "0");
        await page.clock.fastForward(8000);
        await expect(corpo).toHaveCSS("opacity", "1");
        await expect(page.locator(".logo-simbolo-original")).toHaveCSS("opacity", "1");
        await expect(page.locator(".logo-reflexos")).toBeHidden();
    } finally {
        liberarMascara();
    }
});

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
