const { test, expect } = require("@playwright/test");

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

test("Rotina: cadastrar atividade", async ({ page }) => {

    await cadastrarAtividade(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        titulo: TITULO,
        horario: "09:00",
        concluida: false
    });

});

/* TESTE 02 — EDIÇÃO E RECLASSIFICAÇÃO */

test("Rotina: editar atividade e horário", async ({ page }) => {

    await cadastrarAtividade(page);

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

test("Rotina: cancelar cadastro", async ({ page }) => {

    await preencherAtividade(page);

    await formulario(page)
        .locator(".check-module-cancel")
        .click();

    await expect(formulario(page)).toBeHidden();

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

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