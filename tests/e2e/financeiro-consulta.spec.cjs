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
    const calendario = barra.locator(".financeiro-consulta-calendario");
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
        const [ano, mes] = datas[nome].split("-").map(Number);
        await selecionarPeriodo(page, barra, ano, mes);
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
    await selecionarPeriodo(page, barra, 2026, 11);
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
    await expect(card).toHaveCount(0);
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

    await selecionarPeriodo(page, barra, 2027, 1);
    await despesas.click();
    await expect(card).toHaveCount(0);
    expect(await ids()).toEqual([]);
    expect(await ler()).toEqual(depois);
    await expect(saldo).toHaveText(/650,00/);

    await escolherMes("fevereiro de 2027");
    expect(await ids()).toEqual([fevereiro.id]);

    const pendente = painel.locator(
        '[data-record-id="' + fevereiro.id + '"]'
    );

    await expect(pendente).toBeVisible();
    await expect(pendente.locator(".check-record-parcela"))
        .toHaveText("Parcelado: 2 de 2");

    await pendente.locator('[data-check-action="excluir"]').click();
    await page.getByRole("dialog", { name: "Excluir parcela" })
        .getByRole("button", { name: "Somente esta parcela", exact: true }).click();

    await expect(pendente).toHaveCount(0);
    expect(await ids()).toEqual([]);
    expect(await ler()).toEqual(
        depois.filter(r => r.id !== fevereiro.id)
    );

    await page.reload();
    await page.waitForFunction(() => window.CheckData && window.CheckApp);

    expect(await ler()).toEqual(
        depois.filter(r => r.id !== fevereiro.id)
    );
});


// CPD-10.5.59: restaurar reversao pelo Extrato.
test("EXTRATO RECUPERADO - CPD-08.5.8: consulta mensal, filtros, ordenação e pagamento Mobile", async ({ page }) => {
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
    const calendario = barra.locator(".financeiro-consulta-calendario");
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
        const [ano, mes] = datas[nome].split("-").map(Number);
        await selecionarPeriodo(page, barra, ano, mes);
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
    await selecionarPeriodo(page, barra, 2026, 11);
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
    await expect(calendario).toHaveAccessibleName("Selecionar compet\u00eancia: 2027-01");
    await expect(card).toHaveCount(0);
    await painel.locator(".check-module-receipts").click();
    const extrato = page.locator(".comprovantes-dialog[open]");
    await expect(extrato).toBeVisible();

    const periodoExtrato = extrato.locator('button[aria-label^="Selecionar periodo:"]');
    await periodoExtrato.click();

    const seletorExtrato = page.locator(".extrato-periodo-dialog[open]");
    await expect(seletorExtrato).toBeVisible();

    const anoAtual = Number(await seletorExtrato.locator(".financeiro-periodo-ano strong").textContent());
    expect(Number.isInteger(anoAtual)).toBe(true);

    for(let i=0;i<Math.abs(2027-anoAtual);i++){
        await seletorExtrato.locator(".financeiro-periodo-ano button")
            .nth(2027>anoAtual?1:0).click();
    }

    await expect(seletorExtrato.locator(".financeiro-periodo-ano strong")).toHaveText("2027");
    await expect(seletorExtrato.locator(".financeiro-periodo-meses button")).toHaveCount(12);
    await seletorExtrato.locator(".financeiro-periodo-meses button").nth(0).click();
    await expect(seletorExtrato).not.toBeVisible();

    await extrato.locator('[data-extrato-tipo="despesa"]').click();

    const filtro = extrato.locator("[data-extrato-anexos]");
    if(await filtro.getAttribute("aria-pressed")==="true")
        await filtro.click();

    const registroPago = extrato.locator('.comprovantes-registro[data-record-id="' + janeiro.id + '"]');
    await expect(registroPago).toHaveCount(1);
    await expect(registroPago).toBeVisible();
    await registroPago.locator("[data-extrato-editar]").click();
    const formulario = page.locator(".financeiro-novo-dialog");
    await formulario.locator("#financeiro-situacao-visual").selectOption("pendente");
    await formulario.locator(".financeiro-layout-novo__save").click();
    await expect(formulario).not.toBeVisible();
    await expect(registroPago).toHaveCount(0);
    await extrato.locator("[data-voltar]").click();
    await expect(extrato).not.toBeVisible();
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
    await expect(card.locator(".check-record-parcela")).toHaveText("Parcelado: 1 de 2");
    await expect(calendario).toHaveAccessibleName("Selecionar competência: 2027-01");
    await expect(saldo).toHaveText(/700,00/);
    expect((await ler()).find(r => r.id === janeiro.id)).toEqual(expect.objectContaining({
        pago: false, dataPagamento: null, grupoParcelamentoId: janeiro.grupoParcelamentoId
    }));
    await card.locator('[data-check-action="excluir"]').click();
    await page.getByRole("dialog", { name: "Excluir parcela" })
        .getByRole("button", { name: "Somente esta parcela", exact: true }).click();
    await expect(calendario).toHaveAccessibleName("Selecionar competência: 2027-01");
    expect(await ids()).toEqual([]);
    const esperadoFinal = dados.antes.filter(r => r.id !== janeiro.id);
    expect(await ler()).toEqual(esperadoFinal);
    await page.reload();
    expect(await ler()).toEqual(esperadoFinal);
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
