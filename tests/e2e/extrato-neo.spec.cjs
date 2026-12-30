const {test, expect} = require('@playwright/test');

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const anexo = {nome:'neo.png', tipo:'image/png', dados:'data:image/png;base64,' + png};
const titulo = 'Título extenso para conferir integralidade acessível sem sobrepor o valor monetário no cartão do Extrato';

for (const tipo of ['receita', 'despesa']) {
    for (const comprovante of ['valido', 'ausente', 'incompativel']) {
        test('NEO-EXTRATO: ' + tipo + ' / ' + comprovante, async ({page}, info) => {
            test.skip(!['Mobile-360', 'Mobile-390'].includes(info.project.name), 'Escopo Mobile');
            await page.clock.setFixedTime(new Date('2026-12-12T12:00:00-04:00'));
            await page.goto('/');
            await page.waitForFunction(() => window.CheckData && window.CheckClock);
            const id = await page.evaluate(({tipo, comprovante, anexo, titulo}) => {
                const registro = CheckData.adicionar('financeiro', {
                    titulo, tipo, tipoLancamento:tipo === 'despesa' ? 'parcelado' : 'avista',
                    ...(tipo === 'despesa' ? {grupoParcelamentoId:'neo-extrato', numeroParcela:2,
                        quantidadeParcelas:3, diaVencimentoOriginal:12} : {}),
                    valorCentavos:98765432100, data:'2026-12-12', pago:true, prioritaria:false,
                    comprovante:comprovante === 'valido' ? anexo : null
                });
                // Mesmo fixture legado dos testes existentes: nao submeter anexo invalido a API de cadastro.
                if (comprovante === 'incompativel') {
                    const dados = JSON.parse(localStorage.getItem('check:dados:financeiro'));
                    dados.registros.find(r => r.id === registro.id).comprovante = {
                        nome:'antigo.html', tipo:'text/html', dados:'data:text/html;base64,QUJD'
                    };
                    localStorage.setItem('check:dados:financeiro', JSON.stringify(dados));
                }
                return registro.id;
            }, {tipo, comprovante, anexo, titulo});
            await page.reload();
            const antes = await page.evaluate(() => localStorage.getItem('check:dados:financeiro'));
            await page.locator('.card-financeiro .botao-comprovantes:not(.botao-extrato)').click();
            const dialogo = page.locator('.comprovantes-dialog');
            await expect(dialogo).toBeVisible();
            await dialogo.locator('[data-extrato-tipo="' + tipo + '"]').click();
            const cartao = dialogo.locator('[data-record-id="' + id + '"]');
            await expect(cartao).toBeVisible();
            const nome = cartao.locator('.comprovantes-detalhes > strong');
            await expect(nome).toHaveText(titulo);
            await expect(nome).toHaveAttribute('title', titulo);
            await expect(cartao.locator('.extrato-registro-estado')).toHaveText(tipo === 'receita' ? 'Recebida' : 'Paga');
            await expect(cartao.locator('.extrato-registro-estado')).toHaveCSS('color', 'rgb(7, 80, 56)');
            await expect(cartao.locator('.extrato-registro-confirmacao svg')).toHaveCount(1);
            await expect(cartao.locator('.extrato-registro-calendario svg')).toHaveCount(1);
            const cor = tipo === 'receita' ? 'rgb(7, 80, 56)' : 'rgb(134, 22, 46)';
            await expect(cartao.locator('.comprovantes-valor')).toHaveCSS('color', cor);
            await expect(cartao.locator('.comprovantes-icone svg')).toHaveCSS('color', cor);
            await expect(cartao.locator('.extrato-registro-editar')).toHaveCSS('color', 'rgb(255, 255, 255)');
            const gradiente = tipo === 'receita'
                ? 'linear-gradient(145deg, rgb(41, 123, 83), rgb(7, 80, 56))'
                : 'linear-gradient(145deg, rgb(169, 41, 66), rgb(134, 22, 46))';
            await expect(cartao.locator('.extrato-registro-editar')).toHaveCSS('background-image', 'none');
            for (const botao of await cartao.locator('.extrato-registro-acoes > *').all()) {
                const superficie = await botao.evaluate(el => {
                    const s = getComputedStyle(el, '::before');
                    return {
                        fundo:s.backgroundImage,
                        largura:parseFloat(s.width),
                        altura:parseFloat(s.height),
                        raio:parseFloat(s.borderRadius),
                        borda:s.borderTopColor,
                        sombra:s.boxShadow,
                        eventos:s.pointerEvents
                    };
                });
                expect(superficie.fundo).toBe(gradiente);
                expect(superficie.largura).toBeCloseTo(37.4, 1);
                expect(superficie.altura).toBeCloseTo(37.4, 1);
                expect(superficie.raio).toBeCloseTo(7.65, 1);
                expect(superficie.borda).toBe(cor);
                expect(superficie.sombra).not.toBe('none');
                expect(superficie.eventos).toBe('none');
                await expect(botao.locator('svg')).toHaveCSS('width', '17px');
                await expect(botao.locator('svg')).toHaveCSS('height', '17px');
                await expect(botao.locator('svg')).toHaveCSS('color', 'rgb(255, 255, 255)');
            }
            await expect(cartao.locator('.comprovantes-valor')).toHaveText(
                new RegExp((tipo === 'receita' ? '\\+' : '−') + '\\s+R\\$\\s*987\\.654\\.321,00'));
            if (tipo === 'despesa') await expect(cartao.locator('.extrato-registro-parcela')).toHaveText('Parcela: 2 de 3');
            await expect(cartao.locator('.extrato-registro-comprovante')).toHaveText({
                valido:'1 COMPROVANTE', ausente:'Sem Comprovante', incompativel:'Comprovante indisponível'
            }[comprovante]);
            const download = cartao.locator('a.extrato-registro-download');
            await expect(download).toHaveCount(comprovante === 'valido' ? 1 : 0);
            if (comprovante === 'valido') {
                await expect(download).toHaveAttribute('href', anexo.dados);
                await expect(download).toHaveAttribute('download', anexo.nome);
                const [arquivo] = await Promise.all([page.waitForEvent('download'), download.click()]);
                expect(arquivo.suggestedFilename()).toBe(anexo.nome);
                expect(await arquivo.failure()).toBeNull();
            }
            async function conferirGeometria() {
                const medidas = await cartao.evaluate(el => {
                    const caixa = n => n.getBoundingClientRect();
                    const titulo = el.querySelector('.comprovantes-detalhes > strong');
                    const valor = el.querySelector('.comprovantes-valor');
                    const acoes = el.querySelector('.extrato-registro-acoes');
                    const corpo = el.querySelector('.comprovantes-documento');
                    const r = caixa(el), t = caixa(titulo), v = caixa(valor), a = caixa(acoes), c = caixa(corpo);
                    return {alinhado:Math.abs(t.top-v.top), tituloVisivel:t.width > 0, semSobreposicao:t.right <= v.left,
                        valorInteiro:valor.scrollWidth <= valor.clientWidth && valor.scrollHeight <= valor.clientHeight,
                        tituloTruncado:getComputedStyle(titulo).textOverflow === 'ellipsis',
                        contido:el.scrollWidth <= el.clientWidth,
                        acoesSemSobreposicao:[...acoes.children].every(botao => {
                            const b = caixa(botao);
                            const elementos = corpo.querySelectorAll(
                                '.comprovantes-detalhes > strong, .comprovantes-detalhes > small, .comprovantes-valor, .comprovantes-icone svg'
                            );
                            return [...elementos].every(item => {
                                const rects = item.matches('svg')
                                    ? [caixa(item)]
                                    : (() => {
                                        const range = document.createRange();
                                        range.selectNodeContents(item);
                                        return [...range.getClientRects()];
                                    })();
                                const limite = caixa(item);
                                return rects.every(rect => {
                                    const esquerda = Math.max(rect.left, limite.left);
                                    const direita = Math.min(rect.right, limite.right);
                                    const topo = Math.max(rect.top, limite.top);
                                    const fundo = Math.min(rect.bottom, limite.bottom);
                                    return !(Math.min(b.right, direita) > Math.max(b.left, esquerda) &&
                                        Math.min(b.bottom, fundo) > Math.max(b.top, topo));
                                });
                            });
                        }), acoesDireita:Math.abs(a.right - (r.right-11)),
                        botoes:[...acoes.children].map(n => {
                            const b = caixa(n); return {width:b.width,height:b.height,
                                dentro:b.left >= r.left && b.right <= r.right};
                        })};
                });
                expect(medidas.alinhado).toBe(0);
                expect(medidas.tituloVisivel).toBe(true);
                expect(medidas.semSobreposicao).toBe(true);
                expect(medidas.valorInteiro).toBe(true);
                expect(medidas.tituloTruncado).toBe(true);
                expect(medidas.contido).toBe(true);
                expect(medidas.acoesSemSobreposicao).toBe(true);
                expect(medidas.acoesDireita).toBeLessThanOrEqual(1);
                for (const botao of medidas.botoes) {
                    expect(botao.width).toBeGreaterThanOrEqual(44);
                    expect(botao.height).toBeGreaterThanOrEqual(44);
                    expect(botao.dentro).toBe(true);
                }
            }
            await conferirGeometria();
            for (const seletor of ['header [data-voltar]', '.comprovantes-data > button']) {
                const controle = dialogo.locator(seletor);
                await expect(controle).toHaveCSS('background-image',
                    'linear-gradient(145deg, rgb(41, 123, 83), rgb(7, 80, 56))');
                await expect(controle).toHaveCSS('border-top-color', 'rgb(7, 80, 56)');
                await expect(controle.locator('svg')).toHaveCSS('color', 'rgb(255, 255, 255)');
                const dimensoes = await controle.boundingBox();
                expect(dimensoes.width).toBeGreaterThanOrEqual(44);
                expect(dimensoes.height).toBeGreaterThanOrEqual(44);
            }
            await dialogo.locator('[data-extrato-anexos]').click();
            await expect(cartao).toHaveCount(comprovante === 'ausente' ? 0 : 1);
            await dialogo.locator('[data-extrato-anexos]').click();
            // Amplia o tamanho computado de cada texto para 200%, incluindo fontes fixadas em px.
            await dialogo.evaluate(el => {
                const textos = [el, ...el.querySelectorAll('*')].filter(n =>
                    [...n.childNodes].some(c => c.nodeType === Node.TEXT_NODE && c.textContent.trim()));
                const tamanhos = textos.map(n => [n, parseFloat(getComputedStyle(n).fontSize)*2]);
                tamanhos.forEach(([n, tamanho]) => { n.style.fontSize = tamanho + 'px'; });
            });
            await conferirGeometria();
            for (const seletor of ['header [data-voltar]', '.comprovantes-data > button']) {
                const controle = dialogo.locator(seletor);
                await expect(controle).toHaveCSS('background-image',
                    'linear-gradient(145deg, rgb(41, 123, 83), rgb(7, 80, 56))');
                await expect(controle).toHaveCSS('border-top-color', 'rgb(7, 80, 56)');
                await expect(controle.locator('svg')).toHaveCSS('color', 'rgb(255, 255, 255)');
                const dimensoes = await controle.boundingBox();
                expect(dimensoes.width).toBeGreaterThanOrEqual(44);
                expect(dimensoes.height).toBeGreaterThanOrEqual(44);
            }
            await cartao.locator('[data-extrato-editar]').click();
            const formulario = tipo === 'receita'
                ? page.getByRole('form', {name:'Editar registro', exact:true})
                : page.locator('.financeiro-novo-dialog');
            await expect(formulario).toBeVisible();
            if (tipo === 'receita') {
                await formulario.getByRole('button', {name:'Cancelar', exact:true}).click();
            } else {
                await formulario.locator('.financeiro-layout-novo__cancel').click();
            }
            await expect(formulario).toBeHidden();
            expect(await page.evaluate(() => localStorage.getItem('check:dados:financeiro'))).toBe(antes);
            await dialogo.locator('[data-voltar]').click();
            await expect(dialogo).toBeHidden();
        });
    }
}
