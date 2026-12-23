'use strict';
// Observacao opt-in: nao corrige foco, nao acrescenta Back nem repete HTTP.
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {createInterface}=require('node:readline/promises');
const {argumentos}=require('./appium-runner.cjs');
const {criarCliente,FalhaAppium,WEBVIEW}=require('./appium-client.cjs');
const {smoke}=require('./cenarios/smoke.cjs');
const {retornarAposLimpeza}=require('./cenarios/and02.cjs');
const {adb,lerJanelas,consultarJanelas}=require('./janelas-android.cjs');
const EXPERIMENTO='DIAG-AND02-06';
const PAINEL='.meus-planos-painel[data-painel="financeiro"]';

function argumentosDiagnostico(argv) {
    const base=[];
    let experimento=false;
    for(let i=0;i<argv.length;i+=2) {
        if(argv[i]!=='--experimento'){base.push(argv[i],argv[i+1]);continue;}
        if(experimento||argv[i+1]!==EXPERIMENTO)throw Error('Experimento desconhecido ou duplicado.');
        experimento=true;
    }
    return {...argumentos(base),experimento};
}

async function identidadeInstalacao(config) {
    try {
        const lista=(await adb(config,'pm','path',config.pacote)).trim().split(/\r?\n/);
        const caminhos=lista.map(l=>/^package:(\/[\w.=/+~-]+\.apk)$/.exec(l)?.[1]);
        if(!caminhos.length||caminhos.some(p=>!p))throw Error();
        const hashes=(await adb(config,'sha256sum',...caminhos)).trim().split(/\r?\n/).map(l=>/^([a-f0-9]{64})\s/.exec(l)?.[1]);
        if(hashes.length!==caminhos.length||hashes.some(h=>!h))throw Error();
        return hashes.sort().join(':');
    } catch { throw new FalhaAppium('APK_INDISPONIVEL','Identidade do APK instalado nao comprovada.'); }
}

function comparar(a,b) {
    if(!b||a.errosSecundarios?.length||b.errosSecundarios?.length)return 'INCONCLUSIVO';
    if(a.resultado==='APROVADO'&&b.resultado==='APROVADO')return 'NAO_REPRODUZIDA';
    if(a.resultado==='APROVADO'&&b.resultado==='REPROVADO')return 'DIFERENCIAL_W3C';
    if(a.resultado==='APROVADO'&&b.erro?.codigo==='JANELA_RESIDUAL')return 'JANELA_RESIDUAL_W3C';
    if(a.resultado==='REPROVADO'&&b.resultado==='REPROVADO')return 'INVESTIGAR_CAMINHO_COMUM';
    return 'INCONCLUSIVO';
}

function estadoInicial({principal,financeiro,meusPlanos,restauracao,livre}) {
    if(livre&&meusPlanos&&financeiro&&!principal)return 'FINANCEIRO';
    if(livre&&principal&&!meusPlanos&&!restauracao&&!financeiro)return 'PRINCIPAL';
    return 'INCOMPATIVEL';
}

async function pedirConfirmacao(timeout) {
    if(!process.stdin.isTTY)throw new FalhaAppium('OPERADOR_AUSENTE','Confirme em terminal interativo.');
    const rl=createInterface({input:process.stdin,output:process.stdout});
    try {
        await rl.question('Toque uma vez em OK na confirmação de exclusão do app de homologação, depois pressione Enter aqui. Não pressione Voltar. ',{signal:AbortSignal.timeout(timeout)});
    } catch { throw new FalhaAppium('CONFIRMACAO_MANUAL_NAO_COMPROVADA','Operador nao confirmou no prazo.'); }
    finally {rl.close();}
}

const gravar=(p,nome,dado)=>fs.writeFile(path.join(p,nome),JSON.stringify(dado,null,2)+'\n',{flag:'wx'});

