const { test, expect } = require("@playwright/test");

test.use({
    locale: "pt-BR",
    timezoneId: "America/Campo_Grande",
    reducedMotion: "reduce"
});

const principal = [
    [".financeiro-renda-texto", "saldo"],
    [".financeiro-indicador-pago strong", "pago"],
    [".financeiro-indicador-valor-atrasado strong", "atrasado"]
];

const resumo = ["saldo", "despesas", "pago", "atrasado"].map((valor, i) => [
    '[data-campo-financeiro="campo-' + (i + 1) + '"] .financeiro-campo-personalizado__value',
    valor
]);

async function verificarValores(painel, indicadores, valores, nome) {
    const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
    const seletores = indicadores.map(([seletor]) => seletor).join(",");
    for (const [seletor, valor] of indicadores) {
        await expect(painel.locator(seletor)).toHaveText(moeda.format(valores[valor] / 100));
    }
    const problemas = await painel.evaluate((raiz, seletores) => {
        const tolerancia = 1;
        const achados = [];
        const limites = raiz.getBoundingClientRect();
        // A barra de acoes do painel principal nao faz parte dos indicadores monetarios.
        const verificarLarguraDoBloco = !raiz.matches(".financeiro-indicadores");
        if (document.documentElement.scrollWidth > innerWidth + tolerancia ||
            (verificarLarguraDoBloco && raiz.scrollWidth > raiz.clientWidth + tolerancia) ||
            limites.left < -tolerancia || limites.right > innerWidth + tolerancia) {
            achados.push("Overflow horizontal do bloco de valores ou da pagina");
        }
        const textos = [...raiz.querySelectorAll(seletores)].map(el => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return { el, rect: range.getBoundingClientRect() };
        });
        for (const { el, rect } of textos) {
            let esquerda = Math.max(limites.left, 0);
            let direita = Math.min(limites.right, innerWidth);
            let topo = limites.top;
            let base = limites.bottom;
            const cartao = el.closest(".financeiro-renda, .financeiro-indicador");
            if (cartao) {
                const icone = cartao.querySelector("svg").getBoundingClientRect();
                esquerda = Math.max(esquerda, icone.right + 4);
                direita = Math.min(direita, cartao.getBoundingClientRect().right - 4);
            }
            for (let no = el; no && no !== raiz; no = no.parentElement) {
                const estilo = getComputedStyle(no);
                const caixa = no.getBoundingClientRect();
                if (["hidden", "clip", "auto", "scroll"].includes(estilo.overflowX)) {
                    esquerda = Math.max(esquerda, caixa.left + no.clientLeft);
                    direita = Math.min(direita, caixa.left + no.clientLeft + no.clientWidth);
                }
                if (["hidden", "clip", "auto", "scroll"].includes(estilo.overflowY)) {
                    topo = Math.max(topo, caixa.top + no.clientTop);
                    base = Math.min(base, caixa.top + no.clientTop + no.clientHeight);
                }
            }
            if (rect.left < esquerda - tolerancia || rect.right > direita + tolerancia ||
                rect.top < topo - tolerancia || rect.bottom > base + tolerancia) {
                achados.push({
                    valor: el.textContent,
                    elemento: el.className || el.parentElement.className,
                    cortePx: Math.ceil(Math.max(esquerda - rect.left, rect.right - direita, topo - rect.top, rect.bottom - base))
                });
            }
            for (const outro of textos.slice(textos.findIndex(item => item.el === el) + 1)) {
                const r = outro.rect;
                if (Math.min(rect.right, r.right) - Math.max(rect.left, r.left) > tolerancia &&
                    Math.min(rect.bottom, r.bottom) - Math.max(rect.top, r.top) > tolerancia) {
                    achados.push("Sobreposicao: " + el.textContent + " / " + outro.el.textContent);
                }
            }
        }
        return achados;
    }, seletores);
    expect.soft(problemas, nome).toEqual([]);
}

async function atualizarValores(page, valores) {
    await page.evaluate(({ receita, pago, atrasado }) => {
        const porTitulo = { "Receita recebida": receita, "Despesa paga": pago, "Despesa vencida": atrasado };
        for (const registro of window.CheckData.listar("financeiro")) {
            window.CheckData.atualizar("financeiro", registro.id, { valorCentavos: porTitulo[registro.titulo] });
        }
    }, valores);
}

