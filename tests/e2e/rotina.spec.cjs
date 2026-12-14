const { test, expect } = require("@playwright/test");
const { verificarFocoModal } = require("./support/acessibilidade.cjs");
const { verificarLista } = require("./support/checklist-mobile.cjs");
const { verificarFormularioPorToque } = require("./support/formulario-toque.cjs");

const TITULO = "Atividade de rotina E2E";

/* CONSULTAR REGISTROS */

async function consultarRegistros(page) {
    return page.evaluate(() =>
        window.CheckData.listar("rotina")
    );
}

/* LOCALIZAR ELEMENTOS DO MÓDULO */

function painel(page) {
    return page.locator(
        '.meus-planos-painel[data-painel="rotina"]'
    );
}

function formulario(page) {
    return painel(page).locator(".check-module-form");
}

function cartao(page, titulo = TITULO) {
    return painel(page).locator(".check-routine-record")
        .filter({ hasText: titulo });
}

/* ABRIR MÓDULO ROTINA */

test.beforeEach(async ({ page }) => {

    await page.goto("/");

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Rotina" })
        .click();

    await page.locator(
        ".grade-cards > #painel-rotina .botao-detalhes"
    ).click();

    await expect(painel(page)).toBeVisible();

});

/* PREENCHER FORMULÁRIO */

async function preencherAtividade(page, horario = "09:00") {

    await painel(page).locator(".check-module-add").click();

    const form = formulario(page);

    await expect(form).toBeVisible();

    await form.locator('[name="titulo"]')
        .fill(TITULO);

    await form.locator('[name="descricao"]')
        .fill("Registro sintético de teste automatizado");

    await form.locator('[name="horario"]')
        .fill(horario);

}

/* SALVAR ATIVIDADE */

async function salvarAtividade(page) {

    await formulario(page)
        .locator(".check-module-save")
        .click();

    await expect(formulario(page)).toBeHidden();

}

/* CADASTRAR ATIVIDADE AUXILIAR */

async function cadastrarAtividade(page, horario = "09:00") {

    await preencherAtividade(page, horario);
    await salvarAtividade(page);

    await expect(cartao(page)).toBeVisible();

}

/* TESTE 01 — CADASTRO */

test("Rotina: cancelar cadastro por toque, reabrir e salvar sem duplicacao", async ({ page }) => {
    await verificarFormularioPorToque(page, painel(page), "rotina", async form => {
        await form.locator('[name="titulo"]').fill(TITULO);
        await form.locator('[name="descricao"]').fill("Registro sintetico por toque");
        await form.locator('[name="horario"]').fill("09:00");
    });
});

test("Rotina: cadastrar atividade", async ({ page }) => {

    await cadastrarAtividade(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);
    await verificarLista(painel(page), 1);

    expect(registros[0]).toMatchObject({
        titulo: TITULO,
        horario: "09:00",
        concluida: false
    });

});

/* TESTE 02 — EDIÇÃO E RECLASSIFICAÇÃO */

test("Rotina: editar atividade e horário", async ({ page }) => {

    await page.evaluate(() => {
        window.__gravacoesRotina = 0;
        window.addEventListener("check:dados-alterados", evento => {
            if (evento.detail.modulo === "rotina") window.__gravacoesRotina++;
        });
    });
    await cadastrarAtividade(page);
    expect(await page.evaluate(() => window.__gravacoesRotina)).toBe(1);

    const anterior = (await consultarRegistros(page))[0];

    await cartao(page)
        .locator('[data-check-action="editar"]')
        .click();

    await formulario(page).locator('[name="titulo"]')
        .fill("Rotina E2E editada");

    await formulario(page).locator('[name="horario"]')
        .fill("14:30");

    await salvarAtividade(page);

    await expect(
        cartao(page, "Rotina E2E editada")
    ).toBeVisible();

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        id: anterior.id,
        titulo: "Rotina E2E editada",
        horario: "14:30",
        periodo: "tarde"
    });
    expect(await page.evaluate(() => window.__gravacoesRotina)).toBe(2);
    await page.reload();
    expect(await consultarRegistros(page)).toEqual(registros);

});

/* TESTE 03 — CONCLUSÃO E REABERTURA */

test("Rotina: concluir e reabrir atividade", async ({ page }) => {

    await cadastrarAtividade(page);

    await cartao(page)
        .locator('[data-check-action="alternar-conclusao"]')
        .click();

    expect(
        (await consultarRegistros(page))[0].concluida
    ).toBe(true);

    await expect(
        cartao(page).locator(".check-record-state")
    ).toHaveText("Concluída");

    await cartao(page)
        .locator('[data-check-action="alternar-conclusao"]')
        .click();

    expect(
        (await consultarRegistros(page))[0].concluida
    ).toBe(false);

    await expect(
        cartao(page).locator(".check-record-state")
    ).toHaveText("Pendente");

});

