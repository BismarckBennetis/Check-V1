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

        if (tipo === "despesa") {
            await expect(cartao).toHaveCount(0);
        } else {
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
        }

        await painel.locator(".check-module-receipts").click();

        const dialogo = page.locator(".comprovantes-dialog");
        await expect(dialogo).toBeVisible();

        const categoriaExtrato = dialogo.locator(
            '[data-extrato-tipo="' + tipo + '"]'
        );

        await categoriaExtrato.click();
        await expect(categoriaExtrato).toHaveAttribute("aria-pressed", "true");

        const linha = dialogo.locator(
            `.comprovantes-registro[data-record-id="${registro.id}"]`
        );

        const link = linha.locator("a.extrato-registro-download");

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

            if (tipo === "despesa") {
                await expect(cartao).toHaveCount(0);
                continue;
            }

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

        const categoria = dialogo.locator(
            '[data-extrato-tipo="' + tipo + '"]'
        );
        await categoria.click();
        await expect(categoria).toHaveAttribute("aria-pressed", "true");

        for (const registro of registros) {
            const linha = dialogo.locator(
                `.comprovantes-registro[data-record-id="${registro.id}"]`
            );

            await expect(linha).toBeVisible();

            await expect(
                linha.locator("span.comprovantes-documento")
            ).toHaveAttribute("aria-disabled", "true");

            await expect(
                linha.locator("a.extrato-registro-download")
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
    // Despesas pagas nao integram a consulta de pendencias.

    const [registro] = await prepararRegistros(
        page,
        "despesa",
        [invalidos[0]],
        true
    );

    const painel = await abrirFinanceiro(page);

    await painel.locator(".check-module-receipts").click();

    const dialogo = page.locator(".comprovantes-dialog");
    await expect(dialogo).toBeVisible();

    await dialogo.locator('[data-extrato-tipo="despesa"]').click();

    const cartao = dialogo.locator(
        '[data-record-id="' + registro.id + '"]'
    );

    await expect(cartao).toBeVisible();

    /* EDITAR SEM PERDER O COMPROVANTE */

    await cartao.locator(
        '[data-extrato-editar]'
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
    const editar = cartao.locator('[data-extrato-editar]');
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
    await expect(cartao.locator(".extrato-registro-comprovante")).toHaveText("Sem Comprovante");
    await expect(cartao.locator('.comprovantes-icone svg[aria-hidden="true"]')).toBeVisible();
    await expect(cartao.locator('.comprovantes-sem-anexo')).toBeVisible();
    await expect(cartao.locator('[data-extrato-editar]')).toBeVisible();
    expect((await consultarRegistro()).pago).toBe(true);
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
    await expect(filtro).toHaveAttribute("aria-pressed", "false");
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
            const itens = [...raiz.querySelectorAll(
                ".check-receipt-link,.check-record-actions button,.check-record-state," +
                ".check-module-receipts,.extrato-registro-editar,.extrato-registro-download," +
                "[data-extrato-tipo],[data-extrato-anexos]"
            )];
            const caixas = [];
            const intersecao = (a, b, tolerancia = 1) =>
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > tolerancia &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > tolerancia;

            const conteudo = elemento => {
                const rects = [];
                const walker = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
                while (walker.nextNode()) {
                    const no = walker.currentNode;
                    if (!no.textContent.trim()) continue;
                    const pai = no.parentElement;
                    const estilo = getComputedStyle(pai);
                    if (estilo.visibility === "hidden" || estilo.display === "none") continue;
                    const range = document.createRange();
                    range.selectNodeContents(no);
                    const limiteTexto = pai.getBoundingClientRect();
                    for (const r of range.getClientRects()) {
                        const caixa = {
                            left: Math.max(r.left, limiteTexto.left),
                            right: Math.min(r.right, limiteTexto.right),
                            top: Math.max(r.top, limiteTexto.top),
                            bottom: Math.min(r.bottom, limiteTexto.bottom)
                        };
                        if (caixa.right > caixa.left && caixa.bottom > caixa.top) {
                            rects.push(caixa);
                        }
                    }
                }
                for (const svg of elemento.querySelectorAll("svg")) {
                    const r = svg.getBoundingClientRect();
                    if (r.width > 0 && r.height > 0) rects.push(r);
                }
                return rects;
            };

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

                const acao = item.matches(
                    ".extrato-registro-editar,.extrato-registro-download"
                );

                if (acao && (r.width < 44 || r.height < 44)) {
                    achados.push("Area de toque insuficiente: " + item.className);
                }

                for (const anterior of caixas) {
                    if (!intersecao(r, anterior.r)) continue;

                    const corpoInativo = n => n.matches(
                        "span.check-receipt-link.comprovantes-documento[aria-disabled='true']"
                    );

                    const parEstrutural =
                        (corpoInativo(anterior.item) && acao) ||
                        (corpoInativo(item) && anterior.acao);

                    if (parEstrutural) {
                        const corpo = corpoInativo(item) ? item : anterior.item;
                        const botao = acao ? item : anterior.item;
                        const partes = conteudo(corpo);
                        const b = botao.getBoundingClientRect();

                        if (!partes.length || partes.some(p => intersecao(p, b, 0))) {
                            achados.push("Sobreposicao real de conteudo: " +
                                corpo.textContent.trim() + " / " + botao.className);
                        }
                    } else {
                        achados.push("Sobreposicao: " + anterior.texto + " / " + item.textContent.trim());
                    }
                }

                caixas.push({ r, item, acao, texto: item.textContent.trim() });
            }

            // Verifica tambem os corpos sem a classe legada check-receipt-link.
            const cartoes = raiz.matches(".comprovantes-registro")
                ? [raiz]
                : [...raiz.querySelectorAll(".comprovantes-registro")];

            for (const cartao of cartoes) {
                const corpo = cartao.querySelector(".comprovantes-documento");
                if (!corpo) {
                    achados.push("Corpo do cartao ausente");
                    continue;
                }
                const partes = conteudo(corpo);
                if (!partes.length) achados.push("Conteudo do cartao ausente");

                for (const botao of cartao.querySelectorAll(
                    ".extrato-registro-editar,.extrato-registro-download"
                )) {
                    const b = botao.getBoundingClientRect();
                    if (partes.some(p => intersecao(p, b, 0))) {
                        achados.push("Acao sobre texto ou icone: " + botao.className);
                    }
                }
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
    await expect(painel.locator(".check-financial-record")).toHaveCount(0);
    await expect(painel.locator('.check-financial-record[data-tipo="despesa"]')).toHaveCount(0);
    await expect(painel.locator('.check-financial-record[data-tipo="receita"]')).toHaveCount(0);
    await expect(filtro).toHaveAttribute("aria-pressed", "false");
    await capturar(painel, "filtro-desativado");
    await filtro.click();
    await expect(filtro).toHaveAttribute("aria-pressed", "false");
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveAttribute("data-origem", "meus-planos");
    const despesas = dialogo.locator('[data-extrato-tipo="despesa"]');
    const receitas = dialogo.locator('[data-extrato-tipo="receita"]');
    const anexos = dialogo.locator('[data-extrato-anexos]');

    await despesas.click();
    await expect(despesas).toHaveAttribute("aria-pressed", "true");
    await expect(receitas).toHaveAttribute("aria-pressed", "false");
    await expect(anexos).toHaveAttribute("aria-pressed", "false");

    await expect(dialogo.locator(".comprovantes-registro")).toHaveCount(3);

    const semAnexo = dialogo.locator(
        '[data-record-id="' + registros[2].id + '"]'
    );

    await expect(semAnexo).toBeVisible();
    await expect(semAnexo.locator(".extrato-registro-comprovante")).toHaveText("Sem Comprovante");
    await expect(semAnexo.locator("a.check-receipt-link")).toHaveCount(0);

    await anexos.click();
    await expect(anexos).toHaveAttribute("aria-pressed", "true");
    await expect(dialogo.locator(".comprovantes-registro")).toHaveCount(2);
    await expect(semAnexo).toHaveCount(0);

    await anexos.click();
    await expect(anexos).toHaveAttribute("aria-pressed", "false");
    await expect(semAnexo).toBeVisible();
    await capturar(dialogo, "filtro-ativo");

    for (const [registro, estado] of [
        [registros[0], "despesa-disponivel"],
        [registros[1], "despesa-indisponivel"],
        [receita, "receita-disponivel"]
    ]) {
        const categoria = registro.tipo === "receita" ? receitas : despesas;
        await categoria.click();
        await expect(categoria).toHaveAttribute("aria-pressed", "true");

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
    await expect(painel.locator(".check-financial-record")).toHaveCount(0);
    await expect(painel.locator('.check-financial-record[data-tipo="despesa"]')).toHaveCount(0);
    await expect(painel.locator('.check-financial-record[data-tipo="receita"]')).toHaveCount(0);
    expect(await page.evaluate(chave => localStorage.getItem(chave), CHAVE)).toBe(antes);
    console.log(JSON.stringify({ projeto: info.project.name, evidencias }));
    await info.attach("evidencias-comprovantes.json", {
        body: JSON.stringify(evidencias, null, 2), contentType: "application/json"
    });
    expect.soft(evidencias.flatMap(item => item.problemas)).toEqual([]);
});


test("Comprovantes: download de despesa paga fora das pendencias", async ({ page }) => {
    const [registro] = await prepararRegistros(
        page, "despesa", [comprovanteValido], false
    );

    const antes = await page.evaluate(chave =>
        localStorage.getItem(chave), CHAVE
    );

    const painel = await abrirFinanceiro(page);

    await expect(localizarCartao(painel, registro)).toHaveCount(0);

    await painel.locator(".check-module-receipts").click();

    const dialogo = page.locator(".comprovantes-dialog");
    await expect(dialogo).toBeVisible();

        const categoriaExtrato = dialogo.locator(
            '[data-extrato-tipo="' + "despesa" + '"]'
        );

        await categoriaExtrato.click();
        await expect(categoriaExtrato).toHaveAttribute("aria-pressed", "true");

    const linha = dialogo.locator(
        '.comprovantes-registro[data-record-id="' + registro.id + '"]'
    );

    const link = linha.locator("a.extrato-registro-download");

    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", comprovanteValido.dados);

    const [download] = await Promise.all([
        page.waitForEvent("download"),
        link.click()
    ]);

    expect(download.suggestedFilename()).toBe(comprovanteValido.nome);
    expect(await download.failure()).toBeNull();

    expect(await fs.readFile(await download.path()))
        .toEqual(Buffer.from(PNG, "base64"));

    await dialogo.locator("[data-voltar]").click();
    await expect(dialogo).not.toBeVisible();

    expect(await page.evaluate(chave =>
        localStorage.getItem(chave), CHAVE
    )).toBe(antes);
});


test("Extrato: acoes compactas e download independente", async ({ page }) => {
    await page.goto("/");

    await page.waitForFunction(() =>
        window.CheckApp && window.CheckData
    );



    await page.evaluate((comprovanteValido) => {
        const data = window.CheckClock.obterEstado().dataLocal;

        for (const tipo of ["receita", "despesa"]) {
            for (const anexo of [true, false]) {
                window.CheckData.adicionar("financeiro", {
                    titulo: "AUT-GEOMETRIA-" + tipo + "-" + anexo,
                    descricao: "Registro sintetico",
                    tipo,
                    tipoLancamento: "avista",
                    valorCentavos: 12550,
                    data,
                    pago: true,
                    prioritaria: false,
                    comprovante: anexo ? comprovanteValido : null
                });
            }
        }
    }, comprovanteValido);

    await page.reload();

    const registros = await page.evaluate(() => {

        const mes = window.CheckClock.obterEstado().dataLocal.slice(0, 7);

        return window.CheckData.listar("financeiro")
            .filter(r => r.data.startsWith(mes));
    });

    expect(registros.filter(r =>
        r.titulo.startsWith("AUT-GEOMETRIA-")
    )).toHaveLength(4);

    await page.locator('.botao-comprovantes:not(.botao-extrato)').click();

    const dialogo = page.locator(".comprovantes-dialog");
    await expect(dialogo).toBeVisible();

    for (const tipo of ["receita", "despesa"]) {
        await dialogo.locator('[data-extrato-tipo="' + tipo + '"]').click();

        const cartoes = dialogo.locator(".comprovantes-registro")
            .filter({ hasText: "AUT-GEOMETRIA-" });

        await expect(cartoes).toHaveCount(2);
        await expect(cartoes.locator("a.extrato-registro-download")).toHaveCount(1);

        await expect(
            cartoes.filter({ hasText: "AUT-GEOMETRIA-" + tipo + "-true" })
                .locator("a.extrato-registro-download")
        ).toHaveCount(1);

        await expect(
            cartoes.filter({ hasText: "AUT-GEOMETRIA-" + tipo + "-false" })
                .locator("a.extrato-registro-download")
        ).toHaveCount(0);


        for (const cartao of await cartoes.all()) {
            const editar = cartao.locator("[data-extrato-editar]");
            const download = cartao.locator("a.extrato-registro-download");

            await expect(editar).toBeVisible();

            const areaEditar = await editar.boundingBox();

            expect(areaEditar.width).toBeGreaterThanOrEqual(44);
            expect(areaEditar.height).toBeGreaterThanOrEqual(44);

            await expect(cartao.locator("a.comprovantes-documento")).toHaveCount(0);

            if (await download.count()) {
                await expect(download).toHaveCount(1);
                await expect(download).toBeVisible();

                const areaDownload = await download.boundingBox();

                expect(areaDownload.width).toBeGreaterThanOrEqual(44);
                expect(areaDownload.height).toBeGreaterThanOrEqual(44);
                expect(areaDownload.x).toBeLessThan(areaEditar.x);
                expect(areaDownload.x + areaDownload.width)
                    .toBeLessThanOrEqual(areaEditar.x);
            }

            if (await cartao.locator(".comprovantes-sem-anexo").count()) {
                await expect(download).toHaveCount(0);
            }
        }
    }

    const anexos = dialogo.locator("[data-extrato-anexos]");

    await expect(anexos).toHaveAttribute("aria-pressed", "false");

    await anexos.click();
    await expect(anexos).toHaveAttribute("aria-pressed", "true");

    await anexos.click();
    await expect(anexos).toHaveAttribute("aria-pressed", "false");

    console.log("Registros iniciais:", registros.length);
});
