const { test, expect } = require('@playwright/test');
async function estabilizarRadial(menu) {
    await expect.poll(() => menu.evaluate(el => el.getAnimations({ subtree: true }).some(a =>
        a.playState === 'running' && ['height', 'top', 'transform'].includes(a.transitionProperty)))).toBe(false);
}
test('CAL-02.3: acionador reverte durante transicoes rapidas mobile', async ({ page }, info) => {
    test.skip(!['Mobile-360', 'Mobile-390'].includes(info.project.name), 'Escopo mobile');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
    await page.goto('/');
    await page.locator('#calendario-atual [data-date="2026-12-09"]').tap();
    const toggle = page.locator('.check-calendario-adicionar');
    await toggle.scrollIntoViewIfNeeded();
    const antes = page.url();
    await page.evaluate(() => { window.__calInertAntes = [...document.body.children].map(el => [el, el.inert]); });
    for (const intervalo of [100, 150, 250]) {
        await toggle.tap();
        const caixa = await toggle.boundingBox();
        const tocar = () => page.touchscreen.tap(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
        await page.waitForTimeout(intervalo);
        await tocar();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await page.waitForTimeout(intervalo);
        await tocar();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await page.waitForTimeout(intervalo);
        await tocar();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        const camada = page.locator('body > .check-radial-overlay');
        await expect(camada).toHaveCount(1);
        await expect(camada).toBeHidden();
        await expect(toggle).toBeFocused();
        await expect(page.locator('.check-radial-reserva .check-radial-toggle')).toHaveCount(1);
        expect(await page.evaluate(() => window.__calInertAntes.every(([el, valor]) => el.inert === valor))).toBe(true);
        expect(page.url()).toBe(antes);
    }
    await toggle.tap();
    const caixa = await toggle.boundingBox();
    const tocar = () => page.touchscreen.tap(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
    await page.waitForTimeout(100);
    await tocar();
    await page.waitForTimeout(100);
    await tocar();
    await estabilizarRadial(page.locator('.check-radial-menu'));
    await expect(page.locator('body > .check-radial-overlay')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toBeFocused();
    await tocar();
    await expect(page.locator('body > .check-radial-overlay')).toBeHidden();
    expect(await page.evaluate(() => window.__calInertAntes.every(([el, valor]) => el.inert === valor))).toBe(true);
    expect(page.url()).toBe(antes);
});
test('CAL-01.4: selecao explicita, painel integrado e navegacao', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
    await page.goto('/');
    const calendario = page.locator('#calendario-atual');
    const adicionar = page.locator('.check-calendario-adicionar');
    await expect(adicionar).toHaveCount(0);
    const dados = await page.evaluate(() => Object.fromEntries(['financeiro', 'estudo', 'rotina', 'compromisso', 'lembrete'].map(id => [id, window.CheckData.listar(id)])));
    for (const data of ['2026-12-01', '2026-12-09', '2026-12-31']) {
        const dia = calendario.locator(`[data-date="${data}"]`);
        const antes = await dia.boundingBox();
        const texto = await dia.textContent();
        await dia.tap();
        await expect(adicionar).toHaveCount(1);
        await expect(adicionar).toBeVisible();
        const r = await adicionar.boundingBox(), d = await dia.boundingBox();
        expect(d.width).toBe(antes.width); expect(d.height).toBe(antes.height);
        expect(await dia.textContent()).toBe(texto);
        const painel = calendario.locator('.check-calendario-status');
        const caixa = await painel.boundingBox();
        const titulo = await painel.locator('strong').first().boundingBox();
        expect(r.width).toBe(32); expect(r.height).toBe(32);
        expect(Math.abs(r.x + r.width / 2 - caixa.x - caixa.width / 2)).toBeLessThan(1);
        expect(r.y).toBeGreaterThanOrEqual(caixa.y);
        expect(Math.abs(titulo.y - r.y - r.height - 8)).toBeLessThan(1);
        expect(await adicionar.evaluate(el => getComputedStyle(el).position)).not.toBe('absolute');
        const toque = await adicionar.evaluate(el => {
            const s = getComputedStyle(el, '::before');
            return { largura: parseFloat(s.width), altura: parseFloat(s.height),
                fundo: s.backgroundColor, borda: s.borderTopWidth, sombra: s.boxShadow };
        });
        expect(toque.largura).toBeGreaterThanOrEqual(44);
        expect(toque.altura).toBeGreaterThanOrEqual(44);
        expect(toque.fundo).toBe('rgba(0, 0, 0, 0)');
        expect(toque.borda).toBe('0px'); expect(toque.sombra).toBe('none');
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.x + r.width).toBeLessThanOrEqual(page.viewportSize().width);
        const atingivel = await adicionar.evaluate(el => {
            const r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        });
        expect(atingivel).toBe(true);
        await adicionar.tap();
        await estabilizarRadial(page.locator('.check-radial-menu'));
        await expect(adicionar).toHaveCount(1);
        await expect(page.locator('body > .check-radial-overlay')).toBeVisible();
        await expect(page.getByRole('radiogroup', { name: 'Escolher módulo para o plano' })).toHaveCount(1);
        for (const opcao of await page.getByRole('radio').all()) await expect(opcao).toBeVisible();
        await expect(page.getByRole('radio')).toHaveCount(5);
        await expect(page.locator('.check-calendar-module-select option')).toHaveCount(5);
        await expect(dia).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('dialog:modal')).toHaveCount(0);
        await expect(page.locator('body')).not.toHaveClass(/pagina-meus-planos-ativa/);
        const id = await page.evaluate(data => window.CheckData.adicionar('financeiro', {
            titulo: 'Tarefa salva CAL-01.2', data, tipo: 'despesa', tipoLancamento: 'avista',
            valorCentavos: 100, pago: true, prioritaria: false
        }).id, data);
        await expect(adicionar).toHaveCount(1);
        await page.locator('.check-radial-backdrop').tap({position:{x:4,y:4}});
        await expect(page.locator('.check-radial-overlay')).toBeHidden();
        await dia.tap(); // CAL-01.5: data ocupada tambem permite novo plano.
        await expect(adicionar).toHaveCount(1);
        await adicionar.tap();
        await estabilizarRadial(page.locator('.check-radial-menu'));
        await expect(page.locator('body > .check-radial-overlay')).toBeVisible();
        await expect(page.getByRole('radiogroup', { name: 'Escolher módulo para o plano' })).toHaveCount(1);
        for (const opcao of await page.getByRole('radio').all()) await expect(opcao).toBeVisible();
        await expect(page.getByRole('radio')).toHaveCount(5);
        await expect(page.locator('.check-calendar-module-select option')).toHaveCount(5);
        await page.locator('.check-radial-backdrop').tap({position:{x:4,y:4}});
        await expect(page.locator('.check-radial-overlay')).toBeHidden();
        await dia.tap();
        await page.evaluate(id => window.CheckData.remover('financeiro', id), id);
        await expect(adicionar).toHaveCount(1);
    }
    await calendario.locator('.seta-proxima').tap();
    await expect(adicionar).toHaveCount(0);
    expect(await page.evaluate(() => Object.fromEntries(['financeiro', 'estudo', 'rotina', 'compromisso', 'lembrete'].map(id => [id, window.CheckData.listar(id)])))).toEqual(dados);
});

