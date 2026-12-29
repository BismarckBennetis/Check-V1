const { test, expect } = require('@playwright/test');

const painel = '#pagina-meus-planos';
const atalhos = '.meus-planos-atalhos';
const abrir = '[data-abrir-meus-planos]';
const pronta = /\bmeus-planos-prontos\b/;
const ativa = /\bpagina-meus-planos-ativa\b/;

test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        const solicitar = window.requestAnimationFrame.bind(window);
        const cancelar = window.cancelAnimationFrame.bind(window);
        const quadros = [];
        window.quadrosMeusPlanos = quadros;
        window.requestAnimationFrame = callback => {
            if (callback.name !== 'executarAtualizacaoMeusPlanos') return solicitar(callback);
            quadros.push(callback);
            return -quadros.length;
        };
        // Mantém também os callbacks cancelados para provar que não podem liberar a página.
        window.cancelAnimationFrame = id => { if (id >= 0) cancelar(id); };
    });
    await page.goto('/');
});

async function executarQuadro(page, indice = -1) {
    await page.evaluate(i => window.quadrosMeusPlanos.at(i)(performance.now()), indice);
}

async function caminhos(page) {
    return page.locator(painel).evaluate(el => [
        'linha', 'interno', 'preenchimento'
    ].map(classe => el.querySelector('.meus-planos-contorno-' + classe).getAttribute('d').trim()));
}

test('primeira abertura, retorno rápido e liberação pelos três caminhos válidos', async ({ page }) => {
    await page.locator(abrir).evaluate(el => el.click());
    await expect(page.locator('body')).toHaveClass(ativa);
    await expect(page.locator(painel)).toHaveCSS('visibility', 'hidden');
    await expect(page.locator(atalhos)).toHaveCSS('visibility', 'hidden');
    await expect(page.locator('.meus-planos-texto-inicial:visible')).toHaveCount(0);
    expect(await caminhos(page)).toEqual(['', '', '']);
    expect(await page.locator(painel).evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(0);
    expect(await page.locator(atalhos + ' button').first().evaluate(el => {
        el.focus();
        return document.activeElement === el;
    })).toBe(false);

    await page.evaluate(() => window.CheckApp.retornoInterface.retornarInicio());
    await expect(page.locator('body')).not.toHaveClass(ativa);
    await page.locator(abrir).evaluate(el => el.click());
    await executarQuadro(page, 0);
    await expect(page.locator('body')).not.toHaveClass(pronta);
    expect(await caminhos(page)).toEqual(['', '', '']);
    await executarQuadro(page);
    await expect(page.locator('body')).toHaveClass(pronta);
    await expect(page.locator(painel)).toBeVisible();
    const [linha, interno, area] = await caminhos(page);
    expect(linha).toMatch(/^M\s/);
    expect(linha).not.toContain('C 48 0, 48 34, 115 34');
    expect(interno).toBe(linha + ' Z');
    expect(area).toMatch(/ Z$/);
});

test('trocas rápidas usam o último atalho; cinco módulos e movimento reduzido', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator(abrir).evaluate(el => el.click());
    await executarQuadro(page);
    const inicial = await caminhos(page);
    await page.evaluate(() => {
        // A borda inferior é reta para qualquer atalho. Deslocar o SVG muda
        // suas coordenadas locais sem alterar a moldura nem a seleção.
        document.querySelector('.meus-planos-contorno-dinamico').style.translate = '0 -24px';
        window.leiturasAtalhos = [];
        for (const nome of ['Estudo', 'Lembrete']) {
            const botao = document.querySelector(`.meus-planos-atalho[aria-label="${nome}"]`);
            const medir = botao.getBoundingClientRect.bind(botao);
            botao.getBoundingClientRect = () => {
                window.leiturasAtalhos.push(nome);
                return medir();
            };
            botao.click();
        }
    });
    await executarQuadro(page, -2);
    expect(await caminhos(page)).toEqual(inicial);
    expect(await page.evaluate(() => window.leiturasAtalhos)).toEqual([]);
    const { leituras, paths, medidas, esperadas } = await page.locator(painel).evaluate(moldura => {
        // Medir no mesmo ciclo: um frame posterior de animação não pode completar o resultado.
        window.quadrosMeusPlanos.at(-1)(performance.now());
        const svg = moldura.querySelector('.meus-planos-contorno-dinamico');
        const inversa = svg.getScreenCTM().inverse();
        const { left, top, right, bottom } = moldura.getBoundingClientRect();
        const raio = parseFloat(getComputedStyle(moldura).borderBottomLeftRadius);
        const projetar = (x, y) => new DOMPoint(x, y).matrixTransform(inversa);
        const a = projetar(left, top);
        const b = projetar(right, bottom);
        const inicioFaixa = projetar(left + raio, bottom);
        const fimFaixa = projetar(right - raio, bottom);
        const fimViewBox = svg.viewBox.baseVal.y + svg.viewBox.baseVal.height;
        const elementos = ['linha', 'interno', 'preenchimento']
            .map(classe => svg.querySelector('.meus-planos-contorno-' + classe));
        const paths = elementos.map(el => el.getAttribute('d').trim());
        // Mede o d publicado neste ciclo em caminhos recém-montados, sem
        // reaproveitar a geometria anterior dos elementos SVG da aplicação.
        const sonda = document.createElementNS(svg.namespaceURI, 'svg');
        sonda.style.cssText = 'position:fixed;width:1px;height:1px;visibility:hidden;pointer-events:none';
        for (const d of paths) {
            const caminho = document.createElementNS(svg.namespaceURI, 'path');
            caminho.setAttribute('d', d);
            sonda.append(caminho);
        }
        document.body.append(sonda);
        let medidas;
        try {
            medidas = Array.from(sonda.children, caminho => {
                const { x, y, width, height } = caminho.getBBox();
                return [x, y, x + width, y + height];
            });
        } finally {
            sonda.remove();
        }
        const molduraSvg = [a.x, a.y, b.x, b.y];
        svg.style.removeProperty('translate');
        for (const nome of ['Estudo', 'Lembrete']) {
            delete document.querySelector(`.meus-planos-atalho[aria-label="${nome}"]`).getBoundingClientRect;
        }
        return { leituras: window.leiturasAtalhos, paths, medidas,
            esperadas: [molduraSvg, molduraSvg, [inicioFaixa.x, b.y, fimFaixa.x, fimViewBox]] };
    });
    expect(leituras).toContain('Lembrete');
    expect(leituras).not.toContain('Estudo');
    const [linha, interno, area] = paths;
    expect(interno).toBe(linha + ' Z');
    expect(area).toMatch(/ Z$/);
    for (const [i, limites] of medidas.entries()) {
        limites.forEach((valor, j) => expect(valor).toBeCloseTo(esperadas[i][j], 1));
    }
    await expect(page.locator(atalhos).getByRole('button', { name: 'Lembrete' }))
        .toHaveAttribute('aria-pressed', 'true');

    for (const [nome, id] of [
        ['Financeiro', 'financeiro'], ['Estudo', 'estudo'], ['Rotina', 'rotina'],
        ['Compromisso', 'compromisso'], ['Lembrete', 'lembrete']
    ]) {
        await page.locator(atalhos).getByRole('button', { name: nome }).tap();
        await executarQuadro(page);
        const ativo = page.locator(`${painel} > [data-painel="${id}"]:not([hidden])`);
        await expect(ativo.locator(':scope > .check-module-panel')).toBeVisible();
        await expect(ativo).toHaveCSS('animation-name', 'none');
    }
    await page.evaluate(() => {
        window.dispatchEvent(new Event('resize'));
        window.dispatchEvent(new Event('orientationchange'));
    });
    await executarQuadro(page);
    await expect(page.locator('body')).toHaveClass(pronta);
    expect((await caminhos(page)).every(Boolean)).toBe(true);
});

