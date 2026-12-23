'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { criarCliente, FalhaAppium } = require('./appium-client.cjs');
const { APP_HOMOLOGACAO, validarPacoteHomologacao } = require('./pacote-homologacao.cjs');
const { smoke } = require('./cenarios/smoke.cjs');
const { and01 } = require('./cenarios/and01.cjs');
const { and02 } = require('./cenarios/and02.cjs');
const CENARIOS=Object.freeze({'SMOKE-ANDROID-01':smoke,AND01:and01,AND02:and02});

function argumentos(argv) {
    const values = {};
    for(let i=0;i<argv.length;i+=2) {
        const chave = argv[i]; const valor = argv[i+1];
        if(!['--udid','--package','--cenario'].includes(chave) || Object.hasOwn(values,chave) ||
            typeof valor!=='string' || !valor || valor.startsWith('--')) {
            throw new FalhaAppium('ARGUMENTOS','Argumento desconhecido, duplicado ou incompleto.');
        }
        values[chave]=valor;
    }
    validarPacoteHomologacao(values['--package']);
    if(!values['--udid'])throw new FalhaAppium('ARGUMENTOS','UDID explicito obrigatorio.');
    if(values['--cenario'] && !Object.hasOwn(CENARIOS,values['--cenario']))throw new FalhaAppium('ARGUMENTOS','Cenario nao autorizado.');
    return {udid:values['--udid'],pacote:values['--package'],...(values['--cenario']?{cenario:values['--cenario']}:{})};
}
function erroSeguro(erro) {
    if(erro instanceof FalhaAppium)return {codigo:erro.codigo,mensagem:erro.message,
        ...(erro.operacao ? {operacao:{...erro.operacao}} : {})};
    if(erro && erro.code==='ERR_ASSERTION')return {codigo:erro.codigoContrato==='BACK_HIERARQUIA_INVALIDA'?'BACK_HIERARQUIA_INVALIDA':'CONTRATO_SMOKE',mensagem:'Contrato tecnico do cenario nao atendido.'};
    return {codigo:'INFRAESTRUTURA',mensagem:'Operacao bloqueada por erro de infraestrutura ou configuracao.'};
}
function classificar(erro) { return erro && erro.code==='ERR_ASSERTION' ? 'REPROVADO' : 'BLOQUEADO'; }

