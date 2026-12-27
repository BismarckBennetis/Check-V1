const { test, expect } = require("@playwright/test");
const { verificarLista } = require("./support/checklist-mobile.cjs");

const TITULO = "Despesa sintética E2E";

test('CPD-08.3: interface unica, consulta visual e retorno sem navegacao', async ({ page }, info) => {
    test.skip(!['Mobile-360', 'Mobile-390'].includes(info.project.name), 'Escopo mobile');
    await page.goto('/');
    await page.evaluate(() => CheckApp.retornoInterface.retornarInicio());
    const base = await page.evaluate(() => ({
        pagina: document.body.classList.contains('pagina-meus-planos-ativa'),
        dados: JSON.stringify(CheckData.listar('financeiro')),
        filtro: CheckApp.modulos.financeiro.filter,
        historico: history.length
    }));
    await page.locator('.card-financeiro .botao-comprovantes:not(.botao-extrato)').click();
    const dialogo = page.locator('.comprovantes-dialog');
    await expect(dialogo).toBeVisible();
    // CPD-08.3.1: ficha flutuante e limites internos, sem snapshots.
    const visual = await dialogo.evaluate(n => {
        const caixa = el => { const r = el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}; };
        const lista = n.querySelector('.comprovantes-lista');
        return {dialogo:caixa(n), voltar:caixa(n.querySelector('[data-voltar]')),
            titulo:caixa(n.querySelector('h2')), lista:caixa(lista),
            cabecalho:caixa(n.querySelector('header')), rodape:caixa(n.querySelector('footer')),
            altura:innerHeight, largura:innerWidth, overflow:getComputedStyle(lista).overflowY,
            fontes:[n,...n.querySelectorAll('button,select,input')].map(el => getComputedStyle(el).fontFamily)};
    });
    expect(Math.abs(visual.dialogo.x + visual.dialogo.w/2 - visual.largura/2)).toBeLessThan(2);
    expect(Math.abs(visual.dialogo.y + visual.dialogo.h/2 - visual.altura/2)).toBeLessThan(2);
    expect(Math.abs(visual.dialogo.h - visual.altura*0.85)).toBeLessThan(2);
    expect(visual.dialogo.x).toBeGreaterThanOrEqual(15);
    expect(visual.dialogo.y).toBeGreaterThanOrEqual(15);
    expect(visual.voltar.w).toBeGreaterThanOrEqual(44);
    expect(visual.voltar.h).toBeGreaterThanOrEqual(44);
    expect(Math.abs(visual.titulo.x+visual.titulo.w/2-visual.largura/2)).toBeLessThan(2);
    expect(visual.lista.y).toBeGreaterThanOrEqual(visual.cabecalho.b);
    expect(visual.lista.b).toBeLessThanOrEqual(visual.rodape.y+1);
    expect(visual.overflow).toBe('auto');
    expect(visual.fontes.every(f => f.includes('Segoe UI'))).toBe(true);
    const ajuste = await dialogo.evaluate(n => {
        const b=n.querySelector('[data-voltar]'), r=b.getBoundingClientRect(), a=b.querySelector('svg').getBoundingClientRect();
        const pseudo=getComputedStyle(b,'::before'), select=getComputedStyle(n.querySelector('.comprovantes-seletor-gatilho'));
        return {w:r.width,h:r.height,pw:parseFloat(pseudo.width),ph:parseFloat(pseudo.height),raio:pseudo.borderRadius,
            dx:Math.abs(a.x+a.width/2-r.x-r.width/2),dy:Math.abs(a.y+a.height/2-r.y-r.height/2),
            altura:select.height,curva:select.borderRadius,
            tracos:[...n.querySelectorAll('[data-documento] svg > [stroke]')].map(el=>getComputedStyle(el).stroke),
            preenchimentos:[...n.querySelectorAll('[data-documento] svg > [fill="#ffffff"]')].map(el=>getComputedStyle(el).fill)};
    });
    expect([ajuste.w,ajuste.h,ajuste.pw,ajuste.ph]).toEqual([44,44,36,36]);
    expect(ajuste.raio).toBe('9px'); expect(ajuste.dx).toBeLessThan(1); expect(ajuste.dy).toBeLessThan(1);
    expect(ajuste.altura).toBe('32px'); expect(ajuste.curva).toBe('12px');
    expect(ajuste.tracos.length).toBeGreaterThan(0);
    expect([...ajuste.tracos,...ajuste.preenchimentos].every(c=>c==='rgb(65, 237, 134)')).toBe(true);
    await expect(dialogo).toHaveAttribute('data-origem', 'inicio');
    expect(await page.evaluate(() => document.body.classList.contains('pagina-meus-planos-ativa'))).toBe(base.pagina);
    const seletor = dialogo.locator('select');
    await expect(dialogo.locator('.comprovantes-tipos button')).toHaveText(['Receitas','Despesas','Somente com comprovante']);
    await expect(dialogo.locator('[data-guardar]')).toHaveCount(0);
    const botoes = await dialogo.locator('.comprovantes-tipos button').evaluateAll(ns => ns.map(n => {
        const r=n.getBoundingClientRect(), p=getComputedStyle(n,'::before');
        return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,raio:p.borderRadius,visual:parseFloat(p.height)};
    }));
    expect(botoes).toHaveLength(3);
    expect(Math.abs(botoes[0].w-botoes[1].w)).toBeLessThan(1);
    botoes.forEach(b=>{
        expect(b.w).toBeGreaterThan(0);
        expect(b.h).toBeGreaterThanOrEqual(44);
        expect(b.visual).toBe(38);
        expect(b.raio).toBe('11px');
    });
    expect(botoes[1].x-botoes[0].right).toBeGreaterThanOrEqual(7);
    expect(botoes[2].y).toBeGreaterThanOrEqual(Math.max(botoes[0].bottom,botoes[1].bottom));
    await expect(seletor).toHaveValue('recentes');
    expect(await seletor.locator('option').evaluateAll(ns => ns.map(n => [n.value,n.textContent]))).toEqual([
        ['recentes','Mais recentes'], ['antigos','Mais antigos'], ['maior-valor','Maior valor'], ['menor-valor','Menor valor']
    ]);
    for (const valor of ['antigos','maior-valor','menor-valor','recentes']) {
        await dialogo.getByRole('combobox').click();
        await dialogo.getByRole('option', {name:await seletor.locator('option[value='+valor+']').textContent(),exact:true}).click();
        await expect(seletor).toHaveValue(valor);
        await expect(dialogo.getByRole('combobox')).toHaveAttribute('aria-expanded','false');
        await expect(dialogo.locator('[data-ordenacao-texto]')).toHaveText(await seletor.locator('option[value='+valor+']').textContent());
        await expect(dialogo.locator('#comprovantes-opcao-'+valor)).toHaveAttribute('aria-selected','true');
    }
    const combo=dialogo.getByRole('combobox');
    await combo.click(); await expect(combo).toHaveAttribute('aria-expanded','true');
    await combo.press('ArrowDown'); await expect(combo).toHaveAttribute('aria-activedescendant','comprovantes-opcao-antigos');
    await combo.press('Escape'); await expect(seletor).toHaveValue('recentes');
    await combo.click(); await combo.press('ArrowDown'); await combo.press('Enter'); await expect(seletor).toHaveValue('antigos');
    await combo.click(); await dialogo.locator('h2').click(); await expect(combo).toHaveAttribute('aria-expanded','false');
    await combo.click();
    await dialogo.evaluate(n=>n.dispatchEvent(new Event('cancel',{cancelable:true})));
    await expect(dialogo).toBeVisible(); await expect(combo).toHaveAttribute('aria-expanded','false');
    await combo.click(); await combo.press('Tab'); await expect(combo).toHaveAttribute('aria-expanded','false');
    const calendario=dialogo.locator('.comprovantes-data button');
    const periodoInicial=await calendario.getAttribute('aria-label');
    await calendario.click();
    const periodo=page.locator('.extrato-periodo-dialog[open]');
    await expect(periodo).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(periodo).toHaveCount(0);
    await expect(calendario).toHaveAttribute('aria-label',periodoInicial);

    await calendario.click();
    await expect(periodo).toBeVisible();
    const outroMes=periodo.locator('button[aria-pressed="false"]').first();
    await expect(outroMes).toBeVisible();
    await outroMes.click();
    await expect(periodo).toHaveCount(0);
    await expect(calendario).not.toHaveAttribute('aria-label',periodoInicial);

    const receitas=dialogo.locator('[data-extrato-tipo="receita"]');
    const despesas=dialogo.locator('[data-extrato-tipo="despesa"]');
    const anexos=dialogo.locator('[data-extrato-anexos]');

    await receitas.click();
    await expect(receitas).toHaveAttribute('aria-pressed','true');
    await expect(despesas).toHaveAttribute('aria-pressed','false');

    await despesas.click();
    await expect(despesas).toHaveAttribute('aria-pressed','true');
    await expect(receitas).toHaveAttribute('aria-pressed','false');

    await expect(anexos).toHaveAttribute('aria-pressed','false');
    await anexos.click();
    await expect(anexos).toHaveAttribute('aria-pressed','true');
    await anexos.click();
    await expect(anexos).toHaveAttribute('aria-pressed','false');

    expect(await page.evaluate(() => JSON.stringify(CheckData.listar('financeiro')))).toBe(base.dados);
    expect(await page.evaluate(() => CheckApp.modulos.financeiro.filter)).toBe(base.filtro);
    expect(await dialogo.evaluate(n => n.scrollWidth <= n.clientWidth)).toBe(true);
    await dialogo.getByRole('button',{name:'Voltar',exact:true}).click();
    await expect(dialogo).not.toBeVisible();
    await page.locator('.card-financeiro .botao-detalhes').click();
    await page.locator('#painel-financeiro .check-module-receipts').click();
    await expect(dialogo).toHaveAttribute('data-origem','meus-planos');
    await expect(dialogo).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialogo).not.toBeVisible();
    await expect(page.locator('#painel-financeiro .check-module-receipts')).toHaveAttribute('aria-pressed','false');
    await page.locator('#painel-financeiro .check-module-receipts').click();
    await expect(dialogo).toHaveCount(1);
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole('button',{name:'Voltar',exact:true}).click();
    await expect(page.locator('#pagina-meus-planos')).toBeVisible();
    expect(await page.evaluate(() => history.length)).toBe(base.historico);
});

