const { expect } = require("@playwright/test");

async function verificarFocoModal(page, modal) {
    await expect(modal).toBeVisible();
    await expect(modal).toHaveRole("dialog");
    await expect(modal).toHaveAccessibleName(/\S/);
    expect(await modal.evaluate(el => el.matches(":modal"))).toBe(true);
    expect(await modal.evaluate(el => el.contains(document.activeElement))).toBe(true);

    const controles = modal.locator("a[href],button,input,select,textarea,[tabindex]");
    const indices = await controles.evaluateAll(els => els.flatMap((el, i) =>
        el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[inert]") &&
        el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" ? [i] : []
    ));
    expect(indices.length).toBeGreaterThan(1);
    const primeiro = controles.nth(indices[0]);
    await expect(primeiro).toBeFocused();

    for (const reverso of [true, false]) {
        const esperados = reverso
            ? indices.slice(1).reverse().concat(indices[0])
            : indices.slice(1).concat(indices[0]);
        let anterior = indices[0];
        const passagensNativas = new Set();
        let proximo = 0;
        // Campos nativos de data podem ter varias paradas no mesmo elemento.
        for (let passo = 0; proximo < esperados.length && passo < indices.length * 10; passo++) {
            await page.keyboard.press(reverso ? "Shift+Tab" : "Tab");
            const foco = await controles.evaluateAll(els => ({
                indice: els.indexOf(document.activeElement),
                navegador: document.activeElement === document.body
            }));
            if (foco.navegador || foco.indice === -1) {
                // O proprio dialog pode ser uma parada nativa na borda do ciclo.
                // Um indice ausente so e aceito se o modal exato estiver focado.
                if (!foco.navegador) await expect(modal).toBeFocused();
                const parada = foco.navegador ? "navegador" : "dialog";
                expect(passagensNativas.has(parada)).toBe(false);
                expect(anterior).toBe(reverso ? indices[0] : indices[indices.length - 1]);
                passagensNativas.add(parada);
                continue;
            }
            expect(foco.indice).toBeGreaterThanOrEqual(0);
            if (foco.indice === anterior) continue;
            expect(foco.indice).toBe(esperados[proximo]);
            anterior = foco.indice;
            proximo++;
        }
        expect(proximo).toBe(esperados.length);
        await expect(primeiro).toBeFocused();
    }
}

module.exports = { verificarFocoModal };
