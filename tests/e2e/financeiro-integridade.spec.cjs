const {test, expect} = require('@playwright/test');
test.beforeEach(async ({page}, info) => {
    test.skip(!['Mobile-360','Mobile-390'].includes(info.project.name), 'CPD-07.1 exclusivo mobile autorizado');
    await page.goto('/');
    await page.locator('.card-financeiro .botao-detalhes').click();
});
async function novaReceita(page, titulo) {
    await page.getByRole('button', {name:/^Receita: abrir/, exact:false}).click();
    await page.getByRole('button', {name:'Acrescentar', exact:true}).click();
    const form=page.locator('.financeiro-receita-dialog:not(.financeiro-receita-dialog--escolha) form');
    await form.locator('[name="titulo"]').fill(titulo);
    await form.locator('[name="valor"]').fill('19,99');
    return form;
}
test('CPD-07.1: anexo tardio cancelado nao interfere na receita seguinte', async ({page}) => {
    await page.evaluate(() => {
        const Original=window.FileReader;
        window.leiturasCpd071=[];
        window.FileReader=class extends Original {
            readAsDataURL(file) { window.leiturasCpd071.push(() => new Promise(resolve => { this.addEventListener('loadend', resolve, {once:true}); super.readAsDataURL(file); })); }
        };
    });
    const form=await novaReceita(page,'Antiga CPD071');
    await form.locator('input[type=file]').setInputFiles({name:'a.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j8WQAAAAASUVORK5CYII=','base64')});
    await form.locator('button[type=submit]').click();
    await expect.poll(() => page.evaluate(() => window.leiturasCpd071.length)).toBe(1);
    await form.getByRole('button',{name:'Cancelar',exact:true}).click();
    await novaReceita(page,'Nova CPD071');
    await page.evaluate(async () => { await window.leiturasCpd071.shift()(); });
    await expect(form.locator('[name="titulo"]')).toHaveValue('Nova CPD071');
    await form.locator('button[type=submit]').click();
    await expect.poll(() => page.evaluate(() => CheckData.listar('financeiro').filter(r=>r.titulo.endsWith('CPD071')).map(r=>r.titulo))).toEqual(['Nova CPD071']);
});
test('CPD-07.3: editar receita legada contabiliza recebimento sem alternancia', async ({page}) => {
    const id=await page.evaluate(() => {
        const m=CheckApp.modulos.financeiro;
        return CheckData.adicionar('financeiro',{tipo:'receita',receitaExtra:true,titulo:'Receita CPD071',valorCentavos:2000,data:m.filter+'-01',pago:false,prioritaria:false}).id;
    });
    const card=page.locator('[data-record-id="'+id+'"]');
    await card.getByRole('button',{name:'Editar receita',exact:true}).click();
    const form=page.locator('.financeiro-receita-dialog form');
    await form.locator('[name="titulo"]').fill('Editada CPD071');
    await form.locator('button[type=submit]').click();
    expect(await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).pago,id)).toBe(true);
    await expect(card.locator('[data-check-action="alternar-pagamento"]')).toHaveCount(0);
    await expect(card.locator('.check-record-state')).toHaveCount(0);
    expect(await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).pago,id)).toBe(true);
});
test('CPD-07.1: Escape receita e despesa limpa sem gravar', async ({page}) => {
    const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
    await novaReceita(page,'Cancelar CPD071'); await page.keyboard.press('Escape');
    expect(await page.evaluate(()=>CheckApp.modulos.financeiro.editingId)).toBe(null);
    await page.getByRole('button',{name:'Adicionar nova despesa financeira',exact:true}).click();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(()=>CheckApp.modulos.financeiro.financeiroEditingId)).toBe(null);
    expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
});

