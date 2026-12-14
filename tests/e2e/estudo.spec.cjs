const { test, expect } = require("@playwright/test");
const { verificarFocoModal } = require("./support/acessibilidade.cjs");
const { verificarLista } = require("./support/checklist-mobile.cjs");
const { verificarFormularioPorToque } = require("./support/formulario-toque.cjs");

const TITULO = "Atividade sintética E2E";
const DISCIPLINA = "Matemática E2E";

/* CONSULTAR REGISTROS */

async function consultarRegistros(page) {
    return page.evaluate(() =>
        window.CheckData.listar("estudo")
    );
}

/* LOCALIZAR ELEMENTOS DO MÓDULO */

function painel(page) {
    return page.locator(
        '.meus-planos-painel[data-painel="estudo"]'
    );
}

function formulario(page) {
    return painel(page).locator(".check-module-form");
}

function cartao(page, titulo = TITULO) {
    return painel(page).locator(".check-study-record")
        .filter({ hasText: titulo });
}

/* ABRIR MÓDULO ESTUDO */

test.beforeEach(async ({ page }) => {

    await page.goto("/");

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Estudo" })
        .click();

    await page.locator(
        ".grade-cards > .card-estudo .botao-detalhes"
    ).click();

    await expect(painel(page)).toBeVisible();

});

/* PREENCHER FORMULÁRIO REAL */

async function preencherRegistro(page, tipo = "atividade") {

    await painel(page).locator(".check-module-add").click();

    const form = formulario(page);

    await expect(form).toBeVisible();

    await form.locator('[name="tipo"]')
        .selectOption(tipo);

    await form.locator('[name="titulo"]')
        .fill(tipo === "assunto" ? DISCIPLINA : TITULO);

    if (tipo === "atividade") {

        await form.locator('[name="assunto"]')
            .fill(DISCIPLINA);

    }

    await form.locator('[name="descricao"]')
        .fill("Registro sintético de teste automatizado");

    await form.locator('[name="horasDiarias"]')
        .fill("2");

}

/* SALVAR REGISTRO */

async function salvarRegistro(page) {

    await formulario(page)
        .locator(".check-module-save")
        .click();

    await expect(formulario(page)).toBeHidden();

}

/* CADASTRAR ATIVIDADE AUXILIAR */

async function cadastrarAtividade(page) {

    await preencherRegistro(page);
    await salvarRegistro(page);

    await expect(cartao(page)).toBeVisible();

}

/* TESTE 01 — CADASTRO DE DISCIPLINA */

test("Estudo: modal reabre por toque, cancela e salva sem duplicacao", async ({ page }) => {
    await verificarFormularioPorToque(page, painel(page), "estudo", async form => {
        await form.locator('[name="titulo"]').fill(TITULO);
        await form.locator('[name="assunto"]').fill(DISCIPLINA);
        await form.locator('[name="descricao"]').fill("Registro sintetico por toque");
        await form.locator('[name="horasDiarias"]').fill("2");
    });
});

test("Estudo: cadastrar disciplina", async ({ page }) => {

    await preencherRegistro(page, "assunto");
    await salvarRegistro(page);

    await expect(cartao(page, DISCIPLINA)).toBeVisible();

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        tipo: "assunto",
        titulo: DISCIPLINA,
        horasDiarias: 2
    });

});

/* TESTE 02 — CADASTRO DE ATIVIDADE */

test("Estudo: cadastrar atividade", async ({ page }) => {

    await cadastrarAtividade(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);
    await verificarLista(painel(page), 1);

    expect(registros[0]).toMatchObject({
        tipo: "atividade",
        titulo: TITULO,
        assunto: DISCIPLINA,
        horasDiarias: 2,
        concluida: false
    });

});

/* TESTE 03 — EDIÇÃO */

test("Estudo: editar atividade", async ({ page }) => {

    await cadastrarAtividade(page);

    const anterior = (await consultarRegistros(page))[0];

    await cartao(page)
        .locator('[data-check-action="editar"]')
        .click();

    await formulario(page).locator('[name="titulo"]')
        .fill("Atividade E2E editada");

    await formulario(page).locator('[name="horasDiarias"]')
        .fill("3");

    await salvarRegistro(page);

    await expect(
        cartao(page, "Atividade E2E editada")
    ).toBeVisible();

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        id: anterior.id,
        titulo: "Atividade E2E editada",
        horasDiarias: 3
    });

});

/* TESTE 04 — CONCLUSÃO E REABERTURA */

