'use strict';
const assert=require('node:assert/strict');
const {smoke}=require('./smoke.cjs');
const {FalhaAppium}=require('../appium-client.cjs');
const SAIDA='.android-saida-dialog[open]';
const PAINEL=m=>'.meus-planos-painel[data-painel="'+m+'"]';
const FORM=m=>m==='financeiro'?'.financeiro-novo-dialog[open]':PAINEL(m)+' .check-module-dialog[open]';
const MODULOS=[['estudo','Estudo','.card-estudo'],['rotina','Rotina','#painel-rotina'],['compromisso','Compromisso','#painel-compromisso'],['lembrete','Lembrete','#painel-lembrete']];
async function estadoPosLimpeza(c) {
    const vis=async s=>Boolean(await c.elementoVisivel(s));
    return {meusPlanos:await vis('body.pagina-meus-planos-ativa'),principal:await vis('.grade-cards'),
        dialogo:await vis('dialog[open]'),formulario:await vis('.financeiro-novo-dialog[open], form.check-module-form:not([hidden])'),
        menu:await vis('body.menu-lateral-aberto'),teclado:null,saida:await vis(SAIDA)};
}
async function retornarAposLimpeza(c,stats,{antesDaTroca,antesDoEnvio,aposEnvio}={}) {
    if(stats.limpeza!=='CONCLUIDA')throw new FalhaAppium('PRECONDICAO_POS_EXCLUSAO','Limpeza exclusiva ainda nao comprovada.');
    const transicao={antes:null,depois:null};stats.retornoPosLimpeza=transicao;
    transicao.antes=await estadoPosLimpeza(c);
    const a=transicao.antes;
    if(!a.meusPlanos||a.dialogo||a.formulario||a.menu||a.teclado||a.saida)throw new FalhaAppium('PRECONDICAO_POS_EXCLUSAO','Camada ativa apos exclusao nao permite Back do painel.');
    try{await executarBackVerificado(c,'body.pagina-meus-planos-ativa','.grade-cards',stats,async()=>{
        // DOM primeiro, depois identidade/IME/foreground em nativo; nenhuma reconexao antes do Back.
        if(antesDaTroca)await antesDaTroca();
        await c.confirmarActivityHomologacao();
        transicao.antes.teclado=await c.tecladoVisivel();
        transicao.antes.foreground=await c.estadoAplicativo()===4;
        if(transicao.antes.teclado||!transicao.antes.foreground)throw new FalhaAppium('PRECONDICAO_POS_EXCLUSAO','IME ou foreground impedem Back do painel.');
    },async()=>{
        transicao.nativoDepois={foreground:true,teclado:await c.tecladoVisivel()};
    },antesDoEnvio,aposEnvio);}
    catch(erro){
        // Sem recuperacao apos timeout/identidade; somente observar falha funcional com transporte valido.
        if(erro.code==='ERR_ASSERTION')transicao.depois=await estadoPosLimpeza(c).catch(()=>null);
        throw erro;
    }
    transicao.depois={...await estadoPosLimpeza(c),...transicao.nativoDepois};
    const d=transicao.depois;
    assert.ok(!d.meusPlanos&&d.principal&&!d.dialogo&&!d.formulario&&!d.menu&&!d.teclado&&!d.saida,'BACK_HIERARQUIA_INVALIDA apos limpeza.');
}
async function executarBackVerificado(c,superior,inferior,stats,antesDoBack,aposBack,antesDoEnvio,aposEnvio) {
    if(!await c.elementoVisivel(superior))throw new FalhaAppium('PRECONDICAO','Camada superior nao disponivel.');
    if(antesDoBack)await antesDoBack();
    if(antesDoEnvio)await c.voltarNativo(async()=>{await antesDoEnvio();stats.backs++;});
    else {stats.backs++;await c.voltarNativo();}
    if(aposEnvio)await aposEnvio();
    assert.equal(await c.estadoAplicativo(),4,'Back deixou aplicativo indevidamente.');
    if(aposBack)await aposBack();
    await c.selecionarWebViewHomologacao();
    try {await c.esperarCondicao(async()=>{
        assert.equal(await c.elementoVisivel(SAIDA),null,'BACK_HIERARQUIA_INVALIDA: saida antecipada.');
        return !(await c.elementoVisivel(superior))&&Boolean(await c.elementoVisivel(inferior));
    });}catch(e){
        if(e.codigo==='CONDICAO_AUSENTE'){const erro=new assert.AssertionError({message:'Transicao de camada nao confirmada.'});erro.codigoContrato='BACK_HIERARQUIA_INVALIDA';throw erro;}
        if(e.code==='ERR_ASSERTION')e.codigoContrato='BACK_HIERARQUIA_INVALIDA';throw e;
    }
    assert.equal(await c.elementoVisivel(superior),null);assert.ok(await c.elementoVisivel(inferior));
}
async function and02(c,etapa,registrar=()=>{}, {execucao}={}) {
    if(typeof execucao!=='string'||!/^[A-Za-z0-9-]+$/.test(execucao))throw new FalhaAppium('PRECONDICAO','Identificador de execucao obrigatorio.');
    const base='AUT-AND02-'+execucao;
    const stats={backs:0,backsIME:0,limpeza:'NAO_NECESSARIA',verificacoes:[],etapas:[]};
    const etapaOriginal=etapa;
    etapa=async(nome,acao)=>{
        const modulo=MODULOS.find(m=>nome.endsWith(m[1]))?.[0] || (/AND02-0[3-6]|Limpeza/.test(nome)?'financeiro':null);
        const detalhe={nome,modulo,preCondicao:'PENDENTE',transicaoEsperada:nome,transicaoObservada:'PENDENTE',resultado:'PENDENTE',backs:0};
        const inicio=Date.now(),antes=stats.backs;stats.etapas.push(detalhe);
        try{await etapaOriginal(nome,acao);detalhe.preCondicao='CONFIRMADA';detalhe.transicaoObservada='Verificacoes especificas satisfeitas';detalhe.resultado='APROVADO';}
        catch(e){detalhe.resultado=e.code==='ERR_ASSERTION'?'REPROVADO':'BLOQUEADO';detalhe.transicaoObservada='Transicao nao comprovada; etapas posteriores dependentes nao executadas';throw e;}
        finally{detalhe.duracaoMs=Date.now()-inicio;detalhe.backs=stats.backs-antes;}
    };
    let proprio=null;
    const click=async css=>c.clicarElemento(await c.localizarElemento(css));
    const vis=async css=>Boolean(await c.elementoVisivel(css));
    const exigir=async css=>{await c.esperarCondicao(()=>c.elementoVisivel(css));};
    const consultar=(modulo,marker,esperado)=>c.consultarMarcadorExecucao(modulo,marker,esperado);
    async function semMarcador(m,marker){assert.equal((await consultar(m,marker)).total,0,'Marcador cancelado foi persistido.');stats.verificacoes.push({modulo:m,descarteConfirmado:true});}
    async function prepararTeclado(form){
        await c.selecionarContextoNativo();
        if(await c.tecladoVisivel()){
            stats.backsIME++;await c.voltarNativo();await c.esperarCondicao(async()=>!(await c.tecladoVisivel()));
        }
        await c.selecionarWebViewHomologacao();assert.ok(await vis(form),'IME nao deve cancelar ficha.');
    }
    async function abrirPainel(m,nome,card){
        // Navegacao existente, nunca muda competencia por API ou injecao.
        await c.clicarElemento(await c.localizarXPathUnico("//*[@id='navegacao-global']//button[contains(@class,'botao-menu')][normalize-space(.)='"+nome+"']"));
        await click(card+' .botao-detalhes');await exigir(PAINEL(m));
    }
    async function abrirCadastro(m){await click(m==='financeiro'?PAINEL(m)+' [aria-label="Adicionar nova despesa financeira"]':PAINEL(m)+' .check-module-add');await exigir(FORM(m));}
    async function voltarPainel(m){await executarBackVerificado(c,'body.pagina-meus-planos-ativa','.grade-cards',stats);}
    async function cancelarModulo(m,nome,card){
        await abrirPainel(m,nome,card);await abrirCadastro(m);
        const marker=base+'-'+m;await semMarcador(m,marker);
        await c.preencherCampo(FORM(m)+' [name="titulo"]',marker);await prepararTeclado(FORM(m));
        await executarBackVerificado(c,FORM(m),PAINEL(m),stats);await semMarcador(m,marker);
        await voltarPainel(m);
    }
    try{
        await smoke(c,etapa);
        await etapa('AND02-00 Condicao inicial segura',async()=>{
            await c.confirmarActivityHomologacao();await c.selecionarWebViewHomologacao();
            if(await vis('dialog[open]')||await vis('form.check-module-form:not([hidden])'))throw new FalhaAppium('PRECONDICAO','Ficha ou dialogo previo aberto; preservar dados e bloquear preparacao.');
            if(await vis('body.menu-lateral-aberto'))await executarBackVerificado(c,'body.menu-lateral-aberto','.grade-cards',stats);
            if(await vis('body.pagina-meus-planos-ativa'))await voltarPainel();
            if(!await vis('.grade-cards'))throw new FalhaAppium('PRECONDICAO','Pagina principal nao disponivel.');
        });
        await etapa('AND02-01 Menu',async()=>{await click('[data-menu-lateral-toggle]');await exigir('#painel-esquerdo');await executarBackVerificado(c,'body.menu-lateral-aberto','.grade-cards',stats);assert.equal(await vis('#painel-esquerdo'),false);});
        await etapa('AND02-02 Meus Planos',async()=>{await abrirPainel('financeiro','Financeiro','.card-financeiro');await voltarPainel();});
        await etapa('AND02-03 Cadastro cancelado',async()=>{
            await abrirPainel('financeiro','Financeiro','.card-financeiro');
            await semMarcador('financeiro',base+'-cancel');
            await abrirCadastro('financeiro');await c.preencherCampo('#financeiro-despesa-visual',base+'-cancel');await c.preencherCampo('#financeiro-valor-visual','1,00');await prepararTeclado(FORM('financeiro'));
            await executarBackVerificado(c,FORM('financeiro'),PAINEL('financeiro'),stats);await semMarcador('financeiro',base+'-cancel');
        });
        await etapa('AND02-04 Dialogo superior de parcelas',async()=>{
            await semMarcador('financeiro',base+'-parcelas');await abrirCadastro('financeiro');
            await c.preencherCampo('#financeiro-despesa-visual',base+'-parcelas');await c.preencherCampo('#financeiro-valor-visual','1,00');await prepararTeclado(FORM('financeiro'));
            await click('#financeiro-tipo-lancamento-visual option[value="parcelado"]');await exigir('.financeiro-parcelas-dialog[open]');
            await prepararTeclado('.financeiro-parcelas-dialog[open]');
            await executarBackVerificado(c,'.financeiro-parcelas-dialog[open]',FORM('financeiro'),stats);assert.ok(await vis(PAINEL('financeiro')));
            await semMarcador('financeiro',base+'-parcelas');
        });
        await etapa('AND02-05 Segundo Back',async()=>{await executarBackVerificado(c,FORM('financeiro'),PAINEL('financeiro'),stats);await semMarcador('financeiro',base+'-parcelas');});
        await etapa('AND02-06 Edicao descartada',async()=>{
            const marker=base+'-edicao';assert.equal((await consultar('financeiro',marker)).total,0);
            await abrirCadastro('financeiro');await c.preencherCampo('#financeiro-despesa-visual',marker);await c.preencherCampo('#financeiro-valor-visual','1,00');
            const data=await c.atributoElemento(await c.localizarElemento('#financeiro-vencimento-visual'),'value');
            await prepararTeclado(FORM('financeiro'));stats.limpeza='PENDENTE';stats.marcadorLimpeza=marker;await click(FORM('financeiro')+' .financeiro-layout-novo__save');
            await c.esperarCondicao(async()=>!(await vis(FORM('financeiro'))));
            const row="//*[@data-painel='financeiro']//article[@data-record-id][header/h3[normalize-space(.)='"+marker+"']]";
            const id=await c.atributoElemento(await c.localizarXPathUnico(row),'data-record-id');
            if(typeof id!=='string'||!id)throw new FalhaAppium('PRECONDICAO','Registro criado sem identidade conclusiva.');
            proprio={marker,id};const esperado={valorCentavos:100,data,pago:false};
            assert.equal((await consultar('financeiro',marker,esperado)).inalterados,1);
            await c.clicarElemento(await c.localizarXPathUnico(row+"//button[@data-check-action='editar']"));await exigir(FORM('financeiro'));
            await c.preencherCampo('#financeiro-despesa-visual',marker+'-editado');await prepararTeclado(FORM('financeiro'));
            await executarBackVerificado(c,FORM('financeiro'),PAINEL('financeiro'),stats);
            const estado=await consultar('financeiro',marker,esperado);assert.equal(estado.total,1);assert.equal(estado.editados,0);assert.equal(estado.inalterados,1);
            await c.clicarElemento(await c.localizarXPathUnico(row+"//button[@data-check-action='editar']"));await exigir(FORM('financeiro'));
            assert.equal(await c.atributoElemento(await c.localizarElemento('#financeiro-despesa-visual'),'value'),marker);
            await prepararTeclado(FORM('financeiro'));await executarBackVerificado(c,FORM('financeiro'),PAINEL('financeiro'),stats);
            stats.verificacoes.push({modulo:'financeiro',edicaoDescartada:true});
        });
        await etapa('AND02 Limpeza exclusiva da execucao',async()=>{
            await c.excluirRegistroExecucao(proprio.marker,proprio.id);
            try{await c.esperarCondicao(async()=>(await consultar('financeiro',proprio.marker)).total===0);}
            catch(erro){
                if(erro.codigo==='CONDICAO_AUSENTE')
                    throw new FalhaAppium('EXCLUSAO_NAO_COMPROVADA','Marcador ainda presente apos confirmacao.');
                throw erro;
            }
            stats.limpeza='CONCLUIDA';
        });
        await etapa('AND02 Retorno apos limpeza',()=>retornarAposLimpeza(c,stats));
        for(const m of MODULOS)await etapa('AND02-07 '+m[1],()=>cancelarModulo(...m));
        await etapa('AND02-08 Retorno a raiz',async()=>{await abrirPainel('financeiro','Financeiro','.card-financeiro');await voltarPainel();});
        await etapa('AND02-09 Saida somente na raiz',async()=>{
            stats.backs++;await c.voltarNativo();await c.selecionarWebViewHomologacao();await exigir(SAIDA);
            await click(SAIDA+' [data-saida-cancelar]');await c.esperarCondicao(async()=>!(await vis(SAIDA)));
            await c.confirmarActivityHomologacao();assert.equal(await c.estadoAplicativo(),4);await c.selecionarWebViewHomologacao();assert.equal(await c.obterTitulo(),'Check.ing');
        });
    }finally{registrar({...stats,backsTotal:stats.backs+stats.backsIME});}
}
module.exports={and02,executarBackVerificado,retornarAposLimpeza};
