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
        if (tipo === "receita") {
            const receitas = painel.locator(".financeiro-consulta-receita");
            await receitas.click();
            await expect(receitas).toHaveAttribute("aria-pressed", "true");
        }

        const cartao = localizarCartao(
            painel,
            registro
        );

        const indicador = cartao.locator(
            "span.check-receipt-link"
        );

        await expect(indicador).toBeVisible();
        await expect(indicador).toHaveCount(1);
        await expect(indicador).toHaveText("1 COMPROVANTE");
        await expect(indicador).not.toHaveAttribute("href", /.+/);
        await expect(indicador).not.toHaveAttribute("download", /.+/);
        await expect(cartao.locator("a.check-receipt-link")).toHaveCount(0);
        await expect(cartao.locator('[data-check-action="remover-comprovante"]')).toHaveCount(0);

        expect(await indicador.evaluate(elemento => {
            const caixa = elemento.getBoundingClientRect();
            const cartao = elemento.closest(".check-financial-record").getBoundingClientRect();
            return caixa.width > 0 && caixa.height > 0 &&
                caixa.left >= cartao.left &&
                caixa.right <= Math.min(cartao.right, innerWidth) &&
                elemento.scrollWidth <= elemento.clientWidth + 1;
        })).toBe(true);

        await painel.locator(".check-module-receipts").click();

        const dialogo = page.locator(".comprovantes-dialog");
        await expect(dialogo).toBeVisible();

        const linha = dialogo.locator(
            `.comprovantes-registro[data-record-id="${registro.id}"]`
        );

        const link = linha.locator("a.comprovantes-documento");

        await expect(link).toBeVisible();
        await expect(link).toHaveCount(1);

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
        if (tipo === "receita") {
            const receitas = painel.locator(".financeiro-consulta-receita");
            await receitas.click();
            await expect(receitas).toHaveAttribute("aria-pressed", "true");
        }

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

        await painel.locator(".check-module-receipts").click();

        const dialogo = page.locator(".comprovantes-dialog");
        await expect(dialogo).toBeVisible();

        for (const registro of registros) {
            const linha = dialogo.locator(
                `.comprovantes-registro[data-record-id="${registro.id}"]`
            );

            await expect(linha).toBeVisible();

            await expect(
                linha.locator("span.comprovantes-documento")
            ).toHaveAttribute("aria-disabled", "true");

            await expect(
                linha.locator("a.comprovantes-documento")
            ).toHaveCount(0);
        }

        await dialogo.locator("[data-voltar]").click();
        await expect(dialogo).not.toBeVisible();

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

    await expect(cartao.locator('[data-check-action="remover-comprovante"]')).toHaveCount(0);
    const editar = cartao.locator('[data-check-action="editar"]');
    const formulario = page.locator(".financeiro-novo-dialog");
    const remover = formulario.locator(".fin13-anexo-remover");
    await editar.click();
    await expect(remover).toBeVisible();
    await remover.click();
    await formulario.locator(".financeiro-layout-novo__cancel").click();
    await expect(formulario).not.toBeVisible();

    expect(
        (await consultarRegistro()).comprovante
    ).toEqual(invalidos[0]);

    /* CONFIRMAR REMOÇÃO */

    await editar.click();
    await remover.click();
    await formulario.getByRole("button", { name: "Salvar registro financeiro", exact: true }).click();
    await expect(formulario).not.toBeVisible();

    await expect.poll(async () =>
        (await consultarRegistro()).comprovante
    ).toBeNull();

    /* CONFIRMAR QUE O REGISTRO CONTINUA EXISTINDO */

    await expect(cartao).toBeVisible();
    await expect(cartao.locator(".check-record-receipt-empty")).toHaveText("Sem Comprovante");
    await expect(cartao.locator('.check-record-receipt-empty svg[aria-hidden="true"]')).toBeVisible();
    await expect(cartao.locator("a.check-receipt-link")).toHaveCount(0);

    await page.reload();

    const persistido = await consultarRegistro();

    expect(persistido.id).toBe(registro.id);

    expect(persistido.titulo)
        .toBe("Despesa atualizada E2E");

    expect(persistido.valorCentavos)
        .toBe(registro.valorCentavos);

    expect(persistido.comprovante).toBeNull();

});

