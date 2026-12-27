const { test, expect } = require('@playwright/test');

test('seletor mensal preserva filtros e permite cancelar e aplicar', async ({ page }, info) => {
    test.skip(!['Mobile-360', 'Mobile-390'].includes(info.project.name), 'Escopo mobile');
    await page.goto('/');
    await page.evaluate(() => CheckApp.abrirModulo('financeiro'));
    const calendario = page.locator('.financeiro-consulta-calendario');
    const dialogo = page.locator('.financeiro-consulta-dialog');
    const filtro = page.locator('.financeiro-consulta-receita');
    await filtro.click();
    const inicial = await page.evaluate(() => CheckApp.modulos.financeiro.filter);
    await calendario.click();
    await expect(dialogo.getByRole('heading', { name: 'Selecionar período' })).toBeVisible();
    await expect(dialogo.locator('.financeiro-periodo-meses button')).toHaveCount(12);
    await dialogo.getByRole('button', { name: 'Próximo ano' }).click();
    expect(await page.evaluate(() => CheckApp.modulos.financeiro.filter)).toBe(inicial);
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();
    await expect(calendario).toBeFocused();
    await calendario.click();
    await dialogo.getByRole('button', { name: 'Próximo ano' }).click();
    await dialogo.getByRole('button', { name: 'Fevereiro' }).click();
    expect(await page.evaluate(() => CheckApp.modulos.financeiro.filter)).toBe(`${Number(inicial.slice(0, 4)) + 1}-02`);
    await expect(dialogo).not.toBeVisible();
    await expect(filtro).toHaveAttribute('aria-pressed', 'true');
});
