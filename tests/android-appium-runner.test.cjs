'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {executar,argumentos}=require('../scripts/android/appium-runner.cjs');
const {servidorSimulado,config,resposta}=require('./support/android-appium-environment.cjs');
const {WEBVIEW}=require('../scripts/android/appium-client.cjs');
const argv=['--udid',config.udid,'--package',config.pacote];
async function ambiente(alterar) {
    const h=servidorSimulado(alterar);
    const base=path.resolve(__dirname,'../test-evidence/aut-and/unit');
    await fs.mkdir(base,{recursive:true});
    const raiz=await fs.mkdtemp(path.join(base,'cliente-simulado-'));
    return {...h,raiz}; // Evidencias sinteticas preservadas; nenhum dispositivo/servidor real.
}
test('CLI exige argumentos explicitos e rejeita desconhecidos duplicados ou incompletos',()=>{
    assert.deepEqual(argumentos(argv),config);
    for(const args of [[],['--udid'],['--package',config.pacote],['--udid','x','--udid','y'],[...argv,'--server','http://remoto'],[...argv,'--package',config.pacote]])assert.throws(()=>argumentos(args));
});
test('smoke tecnico aprovado fecha somente sua sessao e grava JSON sem DOM',async()=>{
    const h=await ambiente();const result=await executar(argv,h);
    assert.equal(result.exitCode,0);assert.equal(result.relatorio.resultado,'APROVADO');
    assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
    assert.equal(result.relatorio.etapas.every(e=>e.resultado==='APROVADO'),true);
    const json=JSON.parse(await fs.readFile(path.join(result.pasta,'report.json'),'utf8'));
    assert.equal(json.cenario,'SMOKE-ANDROID-01');assert.equal(json.udid,config.udid);assert.equal(typeof json.duracaoMs,'number');
    assert.equal(h.chamadas.some(r=>r.url.includes('/execute')),false);
    assert.equal(json.evidencias.includes('falha.png'),false);
});
test('configuracao invalida gera relatorio BLOQUEADO sem HTTP',async()=>{
    const h=await ambiente();const result=await executar(['--udid',config.udid,'--package','com.checking.app'],h);
    assert.equal(result.exitCode,1);assert.equal(result.relatorio.resultado,'BLOQUEADO');assert.equal(h.chamadas.length,0);
    assert.ok(JSON.parse(await fs.readFile(path.join(result.pasta,'report.json'),'utf8')).erro);
});
test('falha de infraestrutura e diferente de regressao e conserva relatorio',async()=>{
    const h=await ambiente(()=>{throw Error('informacao sensivel');});const result=await executar(argv,h);
    assert.equal(result.relatorio.resultado,'BLOQUEADO');assert.equal(result.exitCode,1);
    assert.doesNotMatch(await fs.readFile(path.join(result.pasta,'report.json'),'utf8'),/informacao sensivel/);
    assert.equal(h.chamadas.some(r=>r.method==='DELETE'),false);
});
test('contrato de titulo divergente e REPROVADO com screenshot e teardown',async()=>{
    const h=await ambiente(p=>p.endsWith('/title')?resposta('Dado privado que nao pode entrar no relatorio'):undefined);
    const result=await executar(argv,h);assert.equal(result.relatorio.resultado,'REPROVADO');assert.equal(result.exitCode,1);
    assert.equal(result.relatorio.evidencias.includes('falha.png'),true);
    assert.doesNotMatch(await fs.readFile(path.join(result.pasta,'report.json'),'utf8'),/Dado privado/);
    assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
});
test('falha de captura nao mascara contrato original e ainda encerra sessao',async()=>{
    const h=await ambiente(p=>p.endsWith('/title')?resposta('outro'):p.endsWith('/screenshot')?resposta({error:'unknown error',message:'segredo'}):undefined);
    const result=await executar(argv,h);assert.equal(result.relatorio.resultado,'REPROVADO');assert.equal(result.relatorio.erro.codigo,'CONTRATO_SMOKE');
    assert.equal(result.relatorio.errosSecundarios[0].fase,'captura');assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
});
test('falha de teardown bloqueia aprovacao e grava estado remoto desconhecido',async()=>{
    const h=await ambiente((p,o)=>o.method==='DELETE'?resposta({error:'unknown error'}):undefined);
    const result=await executar(argv,h);assert.equal(result.relatorio.resultado,'BLOQUEADO');assert.equal(result.exitCode,1);
    assert.equal(result.relatorio.estadoRemotoDesconhecido,true);assert.equal(result.relatorio.errosSecundarios[0].fase,'teardown');
    assert.equal(JSON.parse(await fs.readFile(path.join(result.pasta,'report.json'),'utf8')).resultado,'BLOQUEADO');
});
test('falha ao criar sessao registra desconhecido sem DELETE de sessao alheia',async()=>{
    const h=await ambiente(p=>{if(p==='/session')throw Object.assign(Error('tempo'),{name:'TimeoutError'});});
    const result=await executar(argv,h);assert.equal(result.relatorio.estadoRemotoDesconhecido,true);assert.equal(result.relatorio.resultado,'BLOQUEADO');
    assert.equal(h.chamadas.some(r=>r.method==='DELETE'),false);
});
test('execucoes usam diretorios diferentes sem sobrescrever relatorio anterior',async()=>{
    const h=await ambiente();const um=await executar(argv,h);const anterior=await fs.readFile(path.join(um.pasta,'report.json'),'utf8');
    const dois=await executar(argv,h);assert.notEqual(um.pasta,dois.pasta);assert.equal(await fs.readFile(path.join(um.pasta,'report.json'),'utf8'),anterior);
});
test('erro de escrita da imagem preserva erro original e relatorio JSON',async()=>{
    const h=await ambiente(p=>p.endsWith('/title')?resposta('outro'):undefined);
    const fsImpl={...fs,writeFile:async(arquivo,...args)=>{
        if(arquivo.endsWith('falha.png'))throw Error('Falha privada do sistema de arquivos');
        return fs.writeFile(arquivo,...args);
    }};
    const result=await executar(argv,{...h,fsImpl});
    assert.equal(result.relatorio.erro.codigo,'CONTRATO_SMOKE');assert.equal(result.relatorio.errosSecundarios[0].fase,'captura');
    assert.equal(JSON.parse(await fs.readFile(path.join(result.pasta,'report.json'),'utf8')).resultado,'REPROVADO');
});
test('01.5.4: smoke registra tres etapas hibridas sem descoberta duplicada',async()=>{
    const h=await ambiente();const result=await executar(argv,h);
    assert.equal(result.relatorio.resultado,'APROVADO');
    for(const nome of ['Descobrir WebView autorizada','Selecionar WebView autorizada','Confirmar contexto selecionado']){
        assert.equal(result.relatorio.etapas.find(e=>e.nome===nome).resultado,'APROVADO');
    }
    assert.equal(h.chamadas.filter(r=>r.url.endsWith('/contexts')).length,1);
    assert.ok(result.relatorio.operacoes.every(o=>typeof o.duracaoMs==='number'&&!o.endpoint.includes('sessao-propria')));
});
for(const alvo of ['descoberta','troca'])test('01.5.4: captura suprimida depois de timeout de '+alvo,async()=>{
    const h=await ambiente((p,o)=>{
        if((alvo==='descoberta'&&p.endsWith('/contexts')) ||
            (alvo==='troca'&&p.endsWith('/context')&&o.method==='POST'&&JSON.parse(o.body).name===WEBVIEW)){
            throw Object.assign(Error('tempo privado'),{name:'TimeoutError'});
        }
    });
    const result=await executar(argv,h);assert.equal(result.relatorio.resultado,'BLOQUEADO');
    assert.equal(result.relatorio.erro.codigo,'TIMEOUT');assert.equal(result.relatorio.timeoutObservado,true);
    assert.equal(result.relatorio.erro.operacao.metodo,alvo==='descoberta'?'GET':'POST');
    assert.equal(result.relatorio.errosSecundarios[0].codigo,'CAPTURA_SUPRIMIDA');
    assert.equal(h.chamadas.filter(r=>r.url.endsWith('/contexts')).length,1);
    assert.equal(h.chamadas.some(r=>r.url.endsWith('/screenshot')||r.url.endsWith('/elements')),false);
    assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
    assert.equal(JSON.parse(await fs.readFile(path.join(result.pasta,'report.json'),'utf8')).erro.codigo,'TIMEOUT');
});
test('01.5.4: falha Chromedriver nao inicia recuperacao para captura',async()=>{
    const h=await ambiente((p,o)=>p.endsWith('/context')&&o.method==='POST'&&JSON.parse(o.body).name===WEBVIEW
        ?resposta({error:'unknown error',message:'Chromedriver mensagem privada'}):undefined);
    const result=await executar(argv,h);assert.equal(result.relatorio.erro.codigo,'CHROMEDRIVER');
    assert.equal(result.relatorio.errosSecundarios[0].codigo,'CAPTURA_SUPRIMIDA');
    assert.equal(h.chamadas.filter(r=>r.url.endsWith('/contexts')).length,1);
    assert.equal(h.chamadas.filter(r=>r.method==='DELETE').length,1);
});

