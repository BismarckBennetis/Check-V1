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
    await page.getByRole('group',{name:'Consulta financeira'}).getByRole('button',{name:'Receitas',exact:true}).click();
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
 await page.getByRole('group',{name:'Consulta financeira'}).getByRole('button',{name:'Receitas',exact:true}).click();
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
 const extrato=page.locator('.comprovantes-dialog');
 await expect(extrato).toBeVisible();
 await expect(botao).toHaveAttribute('aria-pressed','false');
 const filtro=extrato.locator('[data-extrato-anexos]');
 await expect(filtro).toHaveAttribute('aria-pressed','false');
 await filtro.click();
 await expect(filtro).toHaveAttribute('aria-pressed','true');
 await expect(botao).toHaveAttribute('aria-pressed','false');
 await extrato.locator('[data-voltar]').click();
 await expect(extrato).not.toBeVisible();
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
 await conferir([200000,50000,0,50000]);
 const consulta=page.getByRole('group',{name:'Consulta financeira'});
 await consulta.getByRole('button',{name:'Receitas',exact:true}).click();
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
 await expect(page.locator('.comprovantes-dialog [data-record-id="'+ids.r+'"] a.check-receipt-link')).toBeVisible();
 await page.locator('.comprovantes-dialog [data-voltar]').click();
 await consulta.getByRole('button',{name:'Despesas',exact:true}).click();
 const escopo=page.locator('.meus-planos-painel[data-painel="financeiro"]');
 const despesa=escopo.locator('[data-record-id="'+ids.d[0]+'"]');
 await despesa.locator('[data-check-action="alternar-pagamento"]').click(); await page.locator('.financeiro-pagamento-dialog .financeiro-parcelas-dialog__cancel').click(); await conferir([180000,50000,20000,30000]);
 await expect(despesa.locator('[data-check-action="alternar-pagamento"]')).toHaveCount(0);

 await expect(despesa).toHaveCount(0);
 const registroPago=await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id),ids.d[0]);
 expect(registroPago.pago).toBe(true);
 expect(registroPago.valorCentavos).toBe(20000);
 expect(registroPago.comprovante).toBeNull();
 const pendente=escopo.locator('[data-record-id="'+ids.d[2]+'"]');
 await expect(pendente).toBeVisible();
 await pendente.locator('[data-check-action="excluir"]').click();
 await conferir([180000,30000,20000,10000]);
 await page.evaluate(id=>CheckData.atualizar('financeiro',id,{valorCentavos:123456789}),ids.r);
 expect(await valores.evaluateAll(ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1))).toBe(true);
});

