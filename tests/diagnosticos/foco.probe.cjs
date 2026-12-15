const { test, expect } = require("@playwright/test");
test("Diagnostico foco: sequencia nativa completa do Estudo", async ({ page }, info) => {
    await page.goto("/");
    await page.locator("#navegacao-global .botao-menu").filter({ hasText: "Estudo" }).click();
    await page.locator(".grade-cards > .card-estudo .botao-detalhes").click();
    const painel = page.locator('.meus-planos-painel[data-painel="estudo"]');
    await painel.locator(".check-module-add").click();
    const form = painel.locator(".check-module-form");
    await form.locator('[name="tipo"]').selectOption("atividade");
    await form.locator('[name="titulo"]').fill("Descartar diagnostico");
    await form.locator('[name="assunto"]').fill("Diagnostico");
    await form.locator('[name="dias"]').first().check();
    await form.locator('[name="prioritaria"]').check();
    await form.locator(".check-module-cancel").click();
    await painel.locator(".check-module-add").click();
    const modal = page.locator("dialog:modal");
    const sequencia = [];
    try {
        for (const key of ["Shift+Tab", "Tab"]) {
            if (key === "Tab") await modal.locator("select").first().focus();
            for (let passo = 0; passo < 30; passo++) {
                await page.keyboard.press(key);
                const foco = await modal.evaluate(el => ({
                    ativo: { tag: document.activeElement.tagName, id: document.activeElement.id,
                        nome: document.activeElement.getAttribute("name"), tipo: document.activeElement.type },
                    noModal: el.contains(document.activeElement), dialog: document.activeElement === el,
                    body: document.activeElement === document.body, documentoComFoco: document.hasFocus()
                }));
                sequencia.push({ key, passo, ...foco });
                expect(foco.noModal || foco.body, "Nenhum controle externo pode receber foco").toBe(true);
            }
        }
    } finally {
        await info.attach("sequencia-nativa.json", { contentType: "application/json", body: JSON.stringify(sequencia, null, 2) });
    }
});
