'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {criarCliente,criarCapabilities,WEBVIEW,SERVIDOR}=require('../scripts/android/appium-client.cjs');
const {servidorSimulado,config,resposta,tempoSimulado}=require('./support/android-appium-environment.cjs');
test('capabilities fixas e configuracao invalida nao faz HTTP',()=>{
    const caps=criarCapabilities(config).capabilities.alwaysMatch;
    assert.equal(caps['appium:appPackage'],config.pacote);assert.equal(caps['appium:appActivity'],'com.checking.app.MainActivity');
    assert.equal(caps['appium:noReset'],true);assert.equal(caps['appium:fullReset'],false);
    let chamadas=0;const fetchImpl=()=>{chamadas++;throw Error('Nunca chamar');};
    for(const pacote of [undefined,null,'','com.checking.app','com.checking.app.test.extra',' com.checking.app.test'])assert.throws(()=>criarCliente({...config,pacote},{fetchImpl}));
    for(const udid of [undefined,'',' dispositivo','dispositivo '])assert.throws(()=>criarCliente({...config,udid},{fetchImpl}));
    for(const extra of [{server:'https://remoto'},{capabilities:{}},{noReset:false},{timeout:0},{timeout:120001}])assert.throws(()=>criarCliente({...config,...extra},{fetchImpl}));
    assert.equal(chamadas,0);
});
test('sessao autorizada faz troca bidirecional e usa elemento W3C proprio',async()=>{
    const h=servidorSimulado();const c=criarCliente(config,h);await c.criarSessao();assert.equal(c.estado().sessaoValida,true);
    assert.equal(await c.obterContextoAtual(),'NATIVE_APP');assert.deepEqual(await c.obterContextos(),['NATIVE_APP',WEBVIEW]);
    await c.selecionarWebViewHomologacao();assert.equal(await c.obterTitulo(),'Check.ing');assert.equal(await c.obterUrl(),'https://localhost/');
    const id=await c.localizarElemento('body');assert.equal(await c.obterTexto(id),'Texto tecnico sintetico');await c.clicarElemento(id);
    await assert.rejects(c.clicarElemento('elemento-alheio'));await c.selecionarContextoNativo();assert.equal(await c.obterContextoAtual(),'NATIVE_APP');
    await c.encerrarSessao();await c.encerrarSessao();assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
    assert.ok(h.chamadas.every(r=>r.url.startsWith(SERVIDOR+'/')&&r.redirect==='error'));
});
for(const tipo of ['indisponivel','nao-pronto','http','w3c','json','envelope','timeout']) {
    test('infraestrutura: '+tipo,async()=>{
        const h=servidorSimulado(()=>{
            if(tipo==='indisponivel')throw new Error('Endereco privado nao deve aparecer');
            if(tipo==='timeout')throw Object.assign(new Error('Timeout interno'),{name:'TimeoutError'});
            if(tipo==='nao-pronto')return resposta({ready:false});
            if(tipo==='http')return resposta({message:'segredo'},false);
            if(tipo==='w3c')return resposta({error:'unknown error',message:'segredo'});
            if(tipo==='json')return {ok:true,json:async()=>{throw Error('segredo');}};
            return {ok:true,json:async()=>({outro:true})};
        });
        const c=criarCliente(config,h);await assert.rejects(c.criarSessao(),e=>!e.message.includes('segredo'));
        assert.equal(h.chamadas.filter(r=>r.url.endsWith('/session')).length,0);
    });
}
for(const divergencia of ['pacote','udid','activity','ausente'])test('identidade divergente: '+divergencia,async()=>{
    const h=servidorSimulado(p=>{
        if(p!=='/session')return;
        const caps={appPackage:config.pacote,udid:config.udid};
        if(divergencia==='pacote')caps.appPackage='com.checking.app';
        if(divergencia==='udid')caps.udid='outro';if(divergencia==='activity')caps.appActivity='outra.Activity';if(divergencia==='ausente')delete caps.udid;
        return resposta({sessionId:'sessao-propria',capabilities:caps});
    });
    const c=criarCliente(config,h);await assert.rejects(c.criarSessao(),{codigo:'IDENTIDADE'});await c.encerrarSessao();
    assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);assert.equal(h.chamadas.at(-1).url,SERVIDOR+'/session/sessao-propria');
    assert.equal(c.estado().sessaoValida,false);
});
test('timeout de criacao registra remoto desconhecido sem procurar sessoes alheias',async()=>{
    const h=servidorSimulado(p=>{if(p==='/session')throw Object.assign(Error('timeout'),{name:'TimeoutError'});});
    const c=criarCliente(config,h);await assert.rejects(c.criarSessao(),{remotoDesconhecido:true});await c.encerrarSessao();
    assert.equal(c.estado().remotoDesconhecido,true);assert.equal(h.chamadas.length,2);await assert.rejects(c.criarSessao());
});
test('WebView pessoal nao e selecionada e descoberta termina no deadline',async()=>{
    const h=servidorSimulado(p=>p.endsWith('/contexts')?resposta(['NATIVE_APP','WEBVIEW_com.checking.app']):undefined);
    const c=criarCliente({...config,timeoutContexto:1},{...h,...tempoSimulado()});await c.criarSessao();await assert.rejects(c.selecionarWebViewHomologacao(),{codigo:'WEBVIEW_AUSENTE'});
    assert.equal(h.chamadas.some(r=>r.method==='POST'&&r.url.endsWith('/context')),false);await c.encerrarSessao();
});
test('contexto retornado deve confirmar a troca solicitada',async()=>{
    const h=servidorSimulado((p,o)=>p.endsWith('/context')&&o.method==='GET'?resposta('WEBVIEW_com.checking.app'):undefined);
    const c=criarCliente(config,h);await c.criarSessao();await assert.rejects(c.selecionarWebViewHomologacao(),{codigo:'CONTEXTO'});await c.encerrarSessao();
});
test('captura rejeita primeiro plano pessoal e nao pede screenshot',async()=>{
    const h=servidorSimulado(p=>p.endsWith('/current_package')?resposta('com.checking.app'):undefined);
    const c=criarCliente(config,h);await c.criarSessao();await c.selecionarWebViewHomologacao();await assert.rejects(c.capturarTela(),{codigo:'IDENTIDADE'});
    assert.equal(h.chamadas.some(r=>r.url.endsWith('/screenshot')),false);await c.encerrarSessao();
});
test('captura e suprimida se DOM puder conter dados financeiros ou formularios',async()=>{
    const h=servidorSimulado(p=>p.endsWith('/elements')?resposta([{'element-6066-11e4-a52e-4f735466cecf':'sensivel'}]):undefined);
    const c=criarCliente(config,h);await c.criarSessao();await c.selecionarWebViewHomologacao();await assert.rejects(c.capturarTela(),{codigo:'PRIVACIDADE'});
    assert.equal(h.chamadas.some(r=>r.url.endsWith('/screenshot')),false);await c.encerrarSessao();
});

