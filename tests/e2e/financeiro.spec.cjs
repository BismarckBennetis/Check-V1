const { test, expect } = require("@playwright/test");
const { verificarLista } = require("./support/checklist-mobile.cjs");

const TITULO = "Despesa sintética E2E";

/* CONSULTAR REGISTROS SEM MODIFICAR A BASE */

async function consultarRegistros(page) {
    return page.evaluate(() =>
        window.CheckData.listar("financeiro")
    );
}

/* LOCALIZAR CARTÃO FINANCEIRO */

function cartao(page, titulo = TITULO) {
    return page.locator(
        '.meus-planos-painel[data-painel="financeiro"] .check-financial-record'
    ).filter({ hasText: titulo });
}

/* ABRIR FINANCEIRO EM MEUS PLANOS */

async function abrirFinanceiro(page) {

    await page.goto("/");

    await page.locator(
        ".grade-cards > .card-financeiro .botao-detalhes"
    ).click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

}

/* PREENCHER FORMULÁRIO REAL */

async function preencherDespesa(page) {

    await page.getByRole("button", {
        name: "Adicionar novo registro financeiro",
        exact: true
    }).click();

    await expect(
        page.locator(".financeiro-novo-dialog")
    ).toBeVisible();

    await page.locator("#financeiro-despesa-visual")
        .fill(TITULO);

    await page.locator("#financeiro-valor-visual")
        .fill("125,50");

    await page.locator("#financeiro-tipo-lancamento-visual")
        .selectOption("avista");

    await page.locator("#financeiro-descricao-visual")
        .fill("Registro exclusivo de teste automatizado");

}

/* SALVAR DESPESA */

async function salvarDespesa(page) {

    await page.getByRole("button", {
        name: "Salvar registro financeiro",
        exact: true
    }).click();

    await expect(
        page.locator(".financeiro-novo-dialog")
    ).toBeHidden();

}

/* PREPARAR REGISTRO SINTÉTICO */

async function cadastrarDespesa(page) {

    await preencherDespesa(page);
    await salvarDespesa(page);

    await expect(cartao(page)).toBeVisible();

}

test.beforeEach(async ({ page }) => {
    await abrirFinanceiro(page);
});

/* TESTE 01 — CADASTRO */

test("Financeiro: cadastrar despesa", async ({ page }) => {

    await cadastrarDespesa(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);
    await verificarLista(page.locator('.meus-planos-painel[data-painel="financeiro"]'), 1);

    expect(registros[0]).toMatchObject({
        titulo: TITULO,
        tipo: "despesa",
        valorCentavos: 12550,
        tipoLancamento: "avista"
    });

});

/* TESTE 02 — EDIÇÃO */

test("Financeiro: editar despesa", async ({ page }) => {

    await cadastrarDespesa(page);

    const anterior = (await consultarRegistros(page))[0];

    await cartao(page).locator(
        '[data-check-action="editar"]'
    ).click();

    await page.locator("#financeiro-despesa-visual")
        .fill("Despesa E2E editada");

    await page.locator("#financeiro-valor-visual")
        .fill("250,75");

    await salvarDespesa(page);

    await expect(
        cartao(page, "Despesa E2E editada")
    ).toBeVisible();

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        id: anterior.id,
        titulo: "Despesa E2E editada",
        valorCentavos: 25075
    });

});

/* TESTE 03 — PAGAMENTO E REABERTURA */

test("Financeiro: marcar paga e reabrir", async ({ page }) => {

    await cadastrarDespesa(page);

    await cartao(page).locator(
        '[data-check-action="alternar-pagamento"]'
    ).click();

    expect(
        (await consultarRegistros(page))[0].pago
    ).toBe(true);

    await expect(
        cartao(page).locator(".check-record-state")
    ).toHaveText("Paga");

    await cartao(page).locator(
        '[data-check-action="alternar-pagamento"]'
    ).click();

    expect(
        (await consultarRegistros(page))[0].pago
    ).toBe(false);

});

/* TESTE 04 — CANCELAMENTO */

test("Financeiro: cancelar cadastro", async ({ page }) => {

    await preencherDespesa(page);

    await page.getByRole("button", {
        name: "Cancelar preenchimento do formulário financeiro",
        exact: true
    }).click();

    await expect(
        page.locator(".financeiro-novo-dialog")
    ).toBeHidden();

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 05 — EXCLUSÃO */

test("Financeiro: confirmar exclusão", async ({ page }) => {

    await cadastrarDespesa(page);

    page.once("dialog", dialog => dialog.accept());

    await cartao(page).locator(
        '[data-check-action="excluir"]'
    ).click();

    await expect(cartao(page)).toHaveCount(0);

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 06 — LIMITES VISUAIS DO FINANCEIRO */

test("Financeiro: limites visuais sem perda de dados", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date(2026, 11, 12, 12, 0)
    );

    await page.goto("/");

    const armazenamento = await page.evaluate(() => {

        for (let i = 1; i <= 20; i++) {

            window.CheckData.adicionar("financeiro", {
                titulo: "Despesa " + String(i).padStart(2, "0"),
                tipo: "despesa",
                tipoLancamento: "avista",
                valorCentavos: 1000,
                data: i <= 9
                    ? "2026-12-10"
                    : i <= 15
                        ? "2026-12-11"
                        : "2026-12-12",
                pago: i > 15,
                prioritaria: i === 20
            });

        }

        return localStorage.getItem("check:dados:financeiro");

    });

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Financeiro" }).click();

    const agenda = page.locator(
        "#lista-financeiro-hoje > [data-record-id]"
    );

    const atrasadas = page.locator(
        "#lista-financeiro-vencidas > [data-record-id]"
    );

    /* LIMITES VISUAIS */

    await expect(agenda).toHaveCount(10);
    await expect(atrasadas).toHaveCount(10);

    /* PRIORIDADE PRESERVADA */

    await expect(agenda.first())
        .toContainText("Despesa 20");

    /* INDICADORES COMPLETOS */

    await expect(page.locator(
        ".financeiro-indicador-atrasadas .financeiro-indicador-valor strong"
    )).toHaveText("15 de 20");

    await expect(page.locator(
        ".financeiro-indicador-valor-atrasado .financeiro-indicador-valor strong"
    )).toContainText("150,00");

    /* FILTRO POR DATA */

    await page.locator(".card-financeiro")
        .getByRole("button", {
            name: "Dia anterior",
            exact: true
        }).click();

    await expect(agenda).toHaveCount(6);

    await page.locator(".card-financeiro")
        .getByRole("button", {
            name: "Limpar filtro e mostrar todas as despesas",
            exact: true
        }).click();

    await expect(agenda).toHaveCount(10);

    /* ACESSO COMPLETO EM MEUS PLANOS */

    await page.locator(
        ".grade-cards > .card-financeiro .botao-detalhes"
    ).click();

    await expect(page.locator(
        '.meus-planos-painel[data-painel="financeiro"] .check-financial-record'
    )).toHaveCount(20);

    /* INTEGRIDADE DO ARMAZENAMENTO */

    expect(await consultarRegistros(page))
        .toHaveLength(20);

    expect(await page.evaluate(() =>
        localStorage.getItem("check:dados:financeiro")
    )).toBe(armazenamento);

});