function criarSonda(config,modo,verificarInstalacao) {
    const observacoes=[];
    let janelaBase,janelaConfirmacao,pendente=false;
    const registrar=(fase,dados={})=>observacoes.push({fase,instante:new Date().toISOString(),...dados});
    async function observar(fase,c,{referencia=false}={}) {
        const inicio=new Date().toISOString();
        let leitura;
        try {leitura=await consultarJanelas(config);}catch {/* formato/permissao indisponivel */}
        const fim=new Date().toISOString();
        const contexto=await c.obterContextoAtual();
        const visiveis=leitura?.janelas.filter(j=>j.visivel===true)||[];
        const focoConfirmado=visiveis.some(j=>j.id===leitura?.foco);
        const listaConfiavel=focoConfirmado&&leitura.janelas.every(j=>j.visivel!==null);
        if(referencia&&leitura.activity&&listaConfiavel&&visiveis.length===1)janelaBase=leitura.foco;
        const mesmaJanela=Boolean(janelaBase&&listaConfiavel&&leitura.foco===janelaBase);
        // A janela extra só é atribuída à confirmação se surgiu enquanto o alerta conhecido aguardava aceitação.
        if(fase==='ANTES_CONFIRMACAO'&&janelaBase&&listaConfiavel&&leitura.foco!==janelaBase&&visiveis.length<=2)
            janelaConfirmacao=leitura.foco;
        const confirmacaoVisivel=Boolean(janelaConfirmacao&&visiveis.some(j=>j.id===janelaConfirmacao));
        const semCamada=mesmaJanela&&visiveis.length===1;
        const janela=confirmacaoVisivel?'PRESENTE':semCamada&&janelaConfirmacao?'AUSENTE':'INDISPONIVEL';
        registrar(fase,{inicio,fim,contexto:contexto==='NATIVE_APP'||contexto===WEBVIEW?contexto:'INDETERMINADO',
            foco:mesmaJanela?'JANELA_BASE':focoConfirmado?'OUTRA_JANELA_DA_ACTIVITY':'INSEGURO_OU_INDISPONIVEL',janela});
        return {janela,semCamada};
    }
    function falharJanela(evidencia) {
        if(evidencia.janela==='PRESENTE')throw new FalhaAppium('JANELA_RESIDUAL','Janela da confirmacao ainda visivel.');
        if(!evidencia.semCamada||evidencia.janela!=='AUSENTE')
            throw new FalhaAppium('FOCO_OU_JANELA_INDETERMINADO','Nao foi comprovada a janela segura para Back.');
    }
    return {
        modo,observacoes,registrar,observar,verificarInstalacao,
        async preparar(c) {
            const ime=await c.tecladoVisivel();
            const web=await c.sondaAnd02('instalar');
            const principal=Boolean(await c.elementoVisivel('.grade-cards'));
            const financeiro=Boolean(await c.elementoVisivel(PAINEL));
            const segura=await observar('ESTADO_INICIAL',c);
            const livre=web.ativa&&!web.dialogo&&!web.formulario&&!web.menu&&!ime&&segura.semCamada;
            const estado=estadoInicial({principal,financeiro,meusPlanos:web.painel,restauracao:web.restauracao,livre});
            return {estado,principal,financeiro,meusPlanos:web.painel,restauracao:web.restauracao,
                dialogo:web.dialogo,formulario:web.formulario,menu:web.menu,ime,sondaAtiva:web.ativa};
        },
        async exigirPlanoSeguro(c) {
            const web=await c.sondaAnd02('ler');
            registrar('ESTADO_WEBVIEW',{focoDocumento:web.focoDocumento,meusPlanos:web.painel,
                dialogo:web.dialogo,formulario:web.formulario,menu:web.menu});
            if(!web.ativa||!web.painel||web.dialogo||web.formulario||web.menu||!await c.elementoVisivel(PAINEL))
                throw new FalhaAppium('CAMADA_OU_PAINEL_INSEGURO','Financeiro sem camadas nao confirmado.');
        },
        async antesDeExcluir(c) {
            await this.exigirPlanoSeguro(c);
            if(!(await observar('ANTES_EXCLUIR',c)).semCamada)
                throw new FalhaAppium('FOCO_INSEGURO','Foco da Activity nao confirmado antes da exclusao.');
        },
        exclusao:c=>({
            antesClique(){pendente=true;registrar('CLIQUE_EXCLUIR_ENVIADO');},
            async antesConfirmacao(){
                const evidencia=await observar('ANTES_CONFIRMACAO',c);
                if(evidencia.janela!=='PRESENTE')
                    throw new FalhaAppium('JANELA_CONFIRMACAO_NAO_IDENTIFICADA','Janela nativa nao distinguivel com seguranca.');
                registrar('CONFIRMACAO_INICIADA',{modo});
            },
            ...(modo==='manual'?{confirmarManual:async timeout=>{
                await pedirConfirmacao(timeout);
                registrar('OPERADOR_INFORMOU_TOQUE_OK',{modo});
            }}:{})
        }),
        retorno:c=>({
            antesDaTroca:()=>observar('ANTES_TROCA_PARA_NATIVO',c),
            antesDoEnvio:async()=>falharJanela(await observar('NATIVO_ANTES_BACK',c)),
            aposEnvio:()=>observar('NATIVO_APOS_BACK',c)
        }),
        async finalizar(c,stats) {
            // Após confirmação incerta, não consultar DOM nem tentar remover o alerta.
            if((pendente&&stats.limpeza!=='CONCLUIDA')||!c.estado().sessaoValida||c.estado().operacaoPossivelmenteAtiva)
                return {resultado:'INDISPONIVEL'};
            try {
                if(await c.obterContextoAtual()!==WEBVIEW)return {resultado:'INDISPONIVEL'};
                const web=await c.sondaAnd02('remover');
                return {...web,resultado:web.ativa?'COLETADO':'INDISPONIVEL'};
            } catch {return {resultado:'INDISPONIVEL'};}
        }
    };
}