test('CAL-01.3: indicadores independentes e vencimento temporal sem remontar grade', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-09T10:30:00-04:00'));
    await page.goto('/');
    await page.evaluate(() => {
        for (const [data, horario, concluido] of [
            ['2026-12-08','09:00',false], ['2026-12-10','09:00',false],
            ['2026-12-09','10:00',false], ['2026-12-09','10:00',false],
            ['2026-12-09','11:00',false], ['2026-12-09','11:00',false],
            ['2026-12-11','09:00',true]
        ]) window.CheckData.adicionar('compromisso', { titulo: 'CAL-01.3 ' + horario,
            data, horario, local: '', concluido, prioritario: false });
    });
    const calendario = page.locator('#calendario-atual');
    const botao = page.locator('.check-calendario-adicionar');
    const pontos = dia => dia.evaluate(el => ['::before','::after'].map(p => {
        const s = getComputedStyle(el, p);
        return { visivel: !['none','normal'].includes(s.content), cor: s.backgroundColor,
            esquerda: parseFloat(s.left), largura: parseFloat(s.width), altura: parseFloat(s.height) };
    }));
    for (const [data, vermelho, verde] of [
        ['2026-12-08',true,false], ['2026-12-10',false,true],
        ['2026-12-09',true,true], ['2026-12-11',false,true], ['2026-12-12',false,false]
    ]) {
        const dia = calendario.locator(`[data-date="${data}"]`);
        await dia.tap();
        const [r, v] = await pontos(dia);
        expect(r.visivel).toBe(vermelho); expect(v.visivel).toBe(verde);
        for (const ponto of [r,v].filter(p => p.visivel)) {
            expect(ponto.largura).toBe(5); expect(ponto.altura).toBe(5);
        }
        if (vermelho) expect(r.cor).toBe('rgb(240, 107, 107)');
        if (verde) expect(v.cor).toBe('rgb(65, 237, 134)');
        if (vermelho && verde) {
            expect(v.esquerda - r.esquerda - r.largura).toBeCloseTo(4, 8);
            await expect(dia).toHaveAttribute('aria-label', /2 pendência.*2 tarefa\(s\) aberta\(s\) não vencida/);
        } else if (vermelho || verde) {
            const caixa = await dia.boundingBox();
            expect(Math.abs((vermelho ? r : v).esquerda - (caixa.width - 2) / 2)).toBeLessThan(1);
        }
        await expect(botao).toHaveCount(1);
    }
    const dia = calendario.locator('[data-date="2026-12-09"]');
    const original = await dia.elementHandle();
    await page.clock.setFixedTime(new Date('2026-12-09T11:01:00-04:00'));
    await page.evaluate(() => window.CheckClock.atualizar());
    expect(await dia.evaluate((el, original) => el === original, original)).toBe(true);
    const [r, v] = await pontos(dia);
    expect(r.visivel).toBe(true); expect(v.visivel).toBe(false);
    await expect(dia).toHaveAttribute('aria-label', /4 pendência/);
    await expect(calendario.locator('[data-date="2026-12-11"]')).not.toHaveClass(/tem-pendencia/);
});
for (const modulo of ['financeiro','estudo','rotina','compromisso','lembrete']) {
    test(`CAL-03.3: icone usa Ver detalhes sem formulario ${modulo}`, async ({ page }) => {
        const data = '2026-12-15';
        await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
        await page.goto('/');
        // O fluxo existente deve aceitar tambem uma data ja ocupada/concluida.
        await page.evaluate(data => window.CheckData.adicionar('financeiro', {
            titulo: 'Registro existente CAL-01.5', data, tipo: 'despesa', tipoLancamento: 'avista',
            valorCentavos: 100, pago: true, prioritaria: false
        }), data);
        const detalhes = {financeiro:'.card-financeiro',estudo:'.card-estudo',rotina:'.rotina-cabecalho',compromisso:'#painel-compromisso',lembrete:'.lembrete-cabecalho'};
        const estadoPainel = () => page.locator('.meus-planos-painel[data-painel="' + modulo + '"]').first().evaluate(el =>
            Array.from(el.querySelectorAll('select, input:not([type="hidden"])')).map(c => ({id:c.id,value:c.value,checked:c.checked})));
        await page.locator(detalhes[modulo] + ' .botao-detalhes').first().tap();
        await expect(page.locator('.meus-planos-painel[data-painel="' + modulo + '"]').first()).toBeVisible();
        const referencia = await estadoPainel();
        await page.evaluate(() => localStorage.removeItem('check-pagina-ativa'));
        await page.goto('/');
        await page.evaluate(() => {
            document.body.classList.remove('pagina-meus-planos-ativa');
            localStorage.removeItem('check-pagina-ativa');
            const abrir = window.CheckApp.abrirModulo;
            window.navegacoesCAL033 = [];
            window.CheckApp.abrirModulo = function (...args) {
                const camada = document.querySelector('.check-radial-overlay');
                window.navegacoesCAL033.push({args,fechado:camada.hidden,
                    fundoLiberado:[...document.body.children].filter(el => el !== camada).every(el => !el.inert)});
                return abrir.apply(this,args);
            };
        });
        const calendario = page.locator('#calendario-atual');
        await calendario.locator(`[data-date="${data}"]`).tap();
        const botao = page.locator('.check-calendario-adicionar');
        await expect(botao).toHaveCount(1);
        await expect(calendario.getByRole('button', { name: '+ Criar Plano', exact: true })).toHaveCount(0);
        await botao.tap();
        const seletor = page.locator('.check-calendar-module-select select');
        await expect(seletor.locator('option')).toHaveCount(5);
        await estabilizarRadial(page.locator('.check-radial-menu'));
        const nomes = { financeiro: 'Financeiro', estudo: 'Estudo', rotina: 'Rotina', compromisso: 'Compromisso', lembrete: 'Lembrete' };
        const opcao = page.locator('body > .check-radial-overlay')
            .getByRole('radio')
            .and(page.locator(`[data-modulo="${modulo}"]`));
        await expect(opcao).toHaveCount(1);
        await expect(opcao).toBeVisible();
        await expect(opcao).toHaveAccessibleName(new RegExp(`^${nomes[modulo]} - .+$`));
        await expect(opcao).toHaveAttribute('aria-checked', 'false');
        await expect(seletor).toHaveValue('');
        await expect(page.locator('.check-radial-confirmacao')).toHaveCount(0);
        await expect(page.getByRole('button', {name:'Continuar',exact:true})).toHaveCount(0);
        await opcao.tap();
        const modal = page.locator('dialog:modal');
        await expect(page.locator('.check-radial-overlay')).toBeHidden();
        await expect(page.locator('body')).toHaveClass(/pagina-meus-planos-ativa/);
        await expect(modal).toHaveCount(0);
        expect(await page.evaluate(() => window.navegacoesCAL033)).toEqual([{args:[modulo],fechado:true,fundoLiberado:true}]);
        expect(await estadoPainel()).toEqual(referencia);
        await expect(page.locator('.meus-planos-painel[data-painel="' + modulo + '"]').first()).toBeVisible();
    });
}