for(const estadoSaida of [1,3])test('AND01: cancelar fechar reativar e distinguir processo estado '+estadoSaida,async()=>{
 let estado=4,dialogo=false;const clicks=[];
 const h=await ambiente((p,o)=>{
  if(p.endsWith('/app_state'))return resposta(estado);
  if(p.endsWith('/current_activity'))return resposta('.MainActivity');
  if(p.endsWith('/press_keycode')){assert.equal(JSON.parse(o.body).keycode,4);dialogo=true;return resposta(null);}
  if(p.endsWith('/execute/sync')){assert.deepEqual(JSON.parse(o.body),{script:'mobile: activateApp',args:[{appId:config.pacote}]});estado=4;dialogo=false;return resposta(null);}
  if(p.endsWith('/elements')){const css=JSON.parse(o.body).value;return resposta((css==='body'||dialogo&&css.includes('dialog'))?[{'element-6066-11e4-a52e-4f735466cecf':'visivel'}]:[]);}
  if(p.endsWith('/displayed'))return resposta(true);
  if(p.endsWith('/element'))return resposta({'element-6066-11e4-a52e-4f735466cecf':JSON.parse(o.body).value.includes('cancelar')?'cancelar':'fechar'});
  if(p.endsWith('/click')){if(p.includes('/cancelar/')){clicks.push('cancelar');dialogo=false;}else{clicks.push('fechar');estado=estadoSaida;dialogo=false;}return resposta(null);}
 });
 const r=await executar([...argv,'--cenario','AND01'],h);assert.equal(r.relatorio.resultado,'APROVADO');assert.deepEqual(clicks,['cancelar','fechar']);
 assert.equal(r.relatorio.cicloVida.estadoAposSaida,estadoSaida);assert.equal(r.relatorio.cicloVida.processo,estadoSaida===1?'NAO_EXECUTANDO':'EXECUTANDO_EM_BACKGROUND');
 assert.equal(h.chamadas.filter(c=>c.method==='DELETE').length,1);
});
test('AND01: estado inesperado bloqueia e encerra somente sua sessao',async()=>{
 const h=await ambiente(p=>p.endsWith('/app_state')?resposta(5):p.endsWith('/current_activity')?resposta('.MainActivity'):undefined);const r=await executar([...argv,'--cenario','AND01'],h);
 assert.equal(r.relatorio.resultado,'BLOQUEADO');assert.equal(r.relatorio.erro.codigo,'ESTADO_APP');assert.equal(h.chamadas.filter(c=>c.method==='DELETE').length,1);
});
test('AND01: selecao explicita desconhecida ou pacote pessoal nao fazem HTTP',async()=>{
 for(const args of [[...argv,'--cenario','OUTRO'],['--udid',config.udid,'--package','com.checking.app','--cenario','AND01']]){
  const h=await ambiente();const r=await executar(args,h);assert.equal(r.relatorio.resultado,'BLOQUEADO');assert.equal(h.chamadas.length,0);
 }
 assert.equal(argumentos([...argv,'--cenario','AND01']).cenario,'AND01');assert.equal(argumentos(argv).cenario,undefined);
});