// CPD-08.4 ? somente Mobile-360/390, mesmas fixtures e fluxo financeiro.
async function novaDespesaCpd084(page,titulo='Despesa CPD084') {
 await page.getByRole('button',{name:'Adicionar nova despesa financeira',exact:true}).click();
 const d=page.locator('.financeiro-novo-dialog');
 await d.locator('#financeiro-despesa-visual').fill(titulo);
 await d.locator('#financeiro-valor-visual').fill('19,99');
 return d;
}
const arquivoCpd084=(name='nota.pdf',mimeType='application/pdf',buffer=Buffer.from('ABC'))=>({name,mimeType,buffer});
test('CPD-08.4: ordem, substituicao, persistencia e elegibilidade',async({page})=>{
 const d=await novaDespesaCpd084(page);
 const areaComprovante=d.locator('.financeiro-comprovante-compartilhado');
 const campo=areaComprovante.locator('[data-field="arquivoComprovante"]');
 const linhaTipoData=d.locator('.financeiro-layout-novo__row-tipo-data').filter({
  has:page.locator('#financeiro-vencimento-visual')
 });
 const descricao=d.locator('.financeiro-layout-novo__field--descricao');
 await expect(linhaTipoData).toBeVisible();
 await expect(areaComprovante).toBeVisible();
 await expect(descricao).toBeVisible();
 const linhaBox=await linhaTipoData.boundingBox();
 const comprovanteBox=await areaComprovante.boundingBox();
 const descricaoBox=await descricao.boundingBox();
 expect(linhaBox.y+linhaBox.height).toBeLessThanOrEqual(comprovanteBox.y);
 expect(comprovanteBox.y+comprovanteBox.height).toBeLessThanOrEqual(descricaoBox.y);
 const input=campo.locator('input');
 await expect(d.getByRole('button',{name:'Salvar registro financeiro',exact:true})).toBeVisible();
 await input.setInputFiles(arquivoCpd084());
 await expect(d.getByRole('button',{name:'Pagar registro financeiro',exact:true})).toBeVisible();
 await expect(campo.locator('.fin13-anexo-nome')).toHaveText('nota.pdf');
 await campo.locator('.fin13-anexo-remover').click();
 await expect(d.getByRole('button',{name:'Salvar registro financeiro',exact:true})).toBeVisible();
 await expect(campo.locator('.fin13-anexo-nome')).toHaveText('Nenhum arquivo selecionado');
 await input.setInputFiles(arquivoCpd084('nome-extenso-'.repeat(12)+'.pdf'));
 const largura=await page.evaluate(()=>innerWidth);
 expect([360,390]).toContain(largura);
 await expect(campo).toBeVisible();
 expect(await campo.evaluate(el=>el.getBoundingClientRect().right<=innerWidth)).toBe(true);
 await d.evaluate(el=>el.style.fontSize='125%');
 await d.getByRole('button',{name:/^(Salvar|Pagar) registro financeiro$/,exact:true}).scrollIntoViewIfNeeded();
 await expect(d.getByRole('button',{name:/^(Salvar|Pagar) registro financeiro$/,exact:true})).toBeVisible();
 await d.evaluate(el=>el.style.removeProperty('font-size'));
 await input.setInputFiles(arquivoCpd084('substituto.pdf'));
 expect(await page.evaluate(()=>CheckData.listar('financeiro').filter(r=>r.titulo==='Despesa CPD084').length)).toBe(0);
 await d.getByRole('button',{name:/^(Salvar|Pagar) registro financeiro$/,exact:true}).click();
 await expect(d).not.toBeVisible();
 const r=await page.evaluate(()=>CheckData.listar('financeiro').find(r=>r.titulo==='Despesa CPD084'));
 expect(r.comprovante.nome).toBe('substituto.pdf');expect(r.pago).toBe(true);expect(r.valorCentavos).toBe(1999);
});
for(const modo of ['cancelar','voltar','remover','sem anexo']) {
 test('CPD-08.4: '+modo+' nao persiste arquivo',async({page})=>{
  const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
  const d=await novaDespesaCpd084(page,modo+' CPD084');
  if(modo!=='sem anexo') await d.locator('input[type=file]').setInputFiles(arquivoCpd084());
  if(modo==='cancelar') await d.getByRole('button',{name:'Cancelar preenchimento do formulário financeiro'}).click();
  else if(modo==='voltar') await d.evaluate(el=>el.dispatchEvent(new Event('cancel',{cancelable:true})));
  else {
   if(modo==='remover') await d.locator('.fin13-anexo-remover').click();
   await d.getByRole('button',{name:/^(Salvar|Pagar) registro financeiro$/,exact:true}).click();
   await expect(d).not.toBeVisible();
   expect(await page.evaluate(t=>CheckData.listar('financeiro').find(r=>r.titulo===t).comprovante,modo+' CPD084')).toBeNull();return;
  }
  expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
 });
}
for(const arquivo of [arquivoCpd084('invalido.txt','text/plain'),arquivoCpd084('grande.pdf','application/pdf',Buffer.alloc(1048577))]) {
 test('CPD-08.4: rejeicao '+arquivo.name,async({page})=>{
  const d=await novaDespesaCpd084(page);
  await d.locator('input[type=file]').setInputFiles(arquivo);
  await d.getByRole('button',{name:/^(Salvar|Pagar) registro financeiro$/,exact:true}).click();
  await expect(d.locator('.check-module-feedback')).toHaveClass(/erro/);
  expect(await page.evaluate(()=>CheckData.listar('financeiro').filter(r=>r.titulo==='Despesa CPD084').length)).toBe(0);
  await expect(d.getByRole('button',{name:/^(Salvar|Pagar) registro financeiro$/,exact:true})).toBeEnabled();
 });
}


async function abrirEdicaoExtratoCpd085(page,id) {
 const painel=page.locator('.meus-planos-painel[data-painel="financeiro"]');
 await expect(painel).toBeVisible();
 await expect(painel.locator('[data-record-id="'+id+'"]')).toHaveCount(0);
 await painel.locator('.check-module-receipts').click();
 const extrato=page.locator('.comprovantes-dialog[open]');
 await expect(extrato).toBeVisible();
 await extrato.locator('[data-extrato-tipo="despesa"]').click();
 const filtro=extrato.locator('[data-extrato-anexos]');
 if(await filtro.getAttribute('aria-pressed')==='true') await filtro.click();
 const card=extrato.locator('.comprovantes-registro[data-record-id="'+id+'"]');
 await expect(card).toHaveCount(1);
 await expect(card).toBeVisible();
 await expect(card.locator('[data-check-action="alternar-pagamento"]')).toHaveCount(0);
 await card.locator('[data-extrato-editar]').click();
 await expect(page.locator('.financeiro-novo-dialog[open]')).toBeVisible();
 return extrato;
}