test('CAL-02.1: radial sem sobreposicao, SVGs originais, teclado e fechamento', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
    await page.goto('/');
    const calendario = page.locator('#calendario-atual');
    await calendario.locator('[data-date="2026-12-09"]').tap();
    const status = calendario.locator('.check-calendario-status');
    const toggle = page.locator('.check-calendario-adicionar');
    const titulo = await status.locator('strong').first().elementHandle();
    const posicaoOriginal = await status.boundingBox();
    await toggle.tap();
    const menu = page.locator('.check-radial-menu');
    await estabilizarRadial(menu);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const dimensoes = await menu.boundingBox();
    expect(dimensoes.height).toBe(290); expect(dimensoes.width).toBeLessThanOrEqual(290);
    const centro = await toggle.evaluate(el => {
        const r = el.getBoundingClientRect(), css = getComputedStyle(el);
        const matriz = new DOMMatrixReadOnly(css.transform);
        return {largura:el.offsetWidth,altura:el.offsetHeight,
            centroX:r.left + r.width / 2,centroY:r.top + r.height / 2,
            rotacao:(Math.atan2(matriz.b, matriz.a) * 180 / Math.PI + 360) % 360};
    });
    expect(centro.largura).toBe(32); expect(centro.altura).toBe(32);
    expect(centro.rotacao).toBe(315);
    expect(Math.abs(centro.centroX - dimensoes.x - dimensoes.width / 2)).toBeLessThan(1);
    expect(Math.abs(centro.centroY - dimensoes.y - dimensoes.height / 2)).toBeLessThan(1);
    const data = await status.locator('strong').first().boundingBox();
    expect(await status.boundingBox()).toEqual(posicaoOriginal);
    expect(await status.locator('strong').first().evaluate((el, anterior) => el === anterior, titulo)).toBe(true);
    const nomes = ['Financeiro','Estudo','Rotina','Compromisso','Lembrete'];
    const cores = ['#007C38','#14B961','#25D979','#39DC83','#8AF5B8'];
    for (let i = 0; i < nomes.length; i++) {
        const botao = menu.getByRole('radio', { name:new RegExp('^'+nomes[i]+' - ') });
        await expect(botao).toBeVisible();
        const geometria = await botao.evaluate(el => {
            const s = getComputedStyle(el), r = el.getBoundingClientRect();
            return { largura:parseFloat(s.width), altura:parseFloat(s.height), x:r.x, y:r.y,
                direita:r.right, base:r.bottom, cor:el.style.getPropertyValue('--radial-color'),
                svg:el.querySelector('svg').outerHTML };
        });
        expect(geometria.largura).toBe(44); expect(geometria.altura).toBe(44);
        expect(geometria.x).toBeGreaterThanOrEqual(dimensoes.x);
        expect(geometria.direita).toBeLessThanOrEqual(dimensoes.x + dimensoes.width);
        expect(geometria.y).toBeGreaterThanOrEqual(dimensoes.y);
        expect(geometria.base).toBeLessThanOrEqual(page.viewportSize().height);
        expect(geometria.cor).toBe(cores[i]);
        const original = page.locator('#navegacao-global .botao-menu').filter({hasText:nomes[i]}).locator(':scope > svg');
        const forma = svg => [svg,...svg.querySelectorAll('*')].filter(n=>!n.closest('defs')).map(n=>[n.localName,...['viewBox','x','y','width','height','d','cx','cy','r','rx','ry','points','transform','stroke-width','stroke-linecap','stroke-linejoin'].map(a=>n.getAttribute(a))]);
        expect(await botao.locator(':scope > svg').evaluate(forma)).toEqual(await original.evaluate(forma));
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    await expect(page.getByRole('button', {name:'Continuar',exact:true})).toHaveCount(0);
    await expect(page.locator('.check-radial-confirmacao')).toHaveCount(0);
    await toggle.focus(); await toggle.press('End');
    await expect(menu.getByRole('radio', {name:/^Lembrete - /})).toBeFocused();
    await expect(menu.getByRole('radio', {name:/^Lembrete - /})).toHaveAttribute('aria-checked','false');
    await expect(page.locator('dialog:modal')).toHaveCount(0);
    await page.keyboard.press('Escape'); await estabilizarRadial(menu);
    await expect(toggle).toBeFocused(); await expect(toggle).toHaveAttribute('aria-expanded','false');
    await expect(page.locator('.check-radial-overlay')).toBeHidden();
    expect(await status.boundingBox()).toEqual(posicaoOriginal);
    expect(await menu.locator('.check-radial-item').evaluateAll(els => els.every(el => el.disabled && el.tabIndex === -1 && el.getAttribute('aria-hidden') === 'true'))).toBe(true);
    await toggle.tap(); await estabilizarRadial(menu);
    await page.evaluate(() => window.CheckApp.retornoInterface.fecharMenu());
    await estabilizarRadial(menu); await expect(toggle).toBeFocused();
    await toggle.tap(); await estabilizarRadial(menu);
    const resumo = await status.locator('p').first().textContent();
    await page.locator('.check-radial-backdrop').tap({position:{x:4,y:4}});
    await expect(page.locator('.check-radial-overlay')).toBeHidden();
    await calendario.locator('.calendario-ano').tap();
    const ano = calendario.getByRole('spinbutton', {name:'Selecionar ano entre 1900 e 2100'});
    await ano.fill('2027'); await ano.press('Enter');
    await expect(menu).toHaveCount(0); await expect(toggle).toHaveCount(0);
    await expect(status.locator('p').first()).toHaveText(resumo);
    await calendario.locator('[data-date="2027-12-09"]').tap();
    await expect(toggle).toHaveCount(1);
    await toggle.tap(); await estabilizarRadial(menu);
    await page.locator('.check-radial-backdrop').tap({position:{x:4,y:4}});
    await expect(page.locator('.check-radial-overlay')).toBeHidden();
    await calendario.locator('.seta-proxima').tap();
    await expect(menu).toHaveCount(0); await expect(toggle).toHaveCount(0);
});

