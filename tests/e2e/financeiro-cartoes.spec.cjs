const { test, expect } = require("@playwright/test");

test.use({ timezoneId: "America/Campo_Grande" });

test("CPD-08.6.2: cartões Mobile de despesa pendente e paga", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.goto("/");
    const ids = await page.evaluate(() => {
        const base = { tipo: "despesa", data: "2026-12-12", valorCentavos: 123456789012345, pago: false, prioritaria: false };
        const [pendente] = CheckData.adicionarParcelamento({
            ...base, titulo: "Despesa longa " + "semSeparadores".repeat(5),
            descricao: "Descrição preservada", tipoLancamento: "parcelado", quantidadeParcelas: 2
        }, "2026-12-12");
        const paga = CheckData.adicionar("financeiro", {
            ...base, titulo: "Despesa paga", tipoLancamento: "avista", pago: true, prioritaria: true,
            comprovante: { nome: "nota.pdf", tipo: "application/pdf", dados: "data:application/pdf;base64,QUJD" }
        });
        const atrasada = CheckData.adicionar("financeiro", {
            ...base, titulo: "Despesa fixa atrasada", tipoLancamento: "mensal", data: "2026-12-10"
        });
        const legada = CheckData.adicionar("financeiro", {
            ...base, titulo: "Despesa parcelada legada", tipoLancamento: "parcelado", quantidadeParcelas: 2
        });
        const receita = CheckData.adicionar("financeiro", {
            ...base, titulo: "Receita preservada", tipo: "receita", valorCentavos: 1500
        });
        return { pendente: pendente.id, paga: paga.id, atrasada: atrasada.id, legada: legada.id, receita: receita.id };
    });
    await page.locator("#navegacao-global .botao-menu").filter({ hasText: "Financeiro" }).click();
    await page.locator(".card-financeiro .botao-detalhes").click();
    const painel = page.locator("#painel-financeiro");
    await expect(painel).toBeVisible();
    await painel.evaluate(async elemento => {
        const animacoes = elemento.getAnimations().filter(a => a.animationName === "meusPlanosRotacao3D");
        await Promise.all(animacoes.map(a => a.finished));
    });
    const cartao = id => painel.locator('[data-record-id="' + id + '"]');
    const pendente = cartao(ids.pendente);
    const paga = cartao(ids.paga);
    await expect(pendente.locator(".check-record-state")).toHaveText("Pendente");
    await expect(paga).toHaveCount(0);
    const pagaPersistida = await page.evaluate(
        id => CheckData.listar("financeiro").find(r => r.id === id),
        ids.paga
    );
    expect(pagaPersistida).toMatchObject({
        pago: true,
        prioritaria: true,
        comprovante: {
            nome: "nota.pdf",
            tipo: "application/pdf",
            dados: "data:application/pdf;base64,QUJD"
        }
    });
    await expect(pendente.locator(".check-record-parcela")).toHaveText("Parcelado: 1 de 2");
    await expect(pendente.locator(".check-record-parcela")).toHaveCount(1);
    for (const [id, tipo, data, estado, cor, trajetoria] of [
        [ids.pendente, "Parcelado: 1 de 2", "12/12/2026", "Pendente", "rgb(255, 105, 115)", "m9 9 6 6M15 9l-6 6"],
        [ids.atrasada, "Fixo", "10/12/2026", "Atrasada", "rgb(255, 105, 115)", "m9 9 6 6M15 9l-6 6"]
    ]) {
        const item = cartao(id);
        const faixa = item.locator(".check-record-meta");
        await expect(faixa.locator(":scope > span")).toHaveText([tipo, "Vencimento: " + data]);
        await expect(faixa.locator("svg")).toHaveCount(1);
        await expect(faixa).toHaveCSS("border-top-color", "rgb(129, 64, 78)");
        await expect(faixa).toHaveCSS("background-image", /rgb\(65, 32, 42\)/);
        await expect(item.locator(".check-record-amount")).toHaveCSS("border-top-color", "rgb(163, 76, 90)");
        await expect(item.locator(".check-record-amount")).toHaveCSS("background-image", /rgb\(81, 35, 46\)/);
        const situacao = item.locator(".check-record-state");
        await expect(situacao).toHaveText(estado);
        await expect(situacao).toHaveCSS("color", cor);
        await expect(situacao.locator("svg")).toHaveCSS("stroke", cor);
        await expect(situacao.locator("path")).toHaveAttribute("d", trajetoria);
        expect(await faixa.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
    await expect(cartao(ids.legada).locator(".check-record-parcela")).toHaveText("Parcelado");
    await expect(pendente.locator(".check-record-description")).toHaveText("Descrição preservada");
    await expect(pendente.locator(".check-record-receipt-empty")).toHaveText("Sem Comprovante");
    for (const [item, nomes] of [
        [pendente, ["Marcar paga", "Marcar prioritária", "Editar", "Excluir"]]
    ]) {
        const botoes = item.locator(".check-record-actions > button");
        await expect(botoes).toHaveCount(nomes.length);
        for (const [indice, nome] of nomes.entries()) {
            await expect(botoes.nth(indice)).toHaveAccessibleName(nome);
        }
        const valor = item.locator(".check-record-amount");
        await expect(valor).toHaveText(/^-[^-]+$/);
        expect(await item.evaluate(elemento => {
            const limite = elemento.getBoundingClientRect();
            const caixas = [...elemento.querySelectorAll(".check-record-actions > button")]
                .map(botao => botao.getBoundingClientRect());
            const textos = [...elemento.querySelectorAll("h3, .check-record-amount")];
            return elemento.scrollWidth <= elemento.clientWidth + 1 &&
                textos.every(texto => texto.scrollWidth <= texto.clientWidth + 1) &&
                caixas.every((caixa, i) => caixa.height >= 36 && caixa.width >= 36 &&
                    caixa.top === caixas[0].top && caixa.right <= Math.min(limite.right, innerWidth) &&
                    caixa.left >= (i ? caixas[i - 1].right : limite.left));
        })).toBe(true);
    }
    await pendente.getByRole("button", { name: "Marcar prioritária" }).click();
    await expect(pendente.getByRole("button", { name: "Remover prioridade" })).toBeVisible();
    await expect(pendente.locator(".check-record-priority")).toBeVisible();
    await painel.getByRole("button", { name: "Receitas", exact: true }).click();
    const receita = cartao(ids.receita);
    await expect(receita.locator(".check-record-amount")).toHaveText(/R\$\s*15,00/);
    await expect(receita.locator(".check-record-actions > button")).toHaveCount(2);
    await expect(receita.getByRole("button", { name: "Editar receita" })).toBeVisible();
});