/* CONSULTAR REGISTROS SEM MODIFICAR A BASE */

async function consultarRegistros(page) {
    return page.evaluate(() =>
        window.CheckData.listar("financeiro")
    );
}

/* LOCALIZAR CARTÃO FINANCEIRO */

function cartao(page, titulo = TITULO) {
    return page.locator(
        '.meus-planos-painel[data-painel="financeiro"] .check-financial-record'
    ).filter({ hasText: titulo });
}

/* ABRIR FINANCEIRO EM MEUS PLANOS */

async function abrirFinanceiro(page) {

    await page.goto("/");

    await page.locator(
        ".grade-cards > .card-financeiro .botao-detalhes"
    ).click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

}

/* PREENCHER FORMULÁRIO REAL */

async function preencherDespesa(page) {

    await page.getByRole("button", {
        name: "Adicionar nova despesa financeira",
        exact: true
    }).click();

    await expect(
        page.locator(".financeiro-novo-dialog")
    ).toBeVisible();

    await page.locator("#financeiro-despesa-visual")
        .fill(TITULO);

    await page.locator("#financeiro-valor-visual")
        .fill("125,50");

    await page.locator("#financeiro-tipo-lancamento-visual")
        .selectOption("avista");

    await page.locator("#financeiro-descricao-visual")
        .fill("Registro exclusivo de teste automatizado");

}

