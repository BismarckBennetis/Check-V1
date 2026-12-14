const { test, expect } = require("@playwright/test");
const { default: AxeBuilder } = require("@axe-core/playwright");
const { verificarFocoModal } = require("./support/acessibilidade.cjs");

test.use({ locale: "pt-BR", timezoneId: "America/Campo_Grande", reducedMotion: "reduce" });

const modulos = [
    { id: "financeiro", nome: "Financeiro", card: ".card-financeiro" },
    { id: "estudo", nome: "Estudo", card: ".card-estudo" },
    { id: "rotina", nome: "Rotina", card: "#painel-rotina" },
    { id: "compromisso", nome: "Compromisso", card: "#painel-compromisso" },
    { id: "lembrete", nome: "Lembrete", card: "#painel-lembrete" }
];

async function abrirModulo(page, modulo, detalhes) {
    await page.goto("/");
    await page.locator("#navegacao-global .botao-menu").filter({ hasText: modulo.nome }).click();
    const card = page.locator(".grade-cards > " + modulo.card);
    await expect(card).toBeVisible();
    if (detalhes) {
        await card.locator(".botao-detalhes").click();
        await expect(page.locator('.meus-planos-painel[data-painel="' + modulo.id + '"]')).toBeVisible();
    }
}

async function abrirFormulario(page, modulo) {
    const painel = page.locator('.meus-planos-painel[data-painel="' + modulo.id + '"]');
    const abrir = modulo.id === "financeiro"
        ? page.getByRole("button", { name: "Adicionar novo registro financeiro", exact: true })
        : painel.locator(".check-module-add");
    await abrir.click();
    const modal = page.locator("dialog:modal");
    await expect(modal).toBeVisible();
    return { modal, abrir };
}

async function analisar(page, info) {
    await page.evaluate(() => document.fonts.ready);
    // Inclui as regras A/AA cumulativas ate WCAG 2.2; sem exclusoes ou regras desabilitadas.
    const resultado = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
    await info.attach("axe-resultados.json", {
        body: JSON.stringify(resultado, null, 2), contentType: "application/json"
    });
    if (resultado.incomplete.length) {
        info.annotations.push({
            type: "revisao-manual",
            description: resultado.incomplete.length + " regras inconclusivas; consultar axe-resultados.json"
        });
    }
    console.log(JSON.stringify({
        cenario: info.title, projeto: info.project.name,
        violacoes: resultado.violations.length, inconclusivos: resultado.incomplete.length
    }));
    expect(resultado.violations, "Violacoes WCAG A/AA; resultados completos anexados").toEqual([]);
}

for (const modulo of modulos) {
    for (const estado of ["painel", "meus-planos", "formulario"]) {
        test("Acessibilidade axe: " + modulo.nome + " / " + estado, async ({ page }, info) => {
            await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
            await abrirModulo(page, modulo, estado !== "painel");
            if (estado === "formulario") await abrirFormulario(page, modulo);
            // Analisa todo o estado visivel, incluindo navegacao e landmarks compartilhados.
            await analisar(page, info);
        });
    }
}

test("Acessibilidade axe: menu lateral", async ({ page }, info) => {
    await page.goto("/");
    await page.locator("[data-menu-lateral-toggle]").click();
    await expect(page.locator("#painel-esquerdo")).toBeVisible();
    await analisar(page, info);
});

test("Acessibilidade teclado: ciclo do formulario Financeiro", async ({ page }) => {
    await abrirModulo(page, modulos[0], true);
    const antes = await page.evaluate(() => window.CheckData.listar("financeiro"));
    const abrir = page.getByRole("button", { name: "Adicionar novo registro financeiro", exact: true });
    await abrir.focus();
    await page.keyboard.press("Enter");
    let modal = page.locator(".financeiro-novo-dialog:modal");
    await verificarFocoModal(page, modal);
    await page.keyboard.press("Tab");
    expect(await modal.evaluate(el => el.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();
    await expect(abrir).toBeFocused();
    await page.keyboard.press("Enter");
    modal = page.locator(".financeiro-novo-dialog:modal");
    await verificarFocoModal(page, modal);
    await modal.locator(".financeiro-layout-novo__cancel").focus();
    await page.keyboard.press("Enter");
    await expect(modal).toBeHidden();
    await expect(abrir).toBeFocused();
    expect(await page.evaluate(() => window.CheckData.listar("financeiro"))).toEqual(antes);
});
