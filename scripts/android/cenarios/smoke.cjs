'use strict';
const assert = require('node:assert/strict');

async function validarInterface(cliente, etapa=async(_nome,acao)=>acao(), {saidaAusente=false}={}) {
    await etapa('Titulo Check.ing',async()=>assert.equal(await cliente.obterTitulo(),'Check.ing','Titulo divergente do contrato.'));
    await etapa('Origem https://localhost',async()=>assert.equal(new URL(await cliente.obterUrl()).origin,'https://localhost','Origem divergente do contrato.'));
    await etapa('Elemento HTML body',async()=>assert.ok(await cliente.localizarElemento('body'),'Elemento body ausente.'));
    if(saidaAusente)await etapa('Ausencia de dialogo de saida',async()=>assert.equal(await cliente.elementoVisivel('.android-saida-dialog[open]'),null));
}
async function smoke(cliente, etapa) {
    await etapa('NATIVE_APP inicial',()=>cliente.selecionarContextoNativo());
    let contexto;
    await etapa('Descobrir WebView autorizada',async()=>{contexto=await cliente.descobrirWebViewHomologacao();});
    await etapa('Selecionar WebView autorizada',()=>cliente.selecionarWebViewHomologacao(contexto));
    await etapa('Confirmar contexto selecionado',async()=>assert.equal(await cliente.obterContextoAtual(),contexto,'Contexto divergente do contrato.'));
    await validarInterface(cliente,etapa);
    await etapa('Retornar a NATIVE_APP',()=>cliente.selecionarContextoNativo());
}
module.exports = { smoke, validarInterface };
