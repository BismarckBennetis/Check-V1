const { test, expect } = require("@playwright/test");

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