const { test, expect } = require('@playwright/test');
const { modulos, abrirPainel } = require('./support/checklist-mobile.cjs');

async function geometria(page) {
    return page.evaluate(() => {
        const faixa = document.querySelector('.grade-cards');
        const raiz = document.scrollingElement;
        const rodape = document.querySelector('.rodape');
        const f = rodape.getBoundingClientRect();
        return { y: scrollY, operacional: scrollY + faixa.getBoundingClientRect().top +
            parseFloat(getComputedStyle(faixa).paddingTop) - (window.visualViewport?.offsetTop || 0) - 10, maximo: raiz.scrollHeight - raiz.clientHeight,
            rodapeTopo: f.top, rodapeBase: f.bottom, altura: innerHeight };
    });
}
async function encaixado(page, estado) {
    await expect.poll(async () => {
        const g = await geometria(page);
        const destino = [0, g.operacional][estado];
        return Math.abs(g.y - destino);
    }).toBeLessThan(3);
}
async function gesto(page, dy, { dx = 0, pausa = 1000, x = 2, y = 620, demora = 18, segurar = 80, termino = 'touchEnd' } = {}) {
    // Toque CDP real: nenhum TouchEvent sintetico ou alteracao artificial de scroll.
    await page.evaluate(() => {
        const eventos = [];
        const observar = e => eventos.push({ tipo: e.type, tempo: e.timeStamp,
            alvo: e.target.tagName + (e.target.id ? '#' + e.target.id : ''),
            caminho: e.composedPath().filter(el => el.nodeType === 1).map(el => ({ tag: el.tagName, id: el.id, classe: el.className, toque: getComputedStyle(el).touchAction, rect: el.getBoundingClientRect().toJSON() })),
            controle: !!e.target.closest('button,a,input,select,textarea,form,dialog,[role="scrollbar"]'),
            x: e.changedTouches[0]?.clientX, y: e.changedTouches[0]?.clientY });
        for (const tipo of ['touchstart', 'touchend', 'touchcancel']) {
            document.addEventListener(tipo, observar, { capture: true, passive: true });
        }
        window.__mob033Gesto = { eventos, observar };
    });
    const cdp = await page.context().newCDPSession(page);
    try {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        // Seis movimentos nativos; duracao e registrada, sem teto temporal no produto.
        // Gestos lentos usam a mesma trajetoria, com maior intervalo entre movimentos.
        for (let i = 1; i <= 6; i++) {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove',
                touchPoints: [{ x: x + dx * i / 6, y: y - dy * i / 6 }] });
            await page.waitForTimeout(demora);
        }
        await page.waitForTimeout(segurar);
        await cdp.send('Input.dispatchTouchEvent', { type: termino, touchPoints: [] });
    } finally {
        await cdp.detach();
        const eventos = await page.evaluate(() => {
            const registro = window.__mob033Gesto;
            for (const tipo of ['touchstart', 'touchend', 'touchcancel']) {
                document.removeEventListener(tipo, registro.observar, true);
            }
            delete window.__mob033Gesto;
            return registro.eventos;
        });
        await test.info().attach('gesto-nativo.json', {
            body: JSON.stringify({ pedido: { dy, dx, x, y }, eventos }), contentType: 'application/json'
        });
        expect(eventos.map(e => e.tipo)).toEqual(['touchstart', termino === 'touchCancel' ? 'touchcancel' : 'touchend']);
        if (demora >= 200) expect(eventos[1].tempo - eventos[0].tempo).toBeGreaterThanOrEqual(1200);
    }
    if (pausa) await page.waitForTimeout(pausa);
}

