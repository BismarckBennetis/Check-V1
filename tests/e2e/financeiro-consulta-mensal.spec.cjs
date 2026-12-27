const { test, expect } = require('@playwright/test');

test('consulta mensal: pendências, parcelas, receitas e quatro ordenações', async ({ page }, info) => {
    test.skip(!['Mobile-360','Mobile-390'].includes(info.project.name), 'Escopo mobile');
    await page.clock.setFixedTime(new Date('2026-12-12T12:00:00-04:00'));
    await page.goto('/');
    await page.evaluate(() => {
        const base={descricao:'',tipo:'despesa',tipoLancamento:'avista',pago:false,prioritaria:false};
        const adicionar = r => CheckData.adicionar('financeiro', {...base,...r});
        adicionar({titulo:'Parcela dezembro',data:'2026-12-02',valorCentavos:300,tipoLancamento:'parcelado',grupoParcelamentoId:'teste-consulta-mensal',numeroParcela:2,quantidadeParcelas:10,diaVencimentoOriginal:2});
        adicionar({titulo:'Pendente média',data:'2026-12-08',valorCentavos:200});
        adicionar({titulo:'Pendente recente',data:'2026-12-15',valorCentavos:100});
        adicionar({titulo:'Despesa paga',data:'2026-12-03',valorCentavos:400,pago:true});
        adicionar({titulo:'Parcela janeiro',data:'2027-01-02',valorCentavos:300,tipoLancamento:'parcelado',grupoParcelamentoId:'teste-consulta-mensal',numeroParcela:3,quantidadeParcelas:10,diaVencimentoOriginal:2});
        adicionar({titulo:'Receita dezembro',tipo:'receita',data:'2026-12-04',valorCentavos:500,pago:true});
    });
    await page.evaluate(() => CheckApp.abrirModulo('financeiro'));
    const painel=page.locator('.meus-planos-painel[data-painel="financeiro"]');
    const lista=painel.locator('.check-module-list');
    const titulos=lista.locator('.check-financial-record h3');
    const calendario=painel.locator('.financeiro-consulta-calendario');
    const dialogo=painel.locator('.financeiro-consulta-dialog');
    const selecionar=async (ano,mes) => {
        await calendario.click();
        let atual=Number(await dialogo.locator('.financeiro-periodo-ano strong').innerText());
        while(atual!==ano) {
            await dialogo.getByRole('button',{name:atual<ano?'Próximo ano':'Ano anterior'}).click();
            atual+=atual<ano?1:-1;
        }
        await dialogo.getByRole('button',{name:mes,exact:true}).click();
    };
    await selecionar(2026,'Dezembro');
    const ordens=[['Mais recentes',['Pendente recente','Pendente média','Parcela dezembro']],['Mais antigas',['Parcela dezembro','Pendente média','Pendente recente']],['Maior valor',['Parcela dezembro','Pendente média','Pendente recente']],['Menor valor',['Pendente recente','Pendente média','Parcela dezembro']]];
    for(const [ordem,esperado] of ordens) {
        await painel.locator('.financeiro-consulta-ordem').click();
        await dialogo.getByRole('button',{name:ordem,exact:true}).click();
        await expect(titulos).toHaveText(esperado);
    }
    await expect(lista).toContainText('Parcelado: 2 de 10');
    await expect(lista).toContainText('3,00');
    await expect(lista).not.toContainText('Despesa paga');
    await painel.locator('.financeiro-consulta-receita').click();
    await expect(titulos).toHaveText(['Receita dezembro']);
    await painel.locator('.financeiro-consulta-despesa').click();
    await selecionar(2027,'Janeiro');
    await expect(titulos).toHaveText(['Parcela janeiro']);
    await expect(lista).toContainText('Parcelado: 3 de 10');
    await expect(painel.locator('.financeiro-consulta-ordem')).toHaveText('Menor valor');
    await expect(painel.locator('.financeiro-consulta-despesa')).toHaveAttribute('aria-pressed','true');
    await selecionar(2026,'Dezembro');
    await expect(titulos).toHaveText(ordens[3][1]);
});
