// Somente testes de heap Chromium: evitar UtilityScript na consulta/polling.
const { expect } = require('@playwright/test');
async function avaliar(cdp, expression) {
    const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error('Consulta CDP de navegacao falhou: ' + r.exceptionDetails.text);
    return r.result.value;
}
async function navegarHeap(page, cdp, paineis, acao = 'tap') {
    if (!['tap', 'click'].includes(acao)) throw Error('Entrada nativa invalida');
    for (const painel of paineis) {
        let ponto;
        await expect.poll(async () => {
            ponto = await avaliar(cdp, `(async () => {
                const bs = [...document.querySelectorAll('#navegacao-global .botao-menu')].filter(b => b.querySelector('.botao-texto')?.textContent.trim() === ${JSON.stringify(painel.nome)});
                if (bs.length !== 1) throw Error('Botao ausente ou ambiguo');
                const b = bs[0];
                b.scrollIntoView({ block:'nearest', inline:'nearest', behavior:'instant' });
                const a = b.getBoundingClientRect();
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                const z = b.getBoundingClientRect(), s = getComputedStyle(b);
                if (!b.isConnected || b.matches(':disabled') || b.closest('[inert],[aria-disabled="true"]') ||
                    s.visibility !== 'visible' || s.display === 'none' || s.pointerEvents === 'none' || Number(s.opacity) === 0 ||
                    !z.width || !z.height || a.x !== z.x || a.y !== z.y || a.width !== z.width || a.height !== z.height) return null;
                const x=z.x+z.width/2, y=z.y+z.height/2;
                if (x<0 || y<0 || x>=innerWidth || y>=innerHeight || !b.contains(document.elementFromPoint(x,y))) return null;
                return {x,y};
            })()`);
            return !!ponto;
        }, { timeout: 5000, message: 'Botao visivel, estavel, habilitado e atingivel: ' + painel.nome }).toBe(true);
        if (acao === 'tap') await page.touchscreen.tap(ponto.x, ponto.y);
        else await page.mouse.click(ponto.x, ponto.y);
        // Mesma assercao funcional dos cenarios originais, sem reduzir tolerancia.
        await expect.poll(() => avaliar(cdp, `(() => {
            const e=document.querySelector(${JSON.stringify(painel.seletor)});
            if (!e || !e.parentElement) return false;
            return Math.abs(e.getBoundingClientRect().left-e.parentElement.getBoundingClientRect().left)<5 && Number(getComputedStyle(e).opacity)>.98;
        })()`)).toBe(true);
    }
}
module.exports = { navegarHeap };