test("Estudo: concluir e reabrir atividade", async ({ page }) => {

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

/* TESTE 05 — CANCELAMENTO */

test("Estudo: cancelar cadastro", async ({ page }) => {

    await preencherRegistro(page);

    await formulario(page)
        .locator(".check-module-cancel")
        .click();

    await expect(formulario(page)).toBeHidden();

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 06 — EXCLUSÃO */

test("Estudo: confirmar exclusão", async ({ page }) => {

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

/* PAD-FORM-01.6 - ciclo do modal e persistencia */

test("Estudo: modal reabre limpo, Escape cancela e cada salvamento grava uma vez", async ({ page }) => {
    const dialog = painel(page).locator(".check-module-dialog");
    const form = formulario(page);
    await page.evaluate(() => {
        window.__gravacoesEstudo = 0;
        window.addEventListener("check:dados-alterados", evento => {
            if (evento.detail.modulo === "estudo") window.__gravacoesEstudo++;
        });
    });

    await preencherRegistro(page);
    await expect(dialog).toHaveJSProperty("open", true);
    await form.locator('[name="dias"]').first().check();
    await form.locator('[name="prioritaria"]').check();
    await form.locator(".check-module-cancel").click();
    await expect(dialog).not.toHaveAttribute("open", "");

    await painel(page).locator(".check-module-add").click();
    await verificarFocoModal(page, dialog);
    await expect(form.locator('[name="titulo"]')).toHaveValue("");
    await expect(form.locator('[name="descricao"]')).toHaveValue("");
    await expect(form.locator('[name="prioritaria"]')).not.toBeChecked();
    await form.locator('[name="titulo"]').fill("Descartar com Escape");
    await page.keyboard.press("Escape");
    await expect(painel(page).locator(".check-module-add")).toBeFocused();
    await expect(dialog).toHaveJSProperty("open", false);
    await expect(form).toBeHidden();
    expect(await consultarRegistros(page)).toHaveLength(0);
    expect(await page.evaluate(() => window.__gravacoesEstudo)).toBe(0);

    await painel(page).locator(".check-module-add").click();
    await expect(form.locator('[name="titulo"]')).toHaveValue("");
    await expect(form.locator('[name="assunto"]')).toHaveValue("");
    await expect(form.locator('[name="descricao"]')).toHaveValue("");
    await form.locator(".check-module-cancel").click();
    await cadastrarAtividade(page);
    expect(await page.evaluate(() => window.__gravacoesEstudo)).toBe(1);
    const original = (await consultarRegistros(page))[0];

    await cartao(page).locator('[data-check-action="editar"]').click();
    await form.locator('[name="titulo"]').fill("Edicao descartada");
    await form.locator(".check-module-cancel").click();
    expect((await consultarRegistros(page))[0]).toEqual(original);
    await cartao(page).locator('[data-check-action="editar"]').click();
    await expect(form.locator('[name="titulo"]')).toHaveValue(TITULO);
    await form.locator('[name="titulo"]').fill("Registro persistido editado");
    await salvarRegistro(page);
    expect(await page.evaluate(() => window.__gravacoesEstudo)).toBe(2);
    expect(await consultarRegistros(page)).toHaveLength(1);
    await page.reload();
    expect(await consultarRegistros(page)).toEqual([
        expect.objectContaining({ id: original.id, titulo: "Registro persistido editado" })
    ]);
});

test("Estudo: obrigatorios bloqueiam cadastro e erro de disciplina fica no modal", async ({ page }) => {
    await painel(page).locator(".check-module-add").click();
    const form = formulario(page);
    const dialog = painel(page).locator(".check-module-dialog");
    await form.locator(".check-module-save").click();
    expect(await form.locator('[name="titulo"]').evaluate(el => el.validity.valueMissing)).toBe(true);
    await expect(dialog).toHaveJSProperty("open", true);
    expect(await consultarRegistros(page)).toHaveLength(0);
    await form.locator('[name="titulo"]').fill("Atividade sem disciplina");
    await form.locator(".check-module-save").click();
    const erro = dialog.locator(".check-module-feedback.erro");
    await expect(erro).toHaveAttribute("role", "status");
    await expect(erro).toHaveAttribute("aria-live", "polite");
    await expect(erro).toContainText("Informe a disciplina relacionada");
    await erro.scrollIntoViewIfNeeded();
    await expect(erro).toBeInViewport();
    expect(await consultarRegistros(page)).toHaveLength(0);
    await expect(form.locator(".check-module-save")).toBeEnabled();
    await form.locator('[name="assunto"]').fill(DISCIPLINA);
    await salvarRegistro(page);
    expect(await consultarRegistros(page)).toHaveLength(1);
    await painel(page).locator(".check-module-add").click();
    await expect(dialog.locator(".check-module-feedback")).toBeEmpty();
});
