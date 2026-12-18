const { test, expect } = require('@playwright/test');
const { modulos, abrirPainel } = require('./support/checklist-mobile.cjs');
const botoes = { estudo: '.estudo-botao-adicionar', rotina: '.rotina-botao-adicionar',
    compromisso: '.compromisso-prioridade-adicionar', lembrete: '.lembrete-semanal-adicionar' };

async function posicao(page) {
    return page.evaluate(() => ({ y: scrollY, x: document.querySelector('.grade-cards').scrollLeft }));
}
for (const modulo of modulos.filter(m => botoes[m.id])) {
    for (const fechamento of ['cancelar', 'salvar', 'voltar']) {
        test(`MOB-04.9.1: ${modulo.nome} cadastro inicial e ${fechamento}`, async ({ page }) => {
            await page.goto('/');
            const card = await abrirPainel(page, modulo);
            const botao = card.locator(botoes[modulo.id]);
            await botao.scrollIntoViewIfNeeded();
            // Fixar apenas a preferencia de animacao; nao altera posicao do produto.
            await page.emulateMedia({ reducedMotion: 'reduce' });
            const antes = await posicao(page);
            const quantidade = await page.evaluate(id => window.CheckData.listar(id).length, modulo.id);
            await botao.tap();
            const dialogo = page.locator('dialog.check-module-dialog:modal');
            await expect(dialogo).toBeVisible();
            await expect(page.locator('body')).not.toHaveClass(/pagina-meus-planos-ativa/);
            await expect(page.locator('.check-home-form-context.meus-planos-painel')).toHaveAttribute('data-painel', modulo.id);
            await expect(dialogo.locator('.check-module-form')).toHaveCount(1);
            const data = dialogo.locator('[name="data"]');
            if (await data.count()) await expect(data).not.toHaveValue('');
            if (fechamento === 'cancelar') await dialogo.locator('.check-module-cancel').tap();
            else if (fechamento === 'voltar') {
                // Mesmo evento cancel consumido pelo AND-01.2; validar tambem no Android real.
                await dialogo.evaluate(el => el.dispatchEvent(new Event('cancel', { cancelable: true })));
            } else {
                await dialogo.locator('[name="titulo"]').fill('Cadastro inicial ' + modulo.id);
                if (modulo.id === 'estudo') {
                    await dialogo.locator('[name="assunto"]').fill('Disciplina de teste');
                }
                await dialogo.locator('.check-module-save').tap();
            }
            await expect(page.locator('dialog:modal')).toHaveCount(0);
            await expect(page.locator('.check-home-form-context')).toHaveCount(0);
            await expect(page.locator('body')).not.toHaveClass(/pagina-meus-planos-ativa/);
            await expect(card).toBeVisible();
            await expect(botao).toBeFocused();
            const depois = await posicao(page);
            expect(Math.abs(depois.x - antes.x)).toBeLessThan(3);
            expect(Math.abs(depois.y - antes.y)).toBeLessThan(3);
            expect(await page.evaluate(id => window.CheckData.listar(id).length, modulo.id))
                .toBe(quantidade + (fechamento === 'salvar' ? 1 : 0));
            const original = page.locator(`.meus-planos-painel[data-painel="${modulo.id}"]`);
            await expect(original.locator('.check-module-dialog')).toHaveCount(1);
        });
    }
}

test('MOB-04.9.2: Lembrete recomposto e navegacao direta vence retorno pendente', async ({ page }) => {
    await page.goto('/');
    const modulo = modulos.find(m => m.id === 'lembrete');
    const card = await abrirPainel(page, modulo);
    await card.locator('.botao-detalhes').tap();
    const faixa = page.locator('.grade-cards');
    const salvo = await page.evaluate(() => sessionStorage.getItem('check_mobile_painel_ativo'));
    expect(salvo).toBe('4');
    // Evento enquanto oculto nao pode gravar indice zero nem recompor com largura nula.
    await faixa.evaluate(el => el.dispatchEvent(new Event('scroll')));
    expect(await page.evaluate(() => sessionStorage.getItem('check_mobile_painel_ativo'))).toBe(salvo);
    await page.locator('header.cabecalho a.logo').tap();
    await expect.poll(() => card.evaluate(el => getComputedStyle(el).getPropertyValue('--ci-carrossel-escala').trim())).toBe('1.000');
    await expect.poll(() => card.evaluate(el => getComputedStyle(el).getPropertyValue('--ci-carrossel-opacidade').trim())).toBe('1.000');
    await expect.poll(() => card.evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue('--ci-carrossel-rotacao')))).toBe(0);
    expect(await faixa.evaluate(el => Math.abs(el.scrollLeft - 4 * (el.children[0].offsetWidth + parseFloat(getComputedStyle(el).columnGap))))).toBeLessThan(3);
    await card.locator('.botao-detalhes').tap();
    await page.evaluate(() => {
        window.CheckApp.retornoInterface.retornarInicio();
        window.CheckApp.navegarPainelInicial('estudo');
    });
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('check_mobile_painel_ativo'))).toBe('1');
    await expect.poll(() => faixa.evaluate(el => Math.abs(el.scrollLeft - (el.children[0].offsetWidth + parseFloat(getComputedStyle(el).columnGap))))).toBeLessThan(3);
});