for(const error of ['no such window','invalid session id'])test('01.5.8: erro '+error+' suprime captura e preserva teardown',async()=>{
 const h=await ambiente(p=>p.endsWith('/title')?{ok:false,status:404,json:async()=>({value:{error,message:'dados privados',stacktrace:'caminho pessoal'}})}:undefined);
 const r=await executar(argv,h);assert.equal(r.relatorio.resultado,'BLOQUEADO');
 assert.equal(r.relatorio.erro.codigo,error==='no such window'?'WEBVIEW_JANELA_ENCERRADA':'SESSAO_INVALIDA');
 assert.equal(r.relatorio.erro.operacao.statusHttp,404);assert.equal(r.relatorio.errosSecundarios[0].codigo,'CAPTURA_SUPRIMIDA');
 assert.equal(h.chamadas.filter(c=>c.url.endsWith('/title')).length,1);assert.equal(h.chamadas.filter(c=>c.method==='DELETE').length,1);
 assert.doesNotMatch(JSON.stringify(r.relatorio),/dados privados|caminho pessoal/);
 assert.equal(h.chamadas.some(c=>c.url.endsWith('/screenshot')||c.url.endsWith('/elements')),false);
});

// AND02: modelo DOM/Android de teste acionado pelos metodos reais do cenario.
function ambienteAND02(op={}) {
 const {FalhaAppium}=require('../scripts/android/appium-client.cjs');
 const s={pane:null,modulo:'financeiro',form:null,parcelas:false,menu:false,saida:false,titulo:'',registro:null,backs:0,exclusoes:0,geracao:0};
 const falhar=(c)=>{throw new FalhaAppium(c,'Falha simulada');};
 const token=css=>({css,geracao:s.geracao});
 function vis(css){
  if(css==='.android-saida-dialog[open]')return s.saida;
  if(css==='body')return true;
  if(css==='dialog[open]')return !!s.form||s.parcelas||s.saida;
  if(css==='body.menu-lateral-aberto'||css==='#painel-esquerdo')return s.menu;
  if(css==='body.pagina-meus-planos-ativa')return !!s.pane;
  if(css==='.grade-cards')return !s.pane;
  if(css.includes('financeiro-parcelas-dialog'))return s.parcelas;
  if(css.includes('financeiro-novo-dialog'))return s.form==='financeiro';
  const m=css.match(/data-painel="([a-z]+)"/);
  if(css.includes('check-module-dialog'))return !!m&&s.form===m[1];
  return !!m&&s.pane===m[1];
 }
 const c={
  estado:()=>({timeoutObservado:false}),selecionarContextoNativo:async()=>{s.geracao++;},selecionarWebViewHomologacao:async()=>{s.geracao++;},descobrirWebViewHomologacao:async()=> 'WEBVIEW_com.checking.app.test',obterContextoAtual:async()=> 'WEBVIEW_com.checking.app.test',
  obterTitulo:async()=> 'Check.ing',obterUrl:async()=> 'https://localhost/',confirmarActivityHomologacao:async()=>true,estadoAplicativo:async()=>4,tecladoVisivel:async()=>false,
  localizarElemento:async css=>token(css),localizarXPathUnico:async css=>token(css),elementoVisivel:async css=>vis(css)?token(css):null,
  esperarCondicao:async f=>{const v=await f();if(!v)falhar('CONDICAO_AUSENTE');return v;},
  preencherCampo:async(css,v)=>{if(css.includes('despesa')||css.includes('titulo'))s.titulo=v;},
  atributoElemento:async(t,n)=>{assert.equal(t.geracao,s.geracao);return n==='data-record-id'?'id-exec':t.css.includes('vencimento')?'2026-12-21':s.titulo;},
  clicarElemento:async t=>{
   assert.equal(t.geracao,s.geracao,'ID antigo reutilizado');const css=t.css;
   if(css.includes('navegacao-global')){s.modulo=['financeiro','estudo','rotina','compromisso','lembrete'].find(m=>css.toLowerCase().includes(m));s.pane=null;}
   else if(css.includes('botao-detalhes'))s.pane=s.modulo;
   else if(css.includes('data-menu-lateral-toggle'))s.menu=true;
   else if(css.includes('data-saida-cancelar'))s.saida=false;
   else if(css.includes('Adicionar nova despesa')||css.includes('check-module-add')){s.form=s.pane;s.titulo='';}
   else if(css.includes('value="parcelado"'))s.parcelas=true;
   else if(css.includes('financeiro-layout-novo__save')){s.registro={titulo:s.titulo};s.form=null;}
   else if(css.includes("data-check-action='editar'")){s.form='financeiro';s.titulo=s.registro.titulo;}
  },
  voltarNativo:async()=>{
   s.backs++;if(op.identidade)falhar('IDENTIDADE');if(op.timeout)falhar('TIMEOUT');
   if(s.parcelas){s.parcelas=false;if(op.duplo)s.form=null;}
   else if(s.form){if(op.persistir)s.registro={titulo:s.titulo};s.form=null;}
   else if(s.menu)s.menu=false;else if(s.pane){if(!(op.posLimpeza&&s.exclusoes))s.pane=null;}else s.saida=true;
  },
  consultarMarcadorExecucao:async(m,t)=>{const igual=s.registro?.titulo===t,editado=s.registro?.titulo===t+'-editado';return {total:Number(igual||editado),originais:Number(igual),editados:Number(editado),inalterados:Number(igual)};},
  excluirRegistroExecucao:async(t,id)=>{if(op.limpeza)falhar('PRECONDICAO');assert.equal(id,'id-exec');assert.equal(s.registro.titulo,t);s.exclusoes++;s.registro=null;}
 };
 return {c,s};
}
test('AND02: sequencia parametrizada preserva camadas descarta e limpa somente proprio',async()=>{
 const {and02}=require('../scripts/android/cenarios/and02.cjs');const h=ambienteAND02();let resultado;const etapas=[];
 await and02(h.c,async(n,f)=>{etapas.push(n);await f();},v=>{resultado=v;},{execucao:'execucao-teste'});
 assert.equal(resultado.limpeza,'CONCLUIDA');assert.equal(h.s.exclusoes,1);assert.equal(h.s.registro,null);
 assert.equal(resultado.verificacoes.filter(v=>v.modulo!=='financeiro').length,8); // antes/depois para cada modulo.
 assert.equal(etapas.filter(n=>n.startsWith('AND02-07')).length,4);assert.equal(h.s.saida,false);
 assert.equal(resultado.backs,h.s.backs);assert.ok(resultado.etapas.every(e=>e.resultado==='APROVADO'));
});
for(const op of ['duplo','persistir','identidade','timeout','limpeza'])test('AND02: falha '+op+' interrompe sem repetir operacao',async()=>{
 const {and02}=require('../scripts/android/cenarios/and02.cjs');const h=ambienteAND02({[op]:true});let r;
 await assert.rejects(and02(h.c,async(n,f)=>f(),v=>{r=v;},{execucao:'execucao-teste'}),e=>['duplo','persistir'].includes(op)?e.code==='ERR_ASSERTION':Boolean(e.codigo));
 if(['identidade','timeout'].includes(op))assert.equal(h.s.backs,1);
 if(op==='limpeza'){assert.equal(r.limpeza,'PENDENTE');assert.equal(h.s.exclusoes,0);assert.ok(h.s.registro);}
 assert.equal(h.s.exclusoes,0);
});
test('AND02: parser e isolamento preservam cenarios anteriores sem HTTP pessoal',async()=>{
 assert.equal(argumentos([...argv,'--cenario','AND02']).cenario,'AND02');assert.equal(argumentos([...argv,'--cenario','AND01']).cenario,'AND01');assert.equal(argumentos(argv).cenario,undefined);
 const h=await ambiente();const r=await executar(['--udid',config.udid,'--package','com.checking.app','--cenario','AND02'],h);assert.equal(r.relatorio.resultado,'BLOQUEADO');assert.equal(h.chamadas.length,0);
});
test('AND02: bloqueio de preparacao ainda encerra sessao propria e reporta',async()=>{
 const h=await ambiente(p=>p.endsWith('/current_activity')?resposta('outra.Activity'):undefined);
 const r=await executar([...argv,'--cenario','AND02'],h);assert.equal(r.relatorio.resultado,'BLOQUEADO');assert.equal(h.chamadas.filter(c=>c.method==='DELETE').length,1);assert.equal(r.relatorio.cenario,'AND02');
});

