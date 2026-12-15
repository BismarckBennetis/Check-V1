const { test, expect } = require("@playwright/test");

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

    const sequencia = [];
    await modal.evaluate(el => {
        window.__diagnosticoFoco = { eventos: [] };
        const registrar = evento => window.__diagnosticoFoco.eventos.push({ tipo: evento.type,
            alvo: evento.target?.id || evento.target?.tagName || "window", documentoComFoco: document.hasFocus() });
        window.__diagnosticoFoco.registrar = registrar;
        for (const tipo of ["focus", "blur", "focusin", "focusout"]) window.addEventListener(tipo, registrar, true);
    });
    try {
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
                body: document.activeElement === document.body,
                documentoComFoco: document.hasFocus(),
                ativo: { tag: document.activeElement.tagName, id: document.activeElement.id, tipo: document.activeElement.type }
            }));
            sequencia.push({ reverso, passo, anterior, proximo, ...foco });
            if (foco.body || foco.indice === -1) {
                // O proprio dialog pode ser uma parada nativa na borda do ciclo.
                // Um indice ausente so e aceito se o modal exato estiver focado.
                if (!foco.body) await expect(modal).toBeFocused();
                // BODY sozinho nao comprova foco na interface do navegador.
                const parada = foco.body ? "body" : "dialog";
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
    } finally {
        const eventos = await modal.evaluate(() => {
            const monitor = window.__diagnosticoFoco;
            for (const tipo of ["focus", "blur", "focusin", "focusout"]) window.removeEventListener(tipo, monitor.registrar, true);
            delete window.__diagnosticoFoco;
            return monitor.eventos;
        });
        await test.info().attach("sequencia-foco.json", { contentType: "application/json", body: JSON.stringify({ sequencia, eventos }, null, 2) });
    }
}

module.exports = { verificarFocoModal };