/* SALVAR DESPESA */

async function salvarDespesa(page) {

    await page.getByRole("button", {
        name: "Salvar registro financeiro",
        exact: true
    }).click();

    await expect(
        page.locator(".financeiro-novo-dialog")
    ).toBeHidden();

}

/* PREPARAR REGISTRO SINTÉTICO */

async function cadastrarDespesa(page) {

    await preencherDespesa(page);
    await salvarDespesa(page);

    await expect(cartao(page)).toBeVisible();

}

test.beforeEach(async ({ page }) => {
    await abrirFinanceiro(page);
});

/* TESTE 01 — CADASTRO */

test("Financeiro: cadastrar despesa", async ({ page }) => {

    await cadastrarDespesa(page);

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);
    await verificarLista(page.locator('.meus-planos-painel[data-painel="financeiro"]'), 1);

    expect(registros[0]).toMatchObject({
        titulo: TITULO,
        tipo: "despesa",
        valorCentavos: 12550,
        tipoLancamento: "avista"
    });

});

/* TESTE 02 — EDIÇÃO */

test("Financeiro: editar despesa", async ({ page }) => {

    await cadastrarDespesa(page);

    const anterior = (await consultarRegistros(page))[0];

    await cartao(page).locator(
        '[data-check-action="editar"]'
    ).click();

    await page.locator("#financeiro-despesa-visual")
        .fill("Despesa E2E editada");

    await page.locator("#financeiro-valor-visual")
        .fill("250,75");

    await salvarDespesa(page);

    await expect(
        cartao(page, "Despesa E2E editada")
    ).toBeVisible();

    const registros = await consultarRegistros(page);

    expect(registros).toHaveLength(1);

    expect(registros[0]).toMatchObject({
        id: anterior.id,
        titulo: "Despesa E2E editada",
        valorCentavos: 25075
    });

});

/* TESTE 03 — PAGAMENTO E REABERTURA */


