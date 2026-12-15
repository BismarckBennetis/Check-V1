// Regressao negativa do helper, avulsa: nao aumenta a suite regular.
const { test, expect } = require("@playwright/test");
const { verificarFocoModal } = require("../e2e/support/acessibilidade.cjs");

for (const defeito of ["nenhum", "ordem", "ciclo-infinito", "externo"]) {
    test("Helper foco: detecta " + defeito, async ({ page }) => {
        await page.setContent('<button id="abrir">Abrir</button><dialog aria-label="Teste"><button id="primeiro">Primeiro</button><button id="meio">Meio</button><button id="ultimo">Ultimo</button></dialog>');
        await page.evaluate(defeito => {
            const dialog = document.querySelector("dialog");
            const primeiro = document.querySelector("#primeiro");
            const meio = document.querySelector("#meio"), ultimo = document.querySelector("#ultimo");
            dialog.addEventListener("keydown", evento => {
                if (evento.key !== "Tab") return;
                if (defeito === "ciclo-infinito") { evento.preventDefault(); return; }
                if (defeito === "externo") {
                    evento.preventDefault(); dialog.close(); document.querySelector("#abrir").focus(); return;
                }
                if (evento.shiftKey && document.activeElement === primeiro) {
                    evento.preventDefault(); (defeito === "ordem" ? meio : ultimo).focus();
                } else if (!evento.shiftKey && document.activeElement === ultimo) {
                    evento.preventDefault(); primeiro.focus();
                }
            });
            dialog.showModal();
        }, defeito);
        const modal = page.locator("dialog");
        if (defeito === "nenhum") await verificarFocoModal(page, modal);
        else await expect(verificarFocoModal(page, modal)).rejects.toThrow();
    });
}
