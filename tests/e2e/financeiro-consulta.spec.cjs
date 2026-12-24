const { test, expect } = require("@playwright/test");

test.use({ timezoneId: "America/Campo_Grande" });

test("CPD-08.5.8: consulta mensal, filtros, ordenação e pagamento Mobile", async ({ page }) => {
    await page.addInitScript(() => {
        window.Capacitor = {
            getPlatform: () => "android",
            isNativePlatform: () => true,
            Plugins: { App: { addListener: () => Promise.resolve() } }
        };
    });
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.goto("/");
    const dados = await page.evaluate(() => {
        const adicionar = (titulo, data, valorCentavos, tipo = "despesa") =>
            CheckData.adicionar("financeiro", { titulo, data, valorCentavos, tipo, pago: false, prioritaria: false });
        adicionar("Receita anterior", "2026-11-10", 20000, "receita");
        const receita = adicionar("Receita corrente", "2026-12-11", 50000, "receita");
        const a = adicionar("Despesa A", "2026-12-09", 9000);
        const b = adicionar("Despesa B", "2026-12-11", 2000);
        const c = adicionar("Despesa C", "2026-12-11", 2000);
        const serie = CheckData.adicionarParcelamento({
            titulo: "Série mensal", data: "2026-12-10", valorCentavos: 5000,
            tipo: "despesa", tipoLancamento: "parcelado", quantidadeParcelas: 2, pago: false, prioritaria: false
        }, "2026-12-12");
        return { receita, a, b, c, serie, antes: CheckData.listar("financeiro") };
    });
    const voltarInicio = page.locator("#navegacao-global .botao-menu").filter({ hasText: "Financeiro" });
    await voltarInicio.click();
    const inicio = page.locator(".card-financeiro");
    await expect(inicio.locator(".financeiro-renda-texto")).toHaveText(/700,00/);
    await inicio.locator(".botao-detalhes").click();
    const painel = page.locator("#painel-financeiro");
    const barra = painel.getByRole("group", { name: "Consulta financeira" });
    const calendario = barra.locator('input[type="date"]');
    const receitas = barra.getByRole("button", { name: "Receitas" });
    const despesas = barra.getByRole("button", { name: "Despesas" });
    const dialogo = page.locator(".financeiro-consulta-dialog");
    const ordem = barra.locator(".financeiro-consulta-ordem");
    const ids = () => painel.locator(".check-record").evaluateAll(itens => itens.map(item => item.dataset.recordId));
    const ler = () => page.evaluate(() => CheckData.listar("financeiro"));
    const saldo = painel.locator('[data-campo-financeiro="campo-1"] .financeiro-campo-personalizado__value');
    const escolherMes = async nome => {
        const datas = { "novembro de 2026": "2026-11-24", "dezembro de 2026": "2026-12-24",
            "janeiro de 2027": "2027-01-24", "fevereiro de 2027": "2027-02-24" };
        await calendario.fill(datas[nome]);
    };
    await expect(calendario).toHaveAccessibleName("Selecionar competência: 2026-12");
    await expect(despesas).toHaveAttribute("aria-pressed", "true");
    await painel.evaluate(async elemento => {
        const animacoes = elemento.getAnimations().filter(
            a => a.animationName === "meusPlanosRotacao3D"
        );
        await Promise.all(animacoes.map(a => a.finished));
    });
    expect(await barra.locator(":scope > .financeiro-consulta-calendario, :scope > button").evaluateAll(botoes => {
        const caixas = botoes.map(botao => botao.getBoundingClientRect());
        return caixas.length === 4 && caixas.every((caixa, i) =>
            caixa.height >= 44 && caixa.top === caixas[0].top &&
            caixa.left >= (i ? caixas[i - 1].right : 0) && caixa.right <= innerWidth);
    })).toBe(true);

    const empate = [dados.b.id, dados.c.id].sort((a, b) => a.localeCompare(b));
    expect(await ids()).toEqual([...empate, dados.a.id]);
    for (const [nome, esperado] of [
        ["Mais antigas", [dados.a.id, ...empate]],
        ["Maior valor", [dados.a.id, ...empate]],
        ["Menor valor", [...empate, dados.a.id]],
        ["Mais recentes", [...empate, dados.a.id]]
    ]) {
        await ordem.click();
        await dialogo.getByRole("button", { name: nome, exact: true }).click();
        expect(await ids()).toEqual(esperado);
    }
    await ordem.click();
    await dialogo.getByRole("button", { name: "Menor valor" }).click();
    await receitas.click();
    await expect(receitas).toHaveAttribute("aria-pressed", "true");
    await expect(despesas).toHaveAttribute("aria-pressed", "false");
    expect(await ids()).toEqual([dados.receita.id]);
    await expect(saldo).toHaveText(/700,00/);

    await escolherMes("novembro de 2026");
    await expect(saldo).toHaveText(/200,00/);
    await calendario.fill("2026-11-03");
    await expect(saldo).toHaveText(/200,00/);
    await escolherMes("janeiro de 2027");
    expect(await ids()).toEqual([]);
    await expect(ordem).toHaveText("Menor valor");
    await expect(receitas).toHaveAttribute("aria-pressed", "true");
    expect(await ler()).toEqual(dados.antes);
    await expect(painel.locator('.financeiro-grafico__coluna[aria-pressed="true"]')).toHaveAccessibleName(/^Jan.*2027/i);
    for (const seletor of [ordem]) {
        await seletor.click();
        await expect(dialogo).toBeVisible();
        await page.evaluate(() => CheckAndroidBack.voltar());
        await expect(dialogo).not.toBeVisible();
        await expect(seletor).toBeFocused();
        await expect(painel).toBeVisible();
    }
    await despesas.click();
    const [janeiro, fevereiro] = dados.serie;
    expect(await ids()).toEqual([janeiro.id]);
    const card = painel.locator('[data-record-id="' + janeiro.id + '"]');
    await expect(card.locator(".check-record-parcela")).toHaveText("Parcelado: 1 de 2");
    await card.locator('[data-check-action="alternar-pagamento"]').click();
    await page.locator(".financeiro-pagamento-dialog").getByRole("button", { name: "Pagar", exact: true }).click();
    await expect(calendario).toHaveAccessibleName("Selecionar competência: 2027-01");
    await expect(saldo).toHaveText(/650,00/);
    await expect(painel.getByRole("progressbar", { name: "Progresso financeiro" })).toHaveAttribute("aria-valuenow", "100");
    const depois = await ler();
    expect(depois.find(r => r.id === janeiro.id)).toEqual(expect.objectContaining({
        pago: true, data: janeiro.data, dataPagamento: "2026-12-12",
        numeroParcela: 1, grupoParcelamentoId: janeiro.grupoParcelamentoId
    }));
    expect(depois.filter(r => r.id !== janeiro.id)).toEqual(dados.antes.filter(r => r.id !== janeiro.id));
    await escolherMes("fevereiro de 2027");
    expect(await ids()).toEqual([fevereiro.id]);
    await escolherMes("dezembro de 2026");
    await expect(saldo).toHaveText(/650,00/);
    await escolherMes("janeiro de 2027");
    await voltarInicio.click();
    await expect(inicio.locator(".financeiro-renda-texto")).toHaveText(/650,00/);
    await expect(inicio.locator(".financeiro-consulta, [data-check-action='alternar-pagamento']")).toHaveCount(0);
    await inicio.locator(".botao-detalhes").click();
    await card.locator('[data-check-action="editar"]').click();
    const formulario = page.locator(".financeiro-novo-dialog");
    await formulario.locator("#financeiro-situacao-visual").selectOption("pendente");
    await formulario.locator(".financeiro-layout-novo__save").click();
    await expect(formulario).not.toBeVisible();
    await expect(calendario).toHaveAccessibleName("Selecionar competência: 2027-01");
    await expect(saldo).toHaveText(/700,00/);
    expect((await ler()).find(r => r.id === janeiro.id)).toEqual(expect.objectContaining({
        pago: false, dataPagamento: null, grupoParcelamentoId: janeiro.grupoParcelamentoId
    }));
    page.once("dialog", confirmacao => confirmacao.accept());
    await card.locator('[data-check-action="excluir"]').click();
    await expect(calendario).toHaveAccessibleName("Selecionar competência: 2027-01");
    expect(await ids()).toEqual([]);
    expect(await ler()).toEqual(dados.antes.filter(r => r.id !== janeiro.id));
});
