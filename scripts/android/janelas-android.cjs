'use strict';
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const { APP_HOMOLOGACAO, ACTIVITY_HOMOLOGACAO }=require('./pacote-homologacao.cjs');
const COMPONENTE=APP_HOMOLOGACAO+'/'+ACTIVITY_HOMOLOGACAO;
const executarAdb=promisify(execFile);

// ADB nunca recebe seletores ou comandos vindos da página. A saída bruta fica em memória.
async function adb(config,...args) {
    return (await executarAdb('adb',['-s',config.udid,'shell',...args],
        {encoding:'utf8',timeout:5000,windowsHide:true,maxBuffer:4*1024*1024})).stdout;
}

function campoUnico(texto,expressao) {
    const valores=new Set(Array.from(texto.matchAll(expressao),m=>m[1].trim()));
    if(!valores.size)return undefined;
    return valores.size===1?valores.values().next().value:null;
}

function lerJanelas(dump) {
    const foco=campoUnico(dump,/^[ \t]*mCurrentFocus[ \t]*=([^\r\n]*)/gm);
    const app=campoUnico(dump,/^[ \t]*mFocusedApp[ \t]*=([^\r\n]*)/gm);
    const display=campoUnico(dump,/^[ \t]*mTopFocusedDisplayId[ \t]*=([^\r\n]*)/gm);
    const lerJanela=valor=>/^Window\{([a-f0-9]+)\s+(u\d+)\s+([^}]+)\}$/.exec(valor||'');
    const lerApp=valor=>/^ActivityRecord\{([a-f0-9]+)\s+(u\d+)\s+([^\s}]+)(?:\s+[^}]*)?\}$/.exec(valor||'');
    const atual=lerJanela(foco);
    const activity=lerApp(app);
    // A forma sem token apenas corrobora o componente; nunca identifica a janela.
    const valoresFocados=Array.from(dump.matchAll(/^[ \t]*mFocusedWindow[ \t]*=([^\r\n]*)/gm),m=>m[1].trim());
    const janelasFocadasCoerentes=valoresFocados.every(v=>{
        if(v===COMPONENTE)return true;
        const janela=lerJanela(v);
        return janela&&atual&&janela.slice(1).every((campo,i)=>campo===atual[i+1]);
    });
    if(!atual||activity?.[3]!==COMPONENTE||atual[2]!==activity[2]||
        !/^\d+$/.test(display??'')||!janelasFocadasCoerentes)
        return {foco:undefined,activity:false,janelas:[]};

    const blocos=dump.split(/^[ \t]*Window #\d+ Window\{/m).slice(1);
    const janelas=blocos.flatMap(b=>{
        const janela=/^([a-f0-9]+)\s+(u\d+)\s+([^}]+)\}/.exec(b);
        if(!janela)return [];
        const dono=campoUnico(b,/\bmActivityRecord[ \t]*=[ \t]*(ActivityRecord\{[^\r\n}]+\}|null)/g);
        const proprietario=lerApp(dono);
        const mesmoDono=proprietario?.[1]===activity[1]&&proprietario[2]===activity[2]&&proprietario[3]===COMPONENTE;
        const tituloActivity=janela[3]===COMPONENTE&&janela[2]===activity[2];
        if(!mesmoDono&&!tituloActivity)return [];
        const displayJanela=campoUnico(b,/\bmDisplayId[ \t]*=[ \t]*(\d+)/g);
        if(displayJanela!==undefined&&displayJanela!==null&&displayJanela!==display)return [];
        const visivel=campoUnico(b,/\bisVisible[ \t]*=[ \t]*(true|false)\b/g);
        const focoCoerente=janela[1]!==atual[1]||janela[3]===atual[3];
        const confiavel=displayJanela===display&&janela[2]===activity[2]&&focoCoerente&&(dono===undefined||mesmoDono);
        return [{id:janela[1],visivel:confiavel&&visivel!=null?visivel==='true':null}];
    });
    const correlata=janelas.filter(j=>j.id===atual[1]);
    const focoConfirmado=correlata.length===1&&correlata[0].visivel===true&&
        new Set(janelas.map(j=>j.id)).size===janelas.length;
    return {foco:focoConfirmado?atual[1]:undefined,activity:focoConfirmado&&atual[3]===COMPONENTE,janelas,
        ...(focoConfirmado?{activityToken:activity[1],display:Number(display)}:{})};
}

async function consultarJanelas(config) {
    return lerJanelas(await adb(config,'dumpsys','window'));
}
module.exports={adb,lerJanelas,consultarJanelas};
