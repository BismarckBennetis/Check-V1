const { test, expect } = require("@playwright/test");
const { verificarFocoModal } = require("./support/acessibilidade.cjs");
const { verificarLista } = require("./support/checklist-mobile.cjs");
const { verificarFormularioPorToque } = require("./support/formulario-toque.cjs");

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

test("Lembrete: cancelar cadastro por toque, reabrir e salvar sem duplicacao", async ({ page }) => {
    await verificarFormularioPorToque(page, painel(page), "lembrete", async form => {
        await form.locator('[name="titulo"]').fill(TITULO);
        await form.locator('[name="descricao"]').fill("Registro sintetico por toque");
        await form.locator('[name="horario"]').fill("15:30");
        await form.locator('[name="local"]').fill("Local sintetico");
    });
});

test("Lembrete: cadastrar registro", async ({ page }) => {

    await cadastrarLembrete(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);
    await verificarLista(painel(page), 1);

    expect(registros[0]).toMatchObject({
        titulo: TITULO,
        horario: "15:30",
        local: "Local de teste E2E",
        concluido: false
    });

});

/* TESTE 02 — EDIÇÃO */

test("Lembrete: editar registro", async ({ page }) => {
    await page.evaluate(() => {
        window.__gravacoesLembrete = 0;
        window.addEventListener("check:dados-alterados", evento => {
            if (evento.detail.modulo === "lembrete") window.__gravacoesLembrete++;
        });
    });

    await cadastrarLembrete(page);

    const anterior = (await consultarRegistros(page))[0];
    expect(await page.evaluate(() => window.__gravacoesLembrete)).toBe(1);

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
    expect(await page.evaluate(() => window.__gravacoesLembrete)).toBe(2);
    await page.reload();
    expect(await consultarRegistros(page)).toEqual(registros);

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

test("Lembrete: cancelar cadastro e reabrir apos Escape", async ({ page }) => {
    const modal = painel(page).locator(".check-module-dialog");
    const form = formulario(page);
    await preencherLembrete(page);
    await expect(modal).toHaveJSProperty("open", true);
    await form.locator('[name="dataAviso"]').fill(await form.locator('[name="data"]').inputValue());
    await form.locator('[name="horarioAviso"]').fill("13:30");
    await form.locator('[name="concluido"]').check();
    await form.locator(".check-module-cancel").click();
    await expect(modal).toHaveJSProperty("open", false);

    async function reabrirLimpo() {
        await painel(page).locator(".check-module-add").click();
        await expect(modal).toHaveJSProperty("open", true);
        for (const nome of ["titulo", "descricao", "local", "dataAviso", "horarioAviso"]) {
            await expect(form.locator('[name="' + nome + '"]')).toHaveValue("");
        }
        await expect(form.locator('[name="concluido"]')).not.toBeChecked();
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

test("Lembrete: obrigatorios bloqueiam cadastro e erro aparece no modal", async ({ page }) => {
    await preencherLembrete(page);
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
    await expect(formulario(page).locator('[name="local"]')).toHaveValue("Local de teste E2E");
    await formulario(page).locator('[name="descricao"]').fill("Descricao atualizada");
    await salvarLembrete(page);
    await page.reload();
    expect(await consultarRegistros(page)).toEqual([
        expect.objectContaining({
            id: registros[0].id,
            descricao: "Descricao atualizada",
            local: "Local de teste E2E",
            dataAviso: data,
            horarioAviso: "14:30"
        })
    ]);

});