test('01.5.4: padroes e limites especificos sem alterar HTTP generico',()=>{
    assert.deepEqual(criarCliente(config).estado().timeouts,{http:30000,criacao:120000,descoberta:60000,troca:90000});
    for(const chave of ['timeout','timeoutCriacao','timeoutContexto','timeoutTrocaContexto']){
        assert.doesNotThrow(()=>criarCliente({...config,[chave]:120000}));
        for(const valor of [0,-1,1.5,'90000',null,120001])assert.throws(()=>criarCliente({...config,[chave]:valor}));
    }
});
test('01.5.4: descoberta e troca possuem orcamentos e duracoes independentes',async()=>{
    const tempo=tempoSimulado();
    const h=servidorSimulado((p,o)=>{
        if(p.endsWith('/contexts'))tempo.avancar(40000);
        if(p.endsWith('/context')&&o.method==='POST')tempo.avancar(50000);
    });
    const c=criarCliente(config,{...h,...tempo});await c.criarSessao();
    const contexto=await c.descobrirWebViewHomologacao();await c.selecionarWebViewHomologacao(contexto);
    const ops=c.estado().operacoes;
    assert.equal(ops.filter(o=>o.endpoint.endsWith('/contexts')).length,1);
    const descoberta=ops.find(o=>o.endpoint.endsWith('/contexts'));
    const troca=ops.find(o=>o.endpoint.endsWith('/context')&&o.metodo==='POST');
    assert.equal(descoberta.timeoutMs,60000);assert.equal(descoberta.duracaoMs,40000);
    assert.equal(troca.timeoutMs,90000);assert.equal(troca.duracaoMs,50000);
    assert.equal(ops.at(-1).timeoutMs,30000);await c.encerrarSessao();
});
test('01.5.4: resposta de descoberta exige array de strings',async()=>{
    for(const value of [{contexto:WEBVIEW},['NATIVE_APP',{}]]){
        const h=servidorSimulado(p=>p.endsWith('/contexts')?resposta(value):undefined);
        const c=criarCliente(config,{...h,...tempoSimulado()});await c.criarSessao();
        await assert.rejects(c.descobrirWebViewHomologacao(),{codigo:'CONTEXTO'});await c.encerrarSessao();
    }
});
test('01.5.4: timeouts GET contexts e POST context distinguiveis sem retry',async()=>{
    for(const alvo of ['descoberta','troca']){
        const tempo=tempoSimulado();
        const h=servidorSimulado((p,o)=>{
            if((alvo==='descoberta'&&p.endsWith('/contexts'))||(alvo==='troca'&&p.endsWith('/context')&&o.method==='POST')){
                tempo.avancar(1234);throw Object.assign(Error('dado remoto privado'),{name:'TimeoutError'});
            }
        });
        const c=criarCliente(config,{...h,...tempo});await c.criarSessao();
        await assert.rejects(c.selecionarWebViewHomologacao(),e=>e.codigo==='TIMEOUT'&&e.operacao.metodo===(alvo==='descoberta'?'GET':'POST')&&e.operacao.duracaoMs===1234);
        const antes=h.chamadas.length;await assert.rejects(c.descobrirWebViewHomologacao(),{codigo:'OPERACAO_INDETERMINADA'});
        assert.equal(h.chamadas.length,antes);await c.encerrarSessao();assert.equal(h.chamadas.at(-1).method,'DELETE');
    }
});
test('01.5.4: ausencia usa somente deadline restante sem espera real',async()=>{
    const tempo=tempoSimulado();let leituras=0;
    const h=servidorSimulado(p=>{
        if(p.endsWith('/contexts')){leituras++;tempo.avancar(leituras===1?200:100);return resposta(['NATIVE_APP']);}
    });
    const c=criarCliente({...config,timeoutContexto:500},{...h,...tempo});await c.criarSessao();
    await assert.rejects(c.descobrirWebViewHomologacao(),{codigo:'WEBVIEW_AUSENTE'});
    assert.equal(leituras,2);assert.deepEqual(c.estado().operacoes.filter(o=>o.endpoint.endsWith('/contexts')).map(o=>o.timeoutMs),[500,100]);
    await c.encerrarSessao();
});
test('01.5.4: mencao a Chromedriver gera diagnostico seguro sem mensagem remota',async()=>{
    const h=servidorSimulado((p,o)=>p.endsWith('/context')&&o.method==='POST'?resposta({error:'unknown error',message:'Chromedriver dado privado'}):undefined);
    const c=criarCliente(config,{...h,...tempoSimulado()});await c.criarSessao();
    await assert.rejects(c.selecionarWebViewHomologacao(),e=>e.codigo==='CHROMEDRIVER'&&!e.message.includes('dado privado')&&e.operacao.endpoint==='/session/:id/context');
    await c.encerrarSessao();
});