async function executarIsolado(config,pasta,fetchImpl,sonda) {
    const execucao=randomUUID(),marker='AUT-AND02-'+execucao+'-edicao';
    const c=criarCliente({udid:config.udid,pacote:config.pacote},{execucao,fetchImpl});
    const stats={backs:0,limpeza:'NAO_NECESSARIA',marcadorLimpeza:marker};
    const report={diagnostico:sonda?EXPERIMENTO:'AUT-AND-01.5.13',resultado:'PENDENTE',stats,errosSecundarios:[]};
    const etapa=async(_nome,acao)=>acao();
    const click=async s=>c.clicarElemento(await c.localizarElemento(s));
    try {
        if(sonda)await sonda.verificarInstalacao();
        await c.criarSessao();
        if(sonda) {
            await c.confirmarActivityHomologacao();
            if(!(await sonda.observar('ATIVIDADE_INICIAL',c,{referencia:true})).semCamada) {
                report.inicial={estado:'INCOMPATIVEL'};
                throw new FalhaAppium('FOCO_INICIAL_INSEGURO','Janela inicial nao confirmada.');
            }
        }
        await smoke(c,etapa);
        await c.confirmarActivityHomologacao();await c.selecionarWebViewHomologacao();
        const iniciarFinanceiro=async()=>{
            await c.clicarElemento(await c.localizarXPathUnico("//*[@id='navegacao-global']//button[contains(@class,'botao-menu')][normalize-space(.)='Financeiro']"));
            await click('.card-financeiro .botao-detalhes');
        };
        if(sonda) {
            report.modo=sonda.modo;
            report.inicial=await sonda.preparar(c);
            if(report.inicial.estado==='INCOMPATIVEL')
                throw new FalhaAppium('ESTADO_INICIAL_INCOMPATIVEL','Raiz ou Financeiro seguro nao confirmado.');
            if(report.inicial.estado==='PRINCIPAL')await iniciarFinanceiro();
            await c.esperarCondicao(()=>c.elementoVisivel(PAINEL));
            await sonda.exigirPlanoSeguro(c);
        } else {
            if(!await c.elementoVisivel('.grade-cards')||await c.elementoVisivel('dialog[open], body.menu-lateral-aberto, body.pagina-meus-planos-ativa'))throw Error('PRECONDICAO');
            await iniciarFinanceiro();
        }
        if((await c.consultarMarcadorExecucao('financeiro',marker)).total!==0)throw Error('PRECONDICAO');
        await click('[data-painel="financeiro"] [aria-label="Adicionar nova despesa financeira"]');
        await c.preencherCampo('#financeiro-despesa-visual',marker);
        await c.preencherCampo('#financeiro-valor-visual','1,00');
        stats.limpeza='PENDENTE';
        await click((sonda?'.financeiro-novo-dialog[open]':'.financeiro-novo-dialog')+' .financeiro-layout-novo__save');
        await c.esperarCondicao(async()=>!await c.elementoVisivel('.financeiro-novo-dialog[open]'));
        if((await c.consultarMarcadorExecucao('financeiro',marker)).total!==1)throw Error('PRECONDICAO');
        const row="//*[@data-painel='financeiro']//article[@data-record-id][header/h3[normalize-space(.)='"+marker+"']]";
        const id=await c.atributoElemento(await c.localizarXPathUnico(row),'data-record-id');
        if(typeof id!=='string'||!id)throw Error('IDENTIDADE');
        if(sonda)await sonda.antesDeExcluir(c);
        await c.excluirRegistroExecucaoW3C(marker,id,sonda?.exclusao(c));
        if(sonda)await sonda.observar('APOS_CONFIRMACAO',c);
        await c.esperarCondicao(async()=>(await c.consultarMarcadorExecucao('financeiro',marker)).total===0);
        stats.limpeza='CONCLUIDA';
        if(sonda) {
            sonda.registrar('EXCLUSAO_COMPROVADA');
            await sonda.exigirPlanoSeguro(c);
        }
        await retornarAposLimpeza(c,stats,sonda?.retorno(c));
        report.resultado=sonda?'APROVADO':'TRANSICAO_OBSERVADA';
    } catch(e) {
        report.resultado='INCONCLUSIVO_OU_FALHA';
        report.erro={codigo:e.codigoContrato||e.codigo||'PRECONDICAO_OU_CONTRATO'};
        if(sonda) {
            report.resultado=e.code==='ERR_ASSERTION'&&stats.backs===1?'REPROVADO':'BLOQUEADO';
            if(report.resultado==='REPROVADO')report.erro.codigo=e.codigoContrato||'BACK_HIERARQUIA_INVALIDA';
        }
    } finally {
        if(sonda)report.web=await sonda.finalizar(c,stats);
        try{
            await c.encerrarSessao();
            if(sonda)report.encerramento=c.estado().operacoes.some(o=>o.metodo==='DELETE'&&o.endpoint==='/session/:id')?'CONFIRMADO':'SEM_SESSAO';
        }catch{
            report.errosSecundarios.push('ENCERRAMENTO_NAO_CONFIRMADO');
            if(sonda)report.encerramento='NAO_CONFIRMADO';
        }
        report.cliente=c.estado();
        await fs.writeFile(path.join(pasta,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
    }
    return {report,exitCode:['TRANSICAO_OBSERVADA','APROVADO'].includes(report.resultado)&&!report.errosSecundarios.length?0:1};
}

async function diagnosticar(argv) {
    const config=argumentosDiagnostico(argv);
    if(config.cenario!=='AND02')throw Error('Diagnostico restrito a AND02.');
    const raiz=path.resolve(__dirname,'../../test-evidence/aut-and-diagnostico');
    await fs.mkdir(raiz,{recursive:true});
    const pasta=path.join(raiz,new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID());
    await fs.mkdir(pasta);
    if(config.experimento)return executarComparacao(config,pasta);
    const observacoes=[];
    let confirmacaoIniciada=false;
    async function observar(fase) {
        const dado={fase,instante:new Date().toISOString(),resultado:'INDISPONIVEL'};
        try {
            // Nunca persistir dumpsys bruto: pode conter titulos de outras janelas.
            const dump=await adb(config,'dumpsys','window','windows');
            for(const [nome,chave] of [['foco','mCurrentFocus'],['appFocado','mFocusedApp']]) {
                const linha=dump.split(/\r?\n/).find(l=>l.includes(chave+'='));
                dado[nome]=!linha?'INDISPONIVEL':/\bnull\b/.test(linha)?'NULO':
                    linha.includes('com.checking.app.test/')?'HOMOLOGACAO':'OUTRO';
            }
            dado.resultado='COLETADO';
        } catch { /* Falha observacional nao mascara o resultado original. */ }
        observacoes.push(dado);
    }
    let resultado;
    try {
        resultado=await executarIsolado(config,pasta,async(url,options)=>{
            const endpoint=new URL(url).pathname;
            const accept=options.method==='POST'&&endpoint.endsWith('/alert/accept');
            const back=confirmacaoIniciada&&options.method==='POST'&&endpoint.endsWith('/appium/device/press_keycode');
            const contexto=confirmacaoIniciada&&options.method==='POST'&&endpoint.endsWith('/context');
            const fase=accept?'CONFIRMACAO':back?'BACK':contexto?'CONTEXTO':null;
            if(accept)confirmacaoIniciada=true;
            if(fase)await observar('ANTES_'+fase);
            try {
                const resposta=await fetch(url,options);
                if(fase)observacoes.push({fase:'HTTP_'+fase,status:resposta.status});
                return resposta;
            } finally {if(fase)await observar('DEPOIS_'+fase);}
        });
    } finally {
        await fs.writeFile(path.join(pasta,'foco.json'),JSON.stringify({
            diagnostico:'AUT-AND-01.5.13',observacoes,
            limites:'Foreground nao e foco. Foco HOMOLOGACAO nao prova ausencia de dialogo nativo nem entrega ao Capacitor. Coleta ADB altera timing; resultado nao equivale a homologacao. Reproducao isolada: cadastro sintetico, exclusao e retorno pelos contratos existentes, sem AND02-01 a 09.'
        },null,2)+'\n',{flag:'wx'});
        console.log(path.join(pasta,'foco.json'));
    }
    return resultado.exitCode;
}

async function executarComparacao(config,pasta) {
    let instalacao;
    let instalacaoComparada=false;
    const verificarInstalacao=async()=>{
        if(!process.stdin.isTTY)throw new FalhaAppium('OPERADOR_AUSENTE','O experimento exige terminal interativo.');
        const atual=await identidadeInstalacao(config);
        if(instalacao&&atual!==instalacao)throw new FalhaAppium('APK_DIVERGENTE','APK mudou entre os bracos.');
        instalacaoComparada=Boolean(instalacao);
        instalacao=atual;
    };
    const resultados=[];
    try {
        for(const [letra,modo] of [['A','manual'],['B','w3c']]) {
            const diretorio=path.join(pasta,letra);
            await fs.mkdir(diretorio);
            const sonda=criarSonda(config,modo,verificarInstalacao);
            const fetchComMarcos=async(url,options)=>{
                const rota=new URL(url).pathname;
                const operacao=options.method!=='POST'?null:
                    rota.endsWith('/context')?'TROCA_CONTEXTO':
                    rota.endsWith('/alert/accept')?'ACEITE_W3C':
                    rota.endsWith('/appium/device/press_keycode')?'BACK':null;
                if(operacao) {
                    const name=operacao==='TROCA_CONTEXTO'?JSON.parse(options.body).name:null;
                    const destino=name==='NATIVE_APP'||name===WEBVIEW?name:null;
                    sonda.registrar(operacao+'_ENVIO',destino?{destino}:{});
                }
                const resposta=await fetch(url,options);
                if(operacao)sonda.registrar(operacao+'_HTTP',{status:resposta.status});
                return resposta;
            };
            try {
                const {report}=await executarIsolado(config,diretorio,fetchComMarcos,sonda);
                resultados.push({braco:letra,modo,resultado:report.resultado,erro:report.erro,
                    errosSecundarios:report.errosSecundarios,encerramento:report.encerramento,
                    limpeza:report.stats.limpeza,backs:report.stats.backs,estadoInicial:report.inicial?.estado,
                    sinais:resumirEventos(report.web)});
                if(report.resultado==='BLOQUEADO'||report.errosSecundarios.length)break;
            } finally {
                await gravar(diretorio,'foco.json',{experimento:EXPERIMENTO,modo,observacoes:sonda.observacoes,
                    limites:'Janela correlacionada por token/visibilidade da Activity, nao por conteudo. Sem prova de foco do controle WebView. A coleta altera a cadencia; HTTP nao comprova entrega.'});
            }
        }
    } finally {
        await gravar(pasta,'comparacao.json',{experimento:EXPERIMENTO,bracos:resultados,
            resultado:resultados.length?comparar(...resultados):'INCONCLUSIVO',
            mesmoApk:instalacaoComparada,limite:'Diferencial experimental nao comprova causa raiz.'});
        console.log(path.join(pasta,'comparacao.json'));
    }
    return comparar(...(resultados.length?resultados:[{}]))==='NAO_REPRODUZIDA'?0:1;
}
function resumirEventos(web) {
    if(web?.resultado!=='COLETADO'||web.eventos.length===128)return {resultado:'INDISPONIVEL_OU_INCOMPLETO'};
    const inicio=web.eventos.findIndex(e=>e.tipo==='check:inicio-retornado');
    return {resultado:'COLETADO',backbutton:web.eventos.some(e=>e.tipo==='backbutton'),
        inicioRetornado:inicio!==-1,
        painelReativado:inicio!==-1&&web.eventos.slice(inicio+1).some(e=>e.tipo==='classe'&&
            e.classe==='pagina-meus-planos-ativa'&&!e.anterior&&e.posterior)};
}
if(require.main===module)diagnosticar(process.argv.slice(2)).then(code=>{process.exitCode=code;})
    .catch(()=>{console.error('BLOQUEADO: diagnostico inconclusivo; preservar pasta e relatorios existentes.');process.exitCode=1;});
module.exports={diagnosticar,argumentosDiagnostico,comparar,lerJanelas,estadoInicial};