test('CPD-07.1.1: X temporario, cancelar preserva e salvar remove comprovante', async ({page}) => {
 const id=await page.evaluate(()=>CheckData.adicionar('financeiro',{tipo:'receita',receitaExtra:true,titulo:'Anexo CPD0711',valorCentavos:100,data:CheckApp.modulos.financeiro.filter+'-01',pago:true,prioritaria:false,comprovante:{nome:'original.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}}).id);
 const card=page.locator('[data-record-id="'+id+'"]');
 await card.getByRole('button',{name:'Editar receita',exact:true}).click();
 const form=page.locator('.financeiro-receita-dialog form');
 await expect(form.locator('.fin13-anexo-nome')).toHaveText('original.pdf');
 await expect(form.locator('[data-field="removerComprovante"]')).toBeHidden();
 await expect(form.locator('.check-module-receipt-current')).toBeHidden();
 await form.locator('.fin13-anexo-remover').click();
 expect(await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).comprovante.nome,id)).toBe('original.pdf');
 await page.keyboard.press('Escape');
 await card.getByRole('button',{name:'Editar receita',exact:true}).click();
 await expect(form.locator('.fin13-anexo-nome')).toHaveText('original.pdf');
 await form.locator('.fin13-anexo-remover').click();
 await form.locator('button[type=submit]').click();
 await expect.poll(()=>page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).comprovante,id)).toBe(null);
});

test('CPD-07.2: filtro sincronizado e indicadores recuperam apos falha de leitura', async ({page}) => {
 await page.evaluate(()=>CheckApp.abrirComprovantes());
 const botao=page.locator('#painel-financeiro .check-module-receipts');
 await expect(botao).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Adicionar nova despesa financeira',exact:true}).click();
 await page.keyboard.press('Escape'); await expect(botao).toHaveAttribute('aria-pressed','false');
 await page.evaluate(()=>{window.baseCpd072=localStorage.getItem('check:dados:financeiro');localStorage.setItem('check:dados:financeiro','invalido');CheckApp.modulos.financeiro.render();});
 const valores=page.locator('#painel-financeiro .financeiro-campo-personalizado__value');
 await expect(valores).toHaveText(['\u2014','\u2014','\u2014','\u2014']);
 await page.evaluate(()=>{if(window.baseCpd072===null)localStorage.removeItem('check:dados:financeiro');else localStorage.setItem('check:dados:financeiro',window.baseCpd072);CheckApp.modulos.financeiro.render();});
 await expect(valores.first()).not.toHaveText('\u2014');
});

test('CPD-07.2.2: toque direto em 6x reabre, cancela e confirma 8x somente ao salvar', async ({page}) => {
 const id=await page.evaluate(()=>CheckData.adicionar('financeiro',{tipo:'despesa',titulo:'Parcelas CPD0722',valorCentavos:6000,data:CheckApp.modulos.financeiro.filter+'-01',tipoLancamento:'parcelado',quantidadeParcelas:6,pago:false,prioritaria:false}).id);
 const card=page.locator('[data-record-id="'+id+'"]');
 await card.locator('[data-check-action="editar"]').click();
 const campo=page.locator('#financeiro-quantidade-parcelas-visual');
 await expect(campo).toHaveValue('6x'); await campo.click();
 const seletor=page.locator('.financeiro-parcelas-dialog');
 await expect(seletor).toBeVisible();
 await expect(page.locator('#financeiro-quantidade-parcelas')).toHaveValue('6');
 await page.locator('#financeiro-quantidade-parcelas').fill('9');
 await page.keyboard.press('Escape'); await expect(campo).toHaveValue('6x');
 await campo.click(); await page.locator('#financeiro-quantidade-parcelas').fill('8');
 await seletor.locator('button[type=submit]').click(); await expect(campo).toHaveValue('8x');
 expect(await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).quantidadeParcelas,id)).toBe(6);
 await page.locator('.financeiro-layout-novo__cancel').click();
 await card.locator('[data-check-action="editar"]').click(); await expect(campo).toHaveValue('6x');
 await campo.click(); await page.locator('#financeiro-quantidade-parcelas').fill('8');
 await seletor.locator('button[type=submit]').click(); await page.locator('.financeiro-layout-novo__save').click();
 expect(await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).quantidadeParcelas,id)).toBe(8);
});