test("Financeiro: marcar paga e preservar registro", async ({ page }) => {
    await cadastrarDespesa(page);

    const antes = (await consultarRegistros(page))[0];

    await cartao(page).locator(
        '[data-check-action="alternar-pagamento"]'
    ).click();

    await page.locator(
        ".financeiro-pagamento-dialog .financeiro-parcelas-dialog__cancel"
    ).click();

    await expect(cartao(page)).toHaveCount(0);

    const depois = await consultarRegistros(page);

    expect(depois).toHaveLength(1);
    expect(depois[0]).toMatchObject({
        ...antes,
        atualizadoEm: expect.any(String),
        pago: true,
        dataPagamento: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
    });


    expect(Date.parse(depois[0].atualizadoEm))
        .toBeGreaterThan(Date.parse(antes.atualizadoEm));

    await page.reload();
    await page.waitForFunction(() => window.CheckData && window.CheckApp);

    expect(await consultarRegistros(page)).toEqual(depois);

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Financeiro" }).click();

    await page.locator(".card-financeiro .botao-detalhes").click();

    await expect(page.locator("#painel-financeiro")).toBeVisible();
    await expect(cartao(page)).toHaveCount(0);

    expect(await consultarRegistros(page)).toEqual(depois);
});

/* TESTE 04 — CANCELAMENTO */

test("Financeiro: cancelar cadastro", async ({ page }) => {

    await preencherDespesa(page);

    await page.getByRole("button", {
        name: "Cancelar preenchimento do formulário financeiro",
        exact: true
    }).click();

    await expect(
        page.locator(".financeiro-novo-dialog")
    ).toBeHidden();

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 05 — EXCLUSÃO */

test("Financeiro: confirmar exclusão", async ({ page }) => {

    await cadastrarDespesa(page);

    page.once("dialog", dialog => dialog.accept());

    await cartao(page).locator(
        '[data-check-action="excluir"]'
    ).click();

    await expect(cartao(page)).toHaveCount(0);

    expect(
        await consultarRegistros(page)
    ).toHaveLength(0);

});

/* TESTE 06 — LIMITES VISUAIS DO FINANCEIRO */

test("Financeiro: limites visuais sem perda de dados", async ({ page }) => {

    await page.clock.setFixedTime(
        new Date(2026, 11, 12, 12, 0)
    );

    await page.goto("/");

    const armazenamento = await page.evaluate(() => {

        for (let i = 1; i <= 20; i++) {

            window.CheckData.adicionar("financeiro", {
                titulo: "Despesa " + String(i).padStart(2, "0"),
                tipo: "despesa",
                tipoLancamento: "avista",
                valorCentavos: 1000,
                data: i <= 9
                    ? "2026-12-10"
                    : i <= 15
                        ? "2026-12-11"
                        : "2026-12-12",
                pago: i > 15,
                prioritaria: i === 20
            });

        }

        return localStorage.getItem("check:dados:financeiro");

    });

    await page.locator("#navegacao-global .botao-menu")
        .filter({ hasText: "Financeiro" }).click();

    const agenda = page.locator(
        "#lista-financeiro-hoje > [data-record-id]"
    );

    const atrasadas = page.locator(
        "#lista-financeiro-vencidas > [data-record-id]"
    );

    /* LIMITES VISUAIS */

    await expect(agenda).toHaveCount(10);
    await expect(atrasadas).toHaveCount(10);

    /* PRIORIDADE PRESERVADA */

    await expect(agenda.first())
        .toContainText("Despesa 20");

    /* INDICADORES COMPLETOS */

    await expect(page.locator(
        ".financeiro-indicador-atrasadas .financeiro-indicador-valor strong"
    )).toHaveText("15 de 20");

    await expect(page.locator(
        ".financeiro-indicador-valor-atrasado .financeiro-indicador-valor strong"
    )).toContainText("150,00");

    /* FILTRO POR DATA */

    await page.locator(".card-financeiro")
        .getByRole("button", {
            name: "Dia anterior",
            exact: true
        }).click();

    await expect(agenda).toHaveCount(6);

    await page.locator(".card-financeiro")
        .getByRole("button", {
            name: "Limpar filtro e mostrar todas as despesas",
            exact: true
        }).click();

    await expect(agenda).toHaveCount(10);

    /* ACESSO COMPLETO EM MEUS PLANOS */

    await page.locator(
        ".grade-cards > .card-financeiro .botao-detalhes"
    ).click();

    await expect(page.locator(
        '.meus-planos-painel[data-painel="financeiro"] .check-financial-record'
    )).toHaveCount(15);

    const idsVisiveis = await page.locator(
        '.meus-planos-painel[data-painel="financeiro"] .check-financial-record'
    ).evaluateAll(ns => ns.map(n => n.dataset.recordId));

    const registros = await consultarRegistros(page);

    expect(new Set(idsVisiveis).size).toBe(15);
    expect(idsVisiveis.slice().sort()).toEqual(
        registros.filter(r => !r.pago).map(r => r.id).sort()
    );

    /* INTEGRIDADE DO ARMAZENAMENTO */

    expect(await consultarRegistros(page))
        .toHaveLength(20);

    expect(await page.evaluate(() =>
        localStorage.getItem("check:dados:financeiro")
    )).toBe(armazenamento);

});