test('01.5.10: limpeza aprovada permanece concluida se retorno falha',async()=>{
 const {and02}=require('../scripts/android/cenarios/and02.cjs');const h=ambienteAND02({posLimpeza:true});let r;const etapas=[];
 await assert.rejects(and02(h.c,async(n,f)=>{etapas.push(n);await f();},v=>{r=v;},{execucao:'execucao-teste'}),e=>e.code==='ERR_ASSERTION');
 assert.equal(r.limpeza,'CONCLUIDA');assert.equal(h.s.exclusoes,1);assert.equal(h.s.registro,null);
 assert.equal(r.etapas.find(e=>e.nome==='AND02 Limpeza exclusiva da execucao').resultado,'APROVADO');
 assert.equal(r.etapas.find(e=>e.nome==='AND02 Retorno apos limpeza').resultado,'REPROVADO');
 assert.equal(etapas.some(n=>n.startsWith('AND02-07')),false);assert.equal(r.retornoPosLimpeza.depois.meusPlanos,true);
});
test('AND02 nativo: Back pós-limpeza só ocorre após ausência comprovada do marcador',async()=>{
 const {and02}=require('../scripts/android/cenarios/and02.cjs');
 for(const aindaPresente of [false,true]) {
  const h=ambienteAND02();let relatorio,backsAntes,consultouAusencia=false;
  const excluir=h.c.excluirRegistroExecucao,consultar=h.c.consultarMarcadorExecucao,voltar=h.c.voltarNativo;
  h.c.excluirRegistroExecucao=async(...args)=>{
   const registro=h.s.registro;
   await excluir(...args);
   if(aindaPresente)h.s.registro=registro;
  };
  h.c.consultarMarcadorExecucao=async(...args)=>{
   const estado=await consultar(...args);
   if(h.s.exclusoes===1&&estado.total===0)consultouAusencia=true;
   return estado;
  };
  h.c.voltarNativo=async(...args)=>{
   if(h.s.exclusoes===1)assert.equal(consultouAusencia,true);
   return voltar(...args);
  };
  const executar=()=>and02(h.c,async(nome,acao)=>{
   if(nome==='AND02 Limpeza exclusiva da execucao')backsAntes=h.s.backs;
   await acao();
  },v=>{relatorio=v;},{execucao:'execucao-teste'});
  if(aindaPresente) {
   await assert.rejects(executar,{codigo:'EXCLUSAO_NAO_COMPROVADA'});
   assert.equal(h.s.backs,backsAntes);
   assert.equal(relatorio.limpeza,'PENDENTE');
  } else {
   await executar();
   const retorno=relatorio.etapas.find(e=>e.nome==='AND02 Retorno apos limpeza');
   assert.equal(retorno.backs,1);
   assert.equal(relatorio.limpeza,'CONCLUIDA');
  }
 }
});
test('01.5.10: retorno valido comprova estados e usa um unico Back',async()=>{
 const {retornarAposLimpeza}=require('../scripts/android/cenarios/and02.cjs');const h=ambienteAND02();h.s.pane='financeiro';const stats={backs:0,limpeza:'CONCLUIDA'};
 const ordem=[];for(const [metodo,nome] of [['elementoVisivel','DOM'],['confirmarActivityHomologacao','IDENTIDADE'],['tecladoVisivel','IME'],['estadoAplicativo','FOREGROUND'],['voltarNativo','BACK'],['selecionarWebViewHomologacao','WEBVIEW']]){const original=h.c[metodo];h.c[metodo]=async(...args)=>{ordem.push(nome);return original(...args);};}
 await retornarAposLimpeza(h.c,stats);assert.equal(h.s.backs,1);assert.equal(stats.backs,1);
 assert.equal(stats.retornoPosLimpeza.antes.meusPlanos,true);assert.equal(stats.retornoPosLimpeza.depois.meusPlanos,false);assert.equal(stats.retornoPosLimpeza.depois.principal,true);
 assert.ok(ordem.indexOf('DOM')<ordem.indexOf('IDENTIDADE'));assert.ok(ordem.indexOf('IDENTIDADE')<ordem.indexOf('IME'));assert.ok(ordem.indexOf('IME')<ordem.indexOf('BACK'));assert.ok(ordem.indexOf('BACK')<ordem.indexOf('WEBVIEW'));assert.equal(ordem.filter(x=>x==='BACK').length,1);
});
test('01.5.10: camadas residuais e teclado impedem Back indevido',async()=>{
 const {retornarAposLimpeza}=require('../scripts/android/cenarios/and02.cjs');
 for(const residual of ['formulario','dialogo','menu','teclado','raiz']){
  const h=ambienteAND02();h.s.pane='financeiro';if(residual==='formulario')h.s.form='financeiro';if(residual==='dialogo')h.s.parcelas=true;if(residual==='menu')h.s.menu=true;if(residual==='teclado')h.c.tecladoVisivel=async()=>true;if(residual==='raiz')h.s.pane=null;
  await assert.rejects(retornarAposLimpeza(h.c,{backs:0,limpeza:'CONCLUIDA'}),{codigo:'PRECONDICAO_POS_EXCLUSAO'});assert.equal(h.s.backs,0);
 }
});
test('01.5.10: IME confirmado no checkpoint nativo bloqueia sem Back',async()=>{
 const {retornarAposLimpeza}=require('../scripts/android/cenarios/and02.cjs');const h=ambienteAND02();h.s.pane='financeiro';h.c.tecladoVisivel=async()=>true;
 await assert.rejects(retornarAposLimpeza(h.c,{backs:0,limpeza:'CONCLUIDA'}),{codigo:'PRECONDICAO_POS_EXCLUSAO'});assert.equal(h.s.backs,0);
});

