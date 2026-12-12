const { test, expect } = require("@playwright/test");

const TITULO = "Lembrete sintético E2E";

/* CONSULTAR REGISTROS */

async function consultarRegistros(page) {
    return page.evaluate(() =>
        window.CheckData.listar("lembrete")
    );
}

/* LOCALIZAR ELEMENTOS DO MÓDULO */

function painel(page) {
    return page.locator(
        '.meus-planos-painel[data-painel="lembrete"]'
    );
}

function formulario(page) {
    return painel(page).locator(".check-module-form");
}

function cartao(page, titulo = TITULO) {
    return painel(page).locator(".check-reminder-record")
        .filter({ hasText: titulo });
}

/* ABRIR MÓDULO LEMBRETE */

test.beforeEach(async ({ page }) => {

    await page.goto("/");

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Lembrete" })
        .click();

    await page.locator(
        ".grade-cards > #painel-lembrete .botao-detalhes"
    ).click();

    await expect(painel(page)).toBeVisible();

});

/* PREENCHER FORMULÁRIO */

async function preencherLembrete(page) {

    await painel(page).locator(".check-module-add").click();

    const form = formulario(page);

    await expect(form).toBeVisible();

    await form.locator('[name="titulo"]')
        .fill(TITULO);

    await form.locator('[name="descricao"]')
        .fill("Registro sintético de teste automatizado");

    await form.locator('[name="horario"]')
        .fill("15:30");

    await form.locator('[name="local"]')
        .fill("Local de teste E2E");

}

/* SALVAR LEMBRETE */

async function salvarLembrete(page) {

    await formulario(page)
        .locator(".check-module-save")
        .click();

    await expect(formulario(page)).toBeHidden();

}

/* CADASTRAR LEMBRETE AUXILIAR */

async function cadastrarLembrete(page) {

    await preencherLembrete(page);
    await salvarLembrete(page);

    await expect(cartao(page)).toBeVisible();

}

/* TESTE 01 — CADASTRO */

test("Lembrete: cadastrar registro", async ({ page }) => {

    await cadastrarLembrete(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        titulo: TITULO,
        horario: "15:30",
        local: "Local de teste E2E",
        concluido: false
    });

});

/* TESTE 02 — EDIÇÃO */

test("Lembrete: editar registro", async ({ page }) => {

    await cadastrarLembrete(page);

    const anterior = (await consultarRegistros(page))[0];

    await cartao(page)
        .locator('[data-check-action="editar"]')
        .click();

    await formulario(page).locator('[name="titulo"]')
        .fill("Lembrete E2E editado");

    await formulario(page).locator('[name="horario"]')
        .fill("18:45");

    await formulario(page).locator('[name="local"]')
        .fill("Novo local E2E");

    await salvarLembrete(page);

    await expect(
        cartao(page, "Lembrete E2E editado")
    ).toBeVisible();

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        id: anterior.id,
        titulo: "Lembrete E2E editado",
        horario: "18:45",
        local: "Novo local E2E"
    });

});

/* TESTE 03 — CONCLUSÃO E REABERTURA */

test("Lembrete: concluir e reabrir", async ({ page }) => {

    await cadastrarLembrete(page);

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

test("Lembrete: cancelar cadastro", async ({ page }) => {

    await preencherLembrete(page);

    await formulario(page)
        .locator(".check-module-cancel")
        .click();

    await expect(formulario(page)).toBeHidden();

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 05 — EXCLUSÃO */

test("Lembrete: confirmar exclusão", async ({ page }) => {

    await cadastrarLembrete(page);

    page.once("dialog", dialog => dialog.accept());

    await cartao(page)
        .locator('[data-check-action="excluir"]')
        .click();

    await expect(cartao(page)).toHaveCount(0);

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 06 — AVISO PERSONALIZADO */

test("Lembrete: salvar aviso personalizado", async ({ page }) => {

    await preencherLembrete(page);

    const data = await formulario(page)
        .locator('[name="data"]')
        .inputValue();

    await formulario(page)
        .locator('[name="dataAviso"]')
        .fill(data);

    await formulario(page)
        .locator('[name="horarioAviso"]')
        .fill("14:30");

    await salvarLembrete(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        dataAviso: data,
        horarioAviso: "14:30"
    });

    await cartao(page)
        .locator('[data-check-action="editar"]')
        .click();

    await expect(
        formulario(page).locator('[name="dataAviso"]')
    ).toHaveValue(data);

    await expect(
        formulario(page).locator('[name="horarioAviso"]')
    ).toHaveValue("14:30");

});