async function conferirReversaoExtratoCpd085(page,extrato,id) {
 await expect(page.locator('.financeiro-novo-dialog[open]')).toHaveCount(0);
 await expect(extrato.locator('.comprovantes-registro[data-record-id="'+id+'"]')).toHaveCount(0);
 await extrato.locator('[data-voltar]').click();
 await expect(extrato).not.toBeVisible();
 const painel=page.locator('.meus-planos-painel[data-painel="financeiro"]');
 await expect(painel.locator('[data-record-id="'+id+'"]')).toHaveCount(1);
 await expect(painel.locator('[data-record-id="'+id+'"]')).toBeVisible();
}

test('CPD-08.5: reversao com comprovante confirma exclusao e grava os dois estados',async({page})=>{
 const id=await page.evaluate(()=>CheckData.adicionar('financeiro',{tipo:'despesa',titulo:'Reversao CPD085',valorCentavos:1999,data:CheckApp.modulos.financeiro.filter+'-01',pago:true,prioritaria:false,comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}}).id);
 const extrato=await abrirEdicaoExtratoCpd085(page,id);
 await page.locator('#financeiro-situacao-visual').selectOption('pendente');await page.locator('.financeiro-novo-dialog .financeiro-layout-novo__save').click();
 await expect(page.locator('.financeiro-pagamento-dialog')).toContainText('H\u00e1 comprovante, deseja excluir?');
 await page.locator('.financeiro-pagamento-dialog .financeiro-parcelas-dialog__cancel').click();
 expect(await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).pago,id)).toBe(true);
 await page.locator('.financeiro-novo-dialog .financeiro-layout-novo__save').click();await page.locator('.financeiro-pagamento-dialog .financeiro-parcelas-dialog__confirm').click();
 const r=await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id),id);
 expect(r.pago).toBe(false);expect(r.comprovante).toBeNull();
 await conferirReversaoExtratoCpd085(page,extrato,id);
});

async function parcelasCpd0851(page) {
 return page.evaluate(()=>[1,2].map(n=>CheckData.adicionar('financeiro',{tipo:'despesa',titulo:'Parcela CPD0851 '+n,valorCentavos:1000,data:CheckClock.obterEstado().dataLocal,tipoLancamento:'parcelado',quantidadeParcelas:2,pago:false,prioritaria:false})));
}
test('CPD-08.5.1: Inicio consulta sem acao de pagamento',async({page})=>{
 const contas=await parcelasCpd0851(page);
 const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
 await page.locator('#navegacao-global .botao-menu').filter({hasText:'Financeiro'}).click();
 const escopo=page.locator('.card-financeiro');
 for(const conta of contas) {
  const registro=escopo.locator('[data-record-id="'+conta.id+'"]');
  await expect(registro.filter({hasText:conta.titulo}).first()).toBeVisible();
  await expect(registro.locator('[data-check-action="alternar-pagamento"]')).toHaveCount(0);
 }
 await expect(page.locator('.financeiro-pagamento-dialog')).not.toBeVisible();
 expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
});

test('CPD-08.5.1: popup planos sem grava??o e pagamento individual',async({page})=>{
 const contas=await parcelasCpd0851(page);
 const escopo=page.locator('.meus-planos-painel[data-painel="financeiro"]');
 const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
 await escopo.locator('[data-record-id="'+contas[0].id+'"] [data-check-action="alternar-pagamento"]').first().click();
 const popup=page.locator('.financeiro-pagamento-dialog');await expect(popup).toBeVisible();
 expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
 await popup.getByRole('button',{name:'Anexar',exact:true}).click();
 const form=page.locator('.financeiro-novo-dialog');
 await expect(form.locator('#financeiro-valor-visual')).toBeEnabled();
 await form.getByRole('button',{name:'Pagar registro financeiro',exact:true}).click();
 await expect(page.locator('.financeiro-pagamento-dialog')).toContainText('N\u00e3o foi anexado comprovante');
 await page.keyboard.press('Escape');
 expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
 await form.locator('input[type=file]').setInputFiles(arquivoCpd084());
 await form.getByRole('button',{name:'Pagar registro financeiro',exact:true}).click();
 await expect(form).not.toBeVisible();
 const depois=await page.evaluate(()=>CheckData.listar('financeiro'));
 expect(depois.find(r=>r.id===contas[0].id).pago).toBe(true);
 expect(depois.find(r=>r.id===contas[0].id).comprovante.nome).toBe('nota.pdf');
 expect(depois.find(r=>r.id===contas[1].id)).toEqual(contas[1]);expect(depois).toHaveLength(2);
});
for(const modo of ['Escape','cancel','Pagar']) {
 test('CPD-08.5.1: popup '+modo,async({page})=>{
  const contas=await parcelasCpd0851(page);const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
  await page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="'+contas[0].id+'"] [data-check-action="alternar-pagamento"]').click();
  const popup=page.locator('.financeiro-pagamento-dialog');
  if(modo==='Escape')await page.keyboard.press('Escape');
  else if(modo==='cancel')await popup.evaluate(el=>el.dispatchEvent(new Event('cancel',{cancelable:true})));
  else await popup.locator('.financeiro-parcelas-dialog__cancel').click();
  if(modo==='Pagar'){
   const r=await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id),contas[0].id);
   expect(r.pago).toBe(true);expect(r.comprovante).toBeNull();
  }else expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
 });
}