test('CAL-02.1: movimento reduzido e largura interna recalculada sem duplicacao', async ({ page }) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
    await page.goto('/');
    const calendario = page.locator('#calendario-atual');
    await calendario.locator('[data-date="2026-12-09"]').tap();
    const toggle = page.locator('.check-calendario-adicionar');
    await toggle.tap();
    const menu = page.locator('.check-radial-menu');
    await expect(menu.getByRole('radio')).toHaveCount(5);
    for (const largura of [350, 375, 400]) {
        await page.setViewportSize({width:largura,height:page.viewportSize().height});
        await expect.poll(() => menu.evaluate(el => parseFloat(el.style.getPropertyValue('--radial-radius')) === Math.max(0,Math.min(110,(el.clientWidth - 78)/2)))).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(largura);
    }
    expect(await menu.evaluate(el => [el,...el.querySelectorAll('button, .check-radial-ray')].every(n => getComputedStyle(n).transitionDuration === '0s'))).toBe(true);
    await toggle.tap(); await expect(page.locator('.check-radial-overlay')).toBeHidden(); await toggle.tap();
    await expect(menu.getByRole('radio')).toHaveCount(5);
    await expect(page.locator('.check-radial-overlay select')).toHaveCount(1);
});

test('CAL-02.2: branco selecionado, Compromisso completo, simbolo centrado e cinco raios', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
    await page.goto('/');
    const calendario = page.locator('#calendario-atual');
    await calendario.locator('[data-date="2026-12-09"]').tap();
    const toggle = page.locator('.check-calendario-adicionar');
    await toggle.tap();
    const menu = page.locator('.check-radial-menu');
    await estabilizarRadial(menu);
    const raios = menu.locator('.check-radial-ray');
    await expect(raios).toHaveCount(5);
    expect(await raios.evaluateAll(els => els.every(el => {
        const s = getComputedStyle(el), indice = Number(el.style.getPropertyValue('--radial-index'));
        const raio = parseFloat(el.parentElement.style.getPropertyValue('--radial-radius'));
        return el.getAttribute('aria-hidden') === 'true' && !el.hasAttribute('tabindex') &&
            s.pointerEvents === 'none' && s.zIndex === '0' && s.opacity === '0.85' &&
            el.style.getPropertyValue('--radial-angle') === (-90 + indice * 72) + 'deg' &&
            parseFloat(s.width) === Math.max(0, raio - 48) &&
            s.transitionDelay.split(',').every(delay => parseFloat(delay) === indice * 0.045);
    }))).toBe(true);
    // Este ensaio isola o visual; a navegacao real dos cinco paineis e coberta na CAL-03.3.
    await page.evaluate(() => {
        window.__calVisualNavegacoes = [];
        window.CheckApp.abrirModulo = (...args) => window.__calVisualNavegacoes.push(args);
        window.__calInspecionarPreenchimento = svg => [svg, ...svg.querySelectorAll(
            'svg, g, path, rect, circle, polygon, ellipse, line, polyline'
        )].map(el => {
            const origemEfetiva = atributo => {
                let origem = el;
                while (origem !== svg.parentElement && !origem.hasAttribute(atributo)) origem = origem.parentElement;
                const valor = origem === svg.parentElement ? null : origem.getAttribute(atributo);
                return { valor, dinamica: valor === 'currentColor' || /var\(\s*--cal-icon-paint(?:\s*[,)]|\s*$)/.test(valor || '') };
            };
            const fill = origemEfetiva('fill'), stroke = origemEfetiva('stroke');
            const css = getComputedStyle(el);
            return {tag:el.localName,atributo:el.getAttribute('fill'),
                herdado:fill.valor, dinamico:fill.dinamica,
                // tema-dark.css: .rotina-status-svg aplica fill: currentColor,
                // herdado pelos elementos do SVG interno do Compromisso.
                preenchimentoPorCss:el.matches('svg.rotina-status-svg, svg.rotina-status-svg *'),
                computado:css.fill,cor:css.color,
                traco:{herdado:stroke.valor,dinamico:stroke.dinamica,computado:css.stroke}};
        });
    });
    const nomes = ['Financeiro','Estudo','Rotina','Compromisso','Lembrete'];
    for (const nome of nomes) {
        if (!(await menu.evaluate(el => el.classList.contains('is-open')))) {
            await toggle.tap(); await estabilizarRadial(menu);
        }
        const opcao = menu.getByRole('radio', {name:new RegExp('^'+nome+' - ')});
        await expect(menu.locator('.is-selected')).toHaveCount(0);
        const estrutura = await opcao.evaluate(el => {
            const svg = el.querySelector('svg'), detalhe = svg.querySelector('svg');
            const original = [...document.querySelectorAll('#navegacao-global .botao-menu')]
                .find(botao => botao.textContent.trim() === el.getAttribute('aria-label').split(' - ')[0]).querySelector(':scope > svg');
            let interno = null;
            if (detalhe) {
                const s = getComputedStyle(detalhe), r = detalhe.getBoundingClientRect(), externo = svg.getBoundingClientRect();
                interno = {viewBox:detalhe.getAttribute('viewBox'),width:detalhe.getAttribute('width'),height:detalhe.getAttribute('height'),
                    integro:s.transform === 'none' && r.width > 0 && r.height > 0 && r.left >= externo.left && r.right <= externo.right && r.top >= externo.top && r.bottom <= externo.bottom};
            }
            function geometria(no) {
                const copia=no.cloneNode(true);
                copia.querySelectorAll('linearGradient[id^="check-cal-indicador-misto-"]').forEach(g=>g.parentElement.remove());
                [copia,...copia.querySelectorAll('*')].forEach(n=>{n.removeAttribute('fill');n.removeAttribute('stroke');n.removeAttribute('aria-hidden');n.removeAttribute('focusable');n.removeAttribute('style');});
                return copia.outerHTML;
            }
            return {original:geometria(original),radial:geometria(svg),interno,
                preenchimentoOriginal:window.__calInspecionarPreenchimento(original),
                preenchimentoRadial:window.__calInspecionarPreenchimento(svg)};
        });
        expect(estrutura.radial).toBe(estrutura.original);
        // A pintura mudou intencionalmente; geometria e fill none continuam contratos.
        expect(estrutura.preenchimentoRadial.map(i=>[i.tag,i.computado==='none'])).toEqual(estrutura.preenchimentoOriginal.map(i=>[i.tag,i.computado==='none']));
        await opcao.evaluate(el => {
            window.__calVisualSelecionado = null;
            // criarBotao registrou o handler de selecao antes deste listener once.
            el.addEventListener('click', () => {
                const svg = el.querySelector(':scope > svg'), detalhe = svg.querySelector('svg');
                const financeiro = el.parentElement.querySelector('.check-radial-item');
                window.__calVisualSelecionado = {checked:el.getAttribute('aria-checked'),
                    selecionado:el.classList.contains('is-selected'),cor:getComputedStyle(svg).color,
                    financeiro:getComputedStyle(financeiro.querySelector('svg')).color,
                    preenchimento:window.__calInspecionarPreenchimento(svg),
                    branco:detalhe ? ['rect','circle'].every(tag => getComputedStyle(detalhe.querySelector(tag)).fill === 'rgb(48, 59, 54)') : null};
            }, {once:true});
        });
        await opcao.tap();
        const visual = await page.evaluate(() => window.__calVisualSelecionado);
        expect(visual).not.toBeNull(); expect(visual.selecionado).toBe(true);
        expect(visual.checked).toBe('true'); expect(visual.cor).toBe('rgb(48, 59, 54)');
        expect(visual.preenchimento).toHaveLength(estrutura.preenchimentoOriginal.length);
        for (const [indice, item] of visual.preenchimento.entries()) {
            const original = estrutura.preenchimentoOriginal[indice];
            expect(item.tag).toBe(original.tag);
            if (original.computado === 'none') {
                expect(item.computado).toBe('none');
            } else {
                expect(item.computado).toBe(item.dinamico || item.preenchimentoPorCss
                    ? 'rgb(48, 59, 54)' : original.computado);
            }
            if (original.traco.computado === 'none') {
                expect(item.traco.computado).toBe('none');
            } else {
                expect(item.traco.computado).toBe(item.traco.dinamico ? 'rgb(48, 59, 54)' : original.traco.computado);
            }
        }
        if (nome !== 'Financeiro') expect(visual.financeiro).toBe('rgb(48, 59, 54)');
        if (nome === 'Compromisso') {
            expect(estrutura.interno).toEqual({viewBox:'0 0 8 22',width:'5.4545',height:'15',integro:true});
            expect(visual.branco).toBe(true);
        }
        await expect(page.locator('body > .check-radial-overlay')).toBeHidden();
        expect(await page.evaluate(() => window.__calVisualNavegacoes)).toEqual(
            ['financeiro','estudo','rotina','compromisso','lembrete'].slice(0, nomes.indexOf(nome) + 1).map(id => [id]));
        await expect(page.locator('dialog:modal')).toHaveCount(0);
    }
    async function conferirCentro() {
        const r = await toggle.boundingBox();
        const simbolo = await toggle.locator('path').boundingBox();
        expect(Math.abs(simbolo.x + simbolo.width / 2 - r.x - r.width / 2)).toBeLessThan(1);
        expect(Math.abs(simbolo.y + simbolo.height / 2 - r.y - r.height / 2)).toBeLessThan(1);
        expect(await toggle.evaluate(el => ({width:el.offsetWidth,height:el.offsetHeight}))).toEqual({width:32,height:32});
    }
    await conferirCentro();
    await toggle.tap(); await estabilizarRadial(menu);
    await conferirCentro();
    await toggle.tap(); await estabilizarRadial(menu);
    expect(await raios.evaluateAll(els => els.every(el => getComputedStyle(el).opacity === '0'))).toBe(true);
    await toggle.tap(); await estabilizarRadial(menu);
    await expect(raios).toHaveCount(5);
});

