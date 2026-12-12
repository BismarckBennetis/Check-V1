const { test, expect } = require("@playwright/test");

/* CONFIGURAÇÃO DOS CINCO MÓDULOS */

const modulos = [
    {
        id: "financeiro",
        nome: "Financeiro",
        seletor: ".card-financeiro",
        dados: {
            tipo: "despesa",
            tipoLancamento: "avista",
            valorCentavos: 12550,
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
            assunto: "Matemática E2E",
            horasDiarias: 2,
            dias: [1, 3, 5],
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
            horarioAviso: "13:30",
            local: "Local sintético",
            concluido: false,
            prioritario: true
        }
    },
    {
        id: "lembrete",
        nome: "Lembrete",
        seletor: "#painel-lembrete",
        dados: {
            horario: "15:30",
            horarioAviso: "14:30",
            local: "Local sintético",
            concluido: false
        }
    }
];

/* NAVEGAÇÃO PELOS BOTÕES SUPERIORES */

async function navegar(page, modulo) {

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: modulo.nome })
        .click();

}

/* VALIDAR POSIÇÃO DO CARROSSEL */

async function validarPainelInicial(page, modulo) {

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeHidden();

    const painel = page.locator(".grade-cards")
        .locator(modulo.seletor);

    await expect(painel).toBeVisible();

    await expect.poll(async () => {

        return painel.evaluate(elemento => {

            return Math.abs(
                elemento.getBoundingClientRect().left -
                elemento.parentElement.getBoundingClientRect().left
            );

        });

    }).toBeLessThan(5);

    await expect.poll(async () => {

        return painel.evaluate(elemento =>
            Number(getComputedStyle(elemento).opacity)
        );

    }).toBeGreaterThan(0.98);

}

/* ABRIR MEUS PLANOS */

async function abrirDetalhes(page, modulo) {

    await navegar(page, modulo);

    await validarPainelInicial(page, modulo);

    await page.locator(
        `.grade-cards > ${modulo.seletor} .botao-detalhes`
    ).click();

    await validarMeusPlanos(page, modulo);

}

/* VALIDAR MÓDULO RESTAURADO */

async function validarMeusPlanos(page, modulo) {

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    await expect(
        page.locator(
            `.meus-planos-painel[data-painel="${modulo.id}"]`
        )
    ).toBeVisible();

    await expect(
        page.locator(
            `.meus-planos-atalho[aria-label="${modulo.nome}"]`
        )
    ).toHaveAttribute("aria-pressed", "true");

}

/* PREPARAR REGISTRO SINTÉTICO */

async function criarRegistro(page, modulo) {

    return page.evaluate(({ id, dados }) => {

        const agora = new Date();

        const data = [
            agora.getFullYear(),
            String(agora.getMonth() + 1).padStart(2, "0"),
            String(agora.getDate()).padStart(2, "0")
        ].join("-");

        const registro = {
            titulo: "Persistência E2E - " + id,
            descricao: "Registro sintético automatizado",
            ...dados
        };

        if (id === "estudo") {
            registro.dataInicio = data;
        } else {
            registro.data = data;
        }

        if (id === "compromisso" || id === "lembrete") {
            registro.dataAviso = data;
        }

        return window.CheckData.adicionar(id, registro);

    }, modulo);

}

/* CONSULTAR REGISTROS */

async function consultarRegistros(page, modulo) {

    return page.evaluate(id =>
        window.CheckData.listar(id),
        modulo.id
    );

}

/* TESTES DOS CINCO MÓDULOS */

for (const modulo of modulos) {

    /* TESTE A — PERSISTÊNCIA DOS DADOS */

    test(
        `Persistência: registros de ${modulo.nome}`,
        async ({ page, context }) => {

            await page.goto("/");

            const original = await criarRegistro(page, modulo);

            expect(
                await consultarRegistros(page, modulo)
            ).toEqual([original]);

            // Recarregar a página
            await page.reload();

            expect(
                await consultarRegistros(page, modulo)
            ).toEqual([original]);

            // Fechar a página e abrir outra
            await page.close();

            const novaPagina = await context.newPage();

            await novaPagina.goto("/");

            expect(
                await consultarRegistros(novaPagina, modulo)
            ).toEqual([original]);

            // Confirmar apresentação do registro
            await abrirDetalhes(novaPagina, modulo);

            await expect(
                novaPagina.locator(
                    `.meus-planos-painel[data-painel="${modulo.id}"]`
                ).getByRole("heading", {
                    name: original.titulo,
                    exact: true
                })
            ).toBeVisible();

        }
    );

    /* TESTE B — RESTAURAÇÃO DA TELA PRINCIPAL */

    test(
        `Persistência: painel inicial ${modulo.nome}`,
        async ({ page }) => {

            await page.goto("/");

            const origem = modulo.id === "financeiro"
                ? modulos[4]
                : modulos[0];

            await navegar(page, origem);
            await validarPainelInicial(page, origem);

            await navegar(page, modulo);
            await validarPainelInicial(page, modulo);

            await page.reload();

            await validarPainelInicial(page, modulo);

        }
    );

    /* TESTE C — RESTAURAÇÃO DE MEUS PLANOS */

    test(
        `Persistência: Meus Planos - ${modulo.nome}`,
        async ({ page, context }) => {

            await page.goto("/");

            await abrirDetalhes(page, modulo);

            await page.reload();

            await validarMeusPlanos(page, modulo);

            // Reabrir em outra página do mesmo contexto
            await page.close();

            const novaPagina = await context.newPage();

            await novaPagina.goto("/");

            await validarMeusPlanos(novaPagina, modulo);

        }
    );

}