for(const modo of ['Escape','cancel']) {
 test('CPD-08.5.1: anexo temporario '+modo+' preserva parcela',async({page})=>{
  const contas=await parcelasCpd0851(page);const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
  await page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="'+contas[0].id+'"] [data-check-action="alternar-pagamento"]').click();
  await page.locator('.financeiro-pagamento-dialog .financeiro-parcelas-dialog__confirm').click();
  const d=page.locator('.financeiro-novo-dialog');await d.locator('input[type=file]').setInputFiles(arquivoCpd084());
  if(modo==='Escape')await page.keyboard.press('Escape');else await d.evaluate(el=>el.dispatchEvent(new Event('cancel',{cancelable:true})));
  expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
  expect(await page.evaluate(()=>CheckApp.modulos.financeiro.financeiroContextoPagamento)).toBeNull();
 });
 test('CPD-08.5.1: reversao '+modo+' preserva comprovante',async({page})=>{
  const [conta]=await parcelasCpd0851(page);await page.evaluate(id=>CheckData.atualizar('financeiro',id,{pago:true,comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}}),conta.id);
  const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
   await abrirEdicaoExtratoCpd085(page,conta.id);
  await page.locator('#financeiro-situacao-visual').selectOption('pendente');await page.locator('.financeiro-novo-dialog .financeiro-layout-novo__save').click();
  if(modo==='Escape')await page.keyboard.press('Escape');else await page.locator('.financeiro-pagamento-dialog').evaluate(el=>el.dispatchEvent(new Event('cancel',{cancelable:true})));
  expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);
 });
}