test('CAL-02.3: sobreposicao sem reflow, fundo bloqueado, limites e retorno preservados', async ({ page }, testInfo) => {
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
    await page.goto('/');
    const calendario = page.locator('#calendario-atual');
    await calendario.locator('[data-date="2026-12-09"]').tap();
    const toggle = page.locator('.check-calendario-adicionar');
    await toggle.scrollIntoViewIfNeeded();
    const geometria = () => page.evaluate(() => {
        const caixa = seletor => {
            const r = document.querySelector(seletor).getBoundingClientRect();
            return {x:r.x,y:r.y,width:r.width,height:r.height};
        };
        return {painel:caixa('.check-calendario-status'), grade:caixa('#calendario-atual .calendario-dias'),
            calendario:caixa('#calendario-atual'), altura:document.documentElement.scrollHeight,
            x:scrollX,y:scrollY};
    });
    const antes = await geometria();
    await toggle.tap();
    const camada = page.locator('body > .check-radial-overlay');
    const menu = camada.locator('.check-radial-menu');
    const fundo = camada.locator('.check-radial-backdrop');
    const centro = await toggle.boundingBox();
    // Toques nativos repetidos na abertura nao devem gerar outra instancia/handler.
    await page.touchscreen.tap(centro.x + centro.width / 2, centro.y + centro.height / 2);
    await page.touchscreen.tap(centro.x + centro.width / 2, centro.y + centro.height / 2);
    await estabilizarRadial(menu);
    await expect(camada).toHaveCount(1); await expect(camada).toBeVisible();
    expect(await geometria()).toEqual(antes);
    expect(await fundo.evaluate(el => {
        const s = getComputedStyle(el);
        return {opacity:s.opacity,blur:s.backdropFilter || s.webkitBackdropFilter,pointer:s.pointerEvents};
    })).toEqual({opacity:'1',blur:'blur(3px)',pointer:'auto'});
    expect(await camada.evaluate(el => [...document.body.children].filter(n => n !== el).every(n => n.inert))).toBe(true);
    await toggle.focus(); await page.keyboard.press('Shift+Tab');
    await expect(camada.getByRole('radio', {name:/^Lembrete - /})).toBeFocused();
    for (const controle of await camada.locator('.check-radial-item, .check-radial-toggle').all()) {
        const r = await controle.boundingBox();
        expect(r.x).toBeGreaterThanOrEqual(8); expect(r.y).toBeGreaterThanOrEqual(8);
        expect(r.x + r.width).toBeLessThanOrEqual(page.viewportSize().width - 8);
        expect(r.y + r.height).toBeLessThanOrEqual(page.viewportSize().height - 8);
    }
    const diagnosticarBackdrop = process.env.CAL_BACKDROP_DIAGNOSTICO === '1';
    if (diagnosticarBackdrop) await camada.evaluate(el => {
        const eventos = [], ouvintes = [];
        window.__calEventosBackdrop = eventos;
        window.__calFaseBackdrop = 'gesto-cdp';
        for (const tipo of ['touchstart','touchmove','touchend','touchcancel',
            'pointerdown','pointerup','pointercancel','click']) {
            const ouvir = evento => {
                const ponto = evento.changedTouches ? evento.changedTouches[0] : evento;
                const registro = {tipo,fase:window.__calFaseBackdrop,
                    alvo:evento.target.getAttribute?.('class'),cancelavel:evento.cancelable,
                    confiavel:evento.isTrusted,defaultPrevented:evento.defaultPrevented,
                    toques:evento.touches?.length,x:ponto?.clientX,y:ponto?.clientY,
                    aberto:el.classList.contains('is-open'),oculto:el.hidden};
                eventos.push(registro);
                queueMicrotask(() => Object.assign(registro, {
                    defaultPrevented:evento.defaultPrevented,
                    abertoApos:el.classList.contains('is-open'),ocultoApos:el.hidden,
                    scrollX:window.scrollX,scrollY:window.scrollY
                }));
            };
            el.addEventListener(tipo, ouvir, {capture:true,passive:true});
            ouvintes.push([tipo,ouvir]);
        }
        window.__calRemoverInstrumentacaoBackdrop = () => {
            for (const [tipo,ouvir] of ouvintes) el.removeEventListener(tipo, ouvir, true);
        };
    });
    try {
        const cdp = await page.context().newCDPSession(page);
        try {
            await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:4,y:180}]});
            await cdp.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:[{x:4,y:100}]});
            await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
            expect(await geometria()).toEqual(antes);
            await expect(camada).toBeVisible(); await expect(menu).toHaveClass(/is-open/);
            // Diagnostico do alvo real, sem substituir o toque por evento artificial.
            expect(await fundo.evaluate(el => {
                const r = el.getBoundingClientRect();
                const atingido = document.elementFromPoint(r.left + 4, r.top + 4);
                return {backdrop:atingido === el,descendente:el.contains(atingido)};
            })).toEqual({backdrop:true,descendente:true});
            const caixa = await fundo.boundingBox();
            expect(caixa).not.toBeNull();
            const x = caixa.x + 4, y = caixa.y + 4;
            if (diagnosticarBackdrop) await page.evaluate(() => { window.__calFaseBackdrop = 'toque-nativo'; });
            await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x,y}]});
            await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
            await expect(camada).toBeHidden(); await expect(toggle).toBeFocused();
        } finally { await cdp.detach(); }
    } finally {
        if (diagnosticarBackdrop) {
            const diagnostico = await page.evaluate(() => {
                window.__calRemoverInstrumentacaoBackdrop();
                return window.__calEventosBackdrop;
            });
            await testInfo.attach('cal-backdrop-eventos', {
                body:Buffer.from(JSON.stringify(diagnostico,null,2)),contentType:'application/json'
            });
        }
    }
    expect(await geometria()).toEqual(antes);
    expect(await calendario.evaluate(el => el.closest('[inert]'))).toBeNull();
    await toggle.tap(); await estabilizarRadial(menu);
    await page.evaluate(() => window.CheckApp.retornoInterface.fecharMenu());
    await expect(camada).toBeHidden(); await expect(toggle).toBeFocused();
    expect(await geometria()).toEqual(antes);
    await expect(page.locator('body')).not.toHaveClass(/pagina-meus-planos-ativa/);
    await expect(page.locator('dialog:modal')).toHaveCount(0);
});

