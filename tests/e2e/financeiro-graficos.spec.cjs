const { test, expect } = require("@playwright/test");

test.use({ locale: "pt-BR", timezoneId: "America/Campo_Grande", reducedMotion: "reduce" });

const registros = [
    { titulo: "Novembro", data: "2026-11-10", valorCentavos: 120000 },
    { titulo: "Dezembro A", data: "2026-12-05", valorCentavos: 10000 },
    { titulo: "Dezembro B", data: "2026-12-20", valorCentavos: 25000 },
    { titulo: "Janeiro", data: "2027-01-15", valorCentavos: 90000 },
    { titulo: "Julho longo", data: "2027-07-10", valorCentavos: 123456789 },
    { titulo: "Paga excluida do grafico", data: "2026-12-05", valorCentavos: 50000, pago: true },
    { titulo: "Receita excluida do grafico", data: "2026-12-05", valorCentavos: 200000, tipo: "receita" }
];

async function inspecionar(grafico, etapa) {
    return grafico.evaluate((raiz, etapa) => {
        const problemas = [];
        const caixa = raiz.getBoundingClientRect();
        if (document.documentElement.scrollWidth > innerWidth || raiz.scrollWidth > raiz.clientWidth + 1) {
            problemas.push("Overflow horizontal fora da area rolavel");
        }
        const total = raiz.querySelector(".financeiro-grafico__total").getBoundingClientRect();
        const data = raiz.querySelector(".financeiro-grafico__vencimento").getBoundingClientRect();
        if (total.right > data.left - 2) problemas.push("Total e data/mes sobrepostos");
        const viewport = raiz.querySelector(".financeiro-grafico__rolagem").getBoundingClientRect();
        const seletores = ".financeiro-grafico__eixo-valores span,.financeiro-grafico__mes,.financeiro-grafico__valor,.financeiro-grafico__data,.financeiro-grafico__previa";
        for (const el of raiz.querySelectorAll(seletores)) {
            const range = document.createRange();
            range.selectNodeContents(el);
            const rect = range.getBoundingClientRect();
            const mes = el.matches(".financeiro-grafico__mes");
            const coluna = el.closest(".financeiro-grafico__coluna");
            const borda = coluna && coluna.getBoundingClientRect();
            // Meses fora da janela fazem parte da rolagem prevista.
            if (mes && (borda.right <= viewport.left || borda.left >= viewport.right)) continue;
            if (rect.left < caixa.left - 1 || rect.right > caixa.right + 1 ||
                (mes && (rect.left < viewport.left - 1 || rect.right > viewport.right + 1))) {
                problemas.push("Rotulo cortado: " + el.textContent);
            }
            if (mes && range.getClientRects().length > 1) problemas.push("Mes quebrado em linhas: " + el.textContent);
        }
        return { etapa, problemas };
    }, etapa);
}

