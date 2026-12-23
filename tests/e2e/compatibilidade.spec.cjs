const { test, expect } = require("@playwright/test");

const CHAVE = "check:dados:financeiro";

/* COMPROVANTES LEGADOS SINTÉTICOS */

const legados = [
    {
        nome: "antigo.html",
        tipo: "text/html",
        dados: "data:text/html;base64,QUJD"
    },
    {
        nome: "antigo.pdf",
        tipo: "application/pdf",
        dados: "data:text/plain;base64,QUJD"
    },
    {
        nome: "antigo-invalido.pdf",
        tipo: "application/pdf",
        dados: "data:application/pdf;base64,%%%%"
    }
];

/* SIMULAR REGISTROS DE VERSÕES ANTERIORES */

async function prepararLegados(page) {

    await page.goto("/");

    const registros = await page.evaluate(
        ({ chave, legados }) => {

            const api = window.CheckData;

            const data = window.CheckClock
                .obterEstado().dataLocal;

            legados.forEach((comprovante, indice) => {

                api.adicionar("financeiro", {
                    titulo: `Registro legado ${indice + 1}`,
                    descricao: "Registro sintético E2E",
                    tipo: "despesa",
                    tipoLancamento: "avista",
                    valorCentavos: 12550,
                    data,
                    pago: false,
                    prioritaria: false
                });

            });

            const colecao = JSON.parse(
                localStorage.getItem(chave)
            );

            colecao.registros.forEach((registro, indice) => {

                registro.comprovante = legados[indice];

            });

            localStorage.setItem(
                chave,
                JSON.stringify(colecao)
            );

            return colecao.registros;

        },
        { chave: CHAVE, legados }
    );

    await page.reload();

    return registros;

}

/* TESTE 1 — PRESERVAR LEITURA */

test("Compatibilidade: leitura de comprovantes antigos", async ({ page }) => {

    const originais = await prepararLegados(page);

    const antes = await page.evaluate(chave =>
        localStorage.getItem(chave),
        CHAVE
    );

    const registros = await page.evaluate(() =>
        window.CheckData.listar("financeiro")
    );

    expect(registros).toEqual(originais);

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Financeiro" })
        .click();

    await page.locator(
        ".grade-cards > .card-financeiro .botao-detalhes"
    ).click();

    const painel = page.locator(
        '.meus-planos-painel[data-painel="financeiro"]'
    );

    await expect(painel).toBeVisible();

    for (const registro of originais) {

        await expect(
            painel.getByRole("heading", {
                name: registro.titulo,
                exact: true
            })
        ).toBeVisible();

    }

    const depois = await page.evaluate(chave =>
        localStorage.getItem(chave),
        CHAVE
    );

    expect(depois).toBe(antes);

});

/* TESTE 2 — PRESERVAR EDIÇÃO */

test("Compatibilidade: edição de registros antigos", async ({ page }) => {

    const originais = await prepararLegados(page);

    const atualizados = await page.evaluate(registros => {

        const api = window.CheckData;

        return registros.map(registro =>

            api.atualizar("financeiro", registro.id, {
                titulo: registro.titulo + " atualizado",
                valorCentavos: 20000,
                pago: true,
                comprovante: registro.comprovante
            })

        );

    }, originais);

    for (let i = 0; i < originais.length; i++) {

        expect(atualizados[i].id)
            .toBe(originais[i].id);

        expect(atualizados[i].valorCentavos)
            .toBe(20000);

        expect(atualizados[i].pago)
            .toBe(true);

        expect(atualizados[i].comprovante)
            .toEqual(originais[i].comprovante);

    }

    await page.reload();

    const persistidos = await page.evaluate(() =>
        window.CheckData.listar("financeiro")
    );

    expect(persistidos).toEqual(atualizados);

});

/* TESTE 3 — REMOVER E SUBSTITUIR */

test("Compatibilidade: remover e substituir comprovantes antigos", async ({ page }) => {

    const originais = await prepararLegados(page);

    const resultado = await page.evaluate(registros => {

        const api = window.CheckData;

        const removido = api.atualizar(
            "financeiro",
            registros[0].id,
            { comprovante: null }
        );

        const novoComprovante = {
            nome: "novo.pdf",
            tipo: "application/pdf",
            dados: "data:application/pdf;base64,QUJD"
        };

        const substituido = api.atualizar(
            "financeiro",
            registros[1].id,
            { pago: true, comprovante: novoComprovante }
        );

        api.remover(
            "financeiro",
            registros[2].id
        );

        return {
            removido,
            substituido,
            novoComprovante,
            registros: api.listar("financeiro")
        };

    }, originais);

    expect(resultado.removido.comprovante)
        .toBeNull();

    expect(resultado.substituido.comprovante)
        .toEqual(resultado.novoComprovante);

    expect(resultado.registros)
        .toHaveLength(2);

    expect(resultado.registros.map(item => item.id))
        .not.toContain(originais[2].id);

    await page.reload();

    const persistidos = await page.evaluate(() =>
        window.CheckData.listar("financeiro")
    );

    expect(persistidos).toEqual(resultado.registros);

});