for (const tecla of ['Enter','Space']) {
    test(`CAL-03.2: teclado percorre sem navegar e ${tecla} confirma o icone focalizado`, async ({page}) => {
        await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
        await page.goto('/');
        await page.locator('#calendario-atual [data-date="2026-12-09"]').tap();
        const toggle = page.locator('.check-calendario-adicionar'); await toggle.tap();
        const camada = page.locator('.check-radial-overlay'), menu = camada.locator('.check-radial-menu');
        await estabilizarRadial(menu);
        await expect(camada.locator('.is-selected')).toHaveCount(0);
        await expect(page.getByRole('button',{name:'Continuar',exact:true})).toHaveCount(0);
        await expect(page.locator('.check-radial-confirmacao')).toHaveCount(0);
        await toggle.press('Home'); await page.keyboard.press('ArrowRight');
        const estudo = menu.getByRole('radio',{name:/^Estudo - /});
        await expect(estudo).toBeFocused(); await expect(estudo).toHaveAttribute('aria-checked','false');
        await expect(page.locator('dialog:modal')).toHaveCount(0);
        await page.keyboard.press(tecla);
        await expect(camada).toBeHidden();
        await expect(page.locator('body')).toHaveClass(/pagina-meus-planos-ativa/);
        await expect(page.locator('dialog:modal')).toHaveCount(0);
        await expect(page.locator('.meus-planos-painel[data-painel="estudo"]').first()).toBeVisible();
        await expect(page.getByRole('button',{name:/^Ver pendências de /})).toHaveCount(0);
    });
}

 test('CAL-03.3: toque sem anel externo e foco de teclado preservado', async ({page}) => {
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));
    await page.goto('/');
    await page.locator('#calendario-atual [data-date="2026-12-09"]').tap();
    const toggle = page.locator('.check-calendario-adicionar');
    await toggle.tap(); await estabilizarRadial(page.locator('.check-radial-menu'));
    expect(await toggle.evaluate(el => getComputedStyle(el).outlineStyle)).toBe('none');
    await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    await expect(toggle).toBeFocused();
    expect(await toggle.evaluate(el => el.matches(':focus-visible'))).toBe(true);
    expect(await toggle.evaluate(el => ({style:getComputedStyle(el).outlineStyle,width:getComputedStyle(el).outlineWidth}))).toEqual({style:'solid',width:'2px'});
});