test('DIAG-AND02-06: selecao explicita, isolamento e classificacao da comparacao',()=>{
    const {argumentosDiagnostico,comparar}=require('../scripts/android/diagnostico-confirmacao.cjs');
    const base=[...argv,'--cenario','AND02'];
    assert.equal(argumentosDiagnostico(base).experimento,false);
    const opt=['--experimento','DIAG-AND02-06'];
    assert.equal(argumentosDiagnostico([...base,...opt]).experimento,true);
    assert.throws(()=>argumentosDiagnostico([...base,...opt,...opt]));
    assert.throws(()=>argumentosDiagnostico([...base,'--experimento','OUTRO']));
    assert.throws(()=>argumentosDiagnostico(['--udid',config.udid,'--package','com.checking.app',...opt]));
    const a={resultado:'APROVADO'},r={resultado:'REPROVADO'};
    assert.equal(comparar(a,a),'NAO_REPRODUZIDA');
    assert.equal(comparar(a,r),'DIFERENCIAL_W3C');
    assert.equal(comparar(r,r),'INVESTIGAR_CAMINHO_COMUM');
    assert.equal(comparar(a,{resultado:'BLOQUEADO',erro:{codigo:'JANELA_RESIDUAL'}}),'JANELA_RESIDUAL_W3C');
    assert.equal(comparar({resultado:'BLOQUEADO'}),'INCONCLUSIVO');
    assert.equal(comparar(a,{...r,errosSecundarios:['ENCERRAMENTO_NAO_CONFIRMADO']}),'INCONCLUSIVO');
});