test("Grafico financeiro: meses, selecao, navegacao e rolagem", async ({ page }, info) => {
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.goto("/");
    await page.evaluate(registros => {
        for (const registro of registros) {
            window.CheckData.adicionar("financeiro", {
                tipo: "despesa", tipoLancamento: "avista", pago: false, prioritaria: false, ...registro
            });
        }
    }, registros);
    await page.locator("#navegacao-global .botao-menu").filter({ hasText: "Financeiro" }).click();
    await page.locator(".card-financeiro .botao-detalhes").click();
    const painel = page.locator('.meus-planos-painel[data-painel="financeiro"]');
    const grafico = painel.locator(".financeiro-grafico");
    await expect(grafico).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const original = await page.evaluate(() => window.CheckData.listar("financeiro"));
    const evidencias = [];

    async function selecionar(mes, valor, texto, captura) {
        const coluna = grafico.getByRole("button", { name: new RegExp("^" + mes + " de " + texto.slice(-4) + ":") });
        await coluna.scrollIntoViewIfNeeded();
        await coluna.click();
        await expect(coluna).toHaveAttribute("aria-pressed", "true");
        await expect(grafico.locator('[aria-pressed="true"]')).toHaveCount(1);
        await expect(grafico.locator(".financeiro-grafico__valor")).toHaveText(valor);
        await expect(grafico.locator(".financeiro-grafico__data")).toHaveText(texto);
        await grafico.screenshot({
            path: info.outputPath("grafico-" + info.project.name + "-" + captura + ".png"),
            animations: "disabled", scale: "css"
        });
        await expect.soft(grafico).toHaveScreenshot("grafico-" + captura + ".png", {
            animations: "disabled", scale: "css", maxDiffPixels: 0
        });
        evidencias.push(await inspecionar(grafico, captura));
    }

    await selecionar("Dez", "R$ 350,00", "Dez - 2026", "dezembro");
    await expect(grafico.locator(".financeiro-grafico__eixo-valores span"))
        .toHaveText(["R$ 1.200", "R$ 800", "R$ 400", "R$ 0"]);
    await selecionar("Nov", "R$ 1.200,00", "10, Nov - 2026", "novembro");

    await expect(painel.locator('.financeiro-calendario-mensal, .check-finance-header-month')).toHaveCount(0);
    await page.clock.setFixedTime(new Date("2027-01-12T12:00:00-04:00"));
    await page.evaluate(() => window.CheckClock.atualizar());
    // Competencia automatica confirmada pela lista real: apenas o registro de janeiro.
    await expect(painel.locator('.check-module-list .check-record-header h3')).toHaveText(['Janeiro']);
    // O grafico e historico: a virada automatica da competencia nao apaga sua selecao.
    await expect(grafico.locator(".financeiro-grafico__valor")).toHaveText("R$ 1.200,00");
    await selecionar("Jan", "R$ 900,00", "15, Jan - 2027", "janeiro");

    const rolagem = grafico.locator(".financeiro-grafico__rolagem");
    const antes = await rolagem.evaluate(el => el.scrollLeft);
    await rolagem.hover();
    await page.mouse.wheel(180, 0);
    await expect.poll(() => rolagem.evaluate(el => el.scrollLeft)).toBeGreaterThan(antes);
    await rolagem.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    await expect.poll(() => rolagem.evaluate(el => Math.abs(el.scrollWidth - el.clientWidth - el.scrollLeft))).toBeLessThan(2);
    await rolagem.evaluate(el => { el.scrollLeft = 0; });
    await expect.poll(() => rolagem.evaluate(el => el.scrollLeft)).toBe(0);
    await selecionar("Jul", "R$ 1.234.567,89", "10, Jul - 2027", "julho-valor-longo");

    await expect(grafico.locator(".financeiro-grafico__eixo-valores span"))
        .toHaveText(["1,5 mi", "1 mi", "500 mil", "R$ 0"]);
    expect(await page.evaluate(() => window.CheckData.listar("financeiro"))).toEqual(original);
    await info.attach("evidencias-grafico.json", {
        body: JSON.stringify(evidencias, null, 2), contentType: "application/json"
    });
    console.log(JSON.stringify({ projeto: info.project.name, evidencias }));
    expect.soft(evidencias.flatMap(item => item.problemas)).toEqual([]);
});