test('CAL-04.3: estados radiais preservam botoes, SVGs e geometria', async ({page},info) => {
 test.skip(!['Mobile-360','Mobile-390'].includes(info.project.name),'Mobile autorizado');
 await page.clock.setFixedTime(new Date('2026-12-09T12:00:00-04:00'));await page.goto('/');
 const cal=page.locator('#calendario-atual'); await cal.locator('[data-date="2026-12-08"]').tap();
 await expect(cal.locator('.check-calendario-indicador')).toHaveCount(0);
 const plus=cal.locator('.check-calendario-adicionar'), antes=await plus.boundingBox();
 await page.evaluate(()=>{
  const original=CheckData;window.registrosCal042={};
  window.CheckData=Object.assign({},original,{listar:m=>window.registrosCal042[m]||[]});
 });
 async function aplicar(modulos,misto=false,normal=false){await page.evaluate(({modulos,misto,normal})=>{
  window.registrosCal042=Object.fromEntries(modulos.map(m=>{
   const r={titulo:m,tipo:m==='estudo'?'atividade':'despesa',data:'2026-12-08',dataPrazo:'2026-12-08',horario:'09:00',pago:normal,concluida:normal,concluido:normal};
   return [m,misto?[r,{...r,pago:true,concluida:true,concluido:true}]:[r]];
  }));window.dispatchEvent(new CustomEvent('check:dados-alterados',{detail:{modulo:'calendario'}}));
 },{modulos,misto,normal});}
 await plus.tap();const menu=page.locator('.check-radial-menu');await estabilizarRadial(menu);
 const indicadores=menu.locator('.check-radial-item');await expect(indicadores).toHaveCount(5);
 await expect(indicadores.first()).toHaveAttribute('data-estado','ausente');
 await indicadores.evaluateAll(ns=>{window.botoesCal043=ns;window.svgsCal043=ns.map(n=>n.querySelector('svg'));});
 // CAL-04.3.3: estilos computados + hit-test + geometria, nao somente declaracoes.
 async function conferirSombra(indice, cor, alphaMinimo = 0) {
  const botao=indicadores.nth(indice);
  await expect.poll(()=>botao.evaluate((n,{cor,alphaMinimo})=>{
   const c=getComputedStyle(n),r=n.getBoundingClientRect();
   const partes=c.boxShadow.split(/,(?![^()]*\))/);
   const externa=partes.find(p=>!p.includes('inset')&&p.includes(cor));
   const canais=externa&&externa.match(/rgba?\(([^)]+)\)/);
   const alpha=canais ? (canais[1].split(',').length===4 ? Number(canais[1].split(',')[3]) : 1) : 0;
   return Boolean(externa)&&alpha>=alphaMinimo&&externa.includes('8px')&&c.visibility==='visible'&&Number(c.opacity)>0&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  },{cor,alphaMinimo})).toBe(true);
 }
 const caixasAntes=await indicadores.evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}));
 const conferirTinta = async () => expect(await indicadores.evaluateAll(ns =>
  ns.every(n => getComputedStyle(n).color === 'rgb(48, 59, 54)' &&
   [...n.querySelectorAll('svg')].every(svg => getComputedStyle(svg).color === 'rgb(48, 59, 54)'))
 )).toBe(true);
 await conferirTinta();
 await conferirSombra(0,'16, 61, 50');
 await aplicar(['financeiro'],false,true);await expect(indicadores.nth(0)).toHaveAttribute('data-estado','normal');
 await conferirTinta();
 expect(await indicadores.first().evaluate(n=>getComputedStyle(n).backgroundImage)).toContain('128, 203, 164');
 await conferirSombra(0,'16, 61, 50');
 await aplicar(['financeiro','estudo'],false,true);await expect(indicadores.nth(1)).toHaveAttribute('data-estado','normal');
 await aplicar(['rotina']);await expect(indicadores.nth(2)).toHaveAttribute('data-estado','atrasado');
 await conferirTinta();
 expect(await indicadores.nth(2).evaluate(n=>getComputedStyle(n).backgroundImage)).toContain('239, 200, 205');
 await conferirSombra(2,'16, 61, 50');
 await aplicar(['rotina'],true);await expect(indicadores.nth(2)).toHaveAttribute('data-estado','misto');
 // NEO-AJUSTE-04 substitui o halo neon por dois relevos internos e duas sombras externas.
 await expect.poll(()=>indicadores.nth(2).evaluate(n=>{
  const sombras=getComputedStyle(n).boxShadow.split(/,(?![^()]*\))/);
  return sombras.length===4 && sombras.slice(0,2).every(s=>s.includes('inset')) &&
   sombras.slice(2).every(s=>!s.includes('inset'));
 })).toBe(true);
 const halo=await indicadores.nth(2).evaluate(n=>{
  const c=getComputedStyle(n),pseudo=getComputedStyle(n,'::after'),r=n.getBoundingClientRect();
  const sombras=c.boxShadow.split(/,(?![^()]*\))/).map(parte=>{
   const inset = /\binset\b/.test(parte);
   const medidas = parte.replace(/rgba?\([^)]*\)/g,'').replace(/\binset\b/g,'').trim().split(/\s+/);
   if (medidas.length !== 4 || medidas.some(valor => !/^-?(?:\d+(?:\.\d+)?|\.\d+)px$/.test(valor))) {
    throw new Error('Sombra computada com medidas inesperadas: ' + parte);
   }
   return {inset, medidas:medidas.map(valor => Number(valor.slice(0,-2)))};
  });
  let recorte=false;
  for(let p=n;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(['hidden','clip','scroll','auto'].includes(s.overflowX)||['hidden','clip','scroll','auto'].includes(s.overflowY))recorte=true;}
  const matriz=new DOMMatrixReadOnly(c.transform);
  return {sombras,conteudo:pseudo.content,gradiente:c.backgroundImage,
   rotacao:Math.atan2(matriz.b,matriz.a)*180/Math.PI,recorte,
   atingivel:n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
 });
 expect(halo.sombras).toEqual([{inset:true,medidas:[-2,0,3,0]},{inset:true,medidas:[2,0,4,0]},
  {inset:false,medidas:[-3,0,7,0]},{inset:false,medidas:[3,0,8,0]}]);
 expect(halo.conteudo).toBe('none');expect(halo.rotacao).toBeCloseTo(45,3);
 expect(halo.gradiente).toContain('0deg');expect(halo.gradiente).toContain('128, 203, 164');expect(halo.gradiente).toContain('239, 200, 205');
 expect(halo.gradiente.match(/50%/g)).toHaveLength(2);
 expect(halo.recorte).toBe(false);expect(halo.atingivel).toBe(true);
 expect(await indicadores.evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}))).toEqual(caixasAntes);
 // Selecao mantem tinta escura sobre a superficie perolada, sem disparar navegacao.
 const selecao=await indicadores.nth(2).evaluate(n=>{n.classList.add('is-selected');try{return getComputedStyle(n.querySelector('svg')).color;}finally{n.classList.remove('is-selected');}});
 expect(selecao).toBe('rgb(48, 59, 54)');

 const ordem=['financeiro','estudo','rotina','compromisso','lembrete'];await aplicar(ordem,true);
 await conferirTinta();
 expect(await indicadores.evaluateAll(ns=>ns.map(n=>n.dataset.modulo))).toEqual(ordem);
 expect(await indicadores.evaluateAll(ns=>ns.every((n,i)=>n===window.botoesCal043[i]&&n.querySelector('svg')===window.svgsCal043[i]&&!n.disabled&&n.getAttribute('aria-label').includes('com e sem atraso')))).toBe(true);
 const gradientes=menu.locator('linearGradient[id^="check-cal-indicador-misto-"]');await expect(gradientes).toHaveCount(5);
 expect(await gradientes.evaluateAll(ns=>new Set(ns.map(n=>n.id)).size)).toBe(5);
 expect(await gradientes.evaluateAll(ns=>ns.every(g=>g.getAttribute('gradientUnits')==='userSpaceOnUse'&&Number(g.getAttribute('x2'))-Number(g.getAttribute('x1'))===Number(g.getAttribute('y1'))-Number(g.getAttribute('y2'))))).toBe(true);
 expect(await gradientes.first().locator('stop').evaluateAll(ns=>ns.map(n=>[n.getAttribute('offset'),n.getAttribute('stop-color')]))).toEqual([['0%','#41ed86'],['42%','#41ed86'],['50%','#17221d'],['58%','#f06b6b'],['100%','#f06b6b']]);
 expect(await menu.locator('.check-radial-item').first().evaluate(n=>getComputedStyle(n).backgroundImage.includes('0deg'))).toBe(true);
 await aplicar(ordem,true);await expect(gradientes).toHaveCount(5);
 await expect(page.locator('.check-calendario-indicador,.check-calendario-indicadores')).toHaveCount(0);
 await page.keyboard.press('Escape');await expect(plus).toBeVisible();
 const depois=await plus.boundingBox();expect(depois).toEqual(antes);
 expect(await cal.locator('.check-calendario-status').evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBe(true);
});