test('DIAG-AND02-06: guarda nativa bloqueia antes de contabilizar ou enviar Back',async()=>{
    const {retornarAposLimpeza}=require('../scripts/android/cenarios/and02.cjs');
    for(const bloqueado of [true,false]) {
        const h=ambienteAND02();h.s.pane='financeiro';
        const voltar=h.c.voltarNativo;
        h.c.voltarNativo=async guarda=>{await guarda();await voltar();};
        const stats={backs:0,limpeza:'CONCLUIDA'};
        const executar=()=>retornarAposLimpeza(h.c,stats,{antesDoEnvio:()=>{
            if(bloqueado)throw Error('FOCO_INSEGURO');
        }});
        if(bloqueado)await assert.rejects(executar,/FOCO_INSEGURO/);
        else await executar();
        assert.equal(stats.limpeza,'CONCLUIDA');
        assert.equal(stats.backs,bloqueado?0:1);
        assert.equal(h.s.backs,bloqueado?0:1);
    }
});

test('DIAG-AND02-06: preflight distingue raiz, Financeiro e estado ambíguo',()=>{
    const {estadoInicial}=require('../scripts/android/diagnostico-confirmacao.cjs');
    assert.equal(estadoInicial({principal:true,livre:true}),'PRINCIPAL');
    assert.equal(estadoInicial({financeiro:true,meusPlanos:true,livre:true}),'FINANCEIRO');
    assert.equal(estadoInicial({principal:true,meusPlanos:true,livre:true}),'INCOMPATIVEL');
    assert.equal(estadoInicial({financeiro:true,meusPlanos:true,livre:false}),'INCOMPATIVEL');
});

