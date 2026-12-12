const { test, expect } = require("@playwright/test");
const fs = require("node:fs/promises");

const CHAVE = "check:dados:financeiro";

/* IMAGEM PNG SINTÉTICA */

const PNG =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";

const comprovanteValido = {
    nome: "comprovante-e2e.png",
    tipo: "image/png",
    dados: "data:image/png;base64," + PNG
};

/* COMPROVANTES LEGADOS INCOMPATÍVEIS */

const invalidos = [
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
        nome: "corrompido.pdf",
        tipo: "application/pdf",
        dados: "data:application/pdf;base64,%%%%"
    }
];

/* ABRIR FINANCEIRO */

async function abrirFinanceiro(page) {

    await page.locator(
        "#navegacao-global .botao-menu"
    ).filter({
        hasText: "Financeiro"
    }).click();

    await page.locator(
        ".grade-cards > .card-financeiro .botao-detalhes"
    ).click();

    const painel = page.locator(
        '.meus-planos-painel[data-painel="financeiro"]'
    );

    await expect(painel).toBeVisible();

    return painel;

}

/* CRIAR REGISTROS SINTÉTICOS */

async function prepararRegistros(page, tipo, anexos, legado) {

    await page.goto("/");

    const registros = await page.evaluate(
        ({ tipo, anexos, legado, chave }) => {

            const api = window.CheckData;

            const data = window.CheckClock
                .obterEstado().dataLocal;

            const criados = anexos.map(
                (comprovante, indice) => {

                    return api.adicionar("financeiro", {
                        titulo: `Comprovante E2E ${indice + 1}`,
                        descricao: "Registro sintético",
                        tipo,
                        tipoLancamento: "avista",
                        valorCentavos: 12550,
                        data,
                        pago: true,
                        prioritaria: false,
                        comprovante: legado
                            ? null
                            : comprovante
                    });

                }
            );

            if (!legado) return criados;

            const colecao = JSON.parse(
                localStorage.getItem(chave)
            );

            criados.forEach((registro, indice) => {

                const item = colecao.registros.find(
                    r => r.id === registro.id
                );

                item.comprovante = anexos[indice];

            });

            localStorage.setItem(
                chave,
                JSON.stringify(colecao)
            );

            return colecao.registros;

        },
        {
            tipo,
            anexos,
            legado,
            chave: CHAVE
        }
    );

    await page.reload();

    return registros;

}

/* LOCALIZAR CARTÃO */

function localizarCartao(painel, registro) {

    return painel.locator(
        `.check-financial-record[data-record-id="${registro.id}"]`
    );

}

/* TESTAR RECEITAS E DESPESAS */

for (const tipo of ["despesa", "receita"]) {

    /* DOWNLOAD REAL DE ARQUIVO VÁLIDO */

    test(`Comprovantes: download válido - ${tipo}`, async ({ page }) => {

        const [registro] = await prepararRegistros(
            page,
            tipo,
            [comprovanteValido],
            false
        );

        const painel = await abrirFinanceiro(page);

        const cartao = localizarCartao(
            painel,
            registro
        );

        const link = cartao.locator(
            "a.check-receipt-link"
        );

        await expect(link).toBeVisible();

        await expect(link).toHaveAttribute(
            "href",
            comprovanteValido.dados
        );

        const [download] = await Promise.all([
            page.waitForEvent("download"),
            link.click()
        ]);

        expect(download.suggestedFilename())
            .toBe(comprovanteValido.nome);

        expect(await download.failure())
            .toBeNull();

        const caminho = await download.path();

        const conteudo = await fs.readFile(caminho);

        expect(conteudo).toEqual(
            Buffer.from(PNG, "base64")
        );

    });

    /* BLOQUEIO INDIVIDUAL DE ANEXOS */

    test(`Comprovantes: bloquear anexos inválidos - ${tipo}`, async ({ page }) => {

        const registros = await prepararRegistros(
            page,
            tipo,
            invalidos,
            true
        );

        const antes = await page.evaluate(chave =>
            localStorage.getItem(chave),
            CHAVE
        );

        const painel = await abrirFinanceiro(page);

        for (const registro of registros) {

            const cartao = localizarCartao(
                painel,
                registro
            );

            await expect(cartao).toBeVisible();

            const aviso = cartao.locator(
                "span.check-receipt-link"
            );

            await expect(aviso).toBeVisible();

            await expect(aviso).toHaveText(
                "Comprovante indisponível"
            );

            await expect(aviso).toHaveAttribute(
                "aria-disabled",
                "true"
            );

            await expect(
                cartao.locator("a.check-receipt-link")
            ).toHaveCount(0);

            await expect(
                cartao.locator('[data-check-action="editar"]')
            ).toBeVisible();

            await expect(
                cartao.locator('[data-check-action="excluir"]')
            ).toBeVisible();

        }

        const depois = await page.evaluate(chave =>
            localStorage.getItem(chave),
            CHAVE
        );

        expect(depois).toBe(antes);

    });

}

/* PRESERVAR FUNCIONALIDADES DA INTERFACE */

test("Comprovantes: editar e remover pela interface", async ({ page }) => {

    const [registro] = await prepararRegistros(
        page,
        "despesa",
        [invalidos[0]],
        true
    );

    const painel = await abrirFinanceiro(page);

    const cartao = localizarCartao(
        painel,
        registro
    );

    /* EDITAR SEM PERDER O COMPROVANTE */

    await cartao.locator(
        '[data-check-action="editar"]'
    ).click();

    await page.locator(
        "#financeiro-despesa-visual"
    ).fill("Despesa atualizada E2E");

    await page.getByRole("button", {
        name: "Salvar registro financeiro",
        exact: true
    }).click();

    async function consultarRegistro() {

        return page.evaluate(id =>

            window.CheckData.listar("financeiro")
                .find(item => item.id === id),

            registro.id
        );

    }

    await expect.poll(async () =>
        (await consultarRegistro()).titulo
    ).toBe("Despesa atualizada E2E");

    expect(
        (await consultarRegistro()).comprovante
    ).toEqual(invalidos[0]);

    /* CANCELAR REMOÇÃO */

    page.once("dialog", dialog => dialog.dismiss());

    await cartao.locator(
        '[data-check-action="remover-comprovante"]'
    ).click();

    expect(
        (await consultarRegistro()).comprovante
    ).toEqual(invalidos[0]);

    /* CONFIRMAR REMOÇÃO */

    page.once("dialog", dialog => dialog.accept());

    await cartao.locator(
        '[data-check-action="remover-comprovante"]'
    ).click();

    await expect.poll(async () =>
        (await consultarRegistro()).comprovante
    ).toBeNull();

    /* CONFIRMAR QUE O REGISTRO CONTINUA EXISTINDO */

    await expect(cartao).toBeVisible();

    await page.reload();

    const persistido = await consultarRegistro();

    expect(persistido.id).toBe(registro.id);

    expect(persistido.titulo)
        .toBe("Despesa atualizada E2E");

    expect(persistido.valorCentavos)
        .toBe(registro.valorCentavos);

    expect(persistido.comprovante).toBeNull();

});