// CPD-08.5.2: contratos definitivos mobile, sem snapshots automaticos.
for(const modo of ['OK','Escape','cancel']) {
 test('CPD-08.5.2: aviso sem comprovante '+modo,async({page})=>{
  const [conta]=await parcelasCpd0851(page);const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
  await page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="'+conta.id+'"] [data-check-action="alternar-pagamento"]').click();
  const aviso=page.locator('.financeiro-pagamento-dialog');await expect(aviso.getByRole('button',{name:'Pagar',exact:true})).toBeVisible();
  await aviso.getByRole('button',{name:'Anexar',exact:true}).click();const form=page.locator('.financeiro-novo-dialog');
  for(const id of ['financeiro-tipo-lancamento-visual','financeiro-quantidade-parcelas-visual'])await expect(form.locator('#'+id)).toBeDisabled();
  await expect(form.locator('#financeiro-parcela-identificacao')).toBeVisible(); await expect(form.locator('#financeiro-parcela-identificacao')).toContainText('total 2');
  await form.getByRole('button',{name:'Pagar registro financeiro'}).click();
  await expect(aviso).toContainText('N\u00e3o foi anexado comprovante');await expect(aviso.getByRole('button')).toHaveCount(1);
  await expect(aviso.getByRole('button',{name:'OK',exact:true})).toBeVisible();
  if(modo==='OK')await aviso.getByRole('button',{name:'OK',exact:true}).click();else if(modo==='Escape')await page.keyboard.press('Escape');else await aviso.evaluate(el=>el.dispatchEvent(new Event('cancel',{cancelable:true})));
  if(modo==='OK'){
   await expect(form).not.toBeVisible();const atual=await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id),conta.id);expect(atual.pago).toBe(true);expect(atual.comprovante).toBeNull();
  }else {await expect(form).toBeVisible();expect(await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')))).toBe(antes);}
 });
}
for(const modo of ['Confirmar','Cancelar','Escape','cancel']) {
 test('CPD-08.5.2: reversao pela edicao com X '+modo,async({page})=>{
  const contas=await parcelasCpd0851(page);const id=contas[0].id;
  await page.evaluate(id=>CheckData.atualizar('financeiro',id,{pago:true,comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}}),id);
   const antes=await page.evaluate(()=>JSON.stringify(CheckData.listar('financeiro')));
   const extrato=await abrirEdicaoExtratoCpd085(page,id);
  const form=page.locator('.financeiro-novo-dialog');await expect(form.getByRole('button',{name:'Salvar registro financeiro'})).toBeVisible();
  await form.locator('.fin13-anexo-remover').click();await form.locator('#financeiro-situacao-visual').selectOption('pendente');
  await expect(form.locator('input[type=file]')).toBeDisabled();await form.locator('#financeiro-descricao-visual').fill('Edicao conjunta CPD0852');
  await form.getByRole('button',{name:'Salvar registro financeiro'}).click();const aviso=page.locator('.financeiro-pagamento-dialog');await expect(aviso).toContainText('H\u00e1 comprovante, deseja excluir?');
  if(modo==='Escape')await page.keyboard.press('Escape');else if(modo==='cancel')await aviso.evaluate(el=>el.dispatchEvent(new Event('cancel',{cancelable:true})));else await aviso.getByRole('button',{name:modo,exact:true}).click();
  const depois=await page.evaluate(()=>CheckData.listar('financeiro'));
  if(modo==='Confirmar'){const r=depois.find(r=>r.id===id);expect(r.pago).toBe(false);expect(r.comprovante).toBeNull();expect(r.descricao).toBe('Edicao conjunta CPD0852');expect(depois.find(r=>r.id===contas[1].id)).toEqual(contas[1]);await conferirReversaoExtratoCpd085(page,extrato,id);}
  else {await expect(form).toBeVisible();expect(JSON.stringify(depois)).toBe(antes);await expect(form.locator('#financeiro-situacao-visual')).toHaveValue('pendente');}
 });
}
test('CPD-08.5.2: arquivo invalido no pagamento nao equivale a ausencia',async({page})=>{
 const [conta]=await parcelasCpd0851(page);await page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="'+conta.id+'"] [data-check-action="alternar-pagamento"]').click();
 await page.locator('.financeiro-pagamento-dialog').getByRole('button',{name:'Anexar',exact:true}).click();const form=page.locator('.financeiro-novo-dialog');
 await form.locator('input[type=file]').setInputFiles(arquivoCpd084('ruim.txt','text/plain'));await form.getByRole('button',{name:'Pagar registro financeiro'}).click();await expect(form.locator('.check-module-feedback')).toHaveClass(/erro/);
 await expect(page.locator('.financeiro-pagamento-dialog')).not.toBeVisible();expect(await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id).pago,conta.id)).toBe(false);
});

