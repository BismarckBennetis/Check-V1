'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');
const { criarCliente, FalhaAppium } = require('./appium-client.cjs');
const { validarPacoteHomologacao } = require('./pacote-homologacao.cjs');

const PACOTE = 'com.checking.app.test', UDID = '192.168.1.18:44219';
const painel = '.meus-planos-painel[data-painel="financeiro"]';
const dialogo = '.financeiro-consulta-dialog[open]';
const calendario = painel + ' .financeiro-consulta-calendario';
const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const nomes = ['Abertura','Mês e ano selecionados','Navegação anual','Cancelamento','Aplicação efetiva','Filtro Receitas/Despesas','Ordenação','Voltar nativo','Reabertura'];

async function executar() {
    const inicio = Date.now(), id = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID();
    const raiz = path.resolve(__dirname, '../../test-evidence/aut-and');
    const pasta = path.join(raiz, id);
    await fs.mkdir(raiz, { recursive: true }); await fs.mkdir(pasta);
    const report = { cenario:'CPD-10.5.39.3', execucao:id, inicio:new Date(inicio).toISOString(), pacote:PACOTE, udid:UDID,
        identidadeConfirmada:false, criterios:nomes.map((nome,i)=>({ id:`MES-0${i+1}`, nome, resultado:'PENDENTE' })), evidencias:[], erros:[] };
    const c = criarCliente({ udid:UDID, pacote:PACOTE }, { execucao:id });
    let original = null, alterado = false, seguro = false;
    const vis = async selector => Boolean(await c.elementoVisivel(selector));
    const click = async selector => c.clicarElemento(await c.localizarElemento(selector));
    const text = async selector => c.obterTexto(await c.localizarElemento(selector));
    const exigir = async selector => c.esperarCondicao(() => c.elementoVisivel(selector));
    const periodo = async () => {
        const ano = Number(await text(dialogo + ' .financeiro-periodo-ano strong'));
        const nome = await text(dialogo + ' .financeiro-periodo-meses button[aria-pressed="true"]');
        const mes = meses.indexOf(nome) + 1;
        assert.ok(Number.isInteger(ano) && ano >= 1 && mes > 0, 'Seleção mensal inválida.');
        return { ano, mes, valor:String(ano).padStart(4,'0')+'-'+String(mes).padStart(2,'0') };
    };
    const rotulo = valor => calendario + '[aria-label="Selecionar competência: ' + valor + '"]';
    const abrir = async () => { await click(calendario); await exigir(dialogo); };
    const cancelar = async () => { await c.clicarElemento(await c.localizarXPathUnico("//dialog[contains(@class,'financeiro-consulta-dialog') and @open]//button[normalize-space(.)='Cancelar']")); await c.esperarCondicao(async()=>!(await vis(dialogo))); };
    const escolher = async (ano, mes) => {
        let atual = Number(await text(dialogo + ' .financeiro-periodo-ano strong'));
        while (atual !== ano) {
            await click(dialogo + (atual < ano ? ' button[aria-label="Próximo ano"]' : ' button[aria-label="Ano anterior"]'));
            atual += atual < ano ? 1 : -1;
            assert.equal(Number(await text(dialogo + ' .financeiro-periodo-ano strong')), atual);
        }
        await click(dialogo + ' .financeiro-periodo-meses button:nth-child(' + mes + ')');
        await c.esperarCondicao(async()=>!(await vis(dialogo)));
    };
    async function etapa(i, acao) {
        const item=report.criterios[i], t=Date.now(); item.inicio=new Date(t).toISOString();
        try { const observacao=await acao(); item.resultado='APROVADO'; if(observacao) item.observacao=observacao; }
        catch(e) { item.resultado=e.codigo==='SEM_DADOS' ? 'BLOQUEADO' : e.code==='ERR_ASSERTION' ? 'REPROVADO' : 'BLOQUEADO';
            item.erro={ codigo:e.codigo || (e.code==='ERR_ASSERTION'?'ASSERTIVA':'INFRAESTRUTURA'), mensagem:e.codigo==='SEM_DADOS' ? e.message : 'Critério não comprovado; consulte operações técnicas.' };
            if(e.codigo!=='SEM_DADOS') throw e;
        } finally { item.duracaoMs=Date.now()-t; item.termino=new Date().toISOString(); }
    }
    try {
        validarPacoteHomologacao(PACOTE);
        await c.criarSessao(); report.identidadeConfirmada=true;
        await c.confirmarActivityHomologacao(); await c.selecionarWebViewHomologacao();
        assert.equal(new URL(await c.obterUrl()).origin,'https://localhost');
        if(await vis('dialog[open], form.check-module-form:not([hidden]), body.menu-lateral-aberto')) throw new FalhaAppium('PRECONDICAO','Interface anterior ocupada.');
        if(!await vis(painel)) {
            if(!await vis('.grade-cards')) throw new FalhaAppium('PRECONDICAO','Página inicial indisponível.');
            await c.clicarElemento(await c.localizarXPathUnico("//*[@id='navegacao-global']//button[contains(@class,'botao-menu')][normalize-space(.)='Financeiro']"));
            await click('.card-financeiro .botao-detalhes'); await exigir(painel);
        }
        seguro=true;
        await etapa(0, async()=>{ await abrir(); assert.equal(await text(dialogo+' h3'),'Selecionar período'); });
        await etapa(1, async()=>{
            const p=await periodo(); assert.ok(await vis(rotulo(p.valor)));
            original={...p, tipo:await vis(painel+' .financeiro-consulta-receita[aria-pressed="true"]')?'receita':'despesa', ordem:await text(painel+' .financeiro-consulta-ordem')};
            assert.ok(['Mais recentes','Mais antigas','Maior valor','Menor valor'].includes(original.ordem));
        });
        await etapa(2, async()=>{ await click(dialogo+' button[aria-label="Próximo ano"]'); assert.equal(Number(await text(dialogo+' .financeiro-periodo-ano strong')),original.ano+1); assert.ok(await vis(rotulo(original.valor))); });
        await etapa(3, async()=>{ await cancelar(); assert.ok(await vis(rotulo(original.valor))); });
        const alvo={ano:original.ano+(original.mes===12?1:0), mes:original.mes===12?1:original.mes+1};
        alvo.valor=String(alvo.ano).padStart(4,'0')+'-'+String(alvo.mes).padStart(2,'0');
        await etapa(4, async()=>{
            await abrir(); alterado=true; await escolher(alvo.ano,alvo.mes); assert.ok(await vis(rotulo(alvo.valor)));
            const lista=await text(painel+' .check-module-list');
            const datas=Array.from(lista.matchAll(/\b(\d{2})\/(\d{2})\/(\d{4})\b/g), m=>m[3]+'-'+m[2]);
            if(!datas.length) throw new FalhaAppium('SEM_DADOS','Nenhum registro com data visível no período; aplicação não comprovada.');
            assert.ok(datas.every(data=>data===alvo.valor),'Registro fora do período.');
            return 'Datas visíveis compatíveis com a competência; dados financeiros não são registrados.';
        });
        await etapa(5, async()=>{ assert.ok(await vis(painel+' .financeiro-consulta-'+original.tipo+'[aria-pressed="true"]')); });
        await etapa(6, async()=>{ assert.equal(await text(painel+' .financeiro-consulta-ordem'),original.ordem); });
        await etapa(7, async()=>{
            await abrir(); await c.confirmarActivityHomologacao();
            if(await c.tecladoVisivel() || await c.estadoAplicativo()!==4) throw new FalhaAppium('PRECONDICAO','IME ou aplicativo fora de primeiro plano.');
            await c.voltarNativo(); assert.equal(await c.estadoAplicativo(),4); await c.selecionarWebViewHomologacao();
            await c.esperarCondicao(async()=>!(await vis(dialogo))); assert.ok(await vis(rotulo(alvo.valor)));
        });
        await etapa(8, async()=>{ await abrir(); const p=await periodo(); assert.equal(p.valor,alvo.valor); await cancelar(); });
    } catch(e) { report.erros.push({ codigo:e.codigo || (e.code==='ERR_ASSERTION'?'ASSERTIVA':'INFRAESTRUTURA'), mensagem:'Execução interrompida; critérios dependentes não executados.' }); }
    finally {
        if(seguro && alterado && c.estado().sessaoValida && !c.estado().timeoutObservado) {
            try { if(await vis(dialogo)) await cancelar(); await abrir(); await escolher(original.ano,original.mes); assert.ok(await vis(rotulo(original.valor))); report.restauracao='PERÍODO ORIGINAL RESTAURADO'; }
            catch { report.restauracao='NÃO CONFIRMADA'; report.erros.push({codigo:'RESTAURACAO',mensagem:'Período original não foi comprovadamente restaurado.'}); }
        }
        for(const item of report.criterios) if(item.resultado==='PENDENTE') item.resultado='BLOQUEADO';
        try { await c.encerrarSessao(); report.encerramento='SESSÃO CRIADA ENCERRADA OU NÃO CRIADA'; }
        catch { report.encerramento='NÃO CONFIRMADO'; report.erros.push({codigo:'TEARDOWN',mensagem:'Encerramento não confirmado.'}); }
        report.operacoes=c.estado().operacoes; report.estadoRemotoDesconhecido=c.estado().remotoDesconhecido;
        report.termino=new Date().toISOString(); report.duracaoMs=Date.now()-inicio;
        report.resultado=report.erros.length || report.criterios.some(x=>x.resultado!=='APROVADO')?'NÃO APROVADO':'APROVADO';
        report.evidencias.push('report.json');
        await fs.writeFile(path.join(pasta,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    }
    console.log(report.resultado+' - '+path.join(pasta,'report.json'));
    process.exitCode=report.resultado==='APROVADO'?0:1;
}
executar().catch(()=>{ console.error('BLOQUEADO: relatório não preservado; nenhuma aprovação pode ser inferida.'); process.exitCode=1; });
