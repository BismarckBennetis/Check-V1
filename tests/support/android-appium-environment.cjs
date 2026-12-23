'use strict';
const {SERVIDOR,WEBVIEW}=require('../../scripts/android/appium-client.cjs');
const config={pacote:'com.checking.app.test',udid:'dispositivo-sintetico'};
const resposta=(value,ok=true)=>({ok,status:ok?200:500,json:async()=>({value})});
function servidorSimulado(alterar=()=>undefined) {
    const chamadas=[];let contexto='NATIVE_APP';
    const fetchImpl=async(url,options)=>{
        chamadas.push({url,...options});const caminho=url.slice(SERVIDOR.length);
        const alterado=await alterar(caminho,options);if(alterado!==undefined)return alterado;
        if(caminho==='/status')return resposta({ready:true,build:{version:'4.1.0'}});
        if(caminho==='/session')return resposta({sessionId:'sessao-propria',capabilities:{appPackage:config.pacote,udid:config.udid}});
        if(caminho.endsWith('/contexts'))return resposta(['NATIVE_APP',WEBVIEW]);
        if(caminho.endsWith('/context')){if(options.method==='POST')contexto=JSON.parse(options.body).name;return resposta(contexto);}
        if(caminho.endsWith('/title'))return resposta('Check.ing');
        if(caminho.endsWith('/url'))return resposta('https://localhost/');
        if(caminho.endsWith('/element'))return resposta({'element-6066-11e4-a52e-4f735466cecf':'body-proprio'});
        if(caminho.endsWith('/elements'))return resposta([]);
        if(caminho.endsWith('/text'))return resposta('Texto tecnico sintetico');
        if(caminho.endsWith('/appium/device/current_package'))return resposta(config.pacote);
        if(caminho.endsWith('/screenshot'))return resposta('iVBORw0KGgo=');
        return resposta(null);
    };
    return {fetchImpl,chamadas};
}
function tempoSimulado() {
    let instante=0;const orcamentos=[];
    return {agora:()=>instante,esperar:async ms=>{instante+=ms;},
        criarSinal:ms=>{orcamentos.push(ms);return undefined;},
        avancar:ms=>{instante+=ms;},orcamentos};
}
module.exports={servidorSimulado,config,resposta,tempoSimulado};