async function abrirCompetenciaAtualCpd0853(page,dataCivil) {
 // O Financeiro abre na competência civil atual; não simula navegação mensal.
 await page.clock.setFixedTime(new Date(dataCivil+'T16:00:00Z'));
 await page.reload();
 expect(await page.evaluate(()=>CheckClock.obterEstado().dataLocal)).toBe(dataCivil);
 await page.locator('#navegacao-global .botao-menu').filter({hasText:'Financeiro'}).click();
 await page.locator('.card-financeiro .botao-detalhes').click();
 await expect(page.locator('.meus-planos-painel[data-painel="financeiro"]')).toBeVisible();
}
test('CPD-08.5.3: serie mensal ordinal pagamento e reload independentes',async({page})=>{
 await abrirCompetenciaAtualCpd0853(page,'2026-12-05');
 const vencimentos=['2026-12-31','2027-01-31','2027-02-28'];
 const form=await novaDespesaCpd084(page,'Serie CPD0853');await form.locator('#financeiro-valor-visual').fill('100,00');
 await form.locator('#financeiro-tipo-lancamento-visual').selectOption('parcelado');await page.locator('#financeiro-quantidade-parcelas').fill('3');
 await page.locator('.financeiro-parcelas-dialog .financeiro-parcelas-dialog__confirm').click();await form.locator('#financeiro-vencimento-visual').fill('2026-12-31');
 await form.getByRole('button',{name:'Salvar registro financeiro',exact:true}).click();await expect(form).not.toBeVisible();
 const serie=await page.evaluate(()=>CheckData.listar('financeiro'));expect(serie).toHaveLength(3);expect(serie.map(r=>r.data)).toEqual(vencimentos);
 expect(serie.map(r=>r.diaVencimentoOriginal)).toEqual([31,31,31]);
 expect(new Set(serie.map(r=>r.id)).size).toBe(3);expect(new Set(serie.map(r=>r.grupoParcelamentoId)).size).toBe(1);
 const painel=page.locator('.meus-planos-painel[data-painel="financeiro"]');
 const card=id=>painel.locator('[data-record-id="'+id+'"]');
 const indicadores=async esperado=>expect(await page.locator('#painel-financeiro .financeiro-campo-personalizado__value').evaluateAll(ns=>ns.map(n=>Number(n.textContent.replace(/[^0-9-]/g,''))))).toEqual(esperado);
 for(let i=0;i<3;i++){
  await abrirCompetenciaAtualCpd0853(page,vencimentos[i]);await expect(card(serie[i].id).locator('.check-record-parcela')).toHaveText('Parcelado: '+(i+1)+' de 3');
  await expect(painel.locator('.check-record')).toHaveCount(1);await indicadores([i === 0 ? 0 : -10000*i,10000,0,10000]);
  const antesDoPagamento=await page.evaluate(()=>CheckData.listar('financeiro'));
  await card(serie[i].id).locator('[data-check-action="alternar-pagamento"]').click();const popup=page.locator('.financeiro-pagamento-dialog');
  if(i===1){
   await popup.getByRole('button',{name:'Anexar',exact:true}).click();await expect(form.locator('#financeiro-parcela-identificacao')).toBeVisible(); await expect(form.locator('#financeiro-parcela-identificacao')).toHaveText('Parcela: 2 de 3');
   await form.locator('input[type=file]').setInputFiles(arquivoCpd084());await form.getByRole('button',{name:'Pagar registro financeiro',exact:true}).click();
  }else await popup.getByRole('button',{name:'Pagar',exact:true}).click();
  await indicadores([-10000*(i+1),10000,10000,0]);
  const depoisDoPagamento=await page.evaluate(()=>CheckData.listar('financeiro'));
  expect(depoisDoPagamento.filter(r=>r.id!==serie[i].id))
   .toEqual(antesDoPagamento.filter(r=>r.id!==serie[i].id));
  expect(depoisDoPagamento.find(r=>r.id===serie[i].id)).toMatchObject({
   pago:true,dataPagamento:vencimentos[i],
   comprovante:i===1?expect.objectContaining({nome:'nota.pdf'}):null
  });
 }

 const final=await page.evaluate(()=>CheckData.listar('financeiro'));
 expect(final).toHaveLength(3);
 expect(final.map(r=>r.numeroParcela)).toEqual([1,2,3]);
 expect(final.every(r=>r.pago===true)).toBe(true);
 expect(final.map(r=>r.data)).toEqual(vencimentos);

 for(let i=0;i<3;i++){
  await abrirCompetenciaAtualCpd0853(page,vencimentos[i]);
  await expect(card(serie[i].id)).toHaveCount(0);
  await expect(painel.locator('.check-record')).toHaveCount(0);
  expect(await page.evaluate(()=>CheckData.listar('financeiro'))).toEqual(final);
  await indicadores([-10000*(i+1),10000,10000,0]);
 }

});

test('CPD-08.5.5: edicao pendente atualiza grafico e Inicio imediatamente sem reload',async({page})=>{
 const r=await page.evaluate(()=>CheckData.adicionar('financeiro',{tipo:'despesa',titulo:'Reativo CPD0855',valorCentavos:10000,data:CheckClock.obterEstado().dataLocal,pago:false,prioritaria:false}));
 const card=page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="'+r.id+'"]');
 const grafico=page.locator('#painel-financeiro .financeiro-grafico__coluna');
 await card.locator('[data-check-action="editar"]').click();await page.locator('#financeiro-valor-visual').fill('200,00');await page.locator('.financeiro-novo-dialog .financeiro-layout-novo__save').click();

 expect(await grafico.evaluateAll(ns=>ns.some(n=>n.getAttribute('aria-label').includes('200,00')))).toBe(true);
 await page.locator('#navegacao-global .botao-menu').filter({hasText:'Financeiro'}).click();await expect(page.locator('.card-financeiro [data-record-id="'+r.id+'"]').first()).toContainText('200,00');
});