test.beforeEach(async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Gestos nativos CDP; somente projetos mobile Chromium autorizados.');
    await page.goto('/');
});
for (const modulo of modulos) {
    test(`MOB-03.4: dois estados e rodape natural - ${modulo.nome}`, async ({ page }) => {
        const painel = await abrirPainel(page, modulo);
        const dimensoes = await painel.evaluate(el => [el.offsetWidth, el.offsetHeight]);
        const footerOriginal = await page.locator('.rodape').evaluate(el => ({
            texto: el.textContent, altura: el.offsetHeight, fundo: getComputedStyle(el).backgroundColor,
            margem: el.style.marginTop }));
        await encaixado(page, 0);
        await expect(page.locator('header.cabecalho')).toBeInViewport({ ratio: 1 });
        await expect(page.locator('#navegacao-global .botao-menu')).toHaveCount(6);
        await expect(page.locator('.painel-calendarios')).toBeInViewport({ ratio: 1 });
        await gesto(page, 500, { pausa: 1500 }); await encaixado(page, 1);
        const operacional = await geometria(page);
        expect(operacional.maximo).toBeGreaterThan(operacional.operacional);
        await expect(page.locator('header.cabecalho')).not.toBeInViewport();
        await expect(page.locator('#navegacao-global')).not.toBeInViewport();
        await expect(page.locator('.painel-calendarios')).not.toBeInViewport();
        // A borda externa precisa ser realmente atingivel, fora dos paineis.
        expect(await page.evaluate(() => !!document.elementFromPoint(2, 620)?.closest('.grade-cards'))).toBe(false);
        await gesto(page, 500, { pausa: 1500 });
        await expect(page.locator('.rodape')).toBeInViewport({ ratio: 1 });
        const final = await geometria(page);
        const basePainel = await painel.evaluate(el => el.getBoundingClientRect().bottom);
        expect(basePainel).toBeGreaterThan(0); expect(basePainel).toBeLessThanOrEqual(final.altura);
        await gesto(page, -500, { y: 80, pausa: 1500 }); await encaixado(page, 0);
        expect(await painel.evaluate(el => [el.offsetWidth, el.offsetHeight])).toEqual(dimensoes);
        expect(await page.locator('.rodape').evaluate(el => ({ texto: el.textContent,
            altura: el.offsetHeight, fundo: getComputedStyle(el).backgroundColor, margem: el.style.marginTop }))).toEqual(footerOriginal);
    });
}
test('MOB-03.4: curtos retornam e rapido antecipa destino', async ({ page }) => {
    await gesto(page, 25); await encaixado(page, 0);
    await gesto(page, 50, { pausa: 650 }); await encaixado(page, 0);
    await gesto(page, 350, { pausa: 1000 }); await encaixado(page, 1);
    const r = await page.locator('.grade-cards > .card-financeiro').boundingBox();
    await gesto(page, 25, { x: r.x + 3, y: 180 }); await encaixado(page, 1);
    await gesto(page, 120, { x: r.x + 3, y: 180 }); await encaixado(page, 1);
    await gesto(page, -400, { y: 180 }); await encaixado(page, 0);
});
test('MOB-03.4: reduced-motion e retomada nao encaixam sozinhas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload(); await page.waitForTimeout(400); await encaixado(page, 0);
    await gesto(page, 350); await encaixado(page, 1);
    await page.waitForTimeout(1600); await encaixado(page, 1);
});
test('MOB-03.4: listas reais consomem toque nativo antes da pagina', async ({ page }) => {
    const modulo = modulos.find(m => m.id === 'rotina');
    await abrirPainel(page, modulo);
    await gesto(page, 350); await encaixado(page, 1);
    // Fixture apenas de dados/overflow de lista REAL; nao move a pagina nem dispara scroll por script.
    const lista = page.locator('#painel-rotina [data-scrollbar-vertical]').first();
    await lista.evaluate(el => {
        const conteudo = document.createElement('div');
        conteudo.dataset.mob032Fixture = 'true'; conteudo.style.height = '1600px';
        conteudo.textContent = 'Conteudo temporario para exercitar overflow real'; el.append(conteudo);
    });
    const r = await lista.boundingBox(); expect(r).not.toBeNull();
    const y = Math.min(r.y + r.height - 12, 700);
    await gesto(page, 100, { x: r.x + r.width / 2, y });
    expect(await lista.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await encaixado(page, 1);
    const antes = await lista.evaluate(el => el.scrollTop);
    await gesto(page, -60, { x: r.x + r.width / 2, y: r.y + 12 });
    expect(await lista.evaluate(el => el.scrollTop)).toBeLessThan(antes);
    await encaixado(page, 1);
});
test('MOB-03.4: horizontal preserva carrossel e toque preserva navegacao direta', async ({ page }) => {
    await gesto(page, 350); await encaixado(page, 1);
    const faixa = page.locator('.grade-cards');
    const antes = await faixa.evaluate(el => el.scrollLeft);
    await gesto(page, 0, { x: 310, y: 45, dx: -285 });
    expect(await faixa.evaluate(el => el.scrollLeft)).toBeGreaterThan(antes);
    await encaixado(page, 1);
    await gesto(page, -400, { y: 180 }); await encaixado(page, 0);
    for (const modulo of modulos) { await abrirPainel(page, modulo); await encaixado(page, 0); }
    const menu = page.locator('[data-menu-lateral-toggle]');
    await menu.tap(); await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await encaixado(page, 0);
});

test('MOB-03.4: gesto lento prolongado, margem 10px e repeticao sobre painel', async ({ page }) => {
    await gesto(page, 350, { demora: 230, segurar: 250, pausa: 1500 });
    await encaixado(page, 1);
    const painel = page.locator('.grade-cards > .card-financeiro');
    const r = await painel.boundingBox();
    expect(Math.abs(r.y - 10)).toBeLessThan(3);
    await gesto(page, 150, { x: r.x + 3, y: 500, pausa: 0 });
    await gesto(page, 150, { x: r.x + 3, y: 500, pausa: 1500 });
    await encaixado(page, 1);
    await gesto(page, -350, { demora: 230, y: 180, pausa: 1500 });
    await encaixado(page, 0);
});
for (const fracao of [0.35, 0.7]) {
    test(`MOB-03.6: lento no calendario em torno de ${fracao * 100}%`, async ({ page }) => {
        const g = await geometria(page);
        const viewport = page.viewportSize();
        const x = viewport.width - 2, y = viewport.height - 40;
        const deslocamento = g.operacional * fracao;
        expect(y - deslocamento).toBeGreaterThan(0);
        expect(await page.evaluate(({ x, y }) => { const el = document.elementFromPoint(x, y); return !!el && !el.closest('button,a,input,select,textarea,form,dialog,[role=scrollbar]'); }, { x, y })).toBe(true);
        await gesto(page, deslocamento, { x, y,
            demora: 230, segurar: 0, pausa: 1500 });
        await encaixado(page, fracao > 0.5 ? 1 : 0);
    });
}test('MOB-03.5: cancelamento nativo de arraste nao deixa calendario cortado', async ({ page }) => {
    await gesto(page, 400, { demora: 230, termino: 'touchCancel', pausa: 1500 });
    await encaixado(page, 1);
});
test('MOB-03.6: vertical com desvio nao troca painel e reverso rapido vence assentamento', async ({ page }) => {
    const faixa = page.locator('.grade-cards');
    await gesto(page, 400); await encaixado(page, 1);
    const x = await faixa.evaluate(el => el.scrollLeft);
    const r = await page.locator('.grade-cards > .card-financeiro').boundingBox();
    await gesto(page, 150, { x: r.x + 3, y: 500, dx: 12, pausa: 0 });
    await gesto(page, -400, { x: r.x + 3, y: 100, pausa: 1500 });
    await encaixado(page, 0);
    expect(await faixa.evaluate(el => el.scrollLeft)).toBe(x);
});