/* TEST-08.8.4 - Estados visuais sem baixar ou modificar anexos. */
test("Comprovantes: estados visuais mobile e filtro", async ({ page }, info) => {
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.goto("/");
    let painel = await abrirFinanceiro(page);
    let filtro = painel.locator(".check-module-receipts");
    await expect(filtro).toHaveAttribute("aria-pressed", "false");
    await filtro.click();
    await expect(filtro).toHaveAttribute("aria-pressed", "true");
    await expect(painel.locator(".check-financial-record")).toHaveCount(0);
    const dialogo = page.locator('.comprovantes-dialog');
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveAttribute('data-origem','meus-planos');
    await expect(dialogo.locator('.comprovantes-registro')).toHaveCount(0);
    const evidencias = [];

    async function capturar(alvo, estado) {
        await alvo.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.fonts.ready);
        if (estado === "lista-vazia-filtro-ativo") {
            await alvo.evaluate(el => {
                el.scrollTop = 0;
                el.querySelector(".comprovantes-lista").scrollTop = 0;
            });
        }
        await alvo.screenshot({
            path: info.outputPath("comprovantes-" + info.project.name + "-" + estado + ".png"),
            animations: "disabled", scale: "css"
        });
        // Os paineis gerais ja possuem referencias; registrar os estados especificos.
        if (estado !== "filtro-ativo" && estado !== "filtro-desativado") {
            await expect.soft(alvo).toHaveScreenshot("comprovantes-" + estado + ".png", {
                animations: "disabled", scale: "css", maxDiffPixels: 0
            });
        }
        const problemas = await alvo.evaluate(raiz => {
            const achados = [];
            const limite = raiz.getBoundingClientRect();
            if (raiz.scrollWidth > raiz.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1) {
                achados.push("Overflow horizontal");
            }
            const itens = [...raiz.querySelectorAll(".check-receipt-link,.check-record-actions button,.check-record-state,.check-module-receipts")];
            const caixas = [];
            for (const item of itens) {
                const r = item.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                const range = document.createRange();
                range.selectNodeContents(item);
                const t = range.getBoundingClientRect();
                if (r.left < limite.left - 1 || r.right > limite.right + 1 ||
                    t.left < limite.left - 1 || t.right > limite.right + 1) {
                    achados.push("Controle ou texto excede o bloco: " + item.textContent.trim());
                }
                for (const anterior of caixas) {
                    if (Math.min(r.right, anterior.r.right) - Math.max(r.left, anterior.r.left) > 1 &&
                        Math.min(r.bottom, anterior.r.bottom) - Math.max(r.top, anterior.r.top) > 1) {
                        achados.push("Sobreposicao: " + anterior.texto + " / " + item.textContent.trim());
                    }
                }
                caixas.push({ r, texto: item.textContent.trim() });
            }
            return achados;
        });
        evidencias.push({ estado, problemas });
    }

    await capturar(dialogo, "lista-vazia-filtro-ativo");
    await dialogo.locator("[data-voltar]").click();
    await expect(dialogo).not.toBeVisible();
    await expect(filtro).toHaveAttribute("aria-pressed", "false");

    const registros = await prepararRegistros(page, "despesa",
        [comprovanteValido, invalidos[0], null], true);
    const receita = await page.evaluate(comprovante => window.CheckData.adicionar("financeiro", {
        titulo: "Receita com comprovante", tipo: "receita", tipoLancamento: "avista",
        valorCentavos: 25000, data: "2026-12-12", pago: true,
        prioritaria: false, comprovante
    }), comprovanteValido);
    await page.reload();
    const antes = await page.evaluate(chave => localStorage.getItem(chave), CHAVE);
    painel = await abrirFinanceiro(page);
    filtro = painel.locator(".check-module-receipts");
    await expect(painel.locator(".financeiro-consulta-despesa")).toHaveAttribute("aria-pressed", "true");
    await expect(painel.locator(".check-financial-record")).toHaveCount(3);
    await expect(painel.locator('.check-financial-record[data-tipo="despesa"]')).toHaveCount(3);
    await expect(painel.locator('.check-financial-record[data-tipo="receita"]')).toHaveCount(0);
    await expect(filtro).toHaveAttribute("aria-pressed", "false");
    await capturar(painel, "filtro-desativado");
    await filtro.click();
    await expect(filtro).toHaveAttribute("aria-pressed", "true");
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveAttribute("data-origem", "meus-planos");
    await expect(dialogo.locator(".comprovantes-registro")).toHaveCount(3);
    await expect(dialogo.locator(`[data-record-id="${registros[2].id}"]`)).toHaveCount(0);
    await capturar(dialogo, "filtro-ativo");

    for (const [registro, estado] of [
        [registros[0], "despesa-disponivel"],
        [registros[1], "despesa-indisponivel"],
        [receita, "receita-disponivel"]
    ]) {
        const cartao = dialogo.locator(`[data-record-id="${registro.id}"]`);
        if (estado.includes("indisponivel")) {
            await expect(cartao.locator("span.check-receipt-link")).toHaveAttribute("aria-disabled", "true");
            await expect(cartao.locator("a.check-receipt-link")).toHaveCount(0);
        } else {
            await expect(cartao.locator("a.check-receipt-link")).toHaveAttribute("href", comprovanteValido.dados);
            await expect(cartao.locator("a.check-receipt-link")).toHaveAttribute("download", comprovanteValido.nome);
        }
        await capturar(cartao, estado);
    }
    await dialogo.locator("[data-voltar]").click();
    await expect(dialogo).not.toBeVisible();
    await expect(filtro).toHaveAttribute("aria-pressed", "false");
    await expect(painel.locator(".financeiro-consulta-despesa")).toHaveAttribute("aria-pressed", "true");
    await expect(painel.locator(".check-financial-record")).toHaveCount(3);
    await expect(painel.locator('.check-financial-record[data-tipo="despesa"]')).toHaveCount(3);
    await expect(painel.locator('.check-financial-record[data-tipo="receita"]')).toHaveCount(0);
    expect(await page.evaluate(chave => localStorage.getItem(chave), CHAVE)).toBe(antes);
    console.log(JSON.stringify({ projeto: info.project.name, evidencias }));
    await info.attach("evidencias-comprovantes.json", {
        body: JSON.stringify(evidencias, null, 2), contentType: "application/json"
    });
    expect.soft(evidencias.flatMap(item => item.problemas)).toEqual([]);
});