test('01.5.8: capabilities oficiais somente homologacao sem limpar dados',()=>{
 const c=criarCapabilities(config).capabilities.alwaysMatch;
 assert.equal(c['appium:forceAppLaunch'],true);assert.equal(c['appium:recreateChromeDriverSessions'],true);
 assert.equal(c['appium:noReset'],true);assert.equal(c['appium:fullReset'],false);
 assert.throws(()=>criarCapabilities({...config,pacote:'com.checking.app'}));
 assert.throws(()=>criarCapabilities({...config,forceAppLaunch:false}));
});
test('01.5.8: classificacao W3C conhecida e generico nao e ADB',()=>{
 const {classificarErroW3C}=require('../scripts/android/appium-client.cjs');
 for(const [error,esperado] of [['no such window','WEBVIEW_JANELA_ENCERRADA'],['invalid session id','SESSAO_INVALIDA'],['stale element reference','REFERENCIA_DOM_OBSOLETA'],['session not created','SESSAO_NAO_CRIADA'],['unknown error','HTTP_W3C']])assert.equal(classificarErroW3C({status:500,corpo:{value:{error}}}),esperado);
});
for(const modo of ['normal','recuperavel','persistente','identidade','timeout'])test('01.5.8: validar interface reativada '+modo,async()=>{
 let titulos=0,geracao=0;
 const h=servidorSimulado((p,o)=>{
  if(p.endsWith('/execute/sync'))geracao++;
  if(p.endsWith('/element'))return resposta({'element-6066-11e4-a52e-4f735466cecf':'body-'+geracao});
  if(p.endsWith('/current_activity'))return resposta('.MainActivity');
  if(p.endsWith('/current_package')&&modo==='identidade')return resposta('com.checking.app');
  if(p.endsWith('/title')){
   titulos++;
   if(modo==='timeout')throw Object.assign(Error('privado'),{name:'TimeoutError'});
   if(modo==='persistente'||modo==='recuperavel'&&titulos===1)return {ok:false,status:404,json:async()=>({value:{error:'no such window',message:'dados privados',stacktrace:'caminho privado'}})};
  }
 });
 const c=criarCliente(config,{...h,...tempoSimulado()});await c.criarSessao();const id=await (async()=>{await c.selecionarWebViewHomologacao();return c.localizarElemento('body');})();
 await c.selecionarContextoNativo();await c.ativarAplicativo();
 if(['normal','recuperavel'].includes(modo)){await c.validarInterfaceReativada();assert.equal(c.estado().renovacoes[0].resultado,'APROVADO');await assert.rejects(c.clicarElemento(id));}
 else await assert.rejects(c.validarInterfaceReativada(),{codigo:modo==='persistente'?'WEBVIEW_JANELA_ENCERRADA':modo==='identidade'?'IDENTIDADE':'TIMEOUT'});
 assert.equal(titulos,modo==='identidade'?0:['recuperavel','persistente'].includes(modo)?2:1);
 assert.equal(h.chamadas.filter(r=>r.url.endsWith('/execute/sync')).length,1);
 assert.equal(h.chamadas.some(r=>r.url.endsWith('/click')||r.url.endsWith('/press_keycode')),false);
 assert.equal(c.estado().renovacoes[0].recuperacoes,['recuperavel','persistente'].includes(modo)?1:0);
 assert.equal(h.chamadas.some(r=>/clear|remove_app|terminate_app/.test(r.url)),false);
 assert.doesNotMatch(JSON.stringify(c.estado()),/dados privados|caminho privado/);
 await c.encerrarSessao();assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
});