async function executar(argv, {fetchImpl=globalThis.fetch, raiz=path.resolve(__dirname,'../../test-evidence/aut-and'), fsImpl=fs}={}) {
    const inicio=Date.now();
    const id=new Date(inicio).toISOString().replace(/[:.]/g,'-')+'-'+randomUUID();
    const pasta=path.join(raiz,id);
    const relatorio={cenario:'SMOKE-ANDROID-01',execucao:id,inicio:new Date(inicio).toISOString(),termino:null,duracaoMs:null,
        pacoteAutorizado:APP_HOMOLOGACAO,udid:null,versoes:{node:process.versions.node,appium:null,uiautomator2:null,webview:null,chromedriver:null},capabilities:null,
        identidadeConfirmada:false,capabilitiesFonte:'solicitadas',
        etapas:[],operacoes:[],resultado:'PENDENTE',erro:null,errosSecundarios:[],evidencias:[],estadoRemotoDesconhecido:false};
    let cliente=null;
    // mkdir sem recursive no diretorio de execucao: nunca reutilizar ou sobrescrever evidencias.
    await fsImpl.mkdir(raiz,{recursive:true});
    await fsImpl.mkdir(pasta);
    async function etapa(nome,acao) {
        const passo={nome,inicio:new Date().toISOString(),termino:null,resultado:'PENDENTE'};
        relatorio.etapas.push(passo);
        try { await acao();passo.resultado='APROVADO'; }
        catch(erro){passo.resultado=classificar(erro);passo.erro=erroSeguro(erro);throw erro;}
        finally {passo.termino=new Date().toISOString();}
    }
    try {
        let config;
        await etapa('Validar pacote e UDID',async()=>{
            config=argumentos(argv);
            relatorio.cenario=config.cenario || 'SMOKE-ANDROID-01';
            cliente=criarCliente({udid:config.udid,pacote:config.pacote},{fetchImpl,execucao:id});
            relatorio.udid=config.udid;relatorio.capabilities=cliente.estado().capabilities;
        });
        // criarSessao verifica ready antes do POST /session, sem verificacao duplicada.
        await etapa('Servidor ready e sessao exclusiva',()=>cliente.criarSessao());
        relatorio.identidadeConfirmada=true;
        relatorio.capabilitiesFonte='solicitadas; identidade retornada confirmada';
        relatorio.capabilities=cliente.estado().capabilities;
        Object.assign(relatorio.versoes,cliente.estado().versoes);
        await CENARIOS[relatorio.cenario](cliente,etapa,detalhes=>{
            if(relatorio.cenario==='AND02')relatorio.and02=detalhes;else relatorio.cicloVida=detalhes;
        },{execucao:id});
        relatorio.resultado='APROVADO';
    } catch(erro) {
        relatorio.resultado=classificar(erro);relatorio.erro=erroSeguro(erro);
        const falhaContexto=['CONTEXTO','WEBVIEW_AUSENTE','CHROMEDRIVER','WEBVIEW_JANELA_ENCERRADA','SESSAO_INVALIDA'].includes(erro.codigo) ||
            /\/contexts?$/.test(erro.operacao?.endpoint || '') ||
            /^(Descobrir|Selecionar|Confirmar contexto|NATIVE_APP)/.test(relatorio.etapas.at(-1)?.nome || '');
        const suprimir=cliente && (cliente.estado().timeoutObservado || falhaContexto);
        if(suprimir)relatorio.errosSecundarios.push({fase:'captura',codigo:'CAPTURA_SUPRIMIDA',
            mensagem:cliente.estado().timeoutObservado ? 'Captura suprimida: comando pode continuar ativo no servidor apos timeout.' : 'Captura suprimida: falha de contexto; nao repetir descoberta ou troca.'});
        if(cliente && cliente.estado().sessaoValida && !suprimir) {
            try {
                const captura=await cliente.capturarTela();
                await fsImpl.writeFile(path.join(pasta,'falha.png'),Buffer.from(captura,'base64'),{flag:'wx'});
                relatorio.evidencias.push('falha.png');
            } catch(falhaCaptura) {relatorio.errosSecundarios.push({fase:'captura',...erroSeguro(falhaCaptura)});}
        }
    } finally {
        if(cliente) {
            Object.assign(relatorio.versoes,cliente.estado().versoes);
            try { await etapa('Encerrar somente a sessao criada',()=>cliente.encerrarSessao()); }
            catch(erro) {
                relatorio.errosSecundarios.push({fase:'teardown',...erroSeguro(erro)});
                if(relatorio.resultado==='APROVADO') {relatorio.resultado='BLOQUEADO';relatorio.erro=erroSeguro(erro);}
            }
            relatorio.estadoRemotoDesconhecido=cliente.estado().remotoDesconhecido;
            relatorio.operacoes=cliente.estado().operacoes;
            relatorio.timeouts=cliente.estado().timeouts;
            relatorio.timeoutObservado=cliente.estado().timeoutObservado;
            relatorio.estrategiaReconexao=cliente.estado().estrategiaReconexao;
            relatorio.renovacoes=cliente.estado().renovacoes;
        }
        const termino=Date.now();relatorio.termino=new Date(termino).toISOString();relatorio.duracaoMs=termino-inicio;
        relatorio.evidencias.push('report.json');
        await fsImpl.writeFile(path.join(pasta,'report.json'),JSON.stringify(relatorio,null,2)+'\n',{flag:'wx'});
    }
    return {exitCode:relatorio.resultado==='APROVADO'?0:1,relatorio,pasta};
}
if(require.main===module) {
    executar(process.argv.slice(2)).then(({exitCode,relatorio,pasta})=>{
        console.log(relatorio.resultado+' - '+path.join(pasta,'report.json'));process.exitCode=exitCode;
    }).catch(()=>{console.error('BLOQUEADO: nao foi possivel preservar o relatorio. Nenhuma aprovacao pode ser inferida.');process.exitCode=1;});
}
module.exports={executar,argumentos,classificar};