// CPD-10.5.59: restaurar cobertura integral quando o Extrato estiver disponivel.
test('EXTRATO RECUPERADO - CPD-07.3: matriz de indicadores, receita legada, comprovante e largura mobile', async ({page}) => {
 page.on('dialog',d=>d.accept());
 const ids=await page.evaluate(()=>{
  const data=CheckApp.modulos.financeiro.filter+'-01';
  const r=CheckData.adicionar('financeiro',{tipo:'receita',titulo:'Legada CPD073',data,valorCentavos:200000,pago:false,prioritaria:false,comprovante:{nome:'legado.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}});
  const despesas=[20000,10000,20000].map((valorCentavos,i)=>CheckData.adicionar('financeiro',{tipo:'despesa',titulo:'Despesa CPD073 '+i,data,valorCentavos,pago:false,prioritaria:false}));
  return {r:r.id,d:despesas.map(r=>r.id)};
 });
 const valores=page.locator('#painel-financeiro .financeiro-campo-personalizado__value');
 const conferir=async esperado=>expect(await valores.evaluateAll(ns=>ns.map(n=>Number(n.textContent.replace(/[^0-9-]/g,''))))).toEqual(esperado);
 await conferir([200000,50000,0,50000]);
 const consulta=page.getByRole('group',{name:'Consulta financeira'});
 await consulta.getByRole('button',{name:'Receitas',exact:true}).click();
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
 await expect(page.locator('.comprovantes-dialog [data-record-id="'+ids.r+'"] a.check-receipt-link')).toBeVisible();
 await page.locator('.comprovantes-dialog [data-voltar]').click();
 await consulta.getByRole('button',{name:'Despesas',exact:true}).click();
 const despesa=page.locator('.meus-planos-painel[data-painel="financeiro"] [data-record-id="'+ids.d[0]+'"]');
 await despesa.locator('[data-check-action="alternar-pagamento"]').click(); await page.locator('.financeiro-pagamento-dialog .financeiro-parcelas-dialog__cancel').click(); await conferir([180000,50000,20000,30000]);
 await expect(despesa.locator('[data-check-action="alternar-pagamento"]')).toHaveCount(0);
 await expect(despesa).toHaveCount(0);
 const extrato=await abrirEdicaoExtratoCpd085(page,ids.d[0]);await page.locator('#financeiro-situacao-visual').selectOption('pendente');await page.locator('.financeiro-novo-dialog .financeiro-layout-novo__save').click();await conferir([200000,50000,0,50000]);
 await conferirReversaoExtratoCpd085(page,extrato,ids.d[0]);
 const revertida=await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id),ids.d[0]);
 expect(revertida.pago).toBe(false);
 expect(revertida.dataPagamento).toBeNull();
 expect(revertida.comprovante).toBeNull();
 await despesa.locator('[data-check-action="excluir"]').click(); await conferir([200000,30000,0,30000]);
 await page.evaluate(id=>CheckData.atualizar('financeiro',id,{valorCentavos:123456789}),ids.r);
 expect(await valores.evaluateAll(ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1))).toBe(true);
});