test('AND02: limpeza recusa marcador externo identidade ambigua ou ID divergente',async()=>{
 for(const modo of ['externo','ambiguo','divergente']){
  const h=servidorSimulado((p,o)=>{
   if(p.endsWith('/elements')&&JSON.parse(o.body).using==='xpath')return resposta(modo==='ambiguo'?[{},{}]:[{'element-6066-11e4-a52e-4f735466cecf':'row'}]);
   if(p.includes('/attribute/data-record-id'))return resposta('outro-id');
  });
  const c=criarCliente(config,{...h,execucao:'atual'});await c.criarSessao();await c.selecionarWebViewHomologacao();
  await assert.rejects(c.excluirRegistroExecucao(modo==='externo'?'AUT-AND02-anterior-edicao':'AUT-AND02-atual-edicao','id-esperado'));
  assert.equal(h.chamadas.some(r=>r.url.endsWith('/click')||r.url.endsWith('/alert/accept')),false);await c.encerrarSessao();
 }
});
test('AND02: consulta e estritamente de leitura e retorna somente contagens do marcador',async()=>{
 const h=servidorSimulado((p,o)=>{
  if(p.endsWith('/execute/sync')){const b=JSON.parse(o.body);assert.match(b.script,/CheckData.listar/);assert.doesNotMatch(b.script,/adicionar|atualizar|remover|clear|setItem/);assert.equal(b.args[1],'AUT-AND02-atual-estudo');return resposta({total:0,originais:0,editados:0,inalterados:0});}
 });
 const c=criarCliente(config,{...h,execucao:'atual'});await c.criarSessao();await c.selecionarWebViewHomologacao();
 assert.equal((await c.consultarMarcadorExecucao('estudo','AUT-AND02-atual-estudo')).total,0);
 await assert.rejects(c.consultarMarcadorExecucao('estudo','AUT-AND02-anterior-estudo'));await c.encerrarSessao();
});

