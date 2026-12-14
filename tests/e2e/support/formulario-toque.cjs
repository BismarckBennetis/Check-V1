const { expect } = require("@playwright/test");

// Complementa os cadastros existentes apenas onde cancelamento/reabertura
// estava acoplado ao helper de teclado. Nao substitui os testes originais.
async function verificarFormularioPorToque(page, painel, modulo, preencher) {
    const abrir = painel.locator(".check-module-add");
    const modal = painel.locator(".check-module-dialog");
    const form = modal.locator(".check-module-form");
    const registros = () => page.evaluate(id => window.CheckData.listar(id), modulo);
    const valores = () => form.locator("input,select,textarea").evaluateAll(els => els.map(el => ({
        nome: el.name, valor: el.value, marcado: el.checked
    })));
    const anteriores = await registros();
    await abrir.tap();
    await expect(modal).toHaveJSProperty("open", true);
    const iniciais = await valores();
    await preencher(form);
    for (const checkbox of await form.locator('input[type="checkbox"]').all()) {
        if (await checkbox.isVisible() && await checkbox.isEnabled()) { await checkbox.check(); break; }
    }
    await form.locator(".check-module-cancel").tap();
    await expect(modal).toHaveJSProperty("open", false);
    await expect(form).toBeHidden();
    expect(await registros()).toEqual(anteriores);
    await abrir.tap();
    await expect(modal).toHaveJSProperty("open", true);
    expect(await valores(), "Reabertura restaura todos os valores iniciais").toEqual(iniciais);
    await preencher(form);
    await page.evaluate(id => {
        window.__gravacoesFormularioToque = 0;
        window.addEventListener("check:dados-alterados", evento => {
            if (evento.detail.modulo === id) window.__gravacoesFormularioToque++;
        });
    }, modulo);
    await form.locator(".check-module-save").tap();
    await expect(modal).toHaveJSProperty("open", false);
    await expect(form).toBeHidden();
    const salvos = await registros();
    expect(salvos).toHaveLength(anteriores.length + 1);
    expect(new Set(salvos.map(r => r.id)).size).toBe(salvos.length);
    expect(await page.evaluate(() => window.__gravacoesFormularioToque)).toBe(1);
    await page.reload();
    expect(await registros()).toEqual(salvos);
}

module.exports = { verificarFormularioPorToque };