test("Grafico mobile: intencao manual, virada automatica e consulta mensal", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.goto("/");
    await page.evaluate(registros => {
        for (const registro of registros) {
            window.CheckData.adicionar("financeiro", {
                tipo: "despesa", tipoLancamento: "avista", pago: false, prioritaria: false, ...registro
            });
        }
    }, registros);
    await page.locator("#navegacao-global .botao-menu").filter({ hasText: "Financeiro" }).click();
    await page.locator(".card-financeiro .botao-detalhes").click();
    const painel = page.locator('.meus-planos-painel[data-painel="financeiro"]');
    const grafico = painel.locator(".financeiro-grafico");
    const barra = painel.getByRole("group", { name: "Consulta financeira" });
    const selecionado = grafico.locator('.financeiro-grafico__coluna[aria-pressed="true"]');
    const coluna = (mes, ano) => grafico.getByRole("button", { name: new RegExp("^" + mes + " de " + ano + ":") });

    await expect(selecionado).toHaveAccessibleName(/^Dez de 2026:/);
    await page.clock.setFixedTime(new Date("2027-01-12T12:00:00-04:00"));
    await page.evaluate(() => window.CheckClock.atualizar());
    await expect(selecionado).toHaveAccessibleName(/^Jan de 2027:/);
    await expect(grafico.locator(".financeiro-grafico__valor")).toHaveText("R$ 900,00");

    await barra.getByRole("button", { name: "Receitas" }).click();
    await barra.locator(".financeiro-consulta-ordem").click();
    await page.locator(".financeiro-consulta-dialog").getByRole("button", { name: "Menor valor" }).click();
    await coluna("Nov", 2026).scrollIntoViewIfNeeded();
    await coluna("Nov", 2026).click();
    await page.clock.setFixedTime(new Date("2027-02-12T12:00:00-04:00"));
    await page.evaluate(() => window.CheckClock.atualizar());
    await expect(selecionado).toHaveAccessibleName(/^Nov de 2026:/);
    await expect(grafico.locator(".financeiro-grafico__valor")).toHaveText("R$ 1.200,00");
    await expect(barra.getByRole("button", { name: "Receitas" })).toHaveAttribute("aria-pressed", "true");
    await expect(barra.locator(".financeiro-consulta-ordem")).toHaveText("Menor valor");
    expect(await selecionado.evaluate(el => {
        const item = el.getBoundingClientRect(), area = el.closest('.financeiro-grafico__rolagem').getBoundingClientRect();
        return item.left >= area.left - 1 && item.right <= area.right + 1;
    })).toBe(true);

    await selecionarPeriodo(page, barra, 2027, 1);
    await expect(selecionado).toHaveAccessibleName(/^Jan de 2027:/);
    await expect(barra.getByRole("button", { name: "Receitas" })).toHaveAttribute("aria-pressed", "true");
    await expect(barra.locator(".financeiro-consulta-ordem")).toHaveText("Menor valor");
    await coluna("Nov", 2026).scrollIntoViewIfNeeded();
    await coluna("Nov", 2026).click();
    await page.evaluate(() => window.CheckData.adicionar("financeiro", {
        titulo: "Atualização de dados", data: "2027-02-15", valorCentavos: 100,
        tipo: "despesa", tipoLancamento: "avista", pago: false, prioritaria: false
    }));
    await expect(selecionado).toHaveAccessibleName(/^Nov de 2026:/);
    await expect(grafico.locator(".financeiro-grafico__valor")).toHaveText("R$ 1.200,00");
});


async function selecionarPeriodo(page, barra, ano, mes) {
    const calendario = barra.locator(".financeiro-consulta-calendario");
    const dialogo = page.locator(".financeiro-consulta-dialog");

    const atual = await page.evaluate(
        () => CheckApp.modulos.financeiro.filter
    );

    await calendario.click();
    await expect(dialogo).toBeVisible();

    const diferenca = ano - Number(atual.slice(0, 4));

    for (let i = 0; i < Math.abs(diferenca); i++) {
        await dialogo.locator(".financeiro-periodo-ano button")
            .nth(diferenca > 0 ? 1 : 0).click();
    }

    await expect(
        dialogo.locator(".financeiro-periodo-meses button")
    ).toHaveCount(12);

    await dialogo.locator(".financeiro-periodo-meses button")
        .nth(mes - 1).click();

    await expect(dialogo).not.toBeVisible();

    expect(await page.evaluate(
        () => CheckApp.modulos.financeiro.filter
    )).toBe(ano + "-" + String(mes).padStart(2, "0"));
}