test('EXTRATO RECUPERADO - CPD-08.5.3: serie mensal ordinal pagamento reversao e reload independentes',async({page})=>{
 await abrirCompetenciaAtualCpd0853(page,'2026-12-05');
 const vencimentos=['2026-12-31','2027-01-31','2027-02-28'];
 const form=await novaDespesaCpd084(page,'Serie CPD0853');await form.locator('#financeiro-valor-visual').fill('100,00');
 await form.locator('#financeiro-tipo-lancamento-visual').selectOption('parcelado');await page.locator('#financeiro-quantidade-parcelas').fill('3');
 await page.locator('.financeiro-parcelas-dialog .financeiro-parcelas-dialog__confirm').click();await form.locator('#financeiro-vencimento-visual').fill('2026-12-31');
 await form.getByRole('button',{name:'Salvar registro financeiro',exact:true}).click();await expect(form).not.toBeVisible();
 const serie=await page.evaluate(()=>CheckData.listar('financeiro'));expect(serie).toHaveLength(3);expect(serie.map(r=>r.data)).toEqual(vencimentos);
 expect(serie.map(r=>r.diaVencimentoOriginal)).toEqual([31,31,31]);
 expect(new Set(serie.map(r=>r.id)).size).toBe(3);expect(new Set(serie.map(r=>r.grupoParcelamentoId)).size).toBe(1);
 const painel=page.locator('.meus-planos-painel[data-painel="financeiro"]');
 const card=id=>painel.locator('[data-record-id="'+id+'"]');
 const indicadores=async esperado=>expect(await page.locator('#painel-financeiro .financeiro-campo-personalizado__value').evaluateAll(ns=>ns.map(n=>Number(n.textContent.replace(/[^0-9-]/g,''))))).toEqual(esperado);
 for(let i=0;i<3;i++){
  await abrirCompetenciaAtualCpd0853(page,vencimentos[i]);await expect(card(serie[i].id).locator('.check-record-parcela')).toHaveText('Parcelado: '+(i+1)+' de 3');
  await expect(painel.locator('.check-record')).toHaveCount(1);await indicadores([i === 0 ? 0 : -10000*i,10000,0,10000]);
  const antesDoPagamento=await page.evaluate(()=>CheckData.listar('financeiro'));
  await card(serie[i].id).locator('[data-check-action="alternar-pagamento"]').click();const popup=page.locator('.financeiro-pagamento-dialog');
  if(i===1){
   await popup.getByRole('button',{name:'Anexar',exact:true}).click();await expect(form.locator('#financeiro-parcela-identificacao')).toBeVisible(); await expect(form.locator('#financeiro-parcela-identificacao')).toHaveText('Parcela: 2 de 3');
   await form.locator('input[type=file]').setInputFiles(arquivoCpd084());await form.getByRole('button',{name:'Pagar registro financeiro',exact:true}).click();
  }else await popup.getByRole('button',{name:'Pagar',exact:true}).click();
  await indicadores([-10000*(i+1),10000,10000,0]);
  const depoisDoPagamento=await page.evaluate(()=>CheckData.listar('financeiro'));
  expect(depoisDoPagamento.filter(r=>r.id!==serie[i].id))
   .toEqual(antesDoPagamento.filter(r=>r.id!==serie[i].id));
  expect(depoisDoPagamento.find(r=>r.id===serie[i].id)).toMatchObject({
   pago:true,dataPagamento:vencimentos[i],
   comprovante:i===1?expect.objectContaining({nome:'nota.pdf'}):null
  });
 }
 const antes=await page.evaluate(()=>CheckData.listar('financeiro'));
 const extrato=await abrirEdicaoExtratoCpd085(page,serie[2].id);
 await expect(form.locator('#financeiro-parcela-identificacao')).toBeVisible(); await expect(form.locator('#financeiro-parcela-identificacao')).toHaveText('Parcela: 3 de 3');
 await form.locator('input[type=file]').setInputFiles(arquivoCpd084('terceira.pdf'));await form.getByRole('button',{name:'Salvar registro financeiro',exact:true}).click();
 await expect(form).not.toBeVisible();
 const terceira=await page.evaluate(id=>CheckData.listar('financeiro').find(r=>r.id===id),serie[2].id);
 expect(terceira.pago).toBe(true);
 expect(terceira.comprovante.nome).toBe('terceira.pdf');
 const registro=extrato.locator('.comprovantes-registro[data-record-id="'+serie[2].id+'"]');
 await expect(registro).toHaveCount(1);
 await expect(registro.locator('a.extrato-registro-download')).toBeVisible();
 await registro.locator('[data-extrato-editar]').click();
 await form.locator('#financeiro-situacao-visual').selectOption('pendente');await form.getByRole('button',{name:'Salvar registro financeiro',exact:true}).click();
 await page.locator('.financeiro-pagamento-dialog').getByRole('button',{name:'Confirmar',exact:true}).click();await indicadores([-20000,10000,0,10000]);
 await conferirReversaoExtratoCpd085(page,extrato,serie[2].id);
 const depois=await page.evaluate(()=>CheckData.listar('financeiro'));expect(depois).toHaveLength(3);expect(depois.slice(0,2)).toEqual(antes.slice(0,2));expect(depois[2].pago).toBe(false);expect(depois[2].comprovante).toBeNull();expect(depois.map(r=>r.numeroParcela)).toEqual([1,2,3]);
 expect(depois.map(r=>r.data)).toEqual(vencimentos);
 expect(depois.map(r=>r.diaVencimentoOriginal)).toEqual([31,31,31]);
 expect(depois.map(r=>r.id)).toEqual(serie.map(r=>r.id));
 expect(depois.map(r=>r.grupoParcelamentoId)).toEqual(serie.map(r=>r.grupoParcelamentoId));
 expect(depois.map(r=>r.valorCentavos)).toEqual([10000,10000,10000]);
 await abrirCompetenciaAtualCpd0853(page,vencimentos[1]);
 await expect(card(serie[1].id)).toHaveCount(0);
 const extratoJaneiro=await abrirEdicaoExtratoCpd085(page,serie[1].id);
 await expect(form.locator('#financeiro-parcela-identificacao')).toHaveText('Parcela: 2 de 3');
 await expect(form.locator('.fin13-anexo-nome')).toHaveText('nota.pdf');
 await form.locator('.financeiro-layout-novo__cancel').click();
 await expect(form).not.toBeVisible();
 await extratoJaneiro.locator('[data-voltar]').click();
 expect(await page.evaluate(()=>CheckData.listar('financeiro'))).toEqual(depois);await indicadores([-20000,10000,10000,0]);
});