test('DIAG-AND02-06: confirmacao validada, manual sem aceite e W3C uma vez',async()=>{
    for(const modo of ['manual','w3c','texto-divergente','manual-pendente']) {
        let aceites=0, toques=0, observacoes=0;
        const h=servidorSimulado((p)=>{
            if(p.endsWith('/elements'))return resposta([{'element-6066-11e4-a52e-4f735466cecf':'proprio'}]);
            if(p.endsWith('/attribute/data-record-id'))return resposta('id-proprio');
            if(p.endsWith('/current_activity'))return resposta('.MainActivity');
            if(p.endsWith('/alert/accept')){aceites++;return resposta(null);}
            if(p.endsWith('/alert/text')) {
                if(modo==='texto-divergente')return resposta('Outra mensagem');
                if(aceites||toques&&modo!=='manual-pendente')return resposta({error:'no such alert'},false);
                return resposta('Deseja excluir este registro?');
            }
        });
        const c=criarCliente(config,{...h,execucao:'atual'});
        await c.criarSessao();await c.selecionarWebViewHomologacao();
        const operacao=()=>c.excluirRegistroExecucaoW3C('AUT-AND02-atual-edicao','id-proprio',{
            antesConfirmacao:()=>{observacoes++;},
            ...(modo.startsWith('manual')?{confirmarManual:()=>{assert.equal(observacoes,1);toques++;}}:{})
        });
        try {
            if(modo==='texto-divergente'||modo==='manual-pendente')await assert.rejects(operacao);
            else await operacao();
            assert.equal(aceites,modo==='w3c'?1:0);
            assert.equal(toques,modo.startsWith('manual')?1:0);
            assert.equal(h.chamadas.filter(r=>r.url.endsWith('/click')).length,1);
        } finally { await c.encerrarSessao(); }
        assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
    }
});

async function confirmacaoNativaSimulada(modo) {
    const chave='element-6066-11e4-a52e-4f735466cecf';
    const elemento=id=>({[chave]:id});
    const principal={foco:'a11',activity:true,activityToken:'a77',display:0,janelas:[{id:'a11',visivel:true}]};
    const modal={...principal,foco:'a22',activity:false,janelas:[...principal.janelas,{id:'a22',visivel:true}]};
    let aberto=false,cliques=0,consultasModal=0;
    const h=servidorSimulado((p,o)=>{
        if(p.endsWith('/current_activity'))return resposta('.MainActivity');
        if(p.endsWith('/attribute/data-record-id'))return resposta('id-proprio');
        if(p.endsWith('/alert/text'))return resposta(modo==='texto-w3c'?'Outro alerta':'Deseja excluir este registro?');
        if(p.endsWith('/execute/sync')) {
            const comando=JSON.parse(o.body);
            assert.equal(comando.script,'mobile: listWindows');
            assert.deepEqual(comando.args,[{filters:{packageName:config.pacote,displayId:0},skipScreenshots:true}]);
            return resposta([{
                windowId:aberto?(modo==='sem-id'?null:29):17,
                packageName:aberto&&modo==='pessoal'?'com.checking.app':config.pacote,
                displayId:aberto&&modo==='display'?1:0,isActive:true,
                isFocused:!aberto||modo!=='sem-foco'
            }]);
        }
        if(p.endsWith('/elements')) {
            const seletor=JSON.parse(o.body).value;
            if(!seletor.includes('android:id/'))
                return resposta([elemento(seletor.includes('data-check-action')?'excluir-web':'registro-web')]);
            const papel=/android:id\/(message|button1|button2)/.exec(seletor)[1];
            assert.match(seletor,/@window-id='29'/);
            if(papel==='button1'&&modo==='duplicado')return resposta([elemento('a'),elemento('b')]);
            if(papel==='button1'&&modo==='ausente')return resposta([]);
            if(papel==='button2'&&modo==='janela-diferente')return resposta([]);
            if(papel==='message'&&modo==='texto-nativo'&&seletor.includes('@text='))return resposta([]);
            if(seletor.includes('@text=')) {
                assert.ok(seletor.includes("@package='com.checking.app.test'"));
                assert.ok(seletor.includes(papel==='message'?"@class='android.widget.TextView'":"@class='android.widget.Button'"));
                assert.ok(seletor.includes({message:"@text='Deseja excluir este registro?'",button1:"@text='OK'",button2:"@text='CANCEL'"}[papel]));
            }
            return resposta([elemento('nativo-'+papel)]);
        }
        if(p.endsWith('/excluir-web/click')){aberto=true;return resposta(null);}
        if(p.endsWith('/nativo-button1/click')) {
            cliques++;
            if(modo==='timeout')throw Object.assign(Error('timeout'),{name:'TimeoutError'});
            aberto=modo==='residual';
            return resposta(null);
        }
        if(p.endsWith('/displayed'))return resposta(true);
        if(p.endsWith('/enabled'))return resposta(modo!=='desabilitado'||!p.includes('button1'));
        if(p.endsWith('/attribute/clickable'))return resposta(modo==='nao-clicavel'?'false':'true');
    });
    const c=criarCliente({...config,timeoutContexto:800},{...h,...tempoSimulado(),execucao:'atual',
        lerFoco:()=>{
            if(!aberto)return principal;
            consultasModal++;
            if(modo==='mudanca'&&consultasModal===3)return {...modal,foco:'a33',janelas:[...modal.janelas,{id:'a33',visivel:true}]};
            return modal;
        }});
    await c.criarSessao();await c.selecionarWebViewHomologacao();
    return {c,h,cliques:()=>cliques,excluir:()=>c.excluirRegistroExecucao('AUT-AND02-atual-edicao','id-proprio')};
}

