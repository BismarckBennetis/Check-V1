const { test, expect } = require("@playwright/test");

/* CONFIGURAÇÃO DOS MÓDULOS */

const modulos = [
    {
        id: "financeiro",
        nome: "Financeiro",
        seletor: ".card-financeiro",
        dados: {
            tipo: "despesa",
            tipoLancamento: "avista",
            valorCentavos: 10000,
            pago: false,
            prioritaria: false
        }
    },
    {
        id: "estudo",
        nome: "Estudo",
        seletor: ".card-estudo",
        dados: {
            tipo: "atividade",
            assunto: "Disciplina E2E",
            horasDiarias: 2,
            dias: [],
            concluida: false,
            prioritaria: false
        }
    },
    {
        id: "rotina",
        nome: "Rotina",
        seletor: "#painel-rotina",
        dados: {
            horario: "09:00",
            concluida: false
        }
    },
    {
        id: "compromisso",
        nome: "Compromisso",
        seletor: "#painel-compromisso",
        dados: {
            horario: "14:30",
            concluido: false,
            prioritario: false
        }
    },
    {
        id: "lembrete",
        nome: "Lembrete",
        seletor: "#painel-lembrete",
        dados: {
            horario: "15:30",
            concluido: false
        }
    }
];

/* TEXTO SINTÉTICO DE SEGURANÇA */

const TEXTO_XSS =
    '<img src="data:," onerror="window.__testeXSS=1">';

/* VALIDAR RENDERIZAÇÃO SEGURA */

async function validarProtecao(page, modulo) {

    const cartao = page.locator(
        `.meus-planos-painel[data-painel="${modulo.id}"] .check-record`
    );

    await expect(cartao).toHaveCount(1);

    await expect(
        cartao.locator("h3")
    ).toHaveText(TEXTO_XSS);

    await expect(
        cartao.locator(".check-record-description")
    ).toHaveText(TEXTO_XSS);

    await expect(
        cartao.locator(
            "h3 img, .check-record-description img"
        )
    ).toHaveCount(0);

    expect(
        await page.evaluate(() => window.__testeXSS)
    ).toBe(0);

}

/* TESTES DE PROTEÇÃO XSS */

for (const modulo of modulos) {

    test(
        `XSS: proteção do módulo ${modulo.nome}`,
        async ({ page }) => {

            await page.addInitScript(() => {
                window.__testeXSS = 0;
            });

            await page.goto("/");

            await page.evaluate(({ modulo, texto }) => {

                const data = window.CheckClock
                    .obterEstado().dataLocal;

                window.CheckData.adicionar(modulo.id, {
                    ...modulo.dados,

                    titulo: texto,
                    descricao: texto,

                    ...(modulo.id === "estudo"
                        ? { dataInicio: data }
                        : { data: data })
                });

            }, {
                modulo,
                texto: TEXTO_XSS
            });

            /* ABRIR PAINEL */

            await page.locator(
                "#navegacao-global .botao-menu"
            ).filter({
                hasText: modulo.nome
            }).click();

            await page.locator(
                `.grade-cards > ${modulo.seletor} .botao-detalhes`
            ).click();

            await expect(
                page.locator("#pagina-meus-planos")
            ).toBeVisible();

            /* VALIDAR ANTES DE RECARREGAR */

            await validarProtecao(page, modulo);

            /* VALIDAR APÓS RECARREGAR */

            await page.reload();

            await validarProtecao(page, modulo);

        }
    );

}