/* TESTE 04 — CANCELAMENTO */

test("Rotina: cancelar cadastro, fechar com Escape e reabrir sem residuos", async ({ page }) => {
    const modal = painel(page).locator(".check-module-dialog");
    const form = formulario(page);
    await preencherAtividade(page, "15:30");
    await expect(modal).toHaveJSProperty("open", true);
    const data = await form.locator('[name="data"]').inputValue();
    await form.locator('[name="concluida"]').check();
    await form.locator(".check-module-cancel").click();
    await expect(modal).toHaveJSProperty("open", false);

    const verificarReabertura = async () => {
        await painel(page).locator(".check-module-add").click();
        await expect(modal).toHaveJSProperty("open", true);
        await expect(form.locator('[name="titulo"]')).toHaveValue("");
        await expect(form.locator('[name="descricao"]')).toHaveValue("");
        await expect(form.locator('[name="data"]')).toHaveValue(data);
        await expect(form.locator('[name="horario"]')).toHaveValue("09:00");
        await expect(form.locator('[name="concluida"]')).not.toBeChecked();
    };
    await verificarReabertura();
    await verificarFocoModal(page, modal);
    await form.locator('[name="titulo"]').fill("Descartar com Escape");
    await form.locator('[name="data"]').fill("2026-01-01");
    await page.keyboard.press("Escape");
    await expect(painel(page).locator(".check-module-add")).toBeFocused();
    await expect(modal).toHaveJSProperty("open", false);
    await expect(form).toBeHidden();
    await verificarReabertura();
    expect(await consultarRegistros(page)).toHaveLength(0);
});

test("Rotina: obrigatorios bloqueiam cadastro e erro de gravacao aparece no modal", async ({ page }) => {
    await preencherAtividade(page);
    const modal = painel(page).locator(".check-module-dialog");
    const form = formulario(page);
    const salvar = form.locator(".check-module-save");
    for (const nome of ["titulo", "data", "horario"]) {
        const campo = form.locator('[name="' + nome + '"]');
        const original = await campo.inputValue();
        await campo.fill("");
        await salvar.click();
        await expect(campo).toBeFocused();
        expect(await campo.evaluate(el => el.validity.valueMissing && !!el.validationMessage)).toBe(true);
        await expect(modal).toHaveJSProperty("open", true);
        await campo.fill(original);
    }
    expect(await consultarRegistros(page)).toHaveLength(0);

    await page.evaluate(() => {
        const setItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (chave, valor) {
            if (this === localStorage && chave.endsWith("rotina")) {
                throw new DOMException("Espaco insuficiente", "QuotaExceededError");
            }
            return setItem.call(this, chave, valor);
        };
    });
    await salvar.click();
    await expect(modal.locator(".check-module-feedback.erro")).toHaveAttribute("role", "status");
    await expect(modal.locator(".check-module-feedback.erro")).toHaveAttribute("aria-live", "polite");
    await expect(modal.locator(".check-module-feedback.erro"))
        .toBeInViewport();
    await expect(modal.locator(".check-module-feedback.erro"))
        .toContainText("salvar em rotina");
    await expect(salvar).toBeEnabled();
    expect(await consultarRegistros(page)).toHaveLength(0);
});

/* TESTE 05 — EXCLUSÃO */

test("Rotina: confirmar exclusão", async ({ page }) => {

    await cadastrarAtividade(page);

    page.once("dialog", dialog => dialog.accept());

    await cartao(page)
        .locator('[data-check-action="excluir"]')
        .click();

    await expect(cartao(page)).toHaveCount(0);

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTES 06 A 11 — LIMITES DOS PERÍODOS */

const periodos = [
    { horario: "05:59", esperado: "noite" },
    { horario: "06:00", esperado: "manha" },
    { horario: "11:59", esperado: "manha" },
    { horario: "12:00", esperado: "tarde" },
    { horario: "17:59", esperado: "tarde" },
    { horario: "18:00", esperado: "noite" }
];

for (const periodo of periodos) {

    test(
        `Rotina: ${periodo.horario} classificado como ${periodo.esperado}`,
        async ({ page }) => {

            await cadastrarAtividade(page, periodo.horario);

            const registros = await consultarRegistros(page);

            expect(registros).toHaveLength(1);

            expect(registros[0]).toMatchObject({
                horario: periodo.horario,
                periodo: periodo.esperado
            });

        }
    );

}
