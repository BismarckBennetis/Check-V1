const { test, expect } = require("@playwright/test");
const { verificarFocoModal } = require("./support/acessibilidade.cjs");
const { verificarLista } = require("./support/checklist-mobile.cjs");
const { verificarFormularioPorToque } = require("./support/formulario-toque.cjs");

const TITULO = "Compromisso sintético E2E";

/* CONSULTAR REGISTROS */

async function consultarRegistros(page) {
    return page.evaluate(() =>
        window.CheckData.listar("compromisso")
    );
}

/* LOCALIZAR ELEMENTOS DO MÓDULO */

function painel(page) {
    return page.locator(
        '.meus-planos-painel[data-painel="compromisso"]'
    );
}

function formulario(page) {
    return painel(page).locator(".check-module-form");
}

function cartao(page, titulo = TITULO) {
    return painel(page).locator(".check-commitment-record")
        .filter({ hasText: titulo });
}

/* ABRIR MÓDULO COMPROMISSO */

test.beforeEach(async ({ page }) => {

    await page.goto("/");

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Compromisso" })
        .click();

    await page.locator(
        ".grade-cards > #painel-compromisso .botao-detalhes"
    ).click();

    await expect(painel(page)).toBeVisible();

});

/* PREENCHER FORMULÁRIO */

async function preencherCompromisso(page) {

    await painel(page).locator(".check-module-add").click();

    const form = formulario(page);

    await expect(form).toBeVisible();

    await form.locator('[name="titulo"]')
        .fill(TITULO);

    await form.locator('[name="descricao"]')
        .fill("Registro sintético de teste automatizado");

    await form.locator('[name="horario"]')
        .fill("14:30");

    await form.locator('[name="local"]')
        .fill("Local de teste E2E");

}

/* SALVAR COMPROMISSO */

async function salvarCompromisso(page) {

    await formulario(page)
        .locator(".check-module-save")
        .click();

    await expect(formulario(page)).toBeHidden();

}

/* CADASTRAR COMPROMISSO AUXILIAR */

async function cadastrarCompromisso(page) {

    await preencherCompromisso(page);
    await salvarCompromisso(page);

    await expect(cartao(page)).toBeVisible();

}

/* TESTE 01 — CADASTRO */

test("Compromisso: cancelar cadastro por toque, reabrir e salvar sem duplicacao", async ({ page }) => {
    await verificarFormularioPorToque(page, painel(page), "compromisso", async form => {
        await form.locator('[name="titulo"]').fill(TITULO);
        await form.locator('[name="descricao"]').fill("Registro sintetico por toque");
        await form.locator('[name="horario"]').fill("14:30");
        await form.locator('[name="local"]').fill("Local sintetico");
    });
});

test("Compromisso: cadastrar registro", async ({ page }) => {

    await cadastrarCompromisso(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);
    await verificarLista(painel(page), 1);

    expect(registros[0]).toMatchObject({
        titulo: TITULO,
        horario: "14:30",
        local: "Local de teste E2E",
        concluido: false,
        prioritario: false
    });

});

/* TESTE 02 — EDIÇÃO */

test("Compromisso: editar registro", async ({ page }) => {
    await page.evaluate(() => {
        window.__gravacoesCompromisso = 0;
        window.addEventListener("check:dados-alterados", evento => {
            if (evento.detail.modulo === "compromisso") window.__gravacoesCompromisso++;
        });
    });

    await cadastrarCompromisso(page);

    const anterior = (await consultarRegistros(page))[0];
    expect(await page.evaluate(() => window.__gravacoesCompromisso)).toBe(1);

    await cartao(page)
        .locator('[data-check-action="editar"]')
        .click();

    await formulario(page).locator('[name="titulo"]')
        .fill("Compromisso E2E editado");

    await formulario(page).locator('[name="horario"]')
        .fill("16:45");

    await formulario(page).locator('[name="local"]')
        .fill("Novo local E2E");

    await salvarCompromisso(page);

    await expect(
        cartao(page, "Compromisso E2E editado")
    ).toBeVisible();

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        id: anterior.id,
        titulo: "Compromisso E2E editado",
        horario: "16:45",
        local: "Novo local E2E"
    });
    expect(await page.evaluate(() => window.__gravacoesCompromisso)).toBe(2);
    await page.reload();
    expect(await consultarRegistros(page)).toEqual(registros);

});

/* TESTE 03 — CONCLUSÃO E REABERTURA */

test("Compromisso: concluir e reabrir", async ({ page }) => {

    await cadastrarCompromisso(page);

    await cartao(page)
        .locator('[data-check-action="alternar-conclusao"]')
        .click();

    expect(
        (await consultarRegistros(page))[0].concluido
    ).toBe(true);

    await cartao(page)
        .locator('[data-check-action="alternar-conclusao"]')
        .click();

    expect(
        (await consultarRegistros(page))[0].concluido
    ).toBe(false);

});