test('CPD-07.3: matriz de indicadores, receita legada, comprovante e largura mobile', async ({page}) => {
 page.on('dialog',d=>d.accept());
 const ids=await page.evaluate(()=>{
  const data=CheckApp.modulos.financeiro.filter+'-01';
  const r=CheckData.adicionar('financeiro',{tipo:'receita',titulo:'Legada CPD073',data,valorCentavos:200000,pago:false,prioritaria:false,comprovante:{nome:'legado.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}});
  const despesas=[20000,10000,20000].map((valorCentavos,i)=>CheckData.adicionar('financeiro',{tipo:'despesa',titulo:'Despesa CPD073 '+i,data,valorCentavos,pago:false,prioritaria:false}));
  return {r:r.id,d:despesas.map(r=>r.id)};
 });
 const valores=page.locator('#painel-financeiro .financeiro-campo-personalizado__value');
 const conferir=async esperado=>expect(await valores.evaluateAll(ns=>ns.map(n=>Number(n.textContent.replace(/[^0-9-]/g,''))))).toEqual(esperado);
 await conferir([150000,50000,0,50000]);
 const receita=page.locator('[data-record-id="'+ids.r+'"]');
 await expect(receita.locator('.check-record-state,[data-check-action="alternar-pagamento"]')).toHaveCount(0);
 // CPD-07.5: completar a cobertura estrutural sem novo cenario ou snapshot.
 const pago=page.locator('#painel-financeiro .financeiro-campo-personalizado--3');
 await expect(pago.locator('.financeiro-campo-personalizado__label')).toHaveCSS('color','rgb(65, 237, 134)');
 await expect(pago.locator('.financeiro-campo-personalizado__value')).toHaveCSS('color','rgb(65, 237, 134)');
 const acoes=receita.locator('.check-record-actions');
 await expect(acoes.locator('button')).toHaveCount(2);
 await expect(acoes.locator('[data-check-action="editar"]')).toBeVisible();
 await expect(acoes.locator('[data-check-action="excluir"]')).toBeVisible();
 const visual=await acoes.evaluate(el=>{
  const area=el.getBoundingClientRect(),botoes=[...el.querySelectorAll('button')];
  const caixas=botoes.map(b=>b.getBoundingClientRect());
  const estilo=getComputedStyle(el);
  return {
   quantidade:caixas.length,
   diferencaLargura:Math.abs(caixas[0].width-caixas[1].width),
   diferencaAltura:Math.abs(caixas[0].height-caixas[1].height),
   diferencaMargens:Math.abs((caixas[0].left-area.left)-(area.right-caixas[1].right)),
   alturas:caixas.map(c=>c.height),
   vao:caixas[1].left-caixas[0].right,
   contidos:caixas.every(c=>c.left>=area.left-1&&c.right<=area.right+1),
   iconesCentrais:botoes.every((b,i)=>{
    const svg=b.querySelector('svg');if(!svg)return false;
    const r=svg.getBoundingClientRect(),c=caixas[i];
    return Math.abs((r.left+r.width/2)-(c.left+c.width/2))<=1&&Math.abs((r.top+r.height/2)-(c.top+c.height/2))<=1;
   }),
   overflow:el.scrollWidth>el.clientWidth+1,
   linha:estilo.borderImageSource,espessura:estilo.borderTopWidth
  };
 });
 expect(visual.quantidade).toBe(2);
 expect(visual.diferencaLargura).toBeLessThanOrEqual(1);
 expect(visual.diferencaAltura).toBeLessThanOrEqual(1);
 expect(visual.diferencaMargens).toBeLessThanOrEqual(1);
 expect(visual.alturas.every(h=>h>=36)).toBe(true);
 expect(visual.vao).toBeCloseTo(8,0);
 expect(visual.contidos).toBe(true);expect(visual.iconesCentrais).toBe(true);expect(visual.overflow).toBe(false);
 const linhaHomologada=await page.locator('#painel-financeiro .financeiro-grafico__separador').evaluate(el=>getComputedStyle(el).backgroundImage);
 expect(visual.linha).toBe(linhaHomologada);
 expect(visual.linha).toContain('linear-gradient(90deg');
 expect(visual.linha).toContain('rgb(114, 255, 192) 50%');
 expect(visual.espessura).toBe('1px');
 await page.locator('#painel-financeiro .check-module-receipts').click();
 await expect(receita.locator('a.check-receipt-link')).toBeVisible();
 await page.locator('#painel-financeiro .check-module-receipts').click();
 const despesa=page.locator('[data-record-id="'+ids.d[0]+'"]');
 await despesa.locator('[data-check-action="alternar-pagamento"]').click(); await conferir([150000,50000,20000,30000]);
 await despesa.locator('[data-check-action="alternar-pagamento"]').click(); await conferir([150000,50000,0,50000]);
 await despesa.locator('[data-check-action="excluir"]').click(); await conferir([170000,30000,0,30000]);
 await page.evaluate(id=>CheckData.atualizar('financeiro',id,{valorCentavos:123456789}),ids.r);
 expect(await valores.evaluateAll(ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1))).toBe(true);
});
