'use strict';
const { validarPacoteHomologacao, ACTIVITY_HOMOLOGACAO, CONTEXTO_HOMOLOGACAO } = require('./pacote-homologacao.cjs');
const SERVIDOR = 'http://127.0.0.1:4723';
const WEBVIEW = CONTEXTO_HOMOLOGACAO;
const ELEMENTO = 'element-6066-11e4-a52e-4f735466cecf';
const SEM_ALERTA=Symbol('sem alerta W3C');
const {validarInterface}=require('./cenarios/smoke.cjs');
const {consultarJanelas}=require('./janelas-android.cjs');
const MENSAGEM_EXCLUSAO='Deseja excluir este registro?';
const SONDA_AND02=`
    const acao=arguments[0], chave=Symbol.for('checking.diag.and02.06');
    const painel=()=>document.body.classList.contains('pagina-meus-planos-ativa');
    const restauracao=()=>document.documentElement.classList.contains('check-restaurar-meus-planos');
    const menu=()=>Boolean(document.body.classList.contains('menu-lateral-aberto') ||
        window.CheckApp?.retornoInterface?.menuAberto());
    if(acao==='instalar' && !window[chave] && window.CheckAndroidBack?.pronto) {
        const eventos=[];
        const registrar=(tipo, dados={})=>{
            if(eventos.length===128)return;
            eventos.push({tipo, instante:Date.now(), ...dados});
        };
        const back=()=>registrar('backbutton');
        const inicio=()=>registrar('check:inicio-retornado');
        const observer=new MutationObserver(registros=>{
            for(const [i,r] of registros.entries()){
                const classe=r.target===document.body?'pagina-meus-planos-ativa':'check-restaurar-meus-planos';
                const seguinte=registros.find((item,j)=>j>i&&item.target===r.target);
                const anterior=(r.oldValue||'').split(/\\s+/).includes(classe);
                const posterior=seguinte?(seguinte.oldValue||'').split(/\\s+/).includes(classe):r.target.classList.contains(classe);
                if(anterior!==posterior)registrar('classe', {classe,anterior,posterior});
            }
        });
        for(const alvo of [document.body,document.documentElement])
            observer.observe(alvo,{attributeFilter:['class'],attributeOldValue:true});
        document.addEventListener('backbutton',back);
        window.addEventListener('check:inicio-retornado',inicio);
        const remover=()=>{
            observer.disconnect();
            document.removeEventListener('backbutton',back);
            window.removeEventListener('check:inicio-retornado',inicio);
            clearTimeout(expiracao);
            delete window[chave];
        };
        const expiracao=setTimeout(remover,600000);
        window[chave]={eventos,remover};
    }
    const s=window[chave];
    const resultado={ativa:Boolean(s),eventos:s?.eventos||[],menu:menu(),painel:painel(),
        restauracao:restauracao(),focoDocumento:document.hasFocus(),
        dialogo:Boolean(document.querySelector('dialog[open]')),
        formulario:Object.values(window.CheckApp?.modulos||{}).some(m=>m.form&&!m.form.hidden&&m.form.getClientRects().length)};
    if(acao==='remover')s?.remover();
    return resultado;
`;
function classificarErroW3C({corpo}) {
    const erro=typeof corpo?.value?.error==='string'?corpo.value.error.trim().toLowerCase():'';
    return ({'no such window':'WEBVIEW_JANELA_ENCERRADA','invalid session id':'SESSAO_INVALIDA',
        'stale element reference':'REFERENCIA_DOM_OBSOLETA','session not created':'SESSAO_NAO_CRIADA'})[erro] || 'HTTP_W3C';
}

