const { test, expect } = require('@playwright/test');
const { modulos, abrirPainel, abrirModal } = require('./support/checklist-mobile.cjs');

test.beforeEach(async ({ page }) => { await page.goto('/'); });

for (const modulo of modulos) {
    test(`MOB-02: encadeamento e formulario - ${modulo.nome}`, async ({ page }) => {
        const painel = await abrirPainel(page, modulo, true);
        await expect(painel.locator('.check-module-panel')).toHaveCSS('overscroll-behavior-y', 'auto');
        const { modal } = await abrirModal(page, modulo);
        // O modal continua independente; nao deve transferir o gesto ao fundo.
        if (modulo.id !== 'financeiro') {
            await expect(modal).toHaveCSS('overscroll-behavior-y', 'contain');
        }
        await expect(modal).toHaveCSS('overflow-y', 'auto');
        await expect(modal.locator('input[name="titulo"]')).toBeEditable();
    });
}

test('MOB-02: arraste nao vira clique; toque e teclado permanecem', async ({ page }) => {
    const resultado = await page.locator('.conteudo-principal').evaluate(raiz => {
        const botao = document.createElement('button');
        const texto = document.createElement('span');
        botao.append(texto);
        raiz.append(botao);
        let cliques = 0;
        botao.addEventListener('click', () => cliques++);
        function ponteiro(tipo, x, y) {
            texto.dispatchEvent(new PointerEvent(tipo, {
                bubbles: true, pointerId: 42, pointerType: 'touch', isPrimary: true,
                button: 0, clientX: x, clientY: y
            }));
        }
        function clicar(detail = 1) {
            return texto.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail }));
        }
        ponteiro('pointerdown', 30, 100);
        ponteiro('pointermove', 30, 50);
        ponteiro('pointerup', 30, 50);
        const arraste = clicar();
        ponteiro('pointerdown', 30, 100);
        ponteiro('pointerup', 30, 102);
        const toque = clicar();
        ponteiro('pointerdown', 30, 100);
        ponteiro('pointercancel', 30, 100);
        const cancelado = clicar();
        ponteiro('pointerdown', 30, 100);
        ponteiro('pointermove', 80, 100);
        const horizontal = clicar();
        const teclado = clicar(0);
        botao.remove();
        return { arraste, toque, cancelado, horizontal, teclado, cliques };
    });
    expect(resultado).toEqual({ arraste: false, toque: true, cancelado: false, horizontal: false, teclado: true, cliques: 2 });
});

test('MOB-02: barras nao interceptam superficies vizinhas', async ({ page }) => {
    const barras = page.locator('.rotina-barra-horizontal');
    expect(await barras.count()).toBeGreaterThan(0);
    for (const barra of await barras.all()) {
        const estilos = await barra.evaluate(el => ({
            toque: getComputedStyle(el).touchAction,
            extensao: getComputedStyle(el, '::before').pointerEvents
        }));
        expect(estilos.toque).toContain('pan-y');
        expect(estilos.extensao).toBe('none');
    }
});

test('MOB-02: gesto nativo sobe, desce e encadeia no limite interno', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Gesto fisico via CDP; homologar tambem no Android.');
    // Fixture transitoria: a altura garante overflow sem depender de dados pessoais.
    await page.locator('.conteudo-principal').evaluate(raiz => {
        const externa = document.createElement('div');
        externa.id = 'mob02-externa';
        externa.style.cssText = 'position:fixed;inset:100px 20px auto;height:300px;overflow:auto;z-index:9999;background:white';
        externa.innerHTML = '<div class="check-module-panel" id="mob02-interna" style="height:180px"><div style="height:900px">Superficie de gesto</div></div><div style="height:1000px"></div>';
        raiz.append(externa);
    });
    const cdp = await page.context().newCDPSession(page);
    async function gesto(de, ate) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: de }] });
        for (let i = 1; i <= 10; i++) {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: de + (ate - de) * i / 10 }] });
            await page.waitForTimeout(20);
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForTimeout(500); // Aguardar a inercia antes de reposicionar a fixture.
    }
    const interna = page.locator('#mob02-interna');
    const externa = page.locator('#mob02-externa');
    await gesto(240, 130);
    await expect.poll(() => interna.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await interna.evaluate(el => { el.scrollTop = 0; });
    await gesto(240, 130);
    const antes = await interna.evaluate(el => el.scrollTop);
    await gesto(140, 250);
    await expect.poll(() => interna.evaluate(el => el.scrollTop)).toBeLessThan(antes);
    await interna.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await gesto(240, 130);
    await expect.poll(() => externa.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await cdp.detach();
});