const {lerJanelas}=require('../scripts/android/diagnostico-confirmacao.cjs');
const componenteDiag='com.checking.app.test/com.checking.app.MainActivity';
function dumpFoco({janela='3be1bdc',app='36140698',componente=componenteDiag}={}) {
    const activity=`ActivityRecord{${app} u0 ${componente} t9993}`;
    const atual=`Window{${janela} u0 ${componente}}`;
    const dump=[
        `mFocusedWindow=${componente}`,
        `mCurrentFocus=${atual}`,
        `mFocusedApp=${activity}`,
        `mFocusedWindow=${atual}`,
        'mTopFocusedDisplayId=0',
        `Window #0 ${atual}:`,
        '  mDisplayId=0 rootTaskId=9993',
        `  mActivityRecord=${activity}`,
        '  isOnScreen=true isVisible=true'
    ].join('\n');
    return {dump,atual,activity};
}

test('DIAG-AND02-06: foco no formato completo observado no Android 16',()=>{
    assert.deepEqual(lerJanelas(dumpFoco().dump),{
        foco:'3be1bdc',activity:true,janelas:[{id:'3be1bdc',visivel:true}],activityToken:'36140698',display:0
    });
});

test('DIAG-AND02-06: dump restrito ou campos sem correlação não comprovam foco',()=>{
    const {dump}=dumpFoco();
    for(const incompleto of [
        'mTopFocusedDisplayId=0',
        dump.replace(/^mFocusedApp=.*$/m,''),
        dump.replace(/^mTopFocusedDisplayId=.*$/m,''),
        dump.replace(/^Window #0[\s\S]*$/m,'')
    ])assert.equal(lerJanelas(incompleto).foco,undefined);
});

test('DIAG-AND02-06: aceita campos de foco repetidos e coerentes',()=>{
    const {dump,atual,activity}=dumpFoco();
    const duplicatas=`mCurrentFocus =${atual}\nmFocusedApp=${activity}\nmTopFocusedDisplayId=0\n`;
    assert.equal(lerJanelas(duplicatas+dump).foco,'3be1bdc');
});

test('DIAG-AND02-06: pacote pessoal ou terceiro não é Activity de homologação',()=>{
    for(const componente of ['com.checking.app/com.checking.app.MainActivity','com.outro/.MainActivity']) {
        const {dump}=dumpFoco({componente});
        assert.equal(lerJanelas(dump+'\n'+componenteDiag).foco,undefined);
        assert.equal(lerJanelas(dump).activity,false);
    }
});

test('DIAG-AND02-06: distingue janela residual e bloqueia foco nulo ou contraditório',()=>{
    const {dump,atual,activity}=dumpFoco();
    const modal='Window{179f u0 Dialogo}';
    const extra=`\nWindow #1 ${modal}:\n  mDisplayId=0\n  mActivityRecord=${activity}\n  isVisible=true`;
    const comResidual=dump+extra;
    assert.equal(lerJanelas(comResidual).janelas.filter(j=>j.visivel).length,2);
    const focouModal=comResidual.replace(`mCurrentFocus=${atual}`,`mCurrentFocus=${modal}`)
        .replace(`mFocusedWindow=${atual}`,`mFocusedWindow=${modal}`);
    assert.equal(lerJanelas(focouModal).foco,'179f');
    assert.equal(lerJanelas(focouModal).activity,false);
    for(const inconsistente of [
        dump.replace(`mCurrentFocus=${atual}`,'mCurrentFocus=null'),
        'mCurrentFocus=null\n'+dump,
        'mFocusedWindow=null\n'+dump,
        `mFocusedWindow=${modal}\n`+dump,
        'mTopFocusedDisplayId=1\n'+dump,
        dump.replace('mTopFocusedDisplayId=0','mTopFocusedDisplayId=1'),
        dump.replace('isVisible=true','visibilidade desconhecida')
    ])assert.equal(lerJanelas(inconsistente).foco,undefined);
    assert.equal(lerJanelas(dump+extra.replace('mDisplayId=0','mDisplayId=1')).janelas.length,1);
});

test('DIAG-AND02-06: tokens são dinâmicos e exigem janela visível no display correto',()=>{
    const {dump,atual}=dumpFoco({janela:'e9a0',app:'23fd'});
    assert.equal(lerJanelas(dump).foco,'e9a0');
    assert.equal(lerJanelas(dump.replace(`Window #0 ${atual}`,'Window #0 Window{bad0 u0 '+componenteDiag+'}')).foco,undefined);
    assert.equal(lerJanelas(dump.replace('isVisible=true','isVisible=false')).foco,undefined);
    assert.equal(lerJanelas(dump.replace('ActivityRecord{23fd','ActivityRecord{fff0')).foco,undefined);
});