test('restauração não expõe painel ou SVG antes da geometria', async ({ page }) => {
    await page.evaluate(() => {
        localStorage.setItem('check-pagina-ativa', 'meus-planos');
        localStorage.setItem('check-meus-planos-painel-ativo', 'rotina');
    });
    let liberar;
    const espera = new Promise(resolve => { liberar = resolve; });
    await page.route('**/mobile.js', async route => {
        await espera;
        await route.continue();
    }, { times: 1 });
    try {
        await page.reload({ waitUntil: 'commit' });
        await expect(page.locator('html')).toHaveClass(/check-restaurar-meus-planos/);
        await expect(page.locator(painel)).toHaveCSS('visibility', 'hidden');
        expect((await caminhos(page))[0]).toContain('C 48 0, 48 34, 115 34');
    } finally {
        liberar();
    }
    await page.waitForLoadState();
    await expect(page.locator('body')).toHaveClass(ativa);
    await expect(page.locator(painel)).toHaveCSS('visibility', 'hidden');
    expect(await caminhos(page)).toEqual(['', '', '']);
    await executarQuadro(page);
    await expect(page.locator(painel + ' > [data-painel="rotina"] > .check-module-panel')).toBeVisible();
    await expect(page.locator(atalhos).getByRole('button', { name: 'Rotina' }))
        .toHaveAttribute('aria-pressed', 'true');
});

test('geometria indisponível retorna ao início e permite nova abertura', async ({ page }) => {
    await page.evaluate(() => {
        const svg = document.querySelector('.meus-planos-contorno-dinamico');
        svg.getBoundingClientRect = () => new DOMRect();
        document.querySelector('[data-abrir-meus-planos]').click();
    });
    await executarQuadro(page);
    await expect(page.locator('body')).not.toHaveClass(ativa);
    await expect(page.locator('body')).not.toHaveClass(pronta);
    expect(await page.evaluate(() => localStorage.getItem('check-pagina-ativa'))).toBe(null);
    await page.evaluate(() => {
        delete document.querySelector('.meus-planos-contorno-dinamico').getBoundingClientRect;
        document.querySelector('[data-abrir-meus-planos]').click();
    });
    await executarQuadro(page);
    await expect(page.locator('body')).toHaveClass(pronta);
});

test('abertura programática preserva filtro, data e foco do formulário', async ({ page }) => {
    const filtro = await page.evaluate(() => {
        window.CheckApp.abrirModulo('financeiro', { comprovantes: true });
        return window.CheckApp.modulos.financeiro.onlyReceipts;
    });
    expect(filtro).toBe(true);
    await expect(page.locator('body')).toHaveClass(pronta);
    await page.evaluate(() => {
        window.CheckApp.retornoInterface.retornarInicio();
        window.CheckApp.abrirModulo('compromisso', { abrirFormulario: true, data: '2026-12-27' });
    });
    await expect(page.locator('body')).toHaveClass(pronta);
    const dialogo = page.locator('#planos-compromisso dialog.check-module-dialog:modal');
    await expect(dialogo).toBeVisible();
    await expect(dialogo.locator('[name="data"]')).toHaveValue('2026-12-27');
    await expect(dialogo.locator(':focus')).toHaveCount(1);
});
