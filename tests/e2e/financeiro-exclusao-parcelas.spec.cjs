const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }, info) => {
    test.skip(!['Mobile-360', 'Mobile-390'].includes(info.project.name), 'Escopo mobile');
    await page.goto('/');
    await page.locator('.card-financeiro .botao-detalhes').click();
});

async function criarDados(page) {
    return page.evaluate(() => {
        const mes = CheckApp.modulos.financeiro.filter;
        const dados = { tipo: 'despesa', titulo: 'CPD-11.2', descricao: '', valorCentavos: 10000,
            data: mes + '-15', pago: false, prioritaria: false, comprovante: null,
            tipoLancamento: 'parcelado', quantidadeParcelas: 3 };
        const serie = CheckData.adicionarParcelamento(dados, mes + '-01');
        const outra = CheckData.adicionarParcelamento({ ...dados, titulo: 'Outro grupo' }, mes + '-01');
        CheckData.atualizar('financeiro', serie[1].id, { pago: true,
            comprovante: { nome: 'nota.pdf', tipo: 'application/pdf', dados: 'data:application/pdf;base64,QUJD' } });
        const receita = CheckData.adicionar('financeiro', { tipo: 'receita', titulo: 'Receita CPD11',
            valorCentavos: 5000, data: mes + '-01', pago: false, prioritaria: false });
        return { serie, outra, receita };
    });
}
async function abrir(page, id) {
    const botao = page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="' + id + '"] [data-check-action="excluir"]');
    await botao.click();
    const dialogo = page.locator('.financeiro-exclusao-dialog');
    await expect(dialogo).toBeVisible();
    return { botao, dialogo };
}

test('individual preserva demais parcelas, foco no cancelamento e indicadores', async ({ page }) => {
    const { serie } = await criarDados(page);
    const valores = page.locator('#painel-financeiro .financeiro-campo-personalizado__value');
    const antes = await valores.allTextContents();
    const { botao, dialogo } = await abrir(page, serie[0].id);
    await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await expect(botao).toBeFocused();
    await abrir(page, serie[0].id);
    await dialogo.getByRole('button', { name: 'Somente esta parcela' }).click();
    const restantes = await page.evaluate(() => CheckData.listar('financeiro'));
    expect(restantes.filter(r => r.grupoParcelamentoId === serie[0].grupoParcelamentoId).map(r => r.numeroParcela)).toEqual([2, 3]);
    expect(await valores.allTextContents()).not.toEqual(antes);
    await page.reload();
    expect(await page.evaluate(id => CheckData.listar('financeiro').some(r => r.id === id), serie[0].id)).toBe(false);
});

test('coletiva confirma quantidade, isola grupos e preserva comprovante e receita após reload', async ({ page }) => {
    const { serie, outra, receita } = await criarDados(page);
    const { dialogo } = await abrir(page, serie[0].id);
    await dialogo.getByRole('button', { name: 'Todas as parcelas pendentes' }).click();
    await expect(dialogo).toContainText('2 parcelas pendentes');
    await dialogo.getByRole('button', { name: 'Confirmar exclusão' }).click();
    await page.reload();
    const restantes = await page.evaluate(() => CheckData.listar('financeiro'));
    expect(restantes.filter(r => r.grupoParcelamentoId === serie[0].grupoParcelamentoId).map(r => r.numeroParcela)).toEqual([2]);
    expect(restantes.find(r => r.id === serie[1].id).comprovante.nome).toBe('nota.pdf');
    expect(outra.every(r => restantes.some(x => x.id === r.id))).toBe(true);
    expect(restantes.some(r => r.id === receita.id)).toBe(true);
});

test('cancelamento e evento cancel equivalente ao Voltar não alteram dados', async ({ page }) => {
    const { serie } = await criarDados(page);
    const antes = await page.evaluate(() => JSON.stringify(CheckData.listar('financeiro')));
    const { botao, dialogo } = await abrir(page, serie[0].id);
    await dialogo.getByRole('button', { name: 'Todas as parcelas pendentes' }).click();
    await dialogo.evaluate(el => el.dispatchEvent(new Event('cancel', { cancelable: true })));
    await expect(dialogo).toHaveCount(0);
    await expect(botao).toBeFocused();
    expect(await page.evaluate(() => JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
});

test('mudança concorrente após confirmação cancela a exclusão', async ({ page }) => {
    const { serie } = await criarDados(page);
    const { dialogo } = await abrir(page, serie[0].id);
    await dialogo.getByRole('button', { name: 'Todas as parcelas pendentes' }).click();
    await page.evaluate(id => CheckData.atualizar('financeiro', id, { pago: true }), serie[2].id);
    const antes = await page.evaluate(() => JSON.stringify(CheckData.listar('financeiro')));
    await dialogo.getByRole('button', { name: 'Confirmar exclusão' }).click();
    await expect(page.locator('.meus-planos-painel[data-painel="financeiro"]')).toContainText('confirme novamente');
    expect(await page.evaluate(() => JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
});

test('Inicio preserva contas vencidas sem acao de exclusao', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-20T16:00:00Z'));
    await page.reload();
    await expect(page.getByRole('region', { name: 'Meus Planos', exact: true })).toBeVisible();
    const { serie } = await criarDados(page);
    const antes = await page.evaluate(() => JSON.stringify(CheckData.listar('financeiro')));
    await page.evaluate(() => CheckApp.retornoInterface.retornarInicio());
    await page.locator('#navegacao-global .botao-menu').filter({ hasText: 'Financeiro' }).click();
    const conta = page.locator('#lista-financeiro-vencidas [data-record-id="' + serie[0].id + '"]');
    await expect(conta).toBeVisible();
    await expect(conta.locator('[data-check-action="excluir"]')).toHaveCount(0);
    await expect(page.locator('.financeiro-exclusao-dialog')).toHaveCount(0);
    expect(await page.evaluate(() => JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
});

test('parcelado legado sem grupo mantém confirmação anterior', async ({ page }) => {
    const id = await page.evaluate(() => CheckData.adicionar('financeiro', {
        tipo: 'despesa', titulo: 'Legado CPD11', valorCentavos: 1000,
        data: CheckApp.modulos.financeiro.filter + '-15', pago: false, prioritaria: false,
        tipoLancamento: 'parcelado', quantidadeParcelas: 3
    }).id);
    page.once('dialog', dialogo => dialogo.dismiss());
    await page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="' + id + '"] [data-check-action="excluir"]').click();
    await expect(page.locator('.financeiro-exclusao-dialog')).toHaveCount(0);
    expect(await page.evaluate(id => CheckData.listar('financeiro').some(r => r.id === id), id)).toBe(true);
});
