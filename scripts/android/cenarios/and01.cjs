'use strict';
const assert=require('node:assert/strict');
const {smoke}=require('./smoke.cjs');

async function and01(cliente,etapa,registrar=()=>{}) {
    await smoke(cliente,etapa);
    const dialogo='.android-saida-dialog[open]';
    await etapa('Raiz e dialogo de saida por Back nativo',async()=>{
        await cliente.confirmarActivityHomologacao();
        assert.equal(await cliente.estadoAplicativo(),4,'App deve iniciar em primeiro plano.');
        // Cada Back fecha no maximo uma camada real. Nunca confirma outro dialogo.
        for(let camada=0;camada<12;camada++){
            await cliente.selecionarWebViewHomologacao();
            const seletorCamada='dialog[open], body.pagina-meus-planos-ativa, [aria-expanded="true"]';
            const anterior=await cliente.elementoVisivel(seletorCamada);
            await cliente.voltarNativo();await cliente.selecionarWebViewHomologacao();
            const resultado=await cliente.esperarCondicao(async()=>{
                if(await cliente.elementoVisivel(dialogo))return 'saida';
                return anterior && await cliente.elementoVisivel(seletorCamada)!==anterior?'camada':false;
            });
            if(resultado==='saida')return;
        }
        assert.fail('Raiz nao alcancada no limite de camadas.');
    });
    await etapa('Cancelar saida preserva primeiro plano',async()=>{
        await cliente.clicarElemento(await cliente.localizarElemento(dialogo+' [data-saida-cancelar]'));
        await cliente.esperarCondicao(async()=>!(await cliente.elementoVisivel(dialogo)));
        await cliente.selecionarContextoNativo();assert.equal(await cliente.estadoAplicativo(),4);
    });
    await etapa('Back reapresenta confirmacao',async()=>{
        await cliente.voltarNativo();await cliente.selecionarWebViewHomologacao();
        await cliente.esperarCondicao(()=>cliente.elementoVisivel(dialogo));
    });
    await etapa('Fechar e observar estado real',async()=>{
        const id=await cliente.localizarElemento(dialogo+' [data-saida-confirmar]');
        let transicao;
        try{await cliente.clicarElemento(id);}catch(erro){if(!['HTTP_W3C','WEBVIEW_JANELA_ENCERRADA'].includes(erro.codigo))throw erro;transicao=erro;}
        await cliente.selecionarContextoNativo();
        const estado=await cliente.esperarCondicao(async()=>{const v=await cliente.estadoAplicativo();assert.notEqual(v,0,'App nao deve ser desinstalado.');return v===1||v===3?v:false;});
        registrar({estadoAposSaida:estado,processo:estado===1?'NAO_EXECUTANDO':'EXECUTANDO_EM_BACKGROUND',activityForaDoPrimeiroPlano:true,transicaoWebView:Boolean(transicao)});
    });
    await etapa('Reativar somente homologacao e confirmar interface',async()=>{
        await cliente.ativarAplicativo();await cliente.esperarCondicao(async()=>await cliente.estadoAplicativo()===4);
        await cliente.validarInterfaceReativada();
    });
}
module.exports={and01};