class FalhaAppium extends Error {
    constructor(codigo, mensagem, remotoDesconhecido = false) {
        super(mensagem); this.name = 'FalhaAppium'; this.codigo = codigo;
        this.remotoDesconhecido = remotoDesconhecido;
    }
}
function configuracao(options) {
    if (!options || Object.keys(options).some(k => !['udid', 'pacote', 'timeout', 'timeoutCriacao', 'timeoutContexto', 'timeoutTrocaContexto'].includes(k))) {
        throw new FalhaAppium('CONFIGURACAO', 'Configuracao ausente ou opcao nao autorizada.');
    }
    validarPacoteHomologacao(options.pacote);
    if (typeof options.udid !== 'string' || options.udid.length>256 || !/^[A-Za-z0-9_.:\[\]-]+$/.test(options.udid)) {
        throw new FalhaAppium('CONFIGURACAO', 'UDID explicito obrigatorio, sem espacos.');
    }
    for (const [key, max] of [['timeout',120000], ['timeoutCriacao',120000], ['timeoutContexto',120000], ['timeoutTrocaContexto',120000]]) {
        if (options[key] !== undefined && (!Number.isSafeInteger(options[key]) || options[key] < 1 || options[key] > max)) {
            throw new FalhaAppium('CONFIGURACAO', 'Timeout fora do intervalo autorizado.');
        }
    }
    return Object.freeze({ timeout:30000, timeoutCriacao:120000, timeoutContexto:60000, timeoutTrocaContexto:90000, ...options });
}
function criarCapabilities(options) {
    const c = configuracao(options);
    return { capabilities: { alwaysMatch: {
        platformName:'Android', 'appium:automationName':'UiAutomator2',
        'appium:udid':c.udid, 'appium:appPackage':c.pacote, 'appium:appActivity':ACTIVITY_HOMOLOGACAO,
        'appium:noReset':true, 'appium:fullReset':false, 'appium:newCommandTimeout':600,
        'appium:forceAppLaunch':true, 'appium:recreateChromeDriverSessions':true
    }, firstMatch:[{}] } };
}
function criarCliente(options, { fetchImpl = globalThis.fetch, agora = () => performance.now(), esperar = ms => new Promise(resolve=>setTimeout(resolve,ms)), criarSinal = ms => AbortSignal.timeout(ms), execucao, lerFoco=consultarJanelas } = {}) {
    const c = configuracao(options); // Sem HTTP se invalido.
    let sessao = null, identidade = false, encerrando = null, encerramentoTentado = false;
    let estadoRemotoDesconhecido = false, tentativaCriacao = false, capabilities = null, versaoServidor=null;
    const elementos = new Set();
    const operacoes = [];
    let timeoutObservado=false, operacaoPossivelmenteAtiva=false, webviewDescoberta=false;
    let fase='INICIALIZACAO',referenciaWebViewInvalida=false;const renovacoes=[];
    const falha = (codigo, texto) => new FalhaAppium(codigo, texto);
    function exigirSessao() {
        validarPacoteHomologacao(c.pacote);
        if (!sessao || !identidade || encerramentoTentado) throw falha('IDENTIDADE', 'Sessao autorizada indisponivel.');
        if(operacaoPossivelmenteAtiva)throw falha('OPERACAO_INDETERMINADA','Comando anterior sofreu timeout; recuperacao bloqueada.');
    }
    // Privado: nenhuma URL, comando execute ou endpoint arbitrario e exportado.
    async function requisitar(caminho, method='GET', body, timeout=c.timeout, observarAlerta=false) {
        const inicio=agora();
        const diagnostico={metodo:method,endpoint:caminho.replace(/^\/session\/[^/]+/,'/session/:id').replace(/\/element\/[^/]+/,'/element/:id'),timeoutMs:timeout,duracaoMs:0,resultado:'APROVADO',fase,statusHttp:null};
        try {
            const resposta = await fetchImpl(SERVIDOR + caminho, {
                method, redirect:'error', headers:{'Content-Type':'application/json'},
                ...(body === undefined ? {} : {body:JSON.stringify(body)}), signal:criarSinal(timeout)
            });
            diagnostico.statusHttp=Number.isInteger(resposta.status)?resposta.status:null;
            let envelope;
            try { envelope = await resposta.json(); }
            catch (erro) {
                if(['TimeoutError','AbortError'].includes(erro.name))throw erro;
                throw falha('JSON_INVALIDO', 'Resposta Appium nao contem JSON valido.');
            }
            if (!envelope || typeof envelope !== 'object' || !Object.hasOwn(envelope,'value')) {
                throw falha('RESPOSTA_INVALIDA', 'Envelope W3C invalido.');
            }
            if (!resposta.ok || (envelope.value && envelope.value.error)) {
                if(observarAlerta && envelope.value?.error==='no such alert')return SEM_ALERTA;
                // Nao propagar message/stacktrace do servidor: podem conter DOM ou dados privados.
                const codigo=classificarErroW3C({corpo:envelope});
                if(codigo!=='HTTP_W3C')throw falha(codigo,'Erro W3C sanitizado: '+codigo+'.');
                if(typeof envelope.value?.message==='string' && /chromedriver/i.test(envelope.value.message))throw falha('CHROMEDRIVER','Servidor reportou falha relacionada ao Chromedriver.');
                throw falha('HTTP_W3C', 'Appium retornou erro HTTP ou W3C.');
            }
            return envelope.value;
        } catch (erro) {
            const tratado=erro instanceof FalhaAppium ? erro : falha(['TimeoutError','AbortError'].includes(erro.name) ? 'TIMEOUT' : 'CONEXAO',
                ['TimeoutError','AbortError'].includes(erro.name) ? 'Tempo limite da requisicao Appium.' : 'Servidor Appium indisponivel.');
            if(tratado.codigo==='TIMEOUT'){timeoutObservado=true;operacaoPossivelmenteAtiva=true;}
            if(['WEBVIEW_JANELA_ENCERRADA','SESSAO_INVALIDA'].includes(tratado.codigo)){referenciaWebViewInvalida=true;elementos.clear();}
            if(tratado.codigo==='SESSAO_INVALIDA')identidade=false;
            diagnostico.resultado='BLOQUEADO';diagnostico.codigo=tratado.codigo;
            tratado.operacao=diagnostico;throw tratado;
        } finally {
            diagnostico.duracaoMs=Math.max(0,agora()-inicio);operacoes.push({...diagnostico});
        }
    }
    const rota = sufixo => '/session/' + encodeURIComponent(sessao) + sufixo;
    async function encerrarSessao() {
        if (encerrando) return encerrando;
        if (!sessao || encerramentoTentado) return;
        validarPacoteHomologacao(c.pacote);
        encerramentoTentado = true;
        encerrando = requisitar(rota(''), 'DELETE').then(() => { sessao=null; identidade=false;operacaoPossivelmenteAtiva=false; })
            .catch(erro => { estadoRemotoDesconhecido=true; throw erro; });
        return encerrando;
    }
    function validarRetorno(caps) {
        for (const [key, valor] of [['appPackage',c.pacote], ['udid',c.udid]]) {
            const encontrados = [caps[key],caps['appium:'+key]].filter(v => v !== undefined);
            if (!encontrados.length || encontrados.some(v => v !== valor)) throw falha('IDENTIDADE','Identidade retornada diverge da autorizada.');
        }
        for (const key of ['appActivity','appium:appActivity']) {
            if (caps[key] !== undefined && caps[key] !== ACTIVITY_HOMOLOGACAO) throw falha('IDENTIDADE','Activity retornada diverge da autorizada.');
        }
    }
    async function selecionar(contexto) {
        exigirSessao();
        if (!['NATIVE_APP',WEBVIEW].includes(contexto)) throw falha('CONTEXTO','Contexto nao autorizado.');
        await requisitar(rota('/context'),'POST',{name:contexto},c.timeoutTrocaContexto);
        elementos.clear();
        if (await requisitar(rota('/context')) !== contexto) throw falha('CONTEXTO','Troca de contexto nao confirmada.');
        return contexto;
    }
    async function exigirWebView() {
        exigirSessao();
        if (await requisitar(rota('/context')) !== WEBVIEW) throw falha('CONTEXTO','Operacao HTML exige WebView autorizada.');
    }
    async function descobrirWebViewHomologacao() {
        exigirSessao();webviewDescoberta=false;
        const deadline=agora()+c.timeoutContexto;
        while(true){
            const restantes=Math.floor(deadline-agora());
            if(restantes<=0)throw falha('WEBVIEW_AUSENTE','WebView autorizada ausente no deadline.');
            const contextos=await requisitar(rota('/contexts'),'GET',undefined,restantes);
            if(!Array.isArray(contextos)||contextos.some(x=>typeof x!=='string'))throw falha('CONTEXTO','Lista de contextos invalida.');
            if(agora()>=deadline)throw falha('WEBVIEW_AUSENTE','WebView autorizada ausente no deadline.');
            if(contextos.includes(WEBVIEW)){webviewDescoberta=true;return WEBVIEW;}
            const espera=Math.min(200,deadline-agora());if(espera>0)await esperar(espera);
        }
    }
    async function validarContextoNativo() {
        exigirSessao();
        if(await requisitar(rota('/context'))!=='NATIVE_APP')
            throw falha('CONTEXTO','Confirmacao nativa exige NATIVE_APP.');
    }
    async function verificarActivityAtual() {
        if(await requisitar(rota('/appium/device/current_package'))!==c.pacote){
            identidade=false;
            throw falha('IDENTIDADE','Activity fora do pacote autorizado.');
        }
        const activity=await requisitar(rota('/appium/device/current_activity'));
        if(activity!==ACTIVITY_HOMOLOGACAO&&activity!=='.MainActivity'){
            identidade=false;
            throw falha('IDENTIDADE','Activity atual divergente.');
        }
        return true;
    }
    async function abrirConfirmacao(cliente,marcador,id,{antesClique,aposIdentidade}={}) {
        await exigirWebView();
        if(!execucao||typeof marcador!=='string'||!marcador.startsWith('AUT-AND02-'+execucao+'-')||
            !/^AUT-AND02-[A-Za-z0-9-]+$/.test(marcador)||typeof id!=='string'||!id)
            throw falha('PRECONDICAO','Identidade de limpeza ausente.');
        const row="//*[@data-painel='financeiro']//article[@data-record-id][header/h3[normalize-space(.)='"+marcador+"']]";
        async function validarRegistro() {
            const registro=await cliente.localizarXPathUnico(row);
            if(await cliente.atributoElemento(registro,'data-record-id')!==id)
                throw falha('IDENTIDADE','Registro de limpeza divergente.');
        }
        await validarRegistro();
        await cliente.confirmarActivityHomologacao();
        if(aposIdentidade)await aposIdentidade();
        await cliente.selecionarWebViewHomologacao();
        await validarRegistro();
        const botao=await cliente.localizarXPathUnico(row+"//button[@data-check-action='excluir']");
        if(antesClique)antesClique();
        await cliente.clicarElemento(botao);
        if(await requisitar(rota('/alert/text'))!==MENSAGEM_EXCLUSAO)
            throw falha(aposIdentidade?'CONFIRMACAO_NATIVA_DIVERGENTE':'PRECONDICAO','Mensagem W3C de exclusao divergente.');
    }
    async function focoExclusao() {
        let leitura;
        try{leitura=await lerFoco(c);}catch{/* Saida e detalhes ADB nunca propagados. */}
        if(!leitura?.foco||!leitura.activityToken||!Number.isSafeInteger(leitura.display)||leitura.display<0||
            !Array.isArray(leitura.janelas)||
            !leitura.janelas.every(j=>typeof j.visivel==='boolean'))
            throw falha('JANELA_NATIVA_DIVERGENTE','Foco nativo indisponivel ou inconclusivo.');
        return leitura;
    }
    const mesmaActivity=(a,b)=>a.activityToken===b.activityToken&&a.display===b.display;
    function exigirMesmoFoco(a,b) {
        if(!mesmaActivity(a,b)||a.foco!==b.foco)
            throw falha('JANELA_NATIVA_DIVERGENTE','Token de janela, Activity ou display mudou.');
    }
    function somenteJanela(leitura,token) {
        const visiveis=leitura.janelas.filter(j=>j.visivel);
        return leitura.foco===token&&visiveis.length===1&&visiveis[0].id===token;
    }
    async function janelaAcessivelFocada(displayId) {
        await validarContextoNativo();
        const janelas=await requisitar(rota('/execute/sync'),'POST',{
            script:'mobile: listWindows',args:[{filters:{packageName:c.pacote,displayId},skipScreenshots:true}]
        });
        if(!Array.isArray(janelas))throw falha('JANELA_NATIVA_DIVERGENTE','Lista de janelas invalida.');
        const focadas=janelas.filter(j=>j?.isFocused===true);
        if(focadas.length!==1)throw falha('JANELA_NATIVA_DIVERGENTE','Foco acessivel nao univoco.');
        const [janela]=focadas;
        if(janela.packageName!==c.pacote)throw falha('IDENTIDADE','Janela acessivel fora do pacote autorizado.');
        if(janela.isActive!==true||janela.displayId!==displayId||
            !Number.isSafeInteger(janela.windowId)||janela.windowId<0)
            throw falha('JANELA_NATIVA_DIVERGENTE','Janela acessivel ativa nao comprovada.');
        return janela.windowId;
    }
    async function localizarConfirmacaoNativa(windowId) {
        await validarContextoNativo();
        const papeis=[
            ['message','android.widget.TextView',MENSAGEM_EXCLUSAO],
            ['button1','android.widget.Button','OK'],
            ['button2','android.widget.Button','CANCEL']
        ];
        async function buscar(xpath) {
            const encontrados=await requisitar(rota('/elements'),'POST',{using:'xpath',value:xpath});
            if(!Array.isArray(encontrados)||encontrados.some(e=>typeof e?.[ELEMENTO]!=='string'||!e[ELEMENTO]))
                throw falha('ELEMENTO','Elementos nativos invalidos.');
            return encontrados;
        }
        const ids=new Set();
        let positivo;
        for(const [papel,classe,texto] of papeis) {
            // WindowId vem da janela acessivel, nunca do token ADB.
            const base="//*[@window-id='"+windowId+"' and @resource-id='android:id/"+papel+"']";
            const candidatos=await buscar(base);
            if(!candidatos.length)throw falha(papel==='message'?'CONFIRMACAO_NATIVA_AUSENTE':'CONFIRMACAO_NATIVA_INDISPONIVEL','Controle nativo ausente.');
            if(candidatos.length!==1)throw falha('CONFIRMACAO_NATIVA_AMBIGUA','Controle nativo duplicado.');
            const exato=await buscar(base+"[@package='"+c.pacote+"' and @class='"+classe+"' and @text='"+texto+"']");
            if(exato.length!==1)throw falha('CONFIRMACAO_NATIVA_DIVERGENTE','Identidade do controle nativo divergente.');
            const id=exato[0][ELEMENTO];
            if(ids.has(id))throw falha('CONFIRMACAO_NATIVA_AMBIGUA','Controles nativos compartilham o mesmo elemento.');
            ids.add(id);
            const endpoint=rota('/element/'+encodeURIComponent(id));
            if(await requisitar(endpoint+'/displayed')!==true||await requisitar(endpoint+'/enabled')!==true)
                throw falha('CONFIRMACAO_NATIVA_INDISPONIVEL','Controle nativo oculto ou desabilitado.');
            if(papel!=='message') {
                const clicavel=await requisitar(endpoint+'/attribute/clickable');
                if(clicavel!==true&&clicavel!=='true')
                    throw falha('CONFIRMACAO_NATIVA_INDISPONIVEL','Botao nativo nao clicavel.');
            }
            if(papel==='button1')positivo=id;
        }
        return positivo;
    }
    return Object.freeze({
        async verificarServidor() {
            const value = await requisitar('/status');
            if (!value || value.ready !== true) throw falha('SERVIDOR_NAO_PRONTO','Servidor Appium nao esta pronto.');
            if(value.build && typeof value.build.version==='string' && /^[0-9.]+$/.test(value.build.version))versaoServidor=value.build.version;
            return true;
        },
        async criarSessao() {
            if (tentativaCriacao) throw falha('SESSAO','Criacao de sessao ja foi tentada.');
            validarPacoteHomologacao(c.pacote); tentativaCriacao=true;
            await this.verificarServidor();
            let value;
            try { value = await requisitar('/session','POST',criarCapabilities(c),c.timeoutCriacao); }
            catch (erro) { estadoRemotoDesconhecido=true; erro.remotoDesconhecido=true; throw erro; }
            if (!value || typeof value.sessionId !== 'string' || !/^[A-Za-z0-9._-]+$/.test(value.sessionId)) {
                estadoRemotoDesconhecido=true; throw new FalhaAppium('SESSAO','ID de sessao ausente ou invalido; estado remoto desconhecido.',true);
            }
            sessao=value.sessionId;
            try {
                if (!value.capabilities || typeof value.capabilities !== 'object') throw falha('IDENTIDADE','Capabilities retornadas ausentes.');
                validarRetorno(value.capabilities); capabilities=value.capabilities; identidade=true;
            } catch (erro) {
                try { await encerrarSessao(); } catch { /* Estado desconhecido mantido; preservar erro original. */ }
                throw erro;
            }
            return true;
        },
        async obterContextos() { exigirSessao(); const v=await requisitar(rota('/contexts')); if(!Array.isArray(v)||v.some(x=>typeof x!=='string'))throw falha('CONTEXTO','Lista de contextos invalida.'); return v; },
        async obterContextoAtual() { exigirSessao(); return requisitar(rota('/context')); },
        selecionarContextoNativo() { return selecionar('NATIVE_APP'); },
        descobrirWebViewHomologacao,
        async selecionarWebViewHomologacao(contexto) {
            exigirSessao();
            if(contexto===undefined)contexto=await descobrirWebViewHomologacao();
            if(contexto!==WEBVIEW||!webviewDescoberta)throw falha('CONTEXTO','WebView nao descoberta ou nao autorizada.');
            return selecionar(contexto);
        },
        async obterTitulo() { await exigirWebView(); return requisitar(rota('/title')); },
        async obterUrl() { await exigirWebView(); return requisitar(rota('/url')); },
        async localizarElemento(selector) {
            await exigirWebView();
            if(typeof selector!=='string'||!selector.trim())throw falha('ELEMENTO','Seletor CSS obrigatorio.');
            const v=await requisitar(rota('/element'),'POST',{using:'css selector',value:selector});
            if(!v||typeof v[ELEMENTO]!=='string'||!v[ELEMENTO])throw falha('ELEMENTO','Elemento W3C nao encontrado.');
            elementos.add(v[ELEMENTO]);return v[ELEMENTO];
        },
        async clicarElemento(id) { await exigirWebView();if(!elementos.has(id))throw falha('ELEMENTO','Elemento nao pertence a esta sessao.');await requisitar(rota('/element/'+encodeURIComponent(id)+'/click'),'POST',{}); },
        async obterTexto(id) { await exigirWebView();if(!elementos.has(id))throw falha('ELEMENTO','Elemento nao pertence a esta sessao.');return requisitar(rota('/element/'+encodeURIComponent(id)+'/text')); },
        async localizarXPathUnico(xpath) {
            await exigirWebView();const v=await requisitar(rota('/elements'),'POST',{using:'xpath',value:xpath});
            if(!Array.isArray(v)||v.length!==1||typeof v[0][ELEMENTO]!=='string')throw falha('PRECONDICAO','Alvo unico nao confirmado.');
            elementos.add(v[0][ELEMENTO]);return v[0][ELEMENTO];
        },
        async preencherCampo(selector,valor) {
            const id=await this.localizarElemento(selector);await exigirWebView();
            await requisitar(rota('/element/'+encodeURIComponent(id)+'/clear'),'POST',{});
            await requisitar(rota('/element/'+encodeURIComponent(id)+'/value'),'POST',{text:String(valor)});
        },
        async atributoElemento(id,nome) {
            await exigirWebView();if(!elementos.has(id)||!['data-record-id','value'].includes(nome))throw falha('ELEMENTO','Atributo ou elemento nao autorizado.');
            return requisitar(rota('/element/'+encodeURIComponent(id)+(nome==='value'?'/property/value':'/attribute/'+nome)));
        },
        async consultarMarcadorExecucao(modulo,marcador,esperado={}) {
            await exigirWebView();
            if(!execucao||!marcador.startsWith('AUT-AND02-'+execucao+'-')||!['financeiro','estudo','rotina','compromisso','lembrete'].includes(modulo)||!/^AUT-AND02-[A-Za-z0-9-]+$/.test(marcador))throw falha('PRECONDICAO','Marcador ou modulo nao autorizado.');
            // Consulta fixa, estritamente de leitura; nao retorna registros, IDs ou dados de terceiros.
            const v=await requisitar(rota('/execute/sync'),'POST',{
                script:'const [m,t,e]=arguments; const rs=window.CheckData.listar(m).filter(r=>r.titulo===t||r.titulo===t+"-editado"); return {total:rs.length,originais:rs.filter(r=>r.titulo===t).length,editados:rs.filter(r=>r.titulo===t+"-editado").length,inalterados:rs.filter(r=>r.titulo===t&&Object.keys(e).every(k=>String(r[k])===String(e[k]))).length};',
                args:[modulo,marcador,esperado]
            });
            if(!v||!['total','originais','editados','inalterados'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0))throw falha('RESPOSTA_INVALIDA','Contagem de marcador invalida.');
            return v;
        },
        async excluirRegistroExecucao(marcador,id) {
            let principal, principalId;
            fase='CONFIRMACAO_NATIVA';
            await abrirConfirmacao(this,marcador,id,{aposIdentidade:async()=>{
                principal=await focoExclusao();
                if(!principal.activity||!somenteJanela(principal,principal.foco))
                    throw falha('JANELA_NATIVA_DIVERGENTE','Janela principal nao comprovada.');
                principalId=await janelaAcessivelFocada(principal.display);
                exigirMesmoFoco(principal,await focoExclusao());
            }});
            const confirmacao=await focoExclusao();
            if(!mesmaActivity(principal,confirmacao)||confirmacao.foco===principal.foco)
                throw falha('JANELA_NATIVA_DIVERGENTE','Nova janela de confirmacao nao comprovada.');
            await this.confirmarActivityHomologacao();
            exigirMesmoFoco(confirmacao,await focoExclusao());
            const windowId=await janelaAcessivelFocada(confirmacao.display);
            if(windowId===principalId)throw falha('JANELA_NATIVA_DIVERGENTE','Confirmacao coincide com a janela principal.');
            const positivo=await localizarConfirmacaoNativa(windowId);
            await validarContextoNativo();
            await verificarActivityAtual();
            if(await janelaAcessivelFocada(confirmacao.display)!==windowId)
                throw falha('JANELA_NATIVA_DIVERGENTE','WindowId mudou antes do clique.');
            exigirMesmoFoco(confirmacao,await focoExclusao());
            try {
                await requisitar(rota('/element/'+encodeURIComponent(positivo)+'/click'),'POST',{});
            } catch(erro) {
                estadoRemotoDesconhecido=true;
                operacaoPossivelmenteAtiva=true;
                erro.remotoDesconhecido=true;
                throw erro;
            }
            try {
                await this.esperarCondicao(async()=>{
                    const atual=await focoExclusao();
                    if(!mesmaActivity(principal,atual))
                        throw falha('JANELA_NATIVA_DIVERGENTE','Activity ou display mudou apos o clique.');
                    return somenteJanela(atual,principal.foco);
                });
            } catch(erro) {
                if(erro.codigo==='CONDICAO_AUSENTE')
                    throw falha('JANELA_RESIDUAL','Encerramento e retorno do foco nao comprovados.');
                throw erro;
            }
            await verificarActivityAtual();
            if(await janelaAcessivelFocada(principal.display)!==principalId)
                throw falha('JANELA_NATIVA_DIVERGENTE','WindowId principal nao recuperado.');
            await this.selecionarWebViewHomologacao();
            const final=await focoExclusao();
            exigirMesmoFoco(principal,final);
            if(!somenteJanela(final,principal.foco))
                throw falha('JANELA_RESIDUAL','Camada nativa apos reconexao WebView.');
        },
        async excluirRegistroExecucaoW3C(marcador,id,{antesClique,confirmarManual,antesConfirmacao}={}) {
            await abrirConfirmacao(this,marcador,id,{antesClique});
            if(antesConfirmacao)await antesConfirmacao();
            if(confirmarManual) {
                await confirmarManual(c.timeoutContexto);
            } else {
                await requisitar(rota('/alert/accept'),'POST',{});
            }
            if(confirmarManual||antesConfirmacao) {
                await exigirWebView();
                if(await requisitar(rota('/alert/text'),'GET',undefined,c.timeout,true)!==SEM_ALERTA)
                    throw falha('CONFIRMACAO_PENDENTE','Alerta ainda aberto; nenhuma acao adicional enviada.');
            }
        },
        async sondaAnd02(acao) {
            await exigirWebView();
            if(!['instalar','ler','remover'].includes(acao))throw falha('PRECONDICAO','Operacao de sonda invalida.');
            const v=await requisitar(rota('/execute/sync'),'POST',{script:SONDA_AND02,args:[acao]});
            const campos=['ativa','menu','painel','restauracao','focoDocumento','dialogo','formulario'];
            if(!v||!campos.every(k=>typeof v[k]==='boolean')||!Array.isArray(v.eventos)||v.eventos.length>128)
                throw falha('RESPOSTA_INVALIDA','Sonda AND02 indisponivel.');
            const eventos=v.eventos.map(e=>{
                if(!e||!Number.isSafeInteger(e.instante))throw falha('RESPOSTA_INVALIDA','Evento AND02 invalido.');
                const {tipo,instante,classe,anterior,posterior}=e;
                if(['backbutton','check:inicio-retornado'].includes(tipo))return {tipo,instante};
                if(tipo==='classe'&&['pagina-meus-planos-ativa','check-restaurar-meus-planos'].includes(classe)&&
                    typeof anterior==='boolean'&&typeof posterior==='boolean')return {tipo,instante,classe,anterior,posterior};
                throw falha('RESPOSTA_INVALIDA','Evento AND02 nao autorizado.');
            });
            return {...Object.fromEntries(campos.map(k=>[k,v[k]])),eventos};
        },
        async tecladoVisivel() {
            exigirSessao();const v=await requisitar(rota('/appium/device/is_keyboard_shown'));
            if(typeof v!=='boolean')throw falha('PRECONDICAO','Estado do teclado nao confirmado.');return v;
        },
        async elementoVisivel(selector) {
            await exigirWebView();
            const encontrados=await requisitar(rota('/elements'),'POST',{using:'css selector',value:selector});
            if(!Array.isArray(encontrados))throw falha('ELEMENTO','Lista de elementos invalida.');
            for(const item of encontrados){const id=item && item[ELEMENTO];if(typeof id!=='string')throw falha('ELEMENTO','Elemento invalido.');
                if(await requisitar(rota('/element/'+encodeURIComponent(id)+'/displayed'))===true){elementos.add(id);return id;}}
            return null;
        },
        async voltarNativo(antesDoEnvio) {
            exigirSessao();fase='BACK_NATIVO';await selecionar('NATIVE_APP');
            if(await requisitar(rota('/appium/device/current_package'))!==c.pacote)throw falha('IDENTIDADE','Back bloqueado fora do aplicativo autorizado.');
            if(antesDoEnvio)await antesDoEnvio();
            await requisitar(rota('/appium/device/press_keycode'),'POST',{keycode:4});
        },
        async estadoAplicativo() {
            exigirSessao();
            const estado=await requisitar(rota('/appium/device/app_state'),'POST',{appId:c.pacote});
            if(![0,1,3,4].includes(estado))throw falha('ESTADO_APP','Estado Android inesperado.');
            return estado;
        },
        async confirmarActivityHomologacao() {
            exigirSessao();await selecionar('NATIVE_APP');
            return verificarActivityAtual();
        },
        async ativarAplicativo() {
            exigirSessao();
            fase='REATIVACAO';
            // Comando mobile fixo do driver instalado; nao e JavaScript no aplicativo.
            await requisitar(rota('/execute/sync'),'POST',{script:'mobile: activateApp',args:[{appId:c.pacote}]});
            elementos.clear();webviewDescoberta=false;referenciaWebViewInvalida=true;
        },
        async validarInterfaceReativada() {
            exigirSessao();fase='POS_REATIVACAO';
            const renovacao={estrategia:'recreateChromeDriverSessions-global',resultado:'PENDENTE',recuperacoes:0};renovacoes.push(renovacao);
            try {
                await this.confirmarActivityHomologacao();
                await this.selecionarWebViewHomologacao();
                try { await validarInterface(this,undefined,{saidaAusente:true}); }
                catch(erro) {
                    if(erro.codigo!=='WEBVIEW_JANELA_ENCERRADA'||timeoutObservado)throw erro;
                    exigirSessao();renovacao.recuperacoes=1;renovacao.motivo='WEBVIEW_JANELA_ENCERRADA';
                    elementos.clear();webviewDescoberta=false;
                    await this.confirmarActivityHomologacao(); // Nativo descarta Chromedriver pelo mecanismo oficial.
                    await this.selecionarWebViewHomologacao();
                    await validarInterface(this,undefined,{saidaAusente:true});
                }
                renovacao.resultado='APROVADO';referenciaWebViewInvalida=false;fase='INTERFACE_REATIVADA_VALIDADA';
            } catch(erro) {renovacao.resultado='BLOQUEADO';renovacao.codigo=erro.codigo||'CONTRATO_INTERFACE';throw erro;}
        },
        async esperarCondicao(verificar) {
            const deadline=agora()+c.timeoutContexto;
            while(agora()<deadline){exigirSessao();const resultado=await verificar();if(resultado)return resultado;
                const restante=deadline-agora();if(restante>0)await esperar(Math.min(200,restante));}
            throw falha('CONDICAO_AUSENTE','Condicao Android nao confirmada no deadline.');
        },
        async capturarTela() {
            exigirSessao();
            if(referenciaWebViewInvalida)throw falha('PRIVACIDADE','Captura suprimida ate revalidar identidade e interface.');
            // Falha de inspecao nao autoriza capturar conteudo potencialmente privado.
            await exigirWebView();
            const sensiveis=await requisitar(rota('/elements'),'POST',{
                using:'css selector',value:'[data-record-id], .financeiro-campo-personalizado__value, .financeiro-renda-texto, input:not([type="hidden"]):not([type="button"]), textarea'
            });
            if(!Array.isArray(sensiveis) || sensiveis.length)throw falha('PRIVACIDADE','Captura suprimida: superficie pode conter dados de formulario ou financeiros.');
            await selecionar('NATIVE_APP');
            if(await requisitar(rota('/appium/device/current_package'))!==c.pacote)throw falha('IDENTIDADE','Captura bloqueada: aplicativo autorizado nao esta em primeiro plano.');
            const v=await requisitar(rota('/screenshot'));
            if(typeof v!=='string'||v.length>35000000||!v.length||v.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(v) ||
                !Buffer.from(v,'base64').subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw falha('EVIDENCIA','Screenshot PNG invalido.');
            return v;
        },
        encerrarSessao,
        estado() {
            const tecnicas={};
            for(const key of ['platformVersion','browserVersion','appium:platformVersion']) {
                if(capabilities && typeof capabilities[key]==='string' && /^[0-9.]+$/.test(capabilities[key]))tecnicas[key]=capabilities[key];
            }
            return { sessaoValida:Boolean(sessao&&identidade&&!encerramentoTentado), remotoDesconhecido:estadoRemotoDesconhecido,
                timeoutObservado,operacaoPossivelmenteAtiva,operacoes:operacoes.map(o=>({...o})),timeouts:{http:c.timeout,criacao:c.timeoutCriacao,descoberta:c.timeoutContexto,troca:c.timeoutTrocaContexto},
                fase,estrategiaReconexao:'recreateChromeDriverSessions-global',renovacoes:renovacoes.map(r=>({...r})),
                versoes:{appium:versaoServidor,uiautomator2:null,webview:tecnicas.browserVersion || null,chromedriver:null},
                capabilities:{...criarCapabilities(c).capabilities.alwaysMatch,...tecnicas} };
        }
    });
}
module.exports = { criarCliente, criarCapabilities, classificarErroW3C, FalhaAppium, SERVIDOR, WEBVIEW };