test('AND02 nativo: confirmação comprovada aciona apenas o positivo e volta à WebView',async()=>{
    const {c,h,cliques,excluir}=await confirmacaoNativaSimulada('valido');
    try {
        await excluir();
        assert.equal(await c.obterContextoAtual(),WEBVIEW);
        assert.equal(cliques(),1);
        assert.deepEqual(h.chamadas.filter(r=>r.url.endsWith('/click')).map(r=>r.url.split('/').at(-2)),
            ['excluir-web','nativo-button1']);
        assert.equal(h.chamadas.some(r=>/alert\/accept|press_keycode/.test(r.url)),false);
    } finally {await c.encerrarSessao();}
});

test('AND02 nativo: identidade, mensagem, WindowId, foco e estados ambíguos bloqueiam clique',async()=>{
    const falhas={
        'texto-w3c':'CONFIRMACAO_NATIVA_DIVERGENTE','texto-nativo':'CONFIRMACAO_NATIVA_DIVERGENTE',
        duplicado:'CONFIRMACAO_NATIVA_AMBIGUA',ausente:'CONFIRMACAO_NATIVA_INDISPONIVEL',
        desabilitado:'CONFIRMACAO_NATIVA_INDISPONIVEL','nao-clicavel':'CONFIRMACAO_NATIVA_INDISPONIVEL',
        pessoal:'IDENTIDADE','sem-id':'JANELA_NATIVA_DIVERGENTE','janela-diferente':'CONFIRMACAO_NATIVA_INDISPONIVEL',
        display:'JANELA_NATIVA_DIVERGENTE','sem-foco':'JANELA_NATIVA_DIVERGENTE',mudanca:'JANELA_NATIVA_DIVERGENTE'
    };
    for(const [modo,codigo] of Object.entries(falhas)) {
        const {c,h,cliques,excluir}=await confirmacaoNativaSimulada(modo);
        try {
            await assert.rejects(excluir,{codigo},modo);
            assert.equal(cliques(),0,modo);
            assert.equal(h.chamadas.some(r=>/alert\/accept|press_keycode/.test(r.url)),false);
        } finally {await c.encerrarSessao();}
    }
});

test('AND02 nativo: janela residual ou timeout não repetem clique nem enviam Back',async()=>{
    for(const [modo,codigo] of [['residual','JANELA_RESIDUAL'],['timeout','TIMEOUT']]) {
        const {c,h,cliques,excluir}=await confirmacaoNativaSimulada(modo);
        try {
            await assert.rejects(excluir,{codigo});
            assert.equal(cliques(),1);
            assert.equal(h.chamadas.some(r=>/alert\/accept|press_keycode/.test(r.url)),false);
            if(modo==='timeout')assert.equal(c.estado().remotoDesconhecido,true);
        } finally {await c.encerrarSessao();}
        assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
    }
});