/* TESTE 04 — CANCELAMENTO */

test("Compromisso: cancelar cadastro e reabrir apos Escape", async ({ page }) => {
    const modal = painel(page).locator(".check-module-dialog");
    const form = formulario(page);
    await preencherCompromisso(page);
    await expect(modal).toHaveJSProperty("open", true);
    await form.locator('[name="dataAviso"]').fill(await form.locator('[name="data"]').inputValue());
    await form.locator('[name="horarioAviso"]').fill("13:30");
    await form.locator('[name="prioritario"]').check();
    await form.locator(".check-module-cancel").click();
    await expect(modal).toHaveJSProperty("open", false);

    async function reabrirLimpo() {
        await painel(page).locator(".check-module-add").click();
        await expect(modal).toHaveJSProperty("open", true);
        for (const nome of ["titulo", "descricao", "local", "dataAviso", "horarioAviso"]) {
            await expect(form.locator('[name="' + nome + '"]')).toHaveValue("");
        }
        await expect(form.locator('[name="prioritario"]')).not.toBeChecked();
    }

    await reabrirLimpo();
    await verificarFocoModal(page, modal);
    await form.locator('[name="titulo"]').fill("Descartar com Escape");
    await form.locator('[name="horarioAviso"]').fill("11:00");
    await page.keyboard.press("Escape");
    await expect(painel(page).locator(".check-module-add")).toBeFocused();
    await expect(modal).toHaveJSProperty("open", false);
    await expect(form).toBeHidden();
    await reabrirLimpo();
    expect(await consultarRegistros(page)).toHaveLength(0);
});

test("Compromisso: obrigatorios bloqueiam cadastro e erro aparece no modal", async ({ page }) => {
    await preencherCompromisso(page);
    const modal = painel(page).locator(".check-module-dialog");
    const form = formulario(page);
    const salvar = form.locator(".check-module-save");
    for (const nome of ["titulo", "data", "horario"]) {
        const campo = form.locator('[name="' + nome + '"]');
        const valor = await campo.inputValue();
        await campo.fill("");
        await salvar.click();
        await expect(campo).toBeFocused();
        expect(await campo.evaluate(el => el.validity.valueMissing && !!el.validationMessage)).toBe(true);
        await expect(modal).toHaveJSProperty("open", true);
        await campo.fill(valor);
    }
    await form.locator('[name="titulo"]').fill("   ");
    await salvar.click();
    const erro = modal.locator(".check-module-feedback.erro");
    await expect(erro).toHaveAttribute("role", "status");
    await expect(erro).toHaveAttribute("aria-live", "polite");
    await expect(erro).toHaveText("Preencha o campo título.");
    await expect(erro).toBeInViewport();
    await expect(salvar).toBeEnabled();
    expect(await consultarRegistros(page)).toHaveLength(0);
});

/* TESTE 05 — EXCLUSÃO */

test("Compromisso: confirmar exclusão", async ({ page }) => {

    await cadastrarCompromisso(page);

    page.once("dialog", dialog => dialog.accept());

    await cartao(page)
        .locator('[data-check-action="excluir"]')
        .click();

    await expect(cartao(page)).toHaveCount(0);

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 06 — PRIORIDADE */

test("Compromisso: marcar como prioritário", async ({ page }) => {

    await preencherCompromisso(page);

    await formulario(page)
        .locator('[name="prioritario"]')
        .check();

    await salvarCompromisso(page);

    expect(
        (await consultarRegistros(page))[0].prioritario
    ).toBe(true);

    await expect(
        cartao(page).locator(".check-record-priority")
    ).toHaveText("Prioritário");

});

/* TESTE 07 — AVISO PERSONALIZADO */

test("Compromisso: salvar aviso personalizado", async ({ page }) => {

    await preencherCompromisso(page);

    const data = await formulario(page)
        .locator('[name="data"]')
        .inputValue();

    await formulario(page)
        .locator('[name="dataAviso"]')
        .fill(data);

    await formulario(page)
        .locator('[name="horarioAviso"]')
        .fill("13:30");

    await salvarCompromisso(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        dataAviso: data,
        horarioAviso: "13:30"
    });

    await cartao(page)
        .locator('[data-check-action="editar"]')
        .click();

    await expect(
        formulario(page).locator('[name="dataAviso"]')
    ).toHaveValue(data);

    await expect(
        formulario(page).locator('[name="horarioAviso"]')
    ).toHaveValue("13:30");
    await formulario(page).locator('[name="local"]').fill("Local atualizado");
    await salvarCompromisso(page);
    await page.reload();
    expect(await consultarRegistros(page)).toEqual([
        expect.objectContaining({
            id: registros[0].id,
            local: "Local atualizado",
            dataAviso: data,
            horarioAviso: "13:30"
        })
    ]);

});