for (const [sinal, receita] of [["positivo", 185432156], ["negativo", 38543210]]) {
    test("Painel de valores: saldo " + sinal, async ({ page }, info) => {
        const pago = 43210987;
        const atrasado = 76543210;
        const despesas = pago + atrasado;
        // No corte de 12/12, a receita de 10/12 e o pagamento efetivo de 12/12 entram no caixa.
        const valores = { receita, pago, atrasado, despesas, saldo: receita - pago };
        await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
        await page.goto("/");
        const curtos = { receita: 250000, pago: 12550, atrasado: 9250, saldo: 237450 };
        await page.evaluate(({ receita, pago, atrasado }) => {
            const registros = [
                { titulo: "Receita recebida", tipo: "receita", valorCentavos: receita, pago: true, data: "2026-12-10" },
                { titulo: "Despesa paga", tipo: "despesa", valorCentavos: pago, pago: true, data: "2026-12-11" },
                { titulo: "Despesa vencida", tipo: "despesa", valorCentavos: atrasado, pago: false, data: "2026-12-11" }
            ];
            for (const registro of registros) {
                window.CheckData.adicionar("financeiro", { tipoLancamento: "avista", prioritaria: false, ...registro });
            }
        }, sinal === "positivo" ? curtos : valores);
        await page.locator("#navegacao-global .botao-menu").filter({ hasText: "Financeiro" }).click();
        await page.evaluate(() => document.fonts.ready);
        const dashboard = page.locator(".grade-cards > .card-financeiro");
        const indicadores = dashboard.locator(".financeiro-indicadores");
        await expect(indicadores).toBeVisible();
        if (sinal === "positivo") {
            await verificarValores(indicadores, principal, curtos, "Indicadores com valores curtos");
            for (const [[seletor], fonte] of principal.map((item, i) => [item, [18, 18, 19][i]])) {
                await expect(indicadores.locator(seletor)).toHaveCSS("font-size", fonte + "px");
            }
            await indicadores.screenshot({
                path: info.outputPath("financeiro-" + info.project.name + "-curtos-principal.png"),
                animations: "disabled", scale: "css"
            });
            await expect.soft(indicadores).toHaveScreenshot("valores-curtos-principal.png", {
                animations: "disabled", scale: "css", maxDiffPixels: 0
            });
            await atualizarValores(page, valores);
        }
        await indicadores.screenshot({
            path: info.outputPath("financeiro-" + info.project.name + "-" + sinal + "-principal.png"),
            animations: "disabled", scale: "css"
        });
        await expect.soft(indicadores).toHaveScreenshot("valores-" + sinal + "-principal.png", {
            animations: "disabled", scale: "css", maxDiffPixels: 0
        });
        await verificarValores(indicadores, principal, valores, "Painel principal");
        if (sinal === "positivo") {
            const fontesOriginais = [18, 18, 19];
            const fontesLongas = await indicadores.locator(principal.map(([seletor]) => seletor).join(","))
                .evaluateAll(els => els.map(el => parseFloat(getComputedStyle(el).fontSize)));
            expect(fontesLongas.some((fonte, i) => fonte < fontesOriginais[i])).toBe(true);
            await atualizarValores(page, curtos);
            await verificarValores(indicadores, principal, curtos, "Volta aos valores curtos");
            for (const [i, [seletor]] of principal.entries()) {
                await expect(indicadores.locator(seletor)).toHaveCSS("font-size", fontesOriginais[i] + "px");
            }

            await expect(indicadores.locator(".financeiro-acoes .botao-extrato")).toBeHidden();
            const acoes = await indicadores.locator(".financeiro-acoes").evaluate(barra => {
                const painel = barra.closest(".financeiro-indicadores").getBoundingClientRect();
                const controles = [...barra.querySelectorAll("button")]
                    .filter(botao => !botao.matches(".botao-extrato"));
                return {
                    excesso: barra.scrollWidth - barra.clientWidth,
                    pagina: document.documentElement.scrollWidth - innerWidth,
                    controles: controles.map(botao => {
                        const caixa = botao.getBoundingClientRect();
                        return caixa.width > 0 && caixa.left >= painel.left - 1 &&
                            caixa.right <= painel.right + 1 && caixa.left >= -1 &&
                            caixa.right <= innerWidth + 1 && caixa.top >= 0 && caixa.bottom <= innerHeight;
                    })
                };
            });
            expect(acoes).toEqual({ excesso: 4, pagina: 0, controles: [true, true] });
            await atualizarValores(page, valores);
        }

        await dashboard.locator(".botao-detalhes").click();
        const planos = page.locator('.meus-planos-painel[data-painel="financeiro"] .financeiro-resumo-visual');
        await expect(planos).toBeVisible();
        await planos.screenshot({
            path: info.outputPath("financeiro-" + info.project.name + "-" + sinal + "-meus-planos.png"),
            animations: "disabled", scale: "css"
        });
        await expect.soft(planos).toHaveScreenshot("valores-" + sinal + "-meus-planos.png", {
            animations: "disabled", scale: "css", maxDiffPixels: 0
        });
        await verificarValores(planos, resumo, valores, "Resumo em Meus Planos");
    });
}
