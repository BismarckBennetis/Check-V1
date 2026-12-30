(function (acao, dados) {
    'use strict';
    if (location.origin !== 'https://localhost' || !window.CheckData || !window.CheckClock) throw Error('WEBVIEW_INVALIDA');
    const chave = 'check:dados:financeiro';
    const ler = () => JSON.parse(localStorage.getItem(chave));
    if (acao === 'backup') return {raw:localStorage.getItem(chave), viewport:[innerWidth,innerHeight]};
    if (acao === 'inserir') {
        if (localStorage.getItem(chave) !== dados.raw) throw Error('DADOS_MUDARAM_ANTES_DA_INSERCAO');
        const casos = [];
        const original = ler();
        if (!original || !Array.isArray(original.registros)) throw Error('ENVELOPE_INVALIDO');
        const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
        for (const tipo of ['receita','despesa']) for (const estado of ['valido','ausente','incompativel']) {
            const registro = CheckData.adicionar('financeiro', {
                titulo:dados.prefixo + '-' + tipo + '-' + estado,
                tipo, tipoLancamento:tipo === 'despesa' ? 'parcelado' : 'avista',
                ...(tipo === 'despesa' ? {grupoParcelamentoId:dados.prefixo,numeroParcela:2,quantidadeParcelas:3,diaVencimentoOriginal:12} : {}),
                data:CheckClock.obterEstado().dataLocal, pago:true, prioritaria:false, valorCentavos:100000000,
                comprovante:estado === 'valido' ? {nome:dados.prefixo+'.png',tipo:'image/png',dados:'data:image/png;base64,'+png} : null
            });
            casos.push({id:registro.id,tipo,estado});
            if (estado === 'incompativel') {
                const envelope = ler();
                envelope.registros.find(r=>r.id===registro.id).comprovante={nome:'antigo.html',tipo:'text/html',dados:'data:text/html;base64,QUJD'};
                localStorage.setItem(chave,JSON.stringify(envelope));
            }
        }
        return casos;
    }
    if (acao === 'limpar') {
        const atual=ler(), original=JSON.parse(dados.raw);
        const sinteticos=atual.registros.filter(r=>r.titulo.startsWith(dados.prefixo+'-'));
        // Nao remover por filtro amplo: exigir identidade completa de cada registro da massa.
        if (sinteticos.some(r=>!['receita','despesa'].includes(r.tipo) ||
            !['valido','ausente','incompativel'].some(e=>r.titulo===dados.prefixo+'-'+r.tipo+'-'+e))) throw Error('IDENTIDADE_DA_MASSA_DIVERGENTE');
        const restantes=atual.registros.filter(r=>!sinteticos.includes(r));
        if (JSON.stringify(restantes)!==JSON.stringify(original.registros)) throw Error('ORIGINAIS_DIVERGENTES_NAO_RESTAURADOS');
        if (JSON.stringify(atual.metadados)!==JSON.stringify(original.metadados)) throw Error('METADADOS_DIVERGENTES_NAO_RESTAURADOS');
        // Compare o envelope inteiro, exceto os dois campos alterados pela API de insercao.
        const comparavel={...atual,registros:restantes,atualizadoEm:original.atualizadoEm};
        if(JSON.stringify(comparavel)!==JSON.stringify(original)) throw Error('ENVELOPE_DIVERGENTE');
        localStorage.setItem(chave,dados.raw);
        window.dispatchEvent(new CustomEvent('check:dados-alterados',{detail:{modulo:'financeiro'}}));
        return {originaisPreservados:true,metadadosPreservados:true,residuos:0,removidos:sinteticos.length,
            bytesRestaurados:localStorage.getItem(chave)===dados.raw};
    }
    if (acao === 'ampliar') {
        const el=document.querySelector('.comprovantes-dialog[open]');
        if(!el) throw Error('EXTRATO_FECHADO');
        const itens=[...el.querySelectorAll('*')].filter(n=>[...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim()));
        const estilos=itens.map(n=>[n,n.style.fontSize,parseFloat(getComputedStyle(n).fontSize)]);
        window.__extratoHomZoom=estilos;
        estilos.forEach(([n,,t])=>{n.style.fontSize=(2*t)+'px';});
        return true;
    }
    if (acao === 'restaurarTexto') {
        (window.__extratoHomZoom||[]).forEach(([n,estilo])=>{n.style.fontSize=estilo;});
        delete window.__extratoHomZoom;
        return true;
    }
    const painel=document.querySelector('.comprovantes-dialog[open]');
    if (acao==='ordenacao') {
        const todos=CheckData.listar('financeiro');
        const exibidos=[...painel.querySelectorAll('.comprovantes-registro')].map(el=>todos.find(r=>r.id===el.dataset.recordId));
        if(exibidos.some(r=>!r)) return false;
        const ordenados=exibidos.slice().sort((a,b)=>{
            const resultado=dados.valor==='antigos'?a.data.localeCompare(b.data):
                dados.valor==='maior-valor'?b.valorCentavos-a.valorCentavos:
                dados.valor==='menor-valor'?a.valorCentavos-b.valorCentavos:b.data.localeCompare(a.data);
            return resultado||String(a.id).localeCompare(String(b.id));
        });
        return painel.querySelector('select').value===dados.valor&&exibidos.every((r,i)=>r.id===ordenados[i].id);
    }
    if (acao==='rolagem') {
        const lista=painel.querySelector('.comprovantes-lista'),antes=lista.scrollTop;
        lista.scrollTop=lista.scrollHeight;
        const moveu=lista.scrollTop>0;
        lista.scrollTop=antes;
        return {executavel:lista.scrollHeight>lista.clientHeight,moveu};
    }
    if (acao==='periodo') return !document.querySelector('.extrato-periodo-dialog[open]') &&
        !!painel.querySelector('[data-record-id="'+CSS.escape(dados.id)+'"]');
    if (acao==='editor') {
        if (dados.tipo !== 'receita') {
            return !!document.querySelector('.financeiro-novo-dialog[open]');
        }
        const form = document.querySelector(
            'form[aria-labelledby="check-titulo-formulario-financeiro"]'
        );
        if (!form || form.hidden || !form.closest('dialog[open]')) {
            return false;
        }
        const titulo = document.getElementById(
            form.getAttribute('aria-labelledby')
        );
        const r = form.getBoundingClientRect();
        const s = getComputedStyle(form);
        return !!titulo &&
            titulo.textContent.trim() === 'Editar registro' &&
            r.width > 0 && r.height > 0 &&
            s.visibility === 'visible' &&
            s.display !== 'none';
    }
    if (acao==='painel') return !!painel;
    if (acao==='preservacao') {
        const r=ler().registros.find(r=>r.id===dados.id);
        return JSON.stringify(r)===dados.registro;
    }
    if (acao==='registro') return JSON.stringify(ler().registros.find(r=>r.id===dados.id));
    if (acao==='cartao') {
        const el=painel?.querySelector('[data-record-id="'+CSS.escape(dados.id)+'"]');
        if(!el) throw Error('CARTAO_AUSENTE');
        el.scrollIntoView({block:'center'});
        const titulo=el.querySelector('.comprovantes-detalhes > strong'),valor=el.querySelector('.comprovantes-valor');
        const estado=el.querySelector('.extrato-registro-estado'),acoes=el.querySelector('.extrato-registro-acoes');
        const caixa=n=>n.getBoundingClientRect(), t=caixa(titulo),v=caixa(valor),r=caixa(el);
        const cor=dados.tipo==='receita'?'rgb(7, 80, 56)':'rgb(134, 22, 46)';
        const botoes=[...acoes.children];
        const semColisao=botoes.every(botao=>[...el.querySelectorAll('.comprovantes-detalhes > strong,.comprovantes-detalhes > small,.comprovantes-valor,.comprovantes-icone svg')].every(item=>{
            const b=caixa(botao),limite=caixa(item),range=document.createRange();
            range.selectNodeContents(item);
            const rects=item.matches('svg')?[limite]:[...range.getClientRects()];
            return rects.every(q=>!(Math.min(b.right,q.right,limite.right)>Math.max(b.left,q.left,limite.left)&&
                Math.min(b.bottom,q.bottom,limite.bottom)>Math.max(b.top,q.top,limite.top)));
        }));
        return {
            id:el.dataset.recordId===dados.id&&el.dataset.tipo===dados.tipo,
            alinhamento:t.top===v.top,
            valor:valor.textContent.replace(/\s/g,'')===(dados.tipo==='receita'?'+':'−')+'R$1.000.000,00',
            integralidade:valor.scrollWidth<=valor.clientWidth&&valor.scrollHeight<=valor.clientHeight,
            semOverflow:el.scrollWidth<=el.clientWidth && painel.scrollWidth<=painel.clientWidth,
            titulo:t.width>0&&getComputedStyle(titulo).textOverflow==='ellipsis',
            cores:getComputedStyle(valor).color===cor&&getComputedStyle(el.querySelector('.comprovantes-icone svg')).color===cor,
            status:estado.textContent.trim()===(dados.tipo==='receita'?'Recebida':'Paga')&&getComputedStyle(estado).color==='rgb(7, 80, 56)',
            comprovante:el.querySelector('.extrato-registro-comprovante').textContent===({valido:'1 COMPROVANTE',ausente:'Sem Comprovante',incompativel:'Comprovante indisponível'})[dados.estado],
            download:el.querySelectorAll('a.extrato-registro-download').length===(dados.estado==='valido'?1:0),
            parcela:dados.tipo==='receita'||el.querySelector('.extrato-registro-parcela')?.textContent==='Parcela: 2 de 3',
            alvos:botoes.every(n=>caixa(n).width>=44&&caixa(n).height>=44),
            posicao:botoes.every(n=>caixa(n).left>=r.left&&caixa(n).right<=r.right),
            gradientes:botoes.every(n=>getComputedStyle(n,'::before').backgroundImage===(dados.tipo==='receita'?
                'linear-gradient(145deg, rgb(41, 123, 83), rgb(7, 80, 56))':'linear-gradient(145deg, rgb(169, 41, 66), rgb(134, 22, 46))')),
            icones:botoes.every(n=>getComputedStyle(n.querySelector('svg')).color==='rgb(255, 255, 255)'),
            semSobreposicao:t.right<=v.left&&semColisao
        };
    }
    throw Error('ACAO_DESCONHECIDA');
})
