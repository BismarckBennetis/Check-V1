/* Compatibilidade com navegadores que ainda não oferecem estes métodos. */
(function () {
    if (!Array.from) {
        Array.from = function (colecao) { return Array.prototype.slice.call(colecao); };
    }
    if (typeof NodeList !== "undefined" && !NodeList.prototype.forEach) {
        NodeList.prototype.forEach = Array.prototype.forEach;
    }
    if (!String.prototype.padStart) {
        String.prototype.padStart = function (tamanho, preenchimento) {
            var texto = String(this);
            var caractere = preenchimento || " ";
            while (texto.length < tamanho) texto = caractere + texto;
            return texto.slice(-tamanho);
        };
    }
    if (!Number.parseFloat) Number.parseFloat = parseFloat;
})();

/* ==========================================================
   CHECK — CALENDÁRIO MOBILE
   O Check utiliza um único calendário: o mês atual, navegável
   pelas setas anterior e próximo.
========================================================== */
// A single scheduler; consumers receive primitives, never a shared Date.
function criarRelogioTemporal(deps) {
    var estado = null;
    var anterior = null;
    var timeout = null;
    var geracao = 0;
    var iniciado = false;

    function atualizar(motivo) {
        var instante = deps.obterAgora();
        if (!Number.isFinite(instante)) throw new TypeError("Instante temporal inválido.");
        var data = new Date(instante);
        if (!Number.isFinite(data.getTime())) throw new TypeError("Data temporal inválida.");
        var atual = Object.freeze({
            instante: instante,
            dataLocal: String(data.getFullYear()).padStart(4, "0") + "-" +
                String(data.getMonth() + 1).padStart(2, "0") + "-" +
                String(data.getDate()).padStart(2, "0"),
            hora: data.getHours(),
            minuto: data.getMinutes(),
            mes: data.getMonth() + 1,
            ano: data.getFullYear(),
            offsetFuso: data.getTimezoneOffset()
        });
        var mudouAno = Boolean(anterior && atual.ano !== anterior.ano);
        var mudouMes = Boolean(anterior && (mudouAno || atual.mes !== anterior.mes));
        var mudouDia = Boolean(anterior && atual.dataLocal !== anterior.dataLocal);
        var mudouFuso = Boolean(anterior && atual.offsetFuso !== anterior.offsetFuso);
        var mudouMinuto = Boolean(anterior && (
            Math.floor(atual.instante / 60000) !== Math.floor(anterior.instante / 60000) ||
            mudouDia || atual.hora !== anterior.hora || atual.minuto !== anterior.minuto || mudouFuso
        ));
        estado = Object.freeze(Object.assign({}, atual, {
            anterior: anterior,
            motivo: motivo || "manual",
            mudouDia: mudouDia,
            mudouMes: mudouMes,
            mudouAno: mudouAno,
            mudouMinuto: mudouMinuto,
            mudouFuso: mudouFuso
        }));
        // Retain only one previous value, not an unbounded snapshot history.
        anterior = atual;
        if (timeout !== null) deps.cancelar(timeout);
        var versao = ++geracao;
        timeout = deps.agendar(function () {
            if (versao !== geracao) return;
            timeout = null;
            atualizar("minuto");
        }, 60000 - data.getSeconds() * 1000 - data.getMilliseconds());
        deps.aoAtualizar(estado);
        if (!estado.anterior || mudouMinuto) {
            deps.eventTarget.dispatchEvent(new CustomEvent("check:tempo-alterado", { detail: estado }));
        }
        return estado;
    }

    return Object.freeze({
        obterEstado: function () { return estado; },
        atualizar: atualizar,
        iniciar: function () {
            if (iniciado) return estado;
            iniciado = true;
            return atualizar("inicializacao");
        }
    });
}

var relogioTemporal = criarRelogioTemporal({
    obterAgora: function () { return new Date().getTime(); },
    agendar: function (callback, atraso) { return setTimeout(callback, atraso); },
    cancelar: function (identificador) { clearTimeout(identificador); },
    eventTarget: window,
    aoAtualizar: atualizarApresentacaoTemporal
});
window.CheckClock = relogioTemporal;
window.CheckCalendarioPainel.configurarDependencias({
    document: document,
    eventTarget: window,
    obterApp: function () { return window.CheckApp; },
    obterCheckData: function () { return window.CheckData; },
    calcularPascoa: calcularPascoa,
    ehFeriadoNacional: ehFeriadoNacional,
    salvarPaginaAtiva: function (pagina) { window.localStorage.setItem("check-pagina-ativa", pagina); },
    avisar: function (mensagem, erro) { console.warn(mensagem, erro); }
});

/* ID: JAS-001 | FERIADOS NACIONAIS */
function calcularPascoa(ano) {
    var a = ano % 19;
    var b = Math.floor(ano / 100);
    var c = ano % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mes = Math.floor((h + l - 7 * m + 114) / 31);
    var dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(ano, mes - 1, dia);
}

function ehFeriadoNacional(data) {
    var chave = String(data.getMonth() + 1).padStart(2, "0") +
        "-" + String(data.getDate()).padStart(2, "0");
    var feriadosFixos = [
        "01-01", "04-21", "05-01", "09-07", "10-12",
        "11-02", "11-15", "11-20", "12-25"
    ];

    if (feriadosFixos.indexOf(chave) !== -1) return true;

    var pascoa = calcularPascoa(data.getFullYear());
    var paixaoDeCristo = new Date(
        pascoa.getFullYear(),
        pascoa.getMonth(),
        pascoa.getDate() - 2
    );
    return data.getFullYear() === paixaoDeCristo.getFullYear() &&
        data.getMonth() === paixaoDeCristo.getMonth() &&
        data.getDate() === paixaoDeCristo.getDate();
}

/* Atualiza apenas o cabeçalho; o Calendário assina o evento temporal. */
function atualizarApresentacaoTemporal(estado) {
    var agora = new Date(estado.instante);
    var horarioValor = document.querySelector(".horario-valor");
    var dataValor = document.querySelector(".data-valor");

    if (horarioValor) {
        horarioValor.textContent =
            String(agora.getHours()).padStart(2, "0") + ":" +
            String(agora.getMinutes()).padStart(2, "0");
    }

    if (dataValor) {
        var diaData = dataValor.querySelector(".data-dia");
        var mesData = dataValor.querySelector(".data-mes");
        var anoData = dataValor.querySelector(".data-ano");
        if (diaData) {
            diaData.textContent = String(agora.getDate()).padStart(2, "0");
            diaData.classList.toggle("feriado-nacional", ehFeriadoNacional(agora));
        }
        if (mesData) mesData.textContent = String(agora.getMonth() + 1).padStart(2, "0");
        if (anoData) anoData.textContent = agora.getFullYear();
    }

}

function verificarDataEAgendarAtualizacao(motivo) {
    return relogioTemporal.atualizar(motivo || "manual");
}

document.addEventListener("visibilitychange", function () {
    if (!document.hidden) verificarDataEAgendarAtualizacao("visibilidade");
});
window.addEventListener("pageshow", function () {
    verificarDataEAgendarAtualizacao("pageshow");
});
relogioTemporal.iniciar();
window.CheckCalendarioPainel.prepararGrade();

/* Utilitário compartilhado pelos controladores de rolagem. */
function limitarValor(valor, minimo, maximo) {
    return Math.max(minimo, Math.min(maximo, valor));
}
/* ID: JAS-002 | REF: COMPONENT.SCROLLBAR.HORIZONTAL | SELETOR: .rotina-barra-horizontal[data-scroll-for] */
/* UMA ROTINA COMPARTILHADA: CADA BARRA CONTROLA SOMENTE scrollLeft */
(function configurarBarrasHorizontais() {
    var barras = document.querySelectorAll('.rotina-barra-horizontal[data-scroll-for]');
    if (!barras.length)
        return;
    barras.forEach(function (barra) {
        if (barra.dataset.scrollInitialized === 'horizontal')
            return;
        var lista = document.getElementById(barra.dataset.scrollFor);
        var trilho = barra.querySelector('.rotina-barra-trilho');
        var cursor = barra.querySelector('.rotina-barra-cursor');
        if (!lista || !trilho || !cursor)
            return;
        barra.dataset.scrollInitialized = 'horizontal';
        var arrastando = false;
        var deslocamentoCursor = 0;
        function obterMedidas() {
            var larguraTrilho = trilho.clientWidth;
            var larguraVisivel = lista.clientWidth;
            var larguraTotal = lista.scrollWidth;
            var rolagemMaxima = Math.max(0, larguraTotal - larguraVisivel);
            if (!larguraTrilho) {
                return {
                    larguraTrilho: 0,
                    larguraCursor: 0,
                    deslocamentoMaximo: 0,
                    rolagemMaxima: rolagemMaxima
                };
            }
            var proporcaoVisivel = rolagemMaxima > 0 && larguraTotal > 0
                ? larguraVisivel / larguraTotal
                : 1;
            var larguraMinima = Math.min(28, larguraTrilho);
            var larguraCursor = Math.min(larguraTrilho, Math.max(larguraMinima, larguraTrilho * proporcaoVisivel));
            return {
                larguraTrilho: larguraTrilho,
                larguraCursor: larguraCursor,
                deslocamentoMaximo: Math.max(0, larguraTrilho - larguraCursor),
                rolagemMaxima: rolagemMaxima
            };
        }
        function atualizarBarra() {
            var medidas = obterMedidas();
            if (!medidas.larguraTrilho)
                return;
            var progresso = medidas.rolagemMaxima > 0
                ? limitarValor(lista.scrollLeft / medidas.rolagemMaxima, 0, 1)
                : 0;
            cursor.style.width = medidas.larguraCursor + 'px';
            cursor.style.left = (medidas.deslocamentoMaximo * progresso) + 'px';
            barra.setAttribute('aria-valuenow', String(Math.round(progresso * 100)));
            barra.setAttribute('aria-disabled', medidas.rolagemMaxima > 0 ? 'false' : 'true');
        }
        function moverListaPeloCursor(posicaoX) {
            var medidas = obterMedidas();
            if (medidas.rolagemMaxima <= 0 || medidas.deslocamentoMaximo <= 0)
                return;
            var retangulo = trilho.getBoundingClientRect();
            var novaPosicao = limitarValor(posicaoX - retangulo.left - deslocamentoCursor, 0, medidas.deslocamentoMaximo);
            var progresso = novaPosicao / medidas.deslocamentoMaximo;
            lista.scrollLeft = progresso * medidas.rolagemMaxima;
            atualizarBarra();
        }
        var toqueHorizontalPendente = null;
        barra.addEventListener('pointerdown', function (evento) {
            if (evento.pointerType === 'mouse' && evento.button !== 0)
                return;
            if (obterMedidas().rolagemMaxima <= 0)
                return;
            var cursorClicado = evento.target === cursor || cursor.contains(evento.target);
            if (cursorClicado) {
                deslocamentoCursor = evento.clientX - cursor.getBoundingClientRect().left;
            }
            else {
                deslocamentoCursor = cursor.offsetWidth / 2;
            }
            // MOB-02: decidir o eixo antes de capturar um toque no trilho.
            if (evento.pointerType !== 'mouse') {
                toqueHorizontalPendente = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, cursor: cursorClicado };
                return;
            }
            if (!cursorClicado)
                moverListaPeloCursor(evento.clientX);
            arrastando = true;
            barra.setPointerCapture(evento.pointerId);
            evento.preventDefault();
        });
        barra.addEventListener('pointermove', function (evento) {
            if (toqueHorizontalPendente && toqueHorizontalPendente.id === evento.pointerId) {
                var dx = Math.abs(evento.clientX - toqueHorizontalPendente.x);
                var dy = Math.abs(evento.clientY - toqueHorizontalPendente.y);
                if (Math.max(dx, dy) < 8)
                    return;
                toqueHorizontalPendente = null;
                if (dy >= dx)
                    return;
                arrastando = true;
                barra.setPointerCapture(evento.pointerId);
            }
            if (!arrastando)
                return;
            moverListaPeloCursor(evento.clientX);
        });
        function finalizarArraste() {
            arrastando = false;
            toqueHorizontalPendente = null;
        }
        barra.addEventListener('pointerup', function (evento) {
            if (toqueHorizontalPendente && toqueHorizontalPendente.id === evento.pointerId &&
                Math.hypot(evento.clientX - toqueHorizontalPendente.x, evento.clientY - toqueHorizontalPendente.y) < 8 &&
                !toqueHorizontalPendente.cursor)
                moverListaPeloCursor(evento.clientX);
            finalizarArraste();
        });
        barra.addEventListener('pointercancel', finalizarArraste);
        barra.addEventListener('lostpointercapture', finalizarArraste);
        /* A rolagem vertical nativa não é interceptada nem modificada aqui. */
        lista.addEventListener('scroll', atualizarBarra, false);
        window.addEventListener('resize', atualizarBarra, false);
        barra.addEventListener('keydown', function (evento) {
            var passo = 40;
            var maximo = Math.max(0, lista.scrollWidth - lista.clientWidth);
            if (evento.key === 'ArrowRight') {
                lista.scrollLeft = Math.min(maximo, lista.scrollLeft + passo);
            }
            else if (evento.key === 'ArrowLeft') {
                lista.scrollLeft = Math.max(0, lista.scrollLeft - passo);
            }
            else if (evento.key === 'Home') {
                lista.scrollLeft = 0;
            }
            else if (evento.key === 'End') {
                lista.scrollLeft = maximo;
            }
            else {
                return;
            }
            evento.preventDefault();
            atualizarBarra();
        });
        if (typeof ResizeObserver !== 'undefined') {
            var observadorDeTamanho_1 = new ResizeObserver(atualizarBarra);
            observadorDeTamanho_1.observe(lista);
            observadorDeTamanho_1.observe(trilho);
            Array.from(lista.children).forEach(function (item) {
                observadorDeTamanho_1.observe(item);
            });
        }
        if (typeof MutationObserver !== 'undefined') {
            var observadorDeConteudo = new MutationObserver(function () {
                atualizarBarra();
            });
            observadorDeConteudo.observe(lista, {
                childList: true,
                subtree: true,
                characterData: true,
                attributes: true
            });
        }
        atualizarBarra();
    });
})();
/* ID: JAS-003 | REF: COMPONENT.SCROLLBAR.VERTICAL | CONTROLADORES INDEPENDENTES */
/* Cada barra manipula exclusivamente o scrollTop do elemento indicado em data-scrollbar-for. */
(function configurarBarrasVerticais() {
    var barras = document.querySelectorAll('.ci-scrollbar-vertical[data-scrollbar-for]');
    if (!barras.length)
        return;
    barras.forEach(function (barra) {
        if (barra.dataset.scrollInitialized === 'vertical')
            return;
        var lista = document.getElementById(barra.dataset.scrollbarFor);
        var trilho = barra.querySelector('.ci-scrollbar-trilho');
        var cursor = barra.querySelector('.ci-scrollbar-cursor');
        var ancora = barra.parentElement;
        if (!lista || !trilho || !cursor || !ancora)
            return;
        barra.dataset.scrollInitialized = 'vertical';
        var arrastando = false;
        var deslocamentoCursor = 0;
        function medidas() {
            var alturaTrilho = trilho.clientHeight;
            var alturaVisivel = lista.clientHeight;
            var alturaTotal = lista.scrollHeight;
            var rolagemMaxima = Math.max(0, alturaTotal - alturaVisivel);
            if (!alturaTrilho || !alturaVisivel || !alturaTotal) {
                return { alturaTrilho: alturaTrilho, alturaCursor: 0, deslocamentoMaximo: 0, rolagemMaxima: rolagemMaxima };
            }
            var proporcao = rolagemMaxima > 0 ? alturaVisivel / alturaTotal : 1;
            var alturaMinima = Math.min(26, alturaTrilho);
            var alturaCursor = Math.min(alturaTrilho, Math.max(alturaMinima, alturaTrilho * proporcao));
            return {
                alturaTrilho: alturaTrilho,
                alturaCursor: alturaCursor,
                deslocamentoMaximo: Math.max(0, alturaTrilho - alturaCursor),
                rolagemMaxima: rolagemMaxima
            };
        }
        function posicionar() {
    var largura = barra.offsetWidth || 10;
    var deslocamentoX = Number.parseFloat(
        barra.dataset.offsetX || '0'
    ) || 0;

    var ancoraRect = ancora.getBoundingClientRect();
    var listaRect = lista.getBoundingClientRect();

    barra.style.top = (
        listaRect.top -
        ancoraRect.top -
        ancora.clientTop +
        ancora.scrollTop
    ) + 'px';

    barra.style.left = (
        lista.offsetLeft +
        lista.clientWidth -
        largura +
        deslocamentoX
    ) + 'px';

    barra.style.height = lista.clientHeight + 'px';
}
        function atualizar() {
            posicionar();
            var m = medidas();
            var rolavel = m.rolagemMaxima > 0 && m.alturaTrilho > 0;
            barra.hidden = !rolavel;
            barra.setAttribute('aria-disabled', rolavel ? 'false' : 'true');
            if (!rolavel) {
                cursor.style.height = '0px';
                cursor.style.top = '0px';
                barra.setAttribute('aria-valuenow', '0');
                return;
            }
            var progresso = limitarValor(lista.scrollTop / m.rolagemMaxima, 0, 1);
            cursor.style.height = m.alturaCursor + 'px';
            cursor.style.top = (m.deslocamentoMaximo * progresso) + 'px';
            barra.setAttribute('aria-valuenow', String(Math.round(progresso * 100)));
        }
        function moverLista(posicaoY) {
            var m = medidas();
            if (m.rolagemMaxima <= 0 || m.deslocamentoMaximo <= 0)
                return;
            var r = trilho.getBoundingClientRect();
            var escala = r.height / (trilho.clientHeight || 1);
            var posicao = (posicaoY - r.top) / (escala || 1);
            var cursorTop = limitarValor(posicao - deslocamentoCursor, 0, m.deslocamentoMaximo);
            lista.scrollTop = (cursorTop / m.deslocamentoMaximo) * m.rolagemMaxima;
            atualizar();
        }
        barra.addEventListener('pointerdown', function (evento) {
            if (evento.pointerType === 'mouse' && evento.button !== 0)
                return;
            var m = medidas();
            if (m.rolagemMaxima <= 0)
                return;
            var cursorRect = cursor.getBoundingClientRect();
            var trilhoRect = trilho.getBoundingClientRect();
            var clicouNoCursor = evento.clientY >= cursorRect.top && evento.clientY <= cursorRect.bottom;
            var escala = trilhoRect.height / (trilho.clientHeight || 1);
            deslocamentoCursor = clicouNoCursor
                ? (evento.clientY - cursorRect.top) / (escala || 1)
                : m.alturaCursor / 2;
            arrastando = true;
            barra.setPointerCapture(evento.pointerId);
            if (!clicouNoCursor)
                moverLista(evento.clientY);
            evento.preventDefault();
        });
        barra.addEventListener('pointermove', function (evento) {
            if (arrastando)
                moverLista(evento.clientY);
        });
        var finalizarArraste = function () { arrastando = false; };
        barra.addEventListener('pointerup', finalizarArraste);
        barra.addEventListener('pointercancel', finalizarArraste);
        barra.addEventListener('lostpointercapture', finalizarArraste);
        lista.addEventListener('scroll', atualizar, false);
        window.addEventListener('resize', atualizar, false);
        barra.addEventListener('keydown', function (evento) {
            var passo = Math.max(24, Math.round(lista.clientHeight * 0.15));
            var maximo = Math.max(0, lista.scrollHeight - lista.clientHeight);
            if (evento.key === 'ArrowDown')
                lista.scrollTop = Math.min(maximo, lista.scrollTop + passo);
            else if (evento.key === 'ArrowUp')
                lista.scrollTop = Math.max(0, lista.scrollTop - passo);
            else if (evento.key === 'PageDown')
                lista.scrollTop = Math.min(maximo, lista.scrollTop + lista.clientHeight);
            else if (evento.key === 'PageUp')
                lista.scrollTop = Math.max(0, lista.scrollTop - lista.clientHeight);
            else if (evento.key === 'Home')
                lista.scrollTop = 0;
            else if (evento.key === 'End')
                lista.scrollTop = maximo;
            else
                return;
            evento.preventDefault();
            atualizar();
        });
        if (typeof ResizeObserver !== 'undefined') {
            var resize_1 = new ResizeObserver(atualizar);
            resize_1.observe(lista);
            resize_1.observe(ancora);
            Array.from(lista.children).forEach(function (item) { return resize_1.observe(item); });
            // Mantém uma referência por barra durante todo o ciclo de vida do componente.
            barra._ciResizeObserver = resize_1;
        }
        if (typeof MutationObserver !== 'undefined') {
            var mutations = new MutationObserver(atualizar);
            mutations.observe(lista, { childList: true, subtree: true, characterData: true, attributes: true });
            barra._ciMutationObserver = mutations;
        }
        atualizar();
    });
})();
/* ID: JAS-004 | REF: APP.SIDEBAR.SEARCH | FILTRO DOS ITENS DO MENU LATERAL */
(function configurarPesquisaLateral() {
    var campo = document.querySelector(".menu-lateral-pesquisa input[type='search']");
    var botoes = Array.from(document.querySelectorAll(".menu-lateral-botoes .botao-menu-lateral"));
    var aviso = document.querySelector(".menu-lateral-sem-resultados");
    if (!campo || !botoes.length)
        return;
    function normalizar(texto) {
        var valor = String(texto).toLowerCase();
        if (typeof valor.normalize === "function") {
            valor = valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        } else {
            valor = valor.replace(/[áàâãäéèêëíìîïóòôõöúùûüçñ]/g, function (caractere) {
                var equivalencias = {
                    "á": "a", "à": "a", "â": "a", "ã": "a", "ä": "a",
                    "é": "e", "è": "e", "ê": "e", "ë": "e",
                    "í": "i", "ì": "i", "î": "i", "ï": "i",
                    "ó": "o", "ò": "o", "ô": "o", "õ": "o", "ö": "o",
                    "ú": "u", "ù": "u", "û": "u", "ü": "u",
                    "ç": "c", "ñ": "n"
                };
                return equivalencias[caractere] || caractere;
            });
        }
        return valor.trim();
    }
    campo.addEventListener("input", function () {
        var termo = normalizar(campo.value);
        var quantidadeVisivel = 0;
        botoes.forEach(function (botao) {
            var corresponde = !termo || normalizar(botao.textContent).indexOf(termo) !== -1;
            botao.hidden = !corresponde;
            if (corresponde)
                quantidadeVisivel++;
        });
        if (aviso)
            aviso.hidden = quantidadeVisivel > 0;
    });
})();

/* ==========================================================
   CHECK DATA — ARMAZENAMENTO LOCAL VERSIONADO
========================================================== */
(function configurarArmazenamentoCheck(escopo) {
    "use strict";

    var VERSAO_ESQUEMA = 1;
    var MODULOS = [
        "financeiro",
        "estudo",
        "rotina",
        "compromisso",
        "lembrete"
    ];
    var CHAVE_BASE = "check:dados:";

    function erroDeValidacao(mensagem) {
        throw new Error(mensagem);
    }

    function textoValido(valor, campo, obrigatorio, limite) {
        if (typeof valor !== "string") {
            erroDeValidacao("O campo " + campo + " deve ser um texto.");
        }
        var texto = valor.trim();
        if (obrigatorio && !texto) {
            erroDeValidacao("Preencha o campo " + campo + ".");
        }
        if (texto.length > limite) {
            erroDeValidacao("O campo " + campo + " excede o limite permitido.");
        }
        return texto;
    }

    function dataValida(valor, campo, obrigatoria) {
        if (typeof valor !== "string") {
            erroDeValidacao("A data de " + campo + " é inválida.");
        }
        if (!valor && !obrigatoria) return "";
        var partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor);
        if (!partes) erroDeValidacao("Informe uma data válida para " + campo + ".");
        var data = new Date(
            Number(partes[1]),
            Number(partes[2]) - 1,
            Number(partes[3]),
            12
        );
        if (
            data.getFullYear() !== Number(partes[1]) ||
            data.getMonth() !== Number(partes[2]) - 1 ||
            data.getDate() !== Number(partes[3])
        ) {
            erroDeValidacao("Informe uma data válida para " + campo + ".");
        }
        return valor;
    }

    function horarioValido(valor, campo, obrigatorio) {
        if (typeof valor !== "string") {
            erroDeValidacao("O horário de " + campo + " é inválido.");
        }
        if (!valor && !obrigatorio) return "";
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(valor)) {
            erroDeValidacao("Informe um horário válido para " + campo + ".");
        }
        return valor;
    }

    function booleanoValido(valor, campo) {
        if (typeof valor !== "boolean") {
            erroDeValidacao("O estado de " + campo + " é inválido.");
        }
        return valor;
    }

    function validarRecibo(recibo) {
        if (recibo === null || typeof recibo === "undefined") return null;
        if (!recibo || typeof recibo !== "object" || Array.isArray(recibo)) {
            erroDeValidacao("O comprovante é inválido.");
        }
        var nome = textoValido(recibo.nome, "nome do comprovante", true, 180);
        var tipo = textoValido(recibo.tipo, "tipo do comprovante", true, 100);
        var dados = textoValido(recibo.dados, "arquivo do comprovante", true, 1400000);
        if (!/^data:[\w.+-]+\/[\w.+-]+;base64,/.test(dados)) {
            erroDeValidacao("O arquivo do comprovante não está em um formato válido.");
        }
        return { nome: nome, tipo: tipo, dados: dados };
    }

        function validarNovoRecibo(recibo) {

        if (!recibo) return;

        var tiposPermitidos = [
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (tiposPermitidos.indexOf(recibo.tipo) === -1) {
            erroDeValidacao("Tipo de comprovante não permitido.");
        }

        var prefixo = "data:" + recibo.tipo + ";base64,";

        if (!recibo.dados.startsWith(prefixo)) {
            erroDeValidacao("O formato do comprovante é inválido.");
        }

        var conteudo = recibo.dados.slice(prefixo.length);

        if (
            !conteudo ||
            conteudo.length % 4 !== 0 ||
            !/^[A-Za-z0-9+/]+={0,2}$/.test(conteudo)
        ) {
            erroDeValidacao("O conteúdo do comprovante é inválido.");
        }

        var preenchimento = conteudo.endsWith("==")
            ? 2
            : conteudo.endsWith("=") ? 1 : 0;

        var tamanhoBytes =
            (conteudo.length / 4) * 3 - preenchimento;

        if (tamanhoBytes > 1024 * 1024) {
            erroDeValidacao("O comprovante excede o limite de 1 MB.");
        }
    }

    function normalizarRegistro(modulo, entrada, existente) {
        if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) {
            erroDeValidacao("O registro informado é inválido.");
        }

        var registro = Object.assign({}, existente || {}, entrada);
        var resultado = {
            id: textoValido(registro.id, "identificador", true, 100),
            titulo: textoValido(registro.titulo, "título", true, 160),
            descricao: textoValido(
                typeof registro.descricao === "string" ? registro.descricao : "",
                "descrição",
                false,
                2000
            ),
            criadoEm: textoValido(registro.criadoEm, "data de criação", true, 40),
            atualizadoEm: textoValido(registro.atualizadoEm, "data de atualização", true, 40)
        };

        if (modulo === "financeiro") {
            var tipoRegistro = registro.tipo || "despesa";

            if (["receita", "despesa", "conta"].indexOf(tipoRegistro) === -1) {
                erroDeValidacao("Selecione uma categoria financeira válida.");
            }

            if (!Number.isSafeInteger(registro.valorCentavos) || registro.valorCentavos < 0) {
                erroDeValidacao("Informe um valor monetário válido.");
            }

            resultado.tipo = tipoRegistro;

            var tiposLancamentoPermitidos = [
                "avista",
                "mensal",
                "parcelado"
            ];

            var tipoLancamento = registro.tipoLancamento || "";

            if (
                tipoLancamento !== "" &&
                tiposLancamentoPermitidos.indexOf(tipoLancamento) === -1
            ) {
                erroDeValidacao("Selecione um tipo de lançamento válido.");
            }

            resultado.tipoLancamento = tipoLancamento;

            // QUANTIDADE DE PARCELAS
            var quantidadeParcelas = registro.quantidadeParcelas;

            if (
                tipoLancamento === "parcelado" &&
                quantidadeParcelas !== null &&
                typeof quantidadeParcelas !== "undefined" &&
                (
                    !Number.isSafeInteger(quantidadeParcelas) ||
                    quantidadeParcelas < 2
                )
            ) {
                erroDeValidacao(
                    "Informe uma quantidade válida de parcelas."
                );
            }

            resultado.quantidadeParcelas =
                tipoLancamento === "parcelado" &&
                Number.isSafeInteger(quantidadeParcelas) &&
                quantidadeParcelas >= 2
                    ? quantidadeParcelas
                    : null;

            resultado.valorCentavos = registro.valorCentavos;
            resultado.data = dataValida(registro.data, "registro financeiro", true);
            resultado.pago = booleanoValido(
                typeof registro.pago === "undefined" ? false : registro.pago,
                "pagamento"
            );
            resultado.prioritaria = booleanoValido(registro.prioritaria, "prioridade");
            resultado.comprovante = validarRecibo(registro.comprovante);
            resultado.receitaExtra = registro.receitaExtra === true;
            resultado.dataPagamento = registro.dataPagamento == null ? null
                : dataValida(registro.dataPagamento, "pagamento", true);
            if (!resultado.pago && resultado.dataPagamento) erroDeValidacao("Conta pendente não pode possuir data de pagamento.");
            var camposParcela = ["grupoParcelamentoId", "numeroParcela", "diaVencimentoOriginal"];
            if (camposParcela.some(function (campo) { return typeof registro[campo] !== "undefined"; })) {
                if (tipoLancamento !== "parcelado" || !Number.isSafeInteger(registro.numeroParcela) ||
                    registro.numeroParcela < 1 || registro.numeroParcela > resultado.quantidadeParcelas ||
                    !Number.isSafeInteger(registro.diaVencimentoOriginal) || registro.diaVencimentoOriginal < 1 ||
                    registro.diaVencimentoOriginal > 31 || !Number.isSafeInteger(resultado.quantidadeParcelas)) {
                    erroDeValidacao("A identificação da parcela é inválida.");
                }
                resultado.grupoParcelamentoId = textoValido(registro.grupoParcelamentoId, "grupo do parcelamento", true, 100);
                resultado.numeroParcela = registro.numeroParcela;
                resultado.diaVencimentoOriginal = registro.diaVencimentoOriginal;
            }
            if (existente && existente.grupoParcelamentoId &&
                camposParcela.concat(["quantidadeParcelas", "tipoLancamento"]).some(function (campo) {
                    return existente[campo] !== resultado[campo];
                })) erroDeValidacao("A identificação original da parcela não pode ser alterada.");
        } else if (modulo === "estudo") {
            if (["assunto", "atividade"].indexOf(registro.tipo) === -1) {
                erroDeValidacao("Selecione assunto ou atividade de estudo.");
            }
            resultado.tipo = registro.tipo;
            resultado.assunto = textoValido(
                typeof registro.assunto === "string" ? registro.assunto : "",
                "assunto",
                registro.tipo === "atividade",
                160
            );
            resultado.dataInicio = dataValida(registro.dataInicio || "", "início", false);
            resultado.dataPrazo = dataValida(registro.dataPrazo || "", "prazo", false);
            resultado.horario = horarioValido(registro.horario || "", "estudo", false);
            var horas = registro.horasDiarias === "" ? 0 : Number(registro.horasDiarias);
            if (!Number.isFinite(horas) || horas < 0 || horas > 24) {
                erroDeValidacao("Informe uma quantidade de horas entre 0 e 24.");
            }
            resultado.horasDiarias = horas;
            resultado.dias = Array.isArray(registro.dias)
                ? Array.from(new Set(registro.dias.map(Number)))
                : [];
            if (resultado.dias.some(function (dia) {
                return !Number.isInteger(dia) || dia < 0 || dia > 6;
            })) {
                erroDeValidacao("A seleção dos dias de estudo é inválida.");
            }
            resultado.concluida = booleanoValido(registro.concluida, "conclusão");
            resultado.prioritaria = booleanoValido(registro.prioritaria, "prioridade");
        } else if (modulo === "rotina") {
            resultado.data = dataValida(registro.data, "atividade", true);
            resultado.horario = horarioValido(registro.horario, "atividade", true);
            var horaRotina = Number(resultado.horario.split(":")[0]);
            resultado.periodo =
                horaRotina >= 6 && horaRotina < 12
                    ? "manha"
                    : horaRotina >= 12 && horaRotina < 18
                        ? "tarde"
                        : "noite";
            resultado.concluida = booleanoValido(registro.concluida, "conclusão");
        } else if (modulo === "compromisso") {
            resultado.data = dataValida(registro.data, "compromisso", true);
            resultado.horario = horarioValido(registro.horario, "compromisso", true);
            if (Object.prototype.hasOwnProperty.call(registro, "dataAviso")) {
                resultado.dataAviso = dataValida(registro.dataAviso, "data do aviso", false);
            }
            if (Object.prototype.hasOwnProperty.call(registro, "horarioAviso")) {
                resultado.horarioAviso = horarioValido(registro.horarioAviso, "horario do aviso", false);
            }
            resultado.local = textoValido(
                typeof registro.local === "string" ? registro.local : "",
                "local",
                false,
                240
            );
            resultado.concluido = booleanoValido(registro.concluido, "conclusão");
            resultado.prioritario = booleanoValido(registro.prioritario, "prioridade");
                } else if (modulo === "lembrete") {
            resultado.data = dataValida(registro.data, "lembrete", true);
            resultado.horario = horarioValido(registro.horario, "lembrete", true);

            if (Object.prototype.hasOwnProperty.call(registro, "local")) {
                resultado.local = textoValido(
                    typeof registro.local === "string" ? registro.local : "",
                    "local",
                    false,
                    240
                );
            }

            if (Object.prototype.hasOwnProperty.call(registro, "dataAviso")) {
                resultado.dataAviso = dataValida(registro.dataAviso, "data do aviso", false);
            }

            if (Object.prototype.hasOwnProperty.call(registro, "horarioAviso")) {
                resultado.horarioAviso = horarioValido(registro.horarioAviso, "horario do aviso", false);
            }

            resultado.concluido = booleanoValido(registro.concluido, "conclusão");
        }  else {
            erroDeValidacao("O módulo solicitado não é reconhecido.");
        }

        return resultado;
    }

    function criarIdentificador() {
        if (escopo.crypto && typeof escopo.crypto.randomUUID === "function") {
            return escopo.crypto.randomUUID();
        }
        return "check-" + Date.now().toString(36) + "-" +
            Math.random().toString(36).slice(2, 12);
    }

    function lerColecao(modulo) {
        if (MODULOS.indexOf(modulo) === -1) {
            erroDeValidacao("O módulo solicitado não é reconhecido.");
        }
        var chave = CHAVE_BASE + modulo;
        var conteudo;
        try {
            conteudo = escopo.localStorage.getItem(chave);
        } catch (erro) {
            throw new Error("Não foi possível ler os dados locais de " + modulo + ".");
        }
        if (conteudo === null) return [];

        var envelope;
        try {
            envelope = JSON.parse(conteudo);
        } catch (erroParse) {
            throw new Error("Os dados locais de " + modulo + " estão corrompidos; nenhum dado foi alterado.");
        }
        if (!envelope || envelope.modulo !== modulo || !Array.isArray(envelope.registros)) {
            erroDeValidacao("O esquema armazenado para " + modulo + " não é válido.");
        }
        if (
            typeof envelope.metadados !== "undefined" &&
            (!envelope.metadados ||
                typeof envelope.metadados !== "object" ||
                Array.isArray(envelope.metadados))
        ) {
            erroDeValidacao("Os metadados armazenados para " + modulo +
                " não são válidos; nenhum dado foi alterado.");
        }
        if (envelope.versaoEsquema !== 0 && envelope.versaoEsquema !== VERSAO_ESQUEMA) {
            erroDeValidacao("A versão dos dados de " + modulo + " não é compatível; nenhum dado foi alterado.");
        }

        var ids = Object.create(null);
        return envelope.registros.map(function (registro) {
            var validado = normalizarRegistro(modulo, registro);
            if (ids[validado.id]) {
                erroDeValidacao("Há identificadores duplicados nos dados de " + modulo + ".");
            }
            ids[validado.id] = true;
            return validado;
        });
    }

    function validarIntegridadeDespesas(modulo, registros, anteriores) {
        // Comparacao por campos normalizados, independente da ordem de propriedades.
        if (modulo === "financeiro") {
            var inconsistentes = registros.filter(function (registro) {
                if (registro.tipo === "receita" || registro.pago === true || !registro.comprovante) return false;
                var anterior = (anteriores || []).find(function (item) { return item.id === registro.id; });
                if (!anterior || anterior.tipo === "receita" || anterior.pago === true || !anterior.comprovante) return true;
                return Object.keys(registro).some(function (chave) {
                    if (chave === "comprovante") {
                        return ["nome", "tipo", "dados"].some(function (campo) {
                            return anterior.comprovante[campo] !== registro.comprovante[campo];
                        });
                    }
                    return anterior[chave] !== registro[chave];
                });
            });
            if (inconsistentes.length) {
                erroDeValidacao("Despesa pendente com comprovante: " + inconsistentes.map(function (r) {
                    return r.id;
                }).join(", ") + ". Nenhum dado foi alterado. Decisao do proprietario necessaria.");
            }
        }
    }

    function salvarColecao(modulo, registros) {
        validarIntegridadeDespesas(modulo, registros, lerColecao(modulo));
        var metadados = {};
        var conteudoAnterior;
        try {
            conteudoAnterior = escopo.localStorage.getItem(CHAVE_BASE + modulo);
        } catch (erroLeitura) {
            throw new Error("Não foi possível preservar os metadados locais de " + modulo + ".");
        }
        if (conteudoAnterior !== null) {
            try {
                var envelopeAnterior = JSON.parse(conteudoAnterior);
                if (
                    typeof envelopeAnterior.metadados !== "undefined" &&
                    (!envelopeAnterior.metadados ||
                        typeof envelopeAnterior.metadados !== "object" ||
                        Array.isArray(envelopeAnterior.metadados))
                ) {
                    throw new Error("Metadados inválidos.");
                }
                if (
                    envelopeAnterior.metadados &&
                    typeof envelopeAnterior.metadados === "object" &&
                    !Array.isArray(envelopeAnterior.metadados)
                ) {
                    metadados = envelopeAnterior.metadados;
                }
            } catch (erroParse) {
                throw new Error("Os metadados locais de " + modulo +
                    " estão corrompidos; nenhum dado foi alterado.");
            }
        }
        var envelope = {
            versaoEsquema: VERSAO_ESQUEMA,
            modulo: modulo,
            atualizadoEm: new Date().toISOString(),
            metadados: metadados,
            registros: registros
        };
        try {
            escopo.localStorage.setItem(
                CHAVE_BASE + modulo,
                JSON.stringify(envelope)
            );
        } catch (erro) {
            throw new Error("Não foi possível salvar em " + modulo +
                ". Verifique o espaço disponível e as permissões de armazenamento.");
        }
        escopo.dispatchEvent(new CustomEvent("check:dados-alterados", {
            detail: { modulo: modulo }
        }));
    }

    function listar(modulo) {
        return lerColecao(modulo);
    }

    function adicionar(modulo, dados) {
        var registros = lerColecao(modulo);
        var agora = new Date().toISOString();
        var entrada = Object.assign({}, dados, {
            id: criarIdentificador(),
            criadoEm: agora,
            atualizadoEm: agora
        });
        if (modulo === "financeiro") prepararDataPagamento(entrada, null);
        var novo = normalizarRegistro(modulo, entrada);

        if (modulo === "financeiro") {
            validarNovoRecibo(novo.comprovante);
        }
        if (registros.some(function (item) { return item.id === novo.id; })) {
            erroDeValidacao("Não foi possível criar um identificador único.");
        }
        salvarColecao(modulo, registros.concat([novo]));
        return novo;
    }

    function adicionarParcelamento(dados, dataCadastro) {
        var cadastro = dataValida(dataCadastro, "cadastro do parcelamento", true).split("-").map(Number);
        var vencimento = dataValida(dados.data, "vencimento", true).split("-").map(Number);
        var quantidade = dados.quantidadeParcelas;
        if (dados.tipoLancamento !== "parcelado" || dados.tipo === "receita" ||
            !Number.isSafeInteger(quantidade) || quantidade < 2 || dados.comprovante || dados.pago) {
            erroDeValidacao("Parcelamento inválido. Anexe o comprovante individualmente ao pagar cada parcela.");
        }
        var diaOriginal = vencimento[2];
        var ultimoDiaInicial = new Date(cadastro[0], cadastro[1], 0, 12).getDate();
        var inicio = cadastro[0] * 12 + cadastro[1] - 1 +
            (cadastro[2] > Math.min(diaOriginal, ultimoDiaInicial) ? 1 : 0);
        // Limite tecnico do contrato de data AAAA-MM-DD; nao e limite comercial de parcelas.
        if (inicio + quantidade > 10000 * 12) erroDeValidacao("Os vencimentos excedem o intervalo de datas suportado.");
        var anteriores = lerColecao("financeiro");
        var ocupados = new Set();
        anteriores.forEach(function (registro) {
            ocupados.add(registro.id);
            if (registro.grupoParcelamentoId) ocupados.add(registro.grupoParcelamentoId);
        });
        function novoId() {
            var id = criarIdentificador();
            if (ocupados.has(id)) erroDeValidacao("Não foi possível criar um identificador único.");
            ocupados.add(id);
            return id;
        }
        var grupo = novoId();
        var agora = new Date().toISOString();
        var novas = [];
        for (var indice = 0; indice < quantidade; indice++) {
            var mesAbsoluto = inicio + indice;
            var ano = Math.floor(mesAbsoluto / 12);
            var mes = mesAbsoluto % 12;
            var dia = Math.min(diaOriginal, new Date(ano, mes + 1, 0, 12).getDate());
            var entrada = Object.assign({}, dados, {
                id: novoId(), criadoEm: agora, atualizadoEm: agora,
                grupoParcelamentoId: grupo, numeroParcela: indice + 1,
                quantidadeParcelas: quantidade, diaVencimentoOriginal: diaOriginal,
                data: String(ano).padStart(4, "0") + "-" + String(mes + 1).padStart(2, "0") + "-" + String(dia).padStart(2, "0"),
                pago: false, comprovante: null
            });
            novas.push(normalizarRegistro("financeiro", entrada));
        }
        var pretendidos = anteriores.concat(novas).map(function (registro) {
            return normalizarRegistro("financeiro", registro);
        });
        salvarColecao("financeiro", pretendidos);
        return novas;
    }

    function prepararDataPagamento(entrada, anterior) {
        if (entrada.tipo === "receita") return;
        entrada.dataPagamento = !entrada.pago ? null : anterior && anterior.pago
            ? anterior.dataPagamento || null
            : dataISOAtual();
    }
    function dataISOAtual() {
        var agora = new Date();
        return String(agora.getFullYear()).padStart(4, "0") + "-" +
            String(agora.getMonth() + 1).padStart(2, "0") + "-" + String(agora.getDate()).padStart(2, "0");
    }
    function atualizar(modulo, id, dados) {
        var registros = lerColecao(modulo);
        var indice = registros.findIndex(function (item) { return item.id === id; });
        if (indice === -1) erroDeValidacao("O registro não existe mais.");
        var mesclado = Object.assign({}, registros[indice], dados, {
            id: id,
            criadoEm: registros[indice].criadoEm,
            atualizadoEm: new Date().toISOString()
        });
        if (modulo === "financeiro") prepararDataPagamento(mesclado, registros[indice]);
                var atualizado = normalizarRegistro(
            modulo, mesclado, registros[indice]
        );

        if (modulo === "financeiro") {

            var anterior = registros[indice].comprovante;
            var atual = atualizado.comprovante;

            if (
                atual &&
                (
                    !anterior ||
                    anterior.nome !== atual.nome ||
                    anterior.tipo !== atual.tipo ||
                    anterior.dados !== atual.dados
                )
            ) {
                validarNovoRecibo(atual);
            }
        }
        registros[indice] = atualizado;
        salvarColecao(modulo, registros);
        return atualizado;
    }

    function remover(modulo, id) {
        var registros = lerColecao(modulo);
        var restantes = registros.filter(function (item) { return item.id !== id; });
        if (restantes.length === registros.length) {
            erroDeValidacao("O registro não existe mais.");
        }
        salvarColecao(modulo, restantes);
    }

    function removerParcelasPendentes(id, grupo, idsConfirmados, coletivo) {
        if (typeof grupo !== "string" || !grupo.trim() || !Array.isArray(idsConfirmados) ||
            !idsConfirmados.length || new Set(idsConfirmados).size !== idsConfirmados.length ||
            idsConfirmados.indexOf(id) === -1) {
            erroDeValidacao("Seleção de parcelas inválida; nenhum dado foi alterado.");
        }
        var registros = lerColecao("financeiro");
        var elegiveis = registros.filter(function (item) {
            return item.tipo !== "receita" && item.tipoLancamento === "parcelado" &&
                item.grupoParcelamentoId === grupo && item.pago === false;
        });
        var alvo = elegiveis.some(function (item) { return item.id === id; });
        var idsAtuais = elegiveis.map(function (item) { return item.id; });
        if (!alvo || (coletivo && (idsAtuais.length !== idsConfirmados.length ||
            idsAtuais.some(function (atual) { return idsConfirmados.indexOf(atual) === -1; }))) ||
            (!coletivo && (idsConfirmados.length !== 1 || idsConfirmados[0] !== id))) {
            erroDeValidacao("As parcelas foram alteradas. Solicite a exclusão e confirme novamente.");
        }
        salvarColecao("financeiro", registros.filter(function (item) {
            return idsConfirmados.indexOf(item.id) === -1;
        }));
    }

    function obterMetadado(modulo, chave) {
        if (MODULOS.indexOf(modulo) === -1) {
            erroDeValidacao("O módulo solicitado não é reconhecido.");
        }
        if (typeof chave !== "string" || !/^[a-z0-9:-]{1,100}$/.test(chave)) {
            erroDeValidacao("A chave de metadados é inválida.");
        }
        lerColecao(modulo);
        var conteudo;
        try {
            conteudo = escopo.localStorage.getItem(CHAVE_BASE + modulo);
        } catch (erro) {
            throw new Error("Não foi possível ler os metadados locais de " + modulo + ".");
        }
        if (conteudo === null) return null;
        var envelope = JSON.parse(conteudo);
        var metadados = envelope.metadados;
        if (
            !metadados ||
            typeof metadados !== "object" ||
            Array.isArray(metadados) ||
            !Object.prototype.hasOwnProperty.call(metadados, chave)
        ) {
            return null;
        }
        return JSON.parse(JSON.stringify(metadados[chave]));
    }

    function definirMetadado(modulo, chave, valor) {
        if (MODULOS.indexOf(modulo) === -1) {
            erroDeValidacao("O módulo solicitado não é reconhecido.");
        }
        if (typeof chave !== "string" || !/^[a-z0-9:-]{1,100}$/.test(chave)) {
            erroDeValidacao("A chave de metadados é inválida.");
        }
        var registros = lerColecao(modulo);
        validarIntegridadeDespesas(modulo, registros, registros);
        var metadados = {};
        var conteudo;
        try {
            conteudo = escopo.localStorage.getItem(CHAVE_BASE + modulo);
        } catch (erroLeitura) {
            throw new Error("Não foi possível ler os metadados locais de " + modulo + ".");
        }
        if (conteudo !== null) {
            var envelope = JSON.parse(conteudo);
            if (
                envelope.metadados &&
                typeof envelope.metadados === "object" &&
                !Array.isArray(envelope.metadados)
            ) {
                metadados = envelope.metadados;
            }
        }
        try {
            metadados[chave] = JSON.parse(JSON.stringify(valor));
        } catch (erroSerializacao) {
            erroDeValidacao("O valor do metadado não pode ser armazenado.");
        }
        var envelopeAtualizado = {
            versaoEsquema: VERSAO_ESQUEMA,
            modulo: modulo,
            atualizadoEm: new Date().toISOString(),
            metadados: metadados,
            registros: registros
        };
        try {
            escopo.localStorage.setItem(
                CHAVE_BASE + modulo,
                JSON.stringify(envelopeAtualizado)
            );
        } catch (erroGravacao) {
            throw new Error("Não foi possível salvar os metadados locais de " +
                modulo + ". Verifique o espaço disponível e as permissões de armazenamento.");
        }
        escopo.dispatchEvent(new CustomEvent("check:dados-alterados", {
            detail: { modulo: modulo }
        }));
    }

    escopo.CheckData = Object.freeze({
        versaoEsquema: VERSAO_ESQUEMA,
        modulos: MODULOS.slice(),
        listar: listar,
        adicionar: adicionar,
        adicionarParcelamento: adicionarParcelamento,
        atualizar: atualizar,
        remover: remover,
        removerParcelasPendentes: removerParcelasPendentes,
        obterMetadado: obterMetadado,
        definirMetadado: definirMetadado
    });
})(window);

/* ==========================================================
   CHECK APP — FORMULÁRIOS E MÓDULO FINANCEIRO
========================================================== */
(function configurarModuloFinanceiro(escopo) {
    "use strict";

    var nomes = {
        financeiro: "Financeiro",
        estudo: "Estudo",
        rotina: "Rotina",
        compromisso: "Compromisso",
        lembrete: "Lembrete"
    };
    var modulos = Object.create(null);
    if (document.documentElement.classList.contains("check-restaurar-meus-planos")) {
        document.addEventListener("DOMContentLoaded", function () {
            // Sem confirmação da navegação, não deixar o Início suprimido.
            if (escopo.matchMedia("(max-width: 652px)").matches &&
                !document.body.classList.contains("pagina-meus-planos-ativa")) {
                document.documentElement.classList.remove("check-restaurar-meus-planos");
            }
        }, { once: true });
    }
    var dataCivilInicialFinanceiro = obterDataCivilFinanceiro();
    var competenciaInicialPaineis = dataCivilInicialFinanceiro.slice(0, 7);
    var competenciaOpcoesFinanceiro = competenciaInicialPaineis;
    var referenciaNavegacaoFinanceiro = dataCivilInicialFinanceiro;
    // Vazio significa TODAS; o input apenas apresenta esta consulta.
    var dataConsultadaAgendaFinanceiro = "";
    var ultimaDataRenderizadaFinanceiro = dataCivilInicialFinanceiro;
    var atualizacaoTemporalFinanceiroInstalada = false;

    function obterDataCivilFinanceiro() {
        var estado = escopo.CheckClock && escopo.CheckClock.obterEstado();
        if (!estado) throw new Error("Inicialize CheckClock antes do Financeiro.");
        return estado.dataLocal;
    }

    function obterDataReferenciaFormularioFinanceiro() {
        // O formulário copia esta referência somente na abertura.
        return referenciaNavegacaoFinanceiro;
    }

    function elemento(tag, classe, texto) {
        var no = document.createElement(tag);
        if (classe) no.className = classe;
        if (typeof texto === "string") no.textContent = texto;
        return no;
    }

    function limpar(no) {
        while (no.firstChild) no.removeChild(no.firstChild);
    }

    function dataISO(data) {
        return String(data.getFullYear()) + "-" +
            String(data.getMonth() + 1).padStart(2, "0") + "-" +
            String(data.getDate()).padStart(2, "0");
    }

    escopo.CheckFinanceiroResumo.configurarDependencias({
        obterDataHoje: obterDataCivilFinanceiro
    });

    /* ID: JAS-005 | HELPERS COMPARTILHADOS DE DATA
       Unifica os cálculos usados por Rotina, Compromisso e Lembrete. */
    function dataMaisDias(valor, quantidade) {
        var partes = valor.split("-");
        var data = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]) + quantidade,
            12
        );
        return dataISO(data);
    }

    function dataInicioSemana(valor) {
        var partes = valor.split("-");
        var data = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]),
            12
        );
        return dataMaisDias(valor, -data.getDay());
    }

    function obterFaixaVisualizacao(dataExibida, visualizacao) {
        if (visualizacao === "hoje") {
            return { inicio: dataExibida, fim: dataExibida };
        }
        if (visualizacao === "semanal") {
            var inicio = dataInicioSemana(dataExibida);
            return { inicio: inicio, fim: dataMaisDias(inicio, 6) };
        }
        var partes = dataExibida.split("-");
        var ano = Number(partes[0]);
        var mes = Number(partes[1]) - 1;
        var ultimoDia = new Date(ano, mes + 1, 0, 12).getDate();
        return {
            inicio: ano + "-" + String(mes + 1).padStart(2, "0") + "-01",
            fim: ano + "-" + String(mes + 1).padStart(2, "0") + "-" +
                String(ultimoDia).padStart(2, "0")
        };
    }

    function formatarData(valor) {
        if (!valor) return "Sem data";
        var partes = valor.split("-");
        var data = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]),
            12
        );
        return data.toLocaleDateString("pt-BR");
    }

    function formatarMoeda(centavos) {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(centavos / 100);
    }

    function converterMoeda(valor) {
        var texto = String(valor || "").trim().replace(/\s/g, "");
        if (texto.indexOf(",") !== -1) {
            texto = texto.replace(/\./g, "").replace(",", ".");
        }
        if (!/^\d+(?:\.\d{1,2})?$/.test(texto)) {
            throw new Error("Informe um valor monetário válido, com até duas casas decimais.");
        }
        var numero = Number(texto);
        if (!Number.isFinite(numero) || numero <= 0) {
            throw new Error("O valor deve ser maior que zero.");
        }
        var centavos = Math.round(numero * 100);
        if (!Number.isSafeInteger(centavos)) {
            throw new Error("O valor informado excede o limite permitido.");
        }
        return centavos;
    }

    function criarBotao(rotulo, classe, acao) {
        var botao = elemento("button", classe, rotulo);
        botao.type = "button";
        if (acao) botao.addEventListener("click", acao);
        return botao;
    }

    function obterModeloSvg(nome) {
        if (nome === "iconeContaModelo") return iconeContaModelo;
        if (nome === "iconeDespesaHojeModelo") return iconeDespesaHojeModelo;
        if (nome === "iconeFixarHojeModelo") return iconeFixarHojeModelo;
        throw new Error("Modelo SVG financeiro desconhecido: " + nome);
    }

    escopo.CheckFinanceiroRenderizadores.configurarDependencias({
        elemento: elemento,
        criarBotao: criarBotao,
        obterDataHoje: obterDataCivilFinanceiro,
        formatarData: formatarData,
        formatarMoeda: formatarMoeda,
        obterModeloSvg: obterModeloSvg
    });

    var iconesVazios = {

        financeiroComprovantes: [
            "M14 7H49V34",
            "M14 7V56L21 50L28 56L35 50",
            "M22 17H41",
            "M22 26H41",
            "M22 35H32",
            "M46 36a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z",
            "M40 47L44 51L52 43"
        ],

        financeiroExtrato: [
            "M18 8H53Q57 8 57 12V52Q57 56 53 56H18Q14 56 14 52V12Q14 8 18 8Z",
            "M9 18H20",
            "M9 32H20",
            "M9 46H20",
            "M27 23H48",
            "M27 42H48",
            "M37 16V49",
            "M27 32H32",
            "M42 32H48"
        ],


        wallet: [
            "M12 22V18a5 5 0 0 1 5-5h31v39H17a5 5 0 0 1-5-5V22Z",
            "M12 22V15a5 5 0 0 1 5-5h27",
            "M42 26h8v13h-8a6.5 6.5 0 0 1 0-13Z",
            "M44.5 32.5h.1"
        ],
        receipt: [
            "M17 8h30v47l-5-3-5 3-5-3-5 3-5-3-5 3V8Z",
            "M23 20h18",
            "M23 28h18",
            "M23 36h10",
            "M41 42a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z",
            "M41 45v8",
            "M38 49h6"
        ],
        book: [
            "M8 14c8-4 16-2 24 3v35c-8-5-16-7-24-3V14Z",
            "M56 14c-8-4-16-2-24 3v35c8-5 16-7 24-3V14Z",
            "M32 17v35",
            "M14 23c4-1 8 0 12 2",
            "M50 23c-4-1-8 0-12 2"
        ],
        books: [
            "M12 12h38v13H12z",
            "M12 31h38v13H12z",
            "M12 50h38v8H12z",
            "M19 18h23",
            "M19 37h23",
            "M19 54h23"
        ],
        clipboard: [
            "M20 12h24v7H20z",
            "M16 16h-4v42h40V16h-4",
            "M21 29l3 3 6-7",
            "M34 30h11",
            "M21 42l3 3 6-7",
            "M34 43h11"
        ],
        warning: [
            "M28 8 5 49a5 5 0 0 0 4 7h46a5 5 0 0 0 4-7L36 8a5 5 0 0 0-8 0Z",
            "M32 23v15",
            "M32 46h.1"
        ],
        calendar: [
            "M11 15h42v40H11z",
            "M20 9v12",
            "M44 9v12",
            "M11 25h42",
            "M21 34h.1",
            "M32 34h.1",
            "M43 34h.1",
            "M21 45h.1",
            "M32 45h.1",
            "M43 45h.1"
        ],
        pin: [
            "M43 8 55 20 43 29l-7-1-9 9-7-7 9-9-1-7 15-6Z",
            "m27 37-8 19",
            "m18 56 19-8"
        ],
        bell: [
            "M18 45h28l-4-6V26a10 10 0 0 0-20 0v13l-4 6Z",
            "M27 51a5 5 0 0 0 10 0",
            "M30 12a2 2 0 0 1 4 0"
        ]
    };

    function criarIconeVazio(nome) {
        var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 64 64");
        svg.setAttribute("focusable", "false");
        svg.setAttribute("aria-hidden", "true");
        (iconesVazios[nome] || iconesVazios.calendar).forEach(function (caminho) {
            var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            path.setAttribute("d", caminho);
            path.setAttribute("fill", "none");
            path.setAttribute("stroke", "currentColor");
            path.setAttribute("stroke-width", "2.6");
            path.setAttribute("stroke-linecap", "round");
            path.setAttribute("stroke-linejoin", "round");
            svg.appendChild(path);
        });
        return svg;
    }

    function criarEstadoVazioMobile(configuracao) {
        var config = configuracao || {};
        var estado = elemento(
            config.tagName || "section",
            "check-mobile-empty-state" +
                (config.variant ? " check-mobile-empty-state--" + config.variant : "")
        );
        if (config.label || config.title) {
            estado.setAttribute("aria-label", config.label || config.title);
        }

        var icone = elemento("span", "check-mobile-empty-icon");
        icone.appendChild(criarIconeVazio(config.icon));
        estado.appendChild(icone);
        estado.appendChild(elemento("h3", "check-mobile-empty-title", config.title || ""));
        if (config.description) {
            estado.appendChild(elemento(
                "p",
                "check-mobile-empty-description",
                config.description
            ));
        }
        if (config.actionLabel && typeof config.onAction === "function") {
            var acao = criarBotao("", "check-mobile-empty-action", config.onAction);
            var simbolo = elemento("span", "check-mobile-empty-action-icon", "+");
            simbolo.setAttribute("aria-hidden", "true");
            acao.appendChild(simbolo);
            acao.appendChild(elemento(
                "span",
                "check-mobile-empty-action-label",
                config.actionLabel
            ));
            estado.appendChild(acao);
        }
        return estado;
    }

    function adicionarEstadoVazioMobile(container, configuracao, fallback) {
        if (!container) return;
        container.appendChild(criarEstadoVazioMobile(configuracao));
        if (fallback) {
            var mensagem = elemento(
                configuracao && configuracao.fallbackTagName || "p",
                "check-mobile-empty-fallback",
                fallback
            );
            mensagem.setAttribute("role", "status");
            container.appendChild(mensagem);
        }
    }

    function criarMesSelect(classe, label, formato, seletorExistente, competenciaSelecionada, competenciaCentral) {
    var seletor = seletorExistente || elemento("select", classe);
    if (seletorExistente) limpar(seletor);
    seletor.setAttribute("aria-label", label);

    var partesCentro = (competenciaCentral || obterDataCivilFinanceiro().slice(0, 7)).split("-");
    var centro = new Date(Number(partesCentro[0]), Number(partesCentro[1]) - 1, 1, 12);

    function adicionarOpcao(data) {
        var valor = dataISO(data).slice(0, 7);

        var mesCompleto = formato === "mes-completo" ||
                  formato === "mes-completo-ano";

        var mes = data.toLocaleDateString("pt-BR", {
            month: mesCompleto ? "long" : "short"
        }).replace(/\.$/, "");

        if (mesCompleto) {
            mes = mes.charAt(0).toLocaleUpperCase("pt-BR") + mes.slice(1);
        }

        var texto = formato === "mes-completo"
            ? mes
            : mes + "/" + String(data.getFullYear()).slice(-2);

        var opcao = elemento("option", "", texto);

        opcao.value = valor;

        opcao.title = data.toLocaleDateString("pt-BR", {
            month: "long",
            year: "numeric"
        });

        seletor.appendChild(opcao);
        return opcao;
    }

    for (var deslocamento = -36; deslocamento <= 36; deslocamento++) {
        adicionarOpcao(new Date(centro.getFullYear(), centro.getMonth() + deslocamento, 1, 12));
    }
    var selecionado = competenciaSelecionada || (financeiro ? financeiro.filter : competenciaInicialPaineis);
    if (seletorExistente && !Array.from(seletor.children).some(function (opcao) {
        return opcao.value === selecionado;
    })) {
        var partes = selecionado.split("-");
        var opcaoSelecionada = adicionarOpcao(new Date(Number(partes[0]), Number(partes[1]) - 1, 1, 12));
        if (selecionado < seletor.firstChild.value) seletor.insertBefore(opcaoSelecionada, seletor.firstChild);
    }
    seletor.value = selecionado;

    return seletor;
}

    function criarCampo(descritor) {
        if (descritor.type === "weekdays") {
            var fieldset = elemento(
                "fieldset",
                "check-module-field check-module-field-weekdays"
            );
            fieldset.appendChild(
                elemento("legend", "check-module-field-label", descritor.label)
            );
            descritor.options.forEach(function (item) {
                var label = elemento("label", "check-module-weekday");
                var checkbox = elemento("input");
                checkbox.type = "checkbox";
                checkbox.name = descritor.name;
                checkbox.value = String(item.value);
                checkbox.dataset.campo = descritor.name;
                label.appendChild(checkbox);
                label.appendChild(elemento("span", "", item.label));
                fieldset.appendChild(label);
            });
            fieldset.dataset.field = descritor.name;
            return fieldset;
        }

        var wrapper = elemento(
            descritor.type === "checkbox" ? "label" : "label",
            "check-module-field" +
                (descritor.type === "checkbox" ? " check-module-field-checkbox" : "")
        );
        var controle;

        if (descritor.type === "textarea") {
            controle = elemento("textarea");
            controle.rows = 2;
        } else if (descritor.type === "select") {
            controle = elemento("select");
            descritor.options.forEach(function (item) {
                var opcao = elemento("option", "", item.label);
                opcao.value = item.value;
                controle.appendChild(opcao);
            });
        } else {
            controle = elemento("input");
            controle.type = descritor.type;
            if (descritor.accept) controle.accept = descritor.accept;
            if (descritor.inputMode) controle.inputMode = descritor.inputMode;
        }

        controle.name = descritor.name;
        controle.dataset.campo = descritor.name;
        if (descritor.required) controle.required = true;
        if (descritor.maxLength) controle.maxLength = descritor.maxLength;
        if (descritor.placeholder) controle.placeholder = descritor.placeholder;
        if (typeof descritor.min !== "undefined") controle.min = descritor.min;
        if (typeof descritor.max !== "undefined") controle.max = descritor.max;
        if (typeof descritor.step !== "undefined") controle.step = descritor.step;

        if (descritor.type === "checkbox") {
            wrapper.appendChild(controle);
            wrapper.appendChild(elemento("span", "", descritor.label));
        } else {
            wrapper.appendChild(elemento("span", "check-module-field-label", descritor.label));
            wrapper.appendChild(controle);
        }

                        if (descritor.name === "arquivoComprovante" && descritor.type === "file") {
            var linhaAnexo = elemento("span", "fin13-anexo-linha");
            var botaoAnexo = elemento("span", "fin13-anexo-botao", "Anexar comprovante");
            var colunaAnexo = elemento("span", "fin13-anexo-coluna");
            var removerAnexo = elemento("button", "fin13-anexo-remover", "×");
            var nomeAnexo = elemento("span", "fin13-anexo-nome", "Nenhum arquivo selecionado");
            var infoAnexo = elemento("span", "fin13-anexo-info", "PDF, JPG, PNG ou WebP · Até 1 MB");

            removerAnexo.type = "button";
            removerAnexo.hidden = true;
            removerAnexo.setAttribute("aria-label", "Remover arquivo selecionado");
            wrapper.atualizarComprovante = function () {
                var formulario = controle.form;
                var removido = wrapper.comprovanteRemovido || formulario && formulario.elements.removerComprovante &&
                    formulario.elements.removerComprovante.checked;
                var visivel = controle.files[0] || (!removido && wrapper.comprovanteOriginal);
                nomeAnexo.textContent = visivel ? visivel.name || visivel.nome : "Nenhum arquivo selecionado";
                removerAnexo.hidden = !visivel;
            };

            colunaAnexo.appendChild(removerAnexo);
            colunaAnexo.appendChild(nomeAnexo);

            linhaAnexo.appendChild(botaoAnexo);
            linhaAnexo.appendChild(colunaAnexo);

            wrapper.appendChild(linhaAnexo);
            wrapper.appendChild(infoAnexo);

            botaoAnexo.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();
    controle.click();
});

            removerAnexo.addEventListener("click", function (event) {
                event.preventDefault();
                event.stopPropagation();

                controle.value = "";
                wrapper.comprovanteRemovido = Boolean(wrapper.comprovanteOriginal);
                if (wrapper.comprovanteOriginal && controle.form) {
                    controle.form.elements.removerComprovante.checked = true;
                }
                nomeAnexo.textContent = "Nenhum arquivo selecionado";
                removerAnexo.hidden = true;
            });

            controle.addEventListener("change", function () {
                if (wrapper.comprovanteOriginal) {
                    wrapper.atualizarComprovante();
                    return;
                }
                nomeAnexo.textContent = controle.files.length
                    ? controle.files[0].name
                    : "Nenhum arquivo selecionado";

                removerAnexo.hidden = !controle.files.length;
            });
            // O cancel do input file propaga; não é cancelamento do diálogo proprietário.
            // Não alterar arquivos/campos nem impedir o próximo Voltar do formulário.
            controle.addEventListener("cancel", function (evento) {
                evento.stopPropagation();
            });
        }

        wrapper.dataset.field = descritor.name;
        return wrapper;
    }

    function atribuirStatus(manager, mensagem, tipo) {
        manager.status.textContent = mensagem;
        manager.status.classList.toggle("erro", tipo === "erro");
        manager.status.classList.toggle("sucesso", tipo === "sucesso");
    }

    function lerArquivoComprovante(arquivo) {
        return new Promise(function (resolver, rejeitar) {
            var tiposPermitidos = [
                "application/pdf",
                "image/jpeg",
                "image/png",
                "image/webp"
            ];
            if (tiposPermitidos.indexOf(arquivo.type) === -1) {
                rejeitar(new Error("Use um comprovante em PDF, JPEG, PNG ou WebP."));
                return;
            }
            if (arquivo.size > 1024 * 1024) {
                rejeitar(new Error("O comprovante deve ter no máximo 1 MB."));
                return;
            }
            var leitor = new FileReader();
            leitor.addEventListener("load", function () {
                if (typeof leitor.result !== "string") {
                    rejeitar(new Error("Não foi possível ler o comprovante selecionado."));
                    return;
                }
                resolver({
                    nome: arquivo.name.slice(0, 180),
                    tipo: arquivo.type,
                    dados: leitor.result
                });
            });
            leitor.addEventListener("error", function () {
                rejeitar(new Error("Não foi possível ler o comprovante selecionado."));
            });
            leitor.readAsDataURL(arquivo);
        });
    }

    escopo.CheckFinanceiroFormulario.configurarDependencias({
        elemento: elemento,
        criarBotao: criarBotao,
        criarCampo: criarCampo,
        lerArquivoComprovante: lerArquivoComprovante,
        descreverParcela: escopo.CheckFinanceiroRenderizadores.descreverParcela,
        converterMoeda: converterMoeda,
        atribuirStatus: atribuirStatus,
        obterCheckData: function () { return escopo.CheckData; },
        confirmar: function (mensagem) { return escopo.confirm(mensagem); },
        obterDataReferenciaFormulario: obterDataReferenciaFormularioFinanceiro,
        obterDataCadastro: function () {
            if (escopo.CheckClock && typeof escopo.CheckClock.atualizar === "function") escopo.CheckClock.atualizar("cadastro-financeiro");
            return obterDataCivilFinanceiro();
        },
        document: document
    });
    escopo.CheckFinanceiroReceitasExtras.configurarDependencias({
        elemento: elemento,
        criarBotao: criarBotao,
        formatarMoeda: formatarMoeda,
        limpar: limpar,
        obterCheckData: function () { return escopo.CheckData; }
    });
    function solicitarExclusaoParcela(registro, acionador, informar) {
        if (!escopo.matchMedia || !escopo.matchMedia("(max-width: 652px)").matches ||
            registro.tipo === "receita" || registro.tipoLancamento !== "parcelado" ||
            registro.pago !== false || typeof registro.grupoParcelamentoId !== "string" ||
            !registro.grupoParcelamentoId.trim()) return false;

        var dialogo = elemento("dialog", "financeiro-pagamento-dialog financeiro-exclusao-dialog");
        var titulo = elemento("h3", "financeiro-parcelas-dialog__title", "Excluir parcela");
        titulo.id = "financeiro-exclusao-titulo";
        dialogo.setAttribute("aria-labelledby", titulo.id);
        var mensagem = elemento("p", "", "O que deseja excluir?");
        mensagem.id = "financeiro-exclusao-mensagem";
        dialogo.setAttribute("aria-describedby", mensagem.id);
        var origem = acionador.closest('.meus-planos-painel, .card-financeiro');
        var erro = elemento("p", "financeiro-parcelas-dialog__error");
        erro.setAttribute("role", "alert");
        erro.hidden = true;
        var acoes = elemento("div", "financeiro-parcelas-dialog__actions");
        var ids = null;
        var somente = criarBotao("Somente esta parcela", "financeiro-parcelas-dialog__confirm", function () {
            executar([registro.id], false);
        });
        var todas = criarBotao("Todas as parcelas pendentes", "financeiro-parcelas-dialog__confirm", function () {
            try {
                ids = escopo.CheckData.listar("financeiro").filter(function (item) {
                    return item.tipo !== "receita" && item.tipoLancamento === "parcelado" &&
                        item.grupoParcelamentoId === registro.grupoParcelamentoId && item.pago === false;
                }).map(function (item) { return item.id; });
                if (ids.indexOf(registro.id) === -1) throw new Error("A parcela foi alterada. Solicite a exclusão novamente.");
                mensagem.textContent = "Excluir " + ids.length + (ids.length === 1 ? " parcela pendente?" : " parcelas pendentes?");
                somente.hidden = true;
                todas.hidden = true;
                confirmar.hidden = false;
                confirmar.focus();
            } catch (falha) { erro.textContent = falha.message; erro.hidden = false; }
        });
        var confirmar = criarBotao("Confirmar exclusão", "financeiro-parcelas-dialog__confirm", function () {
            executar(ids, true);
        });
        confirmar.hidden = true;
        var cancelar = criarBotao("Cancelar", "financeiro-parcelas-dialog__cancel", function () { dialogo.close(); });
        function executar(selecao, coletivo) {
            try {
                escopo.CheckData.removerParcelasPendentes(registro.id, registro.grupoParcelamentoId, selecao, coletivo);
                dialogo.close();
                informar("Registro excluído.", "sucesso");
            } catch (falha) {
                dialogo.close();
                informar(falha.message, "erro");
            }
        }
        [somente, todas, confirmar, cancelar].forEach(function (botao) { acoes.appendChild(botao); });
        [titulo, mensagem, erro, acoes].forEach(function (item) { dialogo.appendChild(item); });
        dialogo.addEventListener("cancel", function (evento) { evento.preventDefault(); dialogo.close(); });
        dialogo.addEventListener("close", function () {
            dialogo.remove();
            if (acionador.isConnected) acionador.focus({ preventScroll: true });
            else {
                var destino = origem && Array.from(origem.querySelectorAll("button"))
                    .find(function (botao) { return !botao.disabled && botao.getClientRects().length; });
                if (destino) destino.focus({ preventScroll: true });
            }
        });
        document.body.appendChild(dialogo);
        dialogo.showModal();
        somente.focus();
        return true;
    }

    function criarPainel(configuracao) {
        function criarConsultaFinanceiraMobile(manager, raiz) {
            var barra = elemento("div", "financeiro-consulta");
            barra.setAttribute("role", "group");
            barra.setAttribute("aria-label", "Consulta financeira");
            var dialogo = elemento("dialog", "financeiro-consulta-dialog");
            var titulo = elemento("h3", "", "");
            titulo.id = "financeiro-consulta-titulo";
            dialogo.setAttribute("aria-labelledby", titulo.id);
            var opcoes = elemento("div", "financeiro-consulta-opcoes");
            dialogo.appendChild(titulo);
            dialogo.appendChild(opcoes);
            dialogo.appendChild(criarBotao("Cancelar", "", function () { dialogo.close(); }));
            var acionador;
            dialogo.addEventListener("close", function () {
                if (!dialogo.open) acionador.focus({ preventScroll: true });
            });

            function abrir(botao, nome, itens, selecionado, escolher) {
                acionador = botao;
                titulo.textContent = nome;
                opcoes.classList.remove("financeiro-consulta-periodo");
                limpar(opcoes);
                var ativo;
                itens.forEach(function (item) {
                    var opcao = criarBotao(item.text, "", function () {
                        dialogo.close();
                        escolher(item.value);
                    });
                    opcao.setAttribute("aria-pressed", String(item.value === selecionado));
                    if (item.value === selecionado) ativo = opcao;
                    opcoes.appendChild(opcao);
                });
                dialogo.showModal();
                if (ativo) ativo.focus();
            }

            var ordens = [
                { value: "recentes", text: "Mais recentes", comparar: function (a, b) { return b.data.localeCompare(a.data); } },
                { value: "antigas", text: "Mais antigas", comparar: function (a, b) { return a.data.localeCompare(b.data); } },
                { value: "maior", text: "Maior valor", comparar: function (a, b) { return b.valorCentavos - a.valorCentavos; } },
                { value: "menor", text: "Menor valor", comparar: function (a, b) { return a.valorCentavos - b.valorCentavos; } }
            ];
            var ordem = ordens[0];
            var tipo = "despesa";
            var calendario = criarBotao("", "financeiro-consulta-calendario", abrirPeriodo);
            calendario.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><use href="#icone-calendario-confirmacao"/></svg>';
            calendario.setAttribute("aria-haspopup", "dialog");
            function abrirPeriodo() {
                acionador = calendario;
                escopo.CheckComprovantes.abrirPeriodo(
                    dialogo, titulo, opcoes, manager.filter,
                    function (valor) {
                        manager.selecionarCompetenciaFinanceira(valor);
                    },
                    elemento, criarBotao, limpar
                );
            }
            var receitas = criarFiltro("Receitas", "receita");
            var despesas = criarFiltro("Despesas", "despesa");
            var ordenar = criarBotao(ordem.text, "financeiro-consulta-ordem", function () {
                abrir(ordenar, "Ordenar registros", ordens, ordem.value, function (valor) {
                    ordem = ordens.find(function (item) { return item.value === valor; });
                    ordenar.textContent = ordem.text;
                    manager.render();
                });
            });
            ordenar.setAttribute("aria-haspopup", "dialog");

            function criarFiltro(nome, valor) {
                return criarBotao(nome, "financeiro-consulta-" + valor, function () {
                    tipo = valor;
                    manager.render();
                });
            }

            manager.filtrarConsultaMobile = function (registros) {
                calendario.setAttribute("aria-label", "Selecionar competência: " + manager.filter);
                receitas.setAttribute("aria-pressed", String(tipo === "receita"));
                despesas.setAttribute("aria-pressed", String(tipo === "despesa"));
                return registros.filter(function (registro) {
                    return registro.tipo === tipo && (tipo !== "despesa" || !registro.pago);
                }).sort(function (a, b) {
                    return ordem.comparar(a, b) || String(a.id).localeCompare(String(b.id));
                });
            };
            [calendario, receitas, despesas, ordenar].forEach(function (botao) { barra.appendChild(botao); });
            raiz.appendChild(barra);
            raiz.appendChild(dialogo);
            return dialogo;
        }

        function protegerCicloFoco(dialogo) {
        // A reabertura pode conservar uma ancora sequencial nativa obsoleta.
        // Conter apenas as extremidades; segmentos de data/hora continuam nativos.
        dialogo.addEventListener("keydown", function (evento) {
            if (evento.key !== "Tab" || evento.defaultPrevented || evento.ctrlKey ||
                evento.altKey || evento.metaKey || !dialogo.open) return;
            var controles = Array.from(dialogo.querySelectorAll(
                "a[href], button, input, select, textarea, [tabindex]"
            )).filter(function (controle) {
                return controle.tabIndex >= 0 && !controle.matches(":disabled") &&
                    !controle.closest("[hidden], [inert]") && controle.getClientRects().length &&
                    escopo.getComputedStyle(controle).visibility === "visible";
            });
            var primeiro = controles[0];
            var ultimo = controles[controles.length - 1];
            var destino = evento.shiftKey && document.activeElement === primeiro ? ultimo :
                !evento.shiftKey && document.activeElement === ultimo ? primeiro : null;
            if (destino) {
                evento.preventDefault();
                destino.focus({ preventScroll: true });
            }
        });
        }
        var painel = document.querySelector(
            '.meus-planos-painel[data-painel="' + configuracao.id + '"]'
        );
        if (!painel) {
            throw new Error("A estrutura de Meus Planos não contém o painel " +
                configuracao.id + ".");
        }
        limpar(painel);

        var raiz = elemento("section", "check-module-panel");
        raiz.setAttribute("aria-labelledby", "check-titulo-" + configuracao.id);
        var cabecalho = elemento("header", "check-module-header");

        if (configuracao.id === "financeiro") {
            var tituloFinanceiroCabecalho = elemento(
                "h2",
                "financeiro-titulo-principal",
                "Financeiro"
            );

            tituloFinanceiroCabecalho.id = "check-titulo-financeiro";
            cabecalho.appendChild(tituloFinanceiroCabecalho);

        } else {
            var titulo = elemento("h2", "", configuracao.titulo);
            titulo.id = "check-titulo-" + configuracao.id;
            cabecalho.appendChild(titulo);
        }
        if (configuracao.id !== "financeiro") {
            cabecalho.appendChild(elemento("p", "", configuracao.descricao));
        }
        raiz.appendChild(cabecalho);

       var manager = {
    config: configuracao,
    panel: painel,
    root: raiz,
    onlyReceipts: false,
    filter: financeiro ? financeiro.filter : competenciaInicialPaineis,
    editingId: null,
    financeiroEditingId: null,
    status: elemento("p", "check-module-feedback"),
    summary: elemento("section", "check-module-summary"),
    list: elemento("div", "check-module-list"),
    empty: elemento("p", "check-module-empty", configuracao.emptyText),
    form: elemento("form", "check-module-form"),
    filterSelect: null,
    formTitle: elemento("h3", "", "Novo registro"),
    submitButton: null
    };

    manager.status.setAttribute("role", "status");
    manager.status.setAttribute("aria-live", "polite");
    manager.summary.setAttribute("aria-label", "Resumo " + configuracao.titulo);
    manager.list.setAttribute("role", "list");
    manager.list.setAttribute("aria-label", "Registros de " + configuracao.titulo);
    manager.empty.setAttribute("role", "status");
    manager.empty.hidden = true;
    manager.status.textContent = "";

    // BOTÃO NOVO — CABEÇALHO FINANCEIRO
    if (configuracao.id === "financeiro") {
    var cabecalhoFinanceiroMobile = typeof escopo.matchMedia === "function" && escopo.matchMedia("(max-width: 652px)").matches;
    var abrirCadastroDespesaFinanceiro = function () {
        manager.abrirNovoRegistroFinanceiro();
    };
    manager.botaoNovoFinanceiro = criarBotao(
        cabecalhoFinanceiroMobile ? "+ Receita" : "+ Novo",
        "check-module-add",
        cabecalhoFinanceiroMobile ? function () { manager.financeiroReceitasExtras.abrir(); } : abrirCadastroDespesaFinanceiro
    );

    manager.botaoNovoFinanceiro.setAttribute(
        "aria-label",
        cabecalhoFinanceiroMobile ? "Receita: abrir opções de receitas extras" : "Adicionar novo registro financeiro"
    );

    cabecalho.appendChild(manager.botaoNovoFinanceiro);
    // MOB-04.7.1: transferencia exclusiva da acao no cabecalho mobile.
    if (cabecalhoFinanceiroMobile) {


        var acoesCabecalhoFinanceiro = elemento("div", "check-finance-header-actions");
        var botaoDespesaFinanceiro = criarBotao("− Despesa", "check-finance-expense", abrirCadastroDespesaFinanceiro);
        botaoDespesaFinanceiro.setAttribute("aria-label", "Adicionar nova despesa financeira");
        acoesCabecalhoFinanceiro.appendChild(manager.botaoNovoFinanceiro);
        acoesCabecalhoFinanceiro.appendChild(botaoDespesaFinanceiro);
        cabecalho.appendChild(acoesCabecalhoFinanceiro);
    }
}

    // NOVOS CAMPOS FINANCEIROS — ESTRUTURA VISUAL
    if (configuracao.id === "financeiro") {

    // BARRA DE PROGRESSO — VISUAL DO PAINEL ESTUDO
    manager.progressoFinanceiro = elemento(
        "div",
        "estudo-progresso"
    );

    manager.progressoFinanceiro.setAttribute("role", "progressbar");
    manager.progressoFinanceiro.setAttribute("aria-label", "Progresso financeiro");
    manager.progressoFinanceiro.setAttribute("aria-valuemin", "0");
    manager.progressoFinanceiro.setAttribute("aria-valuemax", "100");
    manager.progressoFinanceiro.setAttribute("aria-valuenow", "0");

    var trilhoProgressoFinanceiro = elemento(
        "span",
        "estudo-progresso-trilho"
    );

    manager.preenchimentoProgressoFinanceiro = elemento(
        "span",
        "estudo-progresso-preenchimento"
    );

    manager.percentualProgressoFinanceiro = elemento(
        "strong",
        "estudo-progresso-percentual",
        "0%"
    );

    manager.preenchimentoProgressoFinanceiro.style.width = "0%";

    trilhoProgressoFinanceiro.appendChild(
        manager.preenchimentoProgressoFinanceiro
    );

    manager.progressoFinanceiro.appendChild(
        trilhoProgressoFinanceiro
    );

    manager.progressoFinanceiro.appendChild(
        manager.percentualProgressoFinanceiro
    );

    raiz.appendChild(manager.progressoFinanceiro);

    manager.camposFinanceiros = {};

    manager.blocoCamposFinanceiros = elemento(
        "section",
        "financeiro-campos-personalizados"
    );

    manager.blocoCamposFinanceiros.setAttribute(
        "aria-label",
        "Campos financeiros adicionais"
    );

    var rotulosCamposFinanceiros = [
    "Saldo Mensal",
    "Total Despesa",
    "Valor Pago",
    "Valor Pendente"
    ];

    [1, 2, 3, 4].forEach(function (numero) {

        var identificador = "campo-" + numero;

        var campo = elemento(
            "div",
            "financeiro-campo-personalizado financeiro-campo-personalizado--" + numero
        );

        campo.dataset.campoFinanceiro = identificador;

        var rotulo = elemento(
            "span",
            "financeiro-campo-personalizado__label",
            rotulosCamposFinanceiros[numero - 1]
        );

        var valor = elemento(
            "strong",
            "financeiro-campo-personalizado__value",
            "R$ 0,00"
        );

        campo.appendChild(rotulo);

        if (numero === 1) {
            var linhaValor = elemento(
                "div",
                "financeiro-campo-personalizado__linha-valor"
            );
            linhaValor.appendChild(valor);
            campo.appendChild(linhaValor);
            // Dialogo compartilhado preservado; mobile abre exclusivamente por + Receita.
            manager.financeiroReceitasExtras =
                escopo.CheckFinanceiroReceitasExtras.criarDialogo(manager, raiz);
            if (!cabecalhoFinanceiroMobile) {
        var botaoEditarReceita = criarBotao(
            "",
            "financeiro-campo-personalizado__edit"
        );

        var svgEditarReceita = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );

        svgEditarReceita.setAttribute("viewBox", "0 0 36 36");
        svgEditarReceita.setAttribute("width", "24");
        svgEditarReceita.setAttribute("height", "24");
        svgEditarReceita.setAttribute("fill", "none");
        svgEditarReceita.setAttribute("aria-hidden", "true");
        svgEditarReceita.setAttribute("focusable", "false");

        [
            "M5 30.8 L8.1 22.8 L21.8 9.1 L24.1 6.8 Q26.4 4.5 28.7 6.8 L29.6 7.7 Q31.9 10 29.6 12.3 L27.4 14.5 L13.5 28.2 L5 30.8Z",
            "M8.1 22.8L13.5 28.2",
            "M21.8 9.1L27.4 14.5"
        ].forEach(function (caminho) {
            var path = document.createElementNS(
                "http://www.w3.org/2000/svg",
                "path"
            );

            path.setAttribute("d", caminho);
            path.setAttribute("stroke", "currentColor");
            path.setAttribute("stroke-width", "2");
            path.setAttribute("stroke-linecap", "round");
            path.setAttribute("stroke-linejoin", "round");

            svgEditarReceita.appendChild(path);
        });

        botaoEditarReceita.appendChild(svgEditarReceita);

            botaoEditarReceita.setAttribute(
                "aria-label",
                "Adicionar receita extra"
            );

            botaoEditarReceita.title = "Adicionar receita extra";

                linhaValor.appendChild(botaoEditarReceita);
                manager.botaoEditarReceitaMensal = botaoEditarReceita;
                botaoEditarReceita.addEventListener("click", function () {
                    manager.financeiroReceitasExtras.abrir();
                });
            }
        } else {
            var linhaValor = elemento(
                "div",
                "financeiro-campo-personalizado__linha-valor"
            );

            linhaValor.appendChild(valor);
            if (!cabecalhoFinanceiroMobile) {
            var botaoDuvida = criarBotao(
                "?",
                "financeiro-campo-personalizado__duvida"
            );

            botaoDuvida.setAttribute(
                "aria-label",
                "Sobre " + rotulosCamposFinanceiros[numero - 1]
            );

            botaoDuvida.disabled = true;

            linhaValor.appendChild(botaoDuvida);
            }
            campo.appendChild(linhaValor);
        }


        manager.blocoCamposFinanceiros.appendChild(campo);

        manager.camposFinanceiros[identificador] = {
            elemento: campo,
            rotulo: rotulo,
            valor: valor
        };

    });

    raiz.appendChild(manager.blocoCamposFinanceiros);
    }

        var barra = elemento("div", "check-module-toolbar");
        if (configuracao.filtroMensal) {
            if (configuracao.id !== "financeiro") {
            manager.filterSelect = criarMesSelect(
                "check-module-month",
                "Filtrar registros por mês"
            );
            manager.filterSelect.addEventListener("change", function () {
                manager.filter = manager.filterSelect.value;
                manager.render();
                if (configuracao.onFilterChange) {
                    configuracao.onFilterChange(manager);
                }
            });
            }
            if (configuracao.id === "financeiro") {

        manager.intencaoConsultaMensal = "automatica";

        } else {
            barra.appendChild(manager.filterSelect);
        }
        }
        if (configuracao.id === "financeiro") {
            manager.definirFiltroComprovantes = function (ativo) {
            manager.onlyReceipts = Boolean(ativo);
            if (manager.receiptsButton) manager.receiptsButton.setAttribute("aria-pressed", String(manager.onlyReceipts));
        };
        manager.receiptsButton = criarBotao(
                "Comprovantes",
                "check-module-receipts",
                function () {
                    if (escopo.matchMedia('(max-width: 652px)').matches) {
                        escopo.CheckComprovantes.abrir(manager, 'meus-planos');
                        return;
                    }
                    manager.definirFiltroComprovantes(!manager.onlyReceipts);
                    manager.render();
                }
            );
            manager.receiptsButton.setAttribute("aria-pressed", "false");

            barra.appendChild(manager.receiptsButton);

            // BOTÃO EXTRATO
            barra.classList.add("check-finance-toolbar");

            manager.statementButton = criarBotao(
                "Extrato",
                "check-module-statement"
            );

            manager.statementButton.disabled = true;
            barra.appendChild(manager.statementButton);

            var consultaMobile = escopo.matchMedia("(max-width: 652px)");

            function sincronizarAcoesFinanceiras() {
                var mobile = consultaMobile.matches;
                var rotulo = Array.from(manager.receiptsButton.childNodes)
                    .find(function (no) {
                        return no.nodeType === 3 && no.textContent.trim();
                    });

                if (rotulo) {
                    rotulo.textContent = mobile ? "Extrato" : "Comprovantes";
                }

                manager.statementButton.hidden = mobile;
                manager.statementButton.style.display = mobile ? "none" : "";
            }

            consultaMobile.addEventListener("change", sincronizarAcoesFinanceiras);
            sincronizarAcoesFinanceiras();

            // FIN-05 — ÍCONES DAS AÇÕES FINANCEIRAS

            manager.receiptsButton.insertBefore(
                criarIconeVazio("financeiroComprovantes"),
                manager.receiptsButton.firstChild
            );

            manager.statementButton.insertBefore(
                criarIconeVazio("financeiroExtrato"),
                manager.statementButton.firstChild
            );


        }
        if (configuracao.id !== "financeiro") {
            var adicionar = criarBotao(
                "+ Adicionar",
                "check-module-add",
                function (evento) {
                    if (manager.definirFiltroComprovantes) manager.definirFiltroComprovantes(false);
            else manager.onlyReceipts = false;
                    manager.openForm(null, Object.assign({}, configuracao.defaults(), { acionador: evento.currentTarget }));
                }
            );
            barra.appendChild(adicionar);
        }

        if (configuracao.id === "financeiro") {
            var resumoVisualFinanceiro = elemento(
                "section",
                "financeiro-resumo-visual"
            );

            resumoVisualFinanceiro.appendChild(
                manager.blocoCamposFinanceiros
            );

            resumoVisualFinanceiro.appendChild(barra);

            raiz.appendChild(resumoVisualFinanceiro);
            raiz.appendChild(manager.summary);
        } else {
            raiz.appendChild(manager.summary);
            raiz.appendChild(barra);
        }


        manager.formTitle.id = "check-titulo-formulario-" + configuracao.id;
        manager.form.setAttribute(
            "aria-labelledby",
            manager.formTitle.id
        );
                manager.form.hidden = true;
        manager.form.noValidate = false;
        manager.form.appendChild(manager.formTitle);
        var campos = elemento("div", "check-module-fields");
        configuracao.fields.forEach(function (descritor) {
            campos.appendChild(criarCampo(descritor));
        });
        if (configuracao.id === "financeiro") {
            manager.removeReceiptField = criarCampo({
                name: "removerComprovante",
                label: "Remover comprovante atual",
                type: "checkbox"
            });
            manager.removeReceiptField.hidden = true;
            campos.appendChild(manager.removeReceiptField);
            manager.receiptCurrent = elemento("p", "check-module-receipt-current");
            manager.receiptCurrent.hidden = true;
            campos.appendChild(manager.receiptCurrent);
        }
        manager.form.appendChild(campos);
        var acoesFormulario = elemento("div", "check-module-form-actions");
        manager.submitButton = elemento("button", "check-module-save", "Salvar");
        manager.submitButton.type = "submit";
        var cancelar = criarBotao("Cancelar", "check-module-cancel", function () {
            manager.closeForm();
        });
        acoesFormulario.appendChild(manager.submitButton);
        acoesFormulario.appendChild(cancelar);
        manager.form.appendChild(acoesFormulario);

        if (configuracao.id === "financeiro") {
            manager.financeiroReceitaDialog = elemento(
                "dialog",
                "financeiro-receita-dialog"
            );

            manager.financeiroReceitaDialog.appendChild(manager.form);
            manager.financeiroReceitaDialog.addEventListener("cancel", function (evento) {
                evento.preventDefault();
                manager.closeForm();
            });
            raiz.appendChild(manager.financeiroReceitaDialog);
        } else {
    raiz.appendChild(manager.form);

    if (["estudo", "rotina", "compromisso", "lembrete"].includes(configuracao.id)) {
        manager.formDialog = elemento(
            "dialog",
            "check-module-dialog"
        );

        manager.formDialog.setAttribute(
            "aria-labelledby",
            manager.formTitle.id
        );

        manager.formDialog.addEventListener(
            "cancel",
            function (evento) {
                evento.preventDefault();
                manager.closeForm();
            }
        );
        manager.formDialog.addEventListener("close", function () {
            if (manager.homeFormContext) manager.closeForm();
        });

        protegerCicloFoco(manager.formDialog);

        raiz.appendChild(manager.formDialog);
    }
}

                // FIN-18.3 — CONSOLIDACAO MENSAL DE DESPESAS (SOMENTE LEITURA)
        if (configuracao.id === "financeiro") {
            var graficoFinanceiro = elemento("section", "financeiro-grafico");
            graficoFinanceiro.setAttribute("aria-label", "Gráfico mensal de despesas");

            var cabecalhoGrafico = elemento("div", "financeiro-grafico__cabecalho");
            var totalGrafico = elemento("div", "financeiro-grafico__total");
            totalGrafico.appendChild(elemento("span", "", "TOTAL:"));
            var valorGrafico = elemento("strong", "financeiro-grafico__valor", "—");
            totalGrafico.appendChild(valorGrafico);

            var vencimentoGrafico = elemento("div", "financeiro-grafico__vencimento");
            var rotuloDataGrafico = elemento("span", "", "Mês:");
            var dataGrafico = elemento("strong", "financeiro-grafico__data", "—");
            vencimentoGrafico.appendChild(rotuloDataGrafico);
            vencimentoGrafico.appendChild(dataGrafico);

            var separadorGrafico = elemento("div", "financeiro-grafico__separador");
            var areaGrafico = elemento("div", "financeiro-grafico__area");
            var eixoValores = elemento("div", "financeiro-grafico__eixo-valores");
            var eixoMeses = elemento("div", "financeiro-grafico__eixo-meses");
            var rolagemGrafico = elemento("div", "financeiro-grafico__rolagem");
            var mesesGrafico = [];
            var colunasGrafico = [];
            var marcasEscala = [];
            var mesSelecionadoGrafico = null;
            var selecaoManualGrafico = false;
            var posicaoPendenteGrafico = null;
            var periodoConsultaGrafico;
            if (cabecalhoFinanceiroMobile) {
                manager.selecionarCompetenciaFinanceira = function (mes) {
                    manager.filter = mes;
                    manager.intencaoConsultaMensal = "manual";
                    selecaoManualGrafico = false;
                    periodoConsultaGrafico = null;
                    manager.render();
                };
            }
            var dadosGraficoDisponiveis = false;
            var nomesMesesGrafico = [
                "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
                "Jul", "Ago", "Set", "Out", "Nov", "Dez"
            ];

            for (var i = 0; i < 4; i++) {
                var marca = elemento("span", "", "R$ 0");
                marcasEscala.push(marca);
                eixoValores.appendChild(marca);
            }

            function atualizarEscalaGrafico() {

                if (!dadosGraficoDisponiveis) return;
                if (posicaoPendenteGrafico !== null && rolagemGrafico.clientWidth > 0) {
                    var colunaPendente = colunasGrafico[posicaoPendenteGrafico];
                    if (colunaPendente) {
                        rolagemGrafico.scrollLeft = Math.max(0,
                            colunaPendente.offsetLeft - rolagemGrafico.clientWidth / 2 +
                            colunaPendente.offsetWidth / 2);
                    }
                    posicaoPendenteGrafico = null;
                }
                var inicio = rolagemGrafico.scrollLeft;
                var largura = rolagemGrafico.clientWidth;
                var fim = inicio + largura;

                var maiorValor = 0;
                var menorValor = Infinity;

                // IDENTIFICAR OS VALORES VISIVEIS

                colunasGrafico.forEach(function (coluna, indice) {

                    var visivel = largura > 0
                        ? coluna.offsetLeft < fim &&
                          coluna.offsetLeft + coluna.offsetWidth > inicio
                        : indice < 7;

                    if (visivel) {

                        var valor = mesesGrafico[indice].valor;

                        maiorValor = Math.max(
                            maiorValor,
                            valor
                        );

                        if (valor > 0) {
                            menorValor = Math.min(
                                menorValor,
                                valor
                            );
                        }
                    }
                });

                // ESCALA LINEAR PADRAO

                var base = Math.max(1, maiorValor / 3);

                var potencia = Math.pow(
                    10,
                    Math.floor(Math.log10(base))
                );

                var passo = [
                    1, 2, 2.5, 3, 4, 5, 6, 7.5, 10
                ].find(function (numero) {
                    return numero * potencia >= base;
                }) * potencia;

                var limite = passo * 3;

                var escala = [
                    0,
                    passo,
                    passo * 2,
                    limite
                ];

                // ESCALA HIBRIDA ADAPTATIVA

                var escalaHibrida = false;

                if (
                    Number.isFinite(menorValor) &&
                    menorValor > 0 &&
                    maiorValor / menorValor >= 8
                ) {

                    var potenciaMenor = Math.pow(
                        10,
                        Math.floor(Math.log10(menorValor))
                    );

                    var referenciaMenor = [
                        1, 2, 2.5, 5
                    ].filter(function (numero) {

                        return numero * potenciaMenor <= menorValor;

                    }).pop() * potenciaMenor;

                    if (
                        referenciaMenor > 0 &&
                        referenciaMenor < passo
                    ) {

                        escala[1] = referenciaMenor;

                        escala[2] = Math.min(
                            referenciaMenor * 2,
                            passo * 2
                        );

                        escalaHibrida = true;
                    }
                }

                // ATUALIZAR AS QUATRO MARCACOES

                marcasEscala.forEach(function (marca, indice) {

                    var valor = escala[3 - indice];

                    // A coluna estreita preserva os valores menores e compacta os elevados.
                    var abreviar = valor >= 10000;
                    marca.textContent = (abreviar ? "" : "R$ ") +
                        valor.toLocaleString("pt-BR", {
                            notation: abreviar ? "compact" : "standard",
                            compactDisplay: "short",
                            maximumFractionDigits: 2
                        });
                });

                // CALCULAR ALTURA POR FAIXAS

                function calcularAlturaBarra(valor) {

                    if (valor <= 0) {
                        return 0;
                    }

                    if (valor >= escala[3]) {
                        return 100;
                    }

                    for (var faixa = 0; faixa < 3; faixa++) {

                        var inferior = escala[faixa];
                        var superior = escala[faixa + 1];

                        if (valor <= superior) {

                            var proporcao =
                                (valor - inferior) /
                                (superior - inferior);

                            return (
                                (faixa + proporcao) / 3
                            ) * 100;
                        }
                    }

                    return 100;
                }

                // ATUALIZAR AS BARRAS

                colunasGrafico.forEach(function (coluna, indice) {

                    var barra = coluna.querySelector(
                        ".financeiro-grafico__barra"
                    );

                    barra.style.height =
                        calcularAlturaBarra(
                            mesesGrafico[indice].valor
                        ) + "%";
                });

                // IDENTIFICAR O TIPO DE ESCALA

                var previaGrafico = graficoFinanceiro.querySelector(
                    ".financeiro-grafico__previa"
                );

                if (previaGrafico) {

                    previaGrafico.textContent = escalaHibrida
                        ? "Escala não linear"
                        : "Escala linear";
                }
            }

            function selecionarMesGrafico(indice) {
                var item = mesesGrafico[indice];
                if (!item || !dadosGraficoDisponiveis) return;
                mesSelecionadoGrafico = item.numero;

                colunasGrafico.forEach(function (coluna, posicao) {
                    coluna.classList.toggle("selecionado", posicao === indice);
                    coluna.setAttribute("aria-pressed", String(posicao === indice));
                });

                valorGrafico.textContent = formatarMoeda(item.centavos);
                // Uma data só quando todos os registros têm o mesmo vencimento.
                rotuloDataGrafico.textContent = item.dia !== null ? "Vencimento:" : "Mês:";
                dataGrafico.textContent = (item.dia !== null ? item.dia + ", " : "") +
                    item.mes + " - " + item.ano;
            }

            function numeroMesGrafico(data) {
                return Number(data.slice(0, 4)) * 12 + Number(data.slice(5, 7)) - 1;
            }

            function criarColunasGrafico() {
                limpar(eixoMeses);
                colunasGrafico = [];
                mesesGrafico.forEach(function (item, indice) {
                    var coluna = elemento("button", "financeiro-grafico__coluna");
                    coluna.type = "button";
                    var trilho = elemento("span", "financeiro-grafico__trilho");
                    var barra = elemento("span", "financeiro-grafico__barra");
                    barra.style.height = "0%";
                    trilho.appendChild(barra);
                    coluna.appendChild(trilho);
                    coluna.appendChild(elemento("span", "financeiro-grafico__mes", item.mes));
                    coluna.addEventListener("click", function () {
                        if (cabecalhoFinanceiroMobile) selecaoManualGrafico = true;
                        selecionarMesGrafico(indice);
                    });
                    colunasGrafico.push(coluna);
                    eixoMeses.appendChild(coluna);
                });
                eixoMeses.style.width = (mesesGrafico.length / 7 * 100) + "%";
            }

            manager.atualizarGraficoFinanceiro = function (registros) {
                if (!Array.isArray(registros)) {
                    dadosGraficoDisponiveis = false;
                    valorGrafico.textContent = "—";
                    rotuloDataGrafico.textContent = "Mês:";
                    dataGrafico.textContent = "—";
                    marcasEscala.forEach(function (marca) { marca.textContent = "—"; });
                    colunasGrafico.forEach(function (coluna) {
                        coluna.querySelector(".financeiro-grafico__barra").style.height = "0%";
                        coluna.classList.remove("selecionado");
                        coluna.setAttribute("aria-pressed", "false");
                        coluna.setAttribute("aria-label", "Dados indisponíveis");
                        coluna.disabled = true;
                    });
                    graficoFinanceiro.querySelector(".financeiro-grafico__previa").textContent =
                        "Dados indisponíveis";
                    return;
                }

                var atual = numeroMesGrafico(obterDataCivilFinanceiro());
                var totais = Object.create(null);
                var consulta = cabecalhoFinanceiroMobile ? numeroMesGrafico(manager.filter) : atual;
                var mudouConsulta = cabecalhoFinanceiroMobile && periodoConsultaGrafico !== manager.filter;
                periodoConsultaGrafico = manager.filter;
                var primeiro = Math.min(atual - 12, consulta);
                var ultimo = Math.max(atual + 12, consulta);
                // Mantém o intervalo já consultado durante a sessão.
                var primeiroAnterior = mesesGrafico.length ? mesesGrafico[0].numero : null;
                var ultimoAnterior = mesesGrafico.length ? mesesGrafico[mesesGrafico.length - 1].numero : null;
                if (primeiroAnterior !== null) {
                    primeiro = Math.min(primeiro, primeiroAnterior);
                    ultimo = Math.max(ultimo, ultimoAnterior);
                }

                registros.forEach(function (registro) {
                    if (registro.tipo !== "despesa" && registro.tipo !== "conta") return;
                    if (registro.pago) return;
                    var numero = numeroMesGrafico(registro.data);
                    var dia = Number(registro.data.slice(8, 10));
                    if (!totais[numero]) {
                        totais[numero] = { centavos: 0, dia: dia };
                    }
                    totais[numero].centavos += registro.valorCentavos;
                    if (totais[numero].dia !== dia) totais[numero].dia = null;
                    primeiro = Math.min(primeiro, numero);
                    ultimo = Math.max(ultimo, numero);
                });

                var mudouIntervalo = primeiro !== primeiroAnterior || ultimo !== ultimoAnterior;
                var deslocamento = rolagemGrafico.scrollLeft;
                var larguraAnterior = mesesGrafico.length ? eixoMeses.offsetWidth / mesesGrafico.length : 0;
                mesesGrafico = [];
                for (var numero = primeiro; numero <= ultimo; numero++) {
                    var total = totais[numero];
                    var centavos = total ? total.centavos : 0;
                    mesesGrafico.push({
                        numero: numero,
                        mes: nomesMesesGrafico[numero % 12],
                        ano: Math.floor(numero / 12),
                        centavos: centavos,
                        valor: centavos / 100,
                        dia: total ? total.dia : null
                    });
                }

                if (mudouIntervalo) {
                    criarColunasGrafico();
                    if (primeiroAnterior !== null && larguraAnterior > 0) {
                        rolagemGrafico.scrollLeft = deslocamento +
                            (primeiroAnterior - primeiro) * larguraAnterior;
                    } else {
                        posicaoPendenteGrafico = (mesSelecionadoGrafico === null ? atual : mesSelecionadoGrafico) - primeiro;
                    }
                }

                dadosGraficoDisponiveis = true;
                colunasGrafico.forEach(function (coluna, indice) {
                    var item = mesesGrafico[indice];
                    coluna.disabled = false;
                    coluna.setAttribute("aria-label", item.mes + " de " + item.ano +
                        ": " + formatarMoeda(item.centavos));
                });
                var acompanharConsulta = mudouConsulta && (!cabecalhoFinanceiroMobile || !selecaoManualGrafico);
                var selecao = acompanharConsulta || mesSelecionadoGrafico === null ? consulta : mesSelecionadoGrafico;
                if (mudouConsulta) {
                    var indiceSelecao = selecao - primeiro;
                    var colunaSelecionada = colunasGrafico[indiceSelecao];
                    var preservarPosicao = cabecalhoFinanceiroMobile && selecaoManualGrafico &&
                        colunaSelecionada && rolagemGrafico.clientWidth > 0;
                    if (preservarPosicao) {
                        var areaVisivel = rolagemGrafico.getBoundingClientRect();
                        var colunaVisivel = colunaSelecionada.getBoundingClientRect();
                        preservarPosicao = colunaVisivel.left >= areaVisivel.left &&
                            colunaVisivel.right <= areaVisivel.right;
                    }
                    posicaoPendenteGrafico = preservarPosicao ? null : indiceSelecao;
                }
                selecionarMesGrafico(selecao - primeiro);
                atualizarEscalaGrafico();
            };

            rolagemGrafico.appendChild(eixoMeses);
            areaGrafico.appendChild(eixoValores);
            areaGrafico.appendChild(rolagemGrafico);
            cabecalhoGrafico.appendChild(totalGrafico);
            cabecalhoGrafico.appendChild(vencimentoGrafico);
            graficoFinanceiro.appendChild(separadorGrafico);
            graficoFinanceiro.appendChild(cabecalhoGrafico);
            graficoFinanceiro.appendChild(areaGrafico);
            graficoFinanceiro.appendChild(elemento("span", "financeiro-grafico__previa", "Escala linear"));
            raiz.appendChild(graficoFinanceiro);
            if (cabecalhoFinanceiroMobile) protegerCicloFoco(criarConsultaFinanceiraMobile(manager, raiz));

            rolagemGrafico.addEventListener("scroll", atualizarEscalaGrafico, { passive: true });
            if (typeof ResizeObserver === "function") {
                var observadorGrafico = new ResizeObserver(atualizarEscalaGrafico);
                observadorGrafico.observe(rolagemGrafico);
            }
        }



        raiz.appendChild(manager.list);
        raiz.appendChild(manager.empty);

        // NOVO LAYOUT FINANCEIRO — ESTRUTURA VISUAL
        if (configuracao.id === "financeiro") {
            manager.financeiroFormulario = escopo.CheckFinanceiroFormulario.criarFormulario(
                manager,
                raiz
            );
            protegerCicloFoco(raiz.querySelector(".financeiro-novo-dialog"));
        }
        raiz.appendChild(manager.status);
        painel.appendChild(raiz);

        manager.status = raiz.querySelector(".check-module-feedback");
        manager.render = function (registrosAtuais) {
    var registros;
    try {
        registros = Array.isArray(registrosAtuais) ? registrosAtuais : escopo.CheckData.listar(configuracao.id);
        } catch (erro) {
        if (manager.atualizarGraficoFinanceiro)
            manager.atualizarGraficoFinanceiro(null);

        limpar(manager.list);
        manager.empty.hidden = true;
        configuracao.renderSummary(manager.summary, [], manager.filter, erro);
        atribuirStatus(manager, erro.message, "erro");
        return;
    }
    if (manager.atualizarGraficoFinanceiro)
    manager.atualizarGraficoFinanceiro(registros);
    if (manager.filterSelect) manager.filterSelect.value = manager.filter;
    var filtrados = configuracao.filterRecords(
        registros,
        manager.filter,
        manager.onlyReceipts
    );
    if (manager.filtrarConsultaMobile && !manager.onlyReceipts) {
        filtrados = manager.filtrarConsultaMobile(filtrados);
    } else {
        filtrados.sort(configuracao.sort);
    }
    limpar(manager.list);
    filtrados.forEach(function (registro) {
        var item = configuracao.renderItem(registro, manager);
        item.setAttribute("role", "listitem");
        manager.list.appendChild(item);
            });
            manager.empty.hidden = filtrados.length > 0;
            if (manager.onlyReceipts && filtrados.length === 0) {
                manager.empty.textContent = "Nenhum comprovante salvo para este mês.";
            } else {
                manager.empty.textContent = configuracao.emptyText;
            }
            configuracao.renderSummary(
                manager.summary,
                registros,
                manager.filter,
                null
            );
        };

                manager.closeForm = function () {
            if (configuracao.id === "financeiro") {
                if (manager.financeiroOperacao && manager.financeiroOperacao.fase === "persistencia") {
                    atribuirStatus(manager, "Salvamento em andamento. Aguarde a conclusão.", "");
                    return;
                }
                manager.financeiroOperacao = null;
                manager.submitButton.disabled = false;
            }
            var contextoInicio = manager.homeFormContext;
            manager.homeFormContext = null;
            var acionador = manager.formTrigger;
            manager.formTrigger = null;
            var fechouModal = manager.formDialog && (manager.formDialog.open || Boolean(contextoInicio));
            manager.form.reset();
            manager.form.hidden = true;
            var anexoFechado = manager.form.querySelector && manager.form.querySelector('[data-field="arquivoComprovante"]');
            if (anexoFechado && anexoFechado.atualizarComprovante) {
                anexoFechado.comprovanteOriginal = null;
                anexoFechado.comprovanteRemovido = false;
                anexoFechado.atualizarComprovante();
            }

            if (manager.formDialog && (manager.formDialog.open || contextoInicio)) {
                if (manager.formDialog.open) manager.formDialog.close();
                if (contextoInicio) {
                    contextoInicio.parent.insertBefore(manager.formDialog, contextoInicio.ancora);
                    contextoInicio.ancora.remove();
                    contextoInicio.host.remove();
                }

                raiz.insertBefore(
                    manager.form,
                    manager.formDialog
                );

                raiz.appendChild(manager.status);
            }

            if (
                manager.financeiroReceitaDialog &&
                manager.financeiroReceitaDialog.open
            ) {
                manager.financeiroReceitaDialog.close();
            }

            manager.editingId = null;

            if (manager.removeReceiptField) {
                manager.removeReceiptField.hidden = true;
            }

            if (manager.receiptCurrent) {
                manager.receiptCurrent.hidden = true;
                manager.receiptCurrent.textContent = "";
            }

            atribuirStatus(manager, "", "");
            if (contextoInicio) {
                if (contextoInicio.faixa) contextoInicio.faixa.scrollLeft = contextoInicio.x;
                escopo.scrollTo({ top: contextoInicio.y, behavior: "instant" });
            }
            var focoAtual = document.activeElement;
            if (fechouModal && !manager.formDialog.open && acionador && acionador.isConnected &&
                !acionador.matches(":disabled, [aria-disabled='true']") &&
                !acionador.closest("[hidden], [inert]") && acionador.getClientRects().length &&
                escopo.getComputedStyle(acionador).visibility === "visible" &&
                !document.querySelector("dialog:modal") &&
                (focoAtual === document.body || focoAtual === acionador ||
                    focoAtual === manager.formDialog || manager.form.contains(focoAtual))) {
                acionador.focus({ preventScroll: true });
            }
        };

        manager.openForm = function (registro, opcoes) {
            if (configuracao.id === "financeiro" && manager.financeiroOperacao) {
                if (manager.financeiroOperacao.fase === "persistencia") {
                    atribuirStatus(manager, "Salvamento em andamento. Aguarde a conclusão.", "");
                    return;
                }
                manager.financeiroOperacao = null;
                manager.submitButton.disabled = false;
            }
            opcoes = opcoes || {};
            if (manager.formDialog && !manager.formDialog.open) manager.formTrigger = null;
            if (manager.definirFiltroComprovantes) manager.definirFiltroComprovantes(false);
            else manager.onlyReceipts = false;
            var receitaExtra = configuracao.id === "financeiro" && (
            opcoes.receitaExtra === true ||
            (registro && registro.receitaExtra === true)
            );

            manager.form.dataset.receitaExtra = receitaExtra ? "true" : "false";

            manager.form.reset();
            manager.editingId = registro ? registro.id : null;
            manager.formTitle.textContent = registro
            ? "Editar registro"
            : (receitaExtra ? "Adicionar receita extra" : "Novo registro");
                 
            manager.submitButton.textContent = registro ? "Salvar alterações" : "Salvar";
            var defaults = registro || Object.assign(
                {},
                configuracao.defaults(),
                opcoes
            );
            configuracao.fillForm(manager.form, defaults);

            var campoTipo = manager.form.querySelector('[data-field="tipo"]');
            var campoTitulo = manager.form.querySelector('[data-field="titulo"]');
            var campoDescricao = manager.form.querySelector('[data-field="descricao"]');
            var campoData = manager.form.querySelector('[data-field="data"]');
            var campoPago = manager.form.querySelector('[data-field="pago"]');
            var campoPrioridade = manager.form.querySelector('[data-field="prioritaria"]');
            var campoComprovante = manager.form.querySelector('[data-field="arquivoComprovante"]');

            // Oculta os campos desnecessários na receita extra.
            if (campoTipo) campoTipo.hidden = receitaExtra;
            if (
                configuracao.id === "financeiro" &&
                manager.form.elements.tipo
            ) {
                manager.form.elements.tipo.disabled = receitaExtra;
            }

            if (campoDescricao) campoDescricao.hidden = receitaExtra;
            if (campoPrioridade) campoPrioridade.hidden = receitaExtra;
            if (campoComprovante) campoComprovante.hidden = false;
                        if (campoComprovante) {
                var nomeAnexo = campoComprovante.querySelector(".fin13-anexo-nome");
                var rotuloAnexo = campoComprovante.querySelector(".check-module-field-label");

                if (nomeAnexo) {
                    nomeAnexo.textContent = "Nenhum arquivo selecionado";
                }

                                var removerAnexo = campoComprovante.querySelector(".fin13-anexo-remover");

                if (removerAnexo) {
                    removerAnexo.hidden = true;
                }

                if (rotuloAnexo) {
                    rotuloAnexo.textContent = receitaExtra
                        ? "Comprovante"
                        : "Comprovante (opcional, até 1 MB)";
                }
            }
            if (campoPago) campoPago.hidden = receitaExtra || (configuracao.id === "financeiro" && manager.form.elements.tipo.value === "receita");

            // Receita extra já é considerada recebida.
            if (receitaExtra) {
                manager.form.elements.pago.checked = true;
            }

            // Ajusta o rótulo da descrição.
            var rotuloTitulo = campoTitulo &&
                campoTitulo.querySelector(".check-module-field-label");

            if (rotuloTitulo) {
                rotuloTitulo.textContent = receitaExtra
                    ? "Descrição da receita"
                    : "Título";
            }

                        // FIN-13.9.5 — Exemplo de descrição da receita extra.
            if (configuracao.id === "financeiro" && manager.form.elements.titulo) {
                manager.form.elements.titulo.placeholder = receitaExtra
                    ? "Ex.: Venda, freela, comissão..."
                    : "";
            }

            // Ajusta o rótulo da data.
            var rotuloData = campoData &&
                campoData.querySelector(".check-module-field-label");

            if (rotuloData) {
                rotuloData.textContent = receitaExtra
                    ? "Data"
                    : "Data ou vencimento";
            }

            if (configuracao.id === "financeiro") {
                var tipo = manager.form.elements.tipo.value;
                manager.form.elements.prioritaria.disabled = tipo === "receita";
                manager.removeReceiptField.hidden = !(
                    registro && registro.comprovante
                );
                manager.receiptCurrent.hidden = !(
                    registro && registro.comprovante
                );
                manager.receiptCurrent.textContent =
                    registro && registro.comprovante
                        ? "Comprovante anexado: " + registro.comprovante.nome
                        : "";
                if (tipo === "receita" && typeof escopo.matchMedia === "function" &&
                    escopo.matchMedia("(max-width: 652px)").matches) {
                    manager.removeReceiptField.hidden = true;
                    manager.receiptCurrent.hidden = true;
                    manager.receiptCurrent.textContent = "";
                }
                if (campoComprovante && campoComprovante.atualizarComprovante) {
                    campoComprovante.comprovanteRemovido = false;
                    campoComprovante.comprovanteOriginal = manager.removeReceiptField.hidden &&
                        tipo === "receita" && registro ? registro.comprovante : null;
                    campoComprovante.atualizarComprovante();
                }
            }
            if (configuracao.updateForm) {
                configuracao.updateForm(manager.form, registro);
            }
            manager.form.hidden = false;
            if (
    manager.formDialog &&
    typeof escopo.matchMedia === "function" &&
    typeof manager.formDialog.showModal === "function" &&
    escopo.matchMedia("(max-width: 652px)").matches &&
    !manager.formDialog.open
) {
    var origemFoco = opcoes.acionador || document.activeElement;
    manager.formTrigger = origemFoco && origemFoco !== document.body &&
        !manager.formDialog.contains(origemFoco) ? origemFoco : null;
    if (opcoes.sobreInicio && configuracao.id !== "financeiro" &&
        !document.body.classList.contains("pagina-meus-planos-ativa")) {
        var hostInicio = elemento("div", "meus-planos-painel check-home-form-context");
        hostInicio.setAttribute("data-painel", configuracao.id);
        var contextoVisual = elemento("section", "check-module-panel check-home-form-context");
        hostInicio.appendChild(contextoVisual);
        var faixaInicio = document.querySelector(".grade-cards");
        var ancoraInicio = document.createComment("cadastro-inicio");
        manager.formDialog.parentNode.insertBefore(ancoraInicio, manager.formDialog);
        manager.homeFormContext = { host: hostInicio, parent: manager.formDialog.parentElement,
            ancora: ancoraInicio, faixa: faixaInicio,
            x: faixaInicio ? faixaInicio.scrollLeft : 0, y: escopo.scrollY };
        document.body.appendChild(hostInicio);
        contextoVisual.appendChild(manager.formDialog);
    }
    manager.formDialog.appendChild(manager.form);
manager.formDialog.appendChild(manager.status);

manager.formTitle.textContent = (registro ? "Editar " : "Cadastrar ") + configuracao.id;

manager.formDialog.showModal();
}
            if (
                manager.financeiroReceitaDialog &&
                !manager.financeiroReceitaDialog.open
            ) {
                manager.financeiroReceitaDialog.showModal();
            }
            atribuirStatus(manager, "", "");
            manager.form.scrollIntoView({ block: "nearest", behavior: "smooth" });
            var primeiroCampo = manager.form.querySelector(
                "input:not([type='file']):not([type='checkbox']), select, textarea"
            );
            if (primeiroCampo) primeiroCampo.focus({ preventScroll: true });
        };

        manager.updateFinanceFields = function () {
            var campoRecebimento = manager.form.querySelector('[data-field="pago"]');
            if (campoRecebimento) campoRecebimento.hidden = manager.form.elements.tipo.value === "receita";
            manager.form.elements.prioritaria.disabled =
                manager.form.elements.tipo.value === "receita";
            if (manager.form.elements.prioritaria.disabled) {
                manager.form.elements.prioritaria.checked = false;
            }
        };
        if (configuracao.id === "financeiro") {
            manager.form.elements.tipo.addEventListener(
                "change",
                manager.updateFinanceFields
            );
        }

        manager.form.addEventListener("submit", async function (evento) {
            evento.preventDefault();
            if (configuracao.id === "financeiro" && manager.financeiroOperacao) return;
            if (!manager.form.reportValidity()) return;
            var operacao = configuracao.id === "financeiro"
                ? { editingId: manager.editingId, fase: "preparacao" } : null;
            if (operacao) manager.financeiroOperacao = operacao;
            manager.submitButton.disabled = true;
            atribuirStatus(manager, "Salvando…", "");
            try {
                var registrosAtuais = escopo.CheckData.listar(configuracao.id);
                var idEdicao = operacao ? operacao.editingId : manager.editingId;
                var existente = idEdicao
                    ? registrosAtuais.find(function (item) {
                        return item.id === idEdicao;
                    })
                    : null;
                if (idEdicao && !existente) {
                    throw new Error("Este registro foi removido em outra sessão.");
                }
                var dados = await configuracao.prepareForm(
                    manager.form,
                    existente
                );
                if (operacao && manager.financeiroOperacao !== operacao) return;
                if (!operacao) idEdicao = manager.editingId;
                if (idEdicao) {
                    if (operacao) operacao.fase = "persistencia";
                    var resultadoPersistencia = escopo.CheckData.atualizar(
                        configuracao.id,
                        idEdicao,
                        dados
                    );
                } else {
                    if (configuracao.isDuplicate && registrosAtuais.some(function (item) {
                        return configuracao.isDuplicate(item, dados);
                    })) {
                        if (!escopo.confirm(
                            "Já existe um registro com os mesmos dados. Deseja cadastrá-lo mesmo assim?"
                        )) {
                            atribuirStatus(manager, "Cadastro duplicado cancelado.", "");
                            return;
                        }
                    }
                    if (operacao) operacao.fase = "persistencia";
                    resultadoPersistencia = escopo.CheckData.adicionar(configuracao.id, dados);
                }
                if (operacao) {
                    await resultadoPersistencia;
                    if (manager.financeiroOperacao !== operacao) return;
                    operacao.fase = "concluida";
                }
                manager.closeForm();
                manager.render();
                atribuirStatus(manager, "Registro salvo.", "sucesso");
            } catch (erro) {
                if (!operacao || manager.financeiroOperacao === operacao) atribuirStatus(manager, erro.message, "erro");
            } finally {
                if (!operacao || manager.financeiroOperacao === operacao) {
                    if (operacao) manager.financeiroOperacao = null;
                    manager.submitButton.disabled = false;
                }
            }
        });

        manager.list.addEventListener("click", function (evento) {
            var botao = evento.target.closest("[data-check-action]");
            if (!botao || !manager.list.contains(botao)) return;
            var artigo = botao.closest("[data-record-id]");
            if (!artigo) return;
            var id = artigo.dataset.recordId;
            var registro;
            try {
                registro = escopo.CheckData.listar(configuracao.id)
                    .find(function (item) { return item.id === id; });
                if (!registro) throw new Error("O registro não existe mais.");
                var acao = botao.dataset.checkAction;
                if (acao === "editar") {
                    if (
                        configuracao.id === "financeiro" &&
                        registro.tipo !== "receita"
                    ) {
                        manager.financeiroFormulario.editar(registro);
                    } else {
                        manager.openForm(registro, { acionador: botao });
                    }
                } else if (acao === "excluir") {
                    if (configuracao.id === "financeiro" && solicitarExclusaoParcela(registro, botao, function (texto, tipo) {
                        atribuirStatus(manager, texto, tipo);
                    })) return;
                    if (!escopo.confirm("Deseja excluir este registro?")) return;
                    escopo.CheckData.remover(configuracao.id, id);
                    atribuirStatus(manager, "Registro excluído.", "sucesso");
                } else if (configuracao.handleAction) {
                    configuracao.handleAction(acao, registro);
                }
            } catch (erro) {
                atribuirStatus(manager, erro.message, "erro");
            }
        });

        manager.render();
        modulos[configuracao.id] = manager;
        return manager;
    }

    function registrosDoMes(registros, periodo) {
        return escopo.CheckFinanceiroResumo.registrosDoMes(registros, periodo);
    }

    function calcularResumoFinanceiro(registros, periodo) {
        return escopo.CheckFinanceiroResumo.calcularResumoFinanceiro(
            registros,
            periodo
        );
    }

    /* ID: JAS-006 | COMPONENTE COMPARTILHADO DE MÉTRICA
       O terceiro argumento permanece opcional para estados do Financeiro. */
    function criarMetrica(rotulo, valor, classe) {
        var bloco = elemento("div", "check-module-metric" + (classe ? " " + classe : ""));
        bloco.appendChild(elemento("span", "", rotulo));
        bloco.appendChild(elemento("strong", "", valor));
        return bloco;
    }

    function renderizarResumoFinanceiro(container, registros, periodo, erro) {
        limpar(container);
        if (erro) {
            container.appendChild(criarMetrica("Resumo", "Indisponível", "check-metric-error"));
        }
        var resumo = erro ? {} : calcularResumoFinanceiro(registros, periodo);
        var camposPersonalizados = container.parentElement.querySelector(
    ".financeiro-campos-personalizados"
);

if (camposPersonalizados) {
    var valoresPersonalizados = [
        ["campo-1", resumo.saldo],
        ["campo-2", resumo.despesas],
        ["campo-3", resumo.pagas],
        ["campo-4", resumo.pendentes]
    ];

    valoresPersonalizados.forEach(function (item) {
        var campoValor = camposPersonalizados.querySelector(
            '[data-campo-financeiro="' + item[0] + '"] .financeiro-campo-personalizado__value'
        );

        if (campoValor) {
            campoValor.textContent = erro || item[1] === null ? "—" : formatarMoeda(item[1]);
            if (erro || item[1] === null) campoValor.setAttribute("aria-label", "Saldo indisponível: pagamentos legados sem data efetiva; decisão do proprietário necessária.");
            else campoValor.removeAttribute("aria-label");
        }
    });
}
        var barraFinanceira = container.parentElement.querySelector(
    ".estudo-progresso"
);

if (barraFinanceira) {
    if (erro) {
        barraFinanceira.removeAttribute("aria-valuenow");
        barraFinanceira.setAttribute("aria-valuetext", "Progresso indisponivel");
    } else {
        barraFinanceira.setAttribute("aria-valuenow", String(resumo.progresso));
        barraFinanceira.removeAttribute("aria-valuetext");
    }

    var preenchimento = barraFinanceira.querySelector(
        ".estudo-progresso-preenchimento"
    );

    var percentual = barraFinanceira.querySelector(
        ".estudo-progresso-percentual"
    );

    if (preenchimento) {
        preenchimento.style.width = (erro ? 0 : resumo.progresso) + "%";
    }

    if (percentual) {
        percentual.textContent = erro ? "—" : resumo.progresso + "%";
    }
    }
    }

    function criarRegistroFinanceiro(registro, manager) {
        return escopo.CheckFinanceiroRenderizadores.criarRegistroFinanceiro(
            registro,
            manager
        );
    }

    var financeiro = criarPainel({
        id: "financeiro",
        titulo: "Financeiro",
        descricao: "Registros financeiros guardados neste dispositivo.",
        emptyText: "Nenhum registro financeiro neste período.",
        filtroMensal: true,
        fields: [
            {
                name: "tipo",
                label: "Tipo de registro",
                type: "select",
                required: true,
                options: [
                    { value: "receita", label: "Receita" },
                    { value: "despesa", label: "Despesa" },
                    { value: "conta", label: "Conta" }
                ]
            },
            { name: "titulo", label: "Título", type: "text", required: true, maxLength: 160 },
            { name: "descricao", label: "Descrição", type: "textarea", maxLength: 2000 },
            {
                name: "valor",
                label: "Valor (R$)",
                type: "text",
                required: true,
                inputMode: "decimal",
                placeholder: "0,00"
            },
            { name: "data", label: "Data ou vencimento", type: "date", required: true },
            { name: "pago", label: "Pago ou recebido", type: "checkbox" },
            { name: "prioritaria", label: "Marcar como prioritária", type: "checkbox" },
            {
                name: "arquivoComprovante",
                label: "Comprovante (opcional, até 1 MB)",
                type: "file",
                accept: ".pdf,image/jpeg,image/png,image/webp"
            }
        ],
        defaults: function () {
            return {
                tipo: "despesa",
                data: obterDataReferenciaFormularioFinanceiro(),
                pago: false,
                prioritaria: false
            };
        },
        fillForm: function (form, dados) {
            form.elements.tipo.value = dados.tipo || "despesa";
            form.elements.titulo.value = dados.titulo || "";
            form.elements.descricao.value = dados.descricao || "";
            form.elements.valor.value = typeof dados.valorCentavos === "number"
                ? (dados.valorCentavos / 100).toFixed(2).replace(".", ",")
                : (dados.valor || "");
            form.elements.data.value = dados.data || obterDataReferenciaFormularioFinanceiro();
            form.elements.pago.checked = Boolean(dados.pago);
            form.elements.prioritaria.checked = Boolean(dados.prioritaria);
        },
        prepareForm: async function (form, existente) {
            var valorCentavos = converterMoeda(form.elements.valor.value);
            var comprovante = existente ? existente.comprovante : null;
            if (form.elements.removerComprovante.checked) comprovante = null;
            var arquivo = form.elements.arquivoComprovante.files[0];
            var dados = {
                tipo: form.elements.tipo.value,
                receitaExtra: form.dataset.receitaExtra === "true",
                titulo: form.elements.titulo.value,
                descricao: form.elements.descricao.value,
                valorCentavos: valorCentavos,
                data: form.elements.data.value,
                pago: form.elements.tipo.value === "receita" || form.elements.pago.checked,
                prioritaria: form.elements.tipo.value !== "receita" &&
                    form.elements.prioritaria.checked,
                comprovante: comprovante
            };
            if (arquivo && dados.tipo !== "receita") {
                if (existente && existente.pago !== true) {
                    throw new Error("Comprovante anexado em conta pendente de pagamento");
                }
                if (!existente) dados.pago = true;
            }
            if (arquivo) dados.comprovante = await lerArquivoComprovante(arquivo);
            return dados;
        },
        filterRecords: function (registros, periodo, apenasComprovantes) {
            return registros.filter(function (registro) {
                return registro.data.slice(0, 7) === periodo &&
                    (!apenasComprovantes ||
                        (Boolean(registro.comprovante) && (registro.tipo === "receita" || registro.pago)));
            });
        },
        sort: function (a, b) {
            if (a.prioritaria !== b.prioritaria) return a.prioritaria ? -1 : 1;
            return a.data.localeCompare(b.data) ||
                a.titulo.localeCompare(b.titulo, "pt-BR");
        },
        isDuplicate: function (existente, novo) {
            return existente.tipo === novo.tipo &&
                existente.data === novo.data &&
                existente.valorCentavos === novo.valorCentavos &&
                existente.titulo.toLocaleLowerCase("pt-BR") ===
                    novo.titulo.trim().toLocaleLowerCase("pt-BR");
        },
        renderSummary: renderizarResumoFinanceiro,
        renderItem: criarRegistroFinanceiro,
        handleAction: function (acao, registro) {
            if (acao === "alternar-pagamento" && registro.tipo !== "receita") {
                financeiro.financeiroFormulario.alternarPagamento(registro);
            } else if (acao === "alternar-prioridade") {
                escopo.CheckData.atualizar("financeiro", registro.id, {
                    prioritaria: !registro.prioritaria
                });
            } else if (acao === "remover-comprovante") {
                if (!escopo.confirm("Deseja remover este comprovante?")) return;
                escopo.CheckData.atualizar("financeiro", registro.id, {
                    comprovante: null
                });
            }
        }
    });

    function criarEstadoVazio(lista, mensagem, configuracaoMobile) {
        if (!lista._checkEstadoVazio) {
            lista._checkEstadoVazio = elemento(
                "p",
                "check-dashboard-empty"
            );
            lista.insertAdjacentElement("afterend", lista._checkEstadoVazio);
        }
        lista._checkEstadoVazio.classList.toggle(
            "check-mobile-empty-fallback",
            Boolean(configuracaoMobile)
        );
        lista._checkEstadoVazio.textContent = mensagem;
        var vazia = lista.children.length === 0;
        lista._checkEstadoVazio.hidden = !vazia;
        if (vazia && configuracaoMobile &&
            !lista.querySelector(".check-mobile-empty-state")) {
            lista.appendChild(criarEstadoVazioMobile({
                tagName: lista.tagName === "UL" ? "li" : "section",
                icon: configuracaoMobile.icon,
                title: configuracaoMobile.title,
                description: configuracaoMobile.description,
                variant: configuracaoMobile.variant,
                actionLabel: configuracaoMobile.actionLabel,
                onAction: configuracaoMobile.onAction
            }));
        }
    }

    function criarLinhaConta(registro, iconeModelo) {
        return escopo.CheckFinanceiroRenderizadores.criarLinhaConta(
            registro,
            iconeModelo
        );
    }

    function criarDespesaDoDia(registro) {
        return escopo.CheckFinanceiroRenderizadores.criarDespesaDoDia(registro);
    }

    function criarDespesaVaziaDoDia(indice) {
        return escopo.CheckFinanceiroRenderizadores.criarDespesaVaziaDoDia(indice);
    }

    function nomeDiaFinanceiro(chave) {
        var partes = chave.split("-");
        var selecionada = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]),
            12
        );
        var partesHoje = obterDataCivilFinanceiro().split("-");
        var hoje = new Date(Number(partesHoje[0]), Number(partesHoje[1]) - 1, Number(partesHoje[2]), 12);
        var diferenca = Math.round(
            (selecionada.getTime() - hoje.getTime()) / 86400000
        );
        if (diferenca === 0) return "HOJE";
        if (diferenca === -1) return "ONTEM";
        if (diferenca === 1) return "AMANHÃ";
        return selecionada.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit"
        });
    }

    var dashboardFinanceiro = document.querySelector(".card-financeiro");

    function ajustarValoresDosIndicadores() {
        var grade = dashboardFinanceiro.querySelector(".financeiro-indicadores");
        if (!grade || typeof escopo.matchMedia !== "function") return;

        var mobile = escopo.matchMedia("(max-width: 652px)");
        var indicadores = [
            [".financeiro-renda", ".financeiro-renda-texto"],
            [".financeiro-indicador-pago", ".financeiro-indicador-valor strong"],
            [".financeiro-indicador-valor-atrasado", ".financeiro-indicador-valor strong"]
        ];
        var alvos = new Map();
        var observadorTexto = new MutationObserver(function (registros) {
            // textContent pode ser atualizado varias vezes antes da entrega dos registros.
            new Set(registros.map(function (registro) { return registro.target; }))
                .forEach(function (valor) {
                    var alvo = alvos.get(valor);
                    if (valor.textContent !== alvo.texto) ajustar(alvo);
                });
        });
        indicadores.forEach(function (item) {
            var cartao = grade.querySelector(item[0]);
            var valor = cartao && cartao.querySelector(item[1]);
            var icone = cartao && cartao.querySelector("svg");
            if (!valor || !icone) return;
            alvos.set(valor, { cartao: cartao, valor: valor, icone: icone });
            observadorTexto.observe(valor, { childList: true });
        });

        function ajustar(alvo) {
            var valor = alvo.valor;
            alvo.texto = valor.textContent;
            valor.style.removeProperty("font-size");
            if (!mobile.matches || !valor.getClientRects().length) return;

            var caixa = alvo.cartao.getBoundingClientRect();
            var esquerda = alvo.icone.getBoundingClientRect().right + 4;
            var direita = caixa.right - 4;
            var faixa = document.createRange();
            faixa.selectNodeContents(valor);
            var texto = faixa.getBoundingClientRect();
            var centro = (texto.left + texto.right) / 2;
            // Mantem o centro original e reserva espaco para o icone.
            var espaco = 2 * Math.min(centro - esquerda, direita - centro);
            if (espaco > 1 && texto.width > espaco) {
                var fonte = parseFloat(escopo.getComputedStyle(valor).fontSize);
                valor.style.fontSize = Math.floor(fonte * (espaco - 1) / texto.width * 10) / 10 + "px";
            }
        }

        var larguraAnterior;
        var observadorTamanho = new ResizeObserver(function (entradas) {
            var largura = entradas[0].contentRect.width;
            if (largura === larguraAnterior) return;
            larguraAnterior = largura;
            alvos.forEach(ajustar);
        });
        observadorTamanho.observe(grade);
        if (document.fonts) document.fonts.ready.then(function () { alvos.forEach(ajustar); });
    }

    if (dashboardFinanceiro && typeof MutationObserver === "function" && typeof ResizeObserver === "function") {
        ajustarValoresDosIndicadores();
    }

var listaVencidas = dashboardFinanceiro &&
    dashboardFinanceiro.querySelector("#lista-financeiro-vencidas");

var listaDia = dashboardFinanceiro &&
    dashboardFinanceiro.querySelector("#lista-financeiro-hoje");

// Os ícones são capturados do HTML original antes da primeira renderização limpar a lista.
var iconeDespesaHojeModelo = listaDia &&
    listaDia.querySelector(".compromisso-evento-cabecalho > svg");
var iconeFixarHojeModelo = listaDia &&
    listaDia.querySelector(".compromisso-fixar > svg");

var iconeContaModelo = listaVencidas &&
    listaVencidas.querySelector(".financeiro-conta-icone svg");

var seletorMesInicio = dashboardFinanceiro &&
    dashboardFinanceiro.querySelector(".financeiro-mes-card");

var statusFinanceiroInicio = dashboardFinanceiro &&
    elemento("p", "check-dashboard-status");

var calendarioDiaInput = null;

var headerDia = dashboardFinanceiro &&
    dashboardFinanceiro.querySelector(".compromisso-agenda-cabecalho");

        function sincronizarMesFinanceiro() {
        var competenciaAtual = obterDataCivilFinanceiro().slice(0, 7);
        var renovarOpcoes = competenciaOpcoesFinanceiro !== competenciaAtual;
        function sincronizar(seletor, formato, label) {
            if (!seletor || seletor.tagName !== "SELECT") return;
            if (renovarOpcoes) criarMesSelect(seletor.className, label, formato, seletor);
            seletor.value = financeiro.filter;
        }
        sincronizar(seletorMesInicio, "mes-completo", "Selecionar mês financeiro");
        competenciaOpcoesFinanceiro = competenciaAtual;
    }

    function instalarMesInicio() {
        if (!seletorMesInicio) return;

        var container = seletorMesInicio;

        var seletor = criarMesSelect(
            "check-month-select check-finance-month-select",
            "Selecionar mês financeiro",
            "mes-completo"
        );

        limpar(container);
        container.appendChild(seletor);
        seletorMesInicio = seletor;

        seletor.addEventListener("change", function () {
            financeiro.filter = seletor.value;
            financeiro.intencaoConsultaMensal = "manual";

            sincronizarMesFinanceiro();
            financeiro.render();
            renderizarFinanceiroInicio();
        });
    }

    function instalarNavegacaoDia() {
    if (!headerDia || !listaDia) return;

    var tituloOriginal = headerDia.querySelector("h3 strong");

    var iconeCalendarioOriginal = headerDia.querySelector(
        ".compromisso-calendario-icone"
    );

    calendarioDiaInput = elemento(
        "input",
        "check-finance-day-picker"
    );

    calendarioDiaInput.type = "date";
    calendarioDiaInput.id = "financeiro-seletor-data-dia";
    calendarioDiaInput.setAttribute(
        "aria-label",
        "Selecionar data das despesas"
    );
    calendarioDiaInput.value = dataConsultadaAgendaFinanceiro;

    calendarioDiaInput.style.position = "absolute";
    calendarioDiaInput.style.width = "1px";
    calendarioDiaInput.style.height = "1px";
    calendarioDiaInput.style.minWidth = "1px";
    calendarioDiaInput.style.minHeight = "1px";
    calendarioDiaInput.style.maxWidth = "1px";
    calendarioDiaInput.style.maxHeight = "1px";
    calendarioDiaInput.style.margin = "-1px";
    calendarioDiaInput.style.padding = "0";
    calendarioDiaInput.style.border = "0";
    calendarioDiaInput.style.opacity = "0";
    calendarioDiaInput.style.overflow = "hidden";
    calendarioDiaInput.style.clip = "rect(0, 0, 0, 0)";
    calendarioDiaInput.style.clipPath = "inset(50%)";
    calendarioDiaInput.style.pointerEvents = "none";
    calendarioDiaInput.tabIndex = -1;

    var controlesCabecalho = elemento(
        "strong",
        "check-finance-day-controls"
    );

    controlesCabecalho.style.display = "inline-flex";
    controlesCabecalho.style.alignItems = "center";
    controlesCabecalho.style.gap = "8px";

    // BOTÃO ÚNICO: CALENDÁRIO OU VASSOURA
    var botaoAcaoData = criarBotao(
        "",
        "check-finance-day-calendar"
    );

    botaoAcaoData.style.display = "inline-flex";
    botaoAcaoData.style.alignItems = "center";
    botaoAcaoData.style.justifyContent = "center";
    botaoAcaoData.style.background = "transparent";
    botaoAcaoData.style.border = "0";
    botaoAcaoData.style.padding = "0";
    botaoAcaoData.style.color = "inherit";
    botaoAcaoData.style.cursor = "pointer";
    botaoAcaoData.style.transform = "none";
    botaoAcaoData.style.marginLeft = "8px";

    // CRIAR SVG A PARTIR DOS SÍMBOLOS DO INDEX.HTML
    function criarIconeSprite(identificador, viewBox) {
        var svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg"
        );

        svg.setAttribute("viewBox", viewBox);
        svg.setAttribute("width", "20");
        svg.setAttribute("height", "20");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");

        svg.style.width = "20px";
        svg.style.height = "20px";
        svg.style.display = "block";

        var use = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "use"
        );

        use.setAttribute("href", "#" + identificador);

        svg.appendChild(use);

        return svg;
    }

    // ÍCONE DO CALENDÁRIO
    var svgCalendario = criarIconeSprite(
        "icone-calendario-confirmacao",
        "0 0 512 512"
    );

    // ÍCONE DA VASSOURA
    var svgVassoura = criarIconeSprite(
        "icone-vassoura-check",
        "0 0 920 896"
    );

    svgVassoura.style.display = "none";

    botaoAcaoData.appendChild(svgCalendario);
    botaoAcaoData.appendChild(svgVassoura);

    // REMOVER O ÍCONE ANTIGO
    if (
        iconeCalendarioOriginal &&
        iconeCalendarioOriginal.parentNode
    ) {
        iconeCalendarioOriginal.parentNode.removeChild(
            iconeCalendarioOriginal
        );
    }

    controlesCabecalho.appendChild(botaoAcaoData);

    // MANTER O TÍTULO ORIGINAL
    if (tituloOriginal) {
        tituloOriginal.replaceWith(controlesCabecalho);
    } else {
        var titulo = headerDia.querySelector("h3");

        if (titulo) {
            titulo.appendChild(controlesCabecalho);
        } else {
            headerDia.insertBefore(
                controlesCabecalho,
                headerDia.firstChild
            );
        }
    }

    // ATUALIZAR O ÍCONE CONFORME O FILTRO
    function atualizarIconeAcao() {
        var filtroAtivo = Boolean(dataConsultadaAgendaFinanceiro);

        svgCalendario.style.display = filtroAtivo
            ? "none"
            : "block";

        svgVassoura.style.display = filtroAtivo
            ? "block"
            : "none";

        botaoAcaoData.setAttribute(
            "aria-label",
            filtroAtivo
                ? "Limpar filtro e mostrar todas as despesas"
                : "Selecionar data das despesas"
        );

        botaoAcaoData.title = filtroAtivo
            ? "Mostrar todas as despesas"
            : "Selecionar data";
    }

    // ABRIR O SELETOR DE DATA
    function abrirSeletorData() {
        try {
            if (
                typeof calendarioDiaInput.showPicker === "function"
            ) {
                calendarioDiaInput.showPicker();
            } else {
                calendarioDiaInput.focus();
                calendarioDiaInput.click();
            }
        } catch (erro) {
            calendarioDiaInput.focus();
            calendarioDiaInput.click();
        }
    }

    // CALENDÁRIO: ABRIR SELETOR
    // VASSOURA: LIMPAR FILTRO
    botaoAcaoData.addEventListener("click", function () {
        if (dataConsultadaAgendaFinanceiro) {
            dataConsultadaAgendaFinanceiro = "";
            calendarioDiaInput.value = "";
            referenciaNavegacaoFinanceiro = obterDataCivilFinanceiro();

            renderizarListaDiaFinanceiro();
            atualizarIconeAcao();

            return;
        }

        abrirSeletorData();
    });

    // SELEÇÃO MANUAL DE UMA DATA
    calendarioDiaInput.addEventListener("change", function () {
        if (!calendarioDiaInput.value) return;

        dataConsultadaAgendaFinanceiro = calendarioDiaInput.value;
        referenciaNavegacaoFinanceiro = dataConsultadaAgendaFinanceiro;

        renderizarListaDiaFinanceiro();
        atualizarIconeAcao();
    });

    // POSICIONAR O SELETOR NO CABEÇALHO
    var setasOriginais = headerDia.querySelectorAll(
        ".compromisso-agenda-seta"
    );

    if (setasOriginais.length >= 2) {
        headerDia.insertBefore(
            calendarioDiaInput,
            setasOriginais[1]
        );
    } else {
        headerDia.appendChild(calendarioDiaInput);
    }

    // NAVEGAÇÃO ENTRE DIAS
    var setas = headerDia.querySelectorAll(
        ".compromisso-agenda-seta"
    );

    if (setas.length >= 2) {
        var anterior = criarBotao(
            "‹",
            "compromisso-agenda-seta check-finance-day-arrow"
        );

        anterior.setAttribute(
            "aria-label",
            "Dia anterior"
        );

        var seguinte = criarBotao(
            "›",
            "compromisso-agenda-seta check-finance-day-arrow"
        );

        seguinte.setAttribute(
            "aria-label",
            "Próximo dia"
        );

        setas[0].replaceWith(anterior);
        setas[1].replaceWith(seguinte);

        anterior.addEventListener("click", function () {
            mudarDiaFinanceiro(-1);
            atualizarIconeAcao();
        });

        seguinte.addEventListener("click", function () {
            mudarDiaFinanceiro(1);
            atualizarIconeAcao();
        });
    }

    // ESTADO INICIAL: MOSTRAR CALENDÁRIO
    atualizarIconeAcao();
}

// COLE AQUI A FUNÇÃO:
function mudarDiaFinanceiro(diferenca) {
    var partes = referenciaNavegacaoFinanceiro.split("-");

    var data = new Date(
        Number(partes[0]),
        Number(partes[1]) - 1,
        Number(partes[2]) + diferenca,
        12
    );

    referenciaNavegacaoFinanceiro = dataISO(data);
    dataConsultadaAgendaFinanceiro = referenciaNavegacaoFinanceiro;

    if (calendarioDiaInput) {
        calendarioDiaInput.value = dataConsultadaAgendaFinanceiro;
    }

    renderizarListaDiaFinanceiro();
}
    
function renderizarListaDiaFinanceiro() {
    if (!listaDia || !headerDia) return;

    // DATA VAZIA = LISTA COMPLETA
    var dataFiltro = dataConsultadaAgendaFinanceiro;
    atualizarRotuloDiaFinanceiro();

    // MANTER AS SETAS VISÍVEIS
        var setas = headerDia.querySelectorAll(
            ".check-finance-day-arrow"
        );

        setas.forEach(function (seta) {
            seta.style.display = "inline-flex";
        });

    try {
    escopo.CheckFinanceiroAgenda.renderizar(
    listaDia,
    escopo.CheckData,
    dataFiltro,
    criarDespesaDoDia,
    criarDespesaVaziaDoDia,
    10
);
    } catch (erro) {
        limpar(listaDia);
        criarEstadoVazio(listaDia, erro.message);
        listaDia._checkEstadoVazio.hidden = false;
        return;
    }

    // ESTADO VAZIO
    criarEstadoVazio(
        listaDia,
        dataFiltro
            ? "Nenhuma despesa cadastrada para " +
                formatarData(dataFiltro) + "."
            : "Nenhuma despesa cadastrada."
    );
}


    function atualizarIndicador(seletor, valor) {
        var alvo = dashboardFinanceiro &&
            dashboardFinanceiro.querySelector(seletor);
        if (alvo) alvo.textContent = valor;
    }

    function renderizarFinanceiroInicio(preservarAgenda, registrosAtuais) {
        if (!dashboardFinanceiro) return;
        var registros;
        try {
            registros = Array.isArray(registrosAtuais) ? registrosAtuais : escopo.CheckData.listar("financeiro");
        } catch (erro) {
            [
                ".financeiro-renda-texto",
                ".financeiro-indicador-pago .financeiro-indicador-valor strong",
                ".financeiro-indicador-prioritaria .financeiro-indicador-valor strong",
                ".financeiro-indicador-valor-atrasado .financeiro-indicador-valor strong"
            ].forEach(function (seletor) {
                atualizarIndicador(seletor, "—");
            });
            atualizarIndicador(
                ".financeiro-indicador-atrasadas .financeiro-indicador-valor strong",
                "—"
            );
            limpar(listaVencidas);
            limpar(listaDia);
            if (statusFinanceiroInicio) {
                statusFinanceiroInicio.textContent = erro.message;
                statusFinanceiroInicio.hidden = false;
                dashboardFinanceiro.appendChild(statusFinanceiroInicio);
            }
            return;
        }

        if (statusFinanceiroInicio) {
            statusFinanceiroInicio.textContent = "";
            statusFinanceiroInicio.hidden = true;
        }
        var periodoInicio = financeiro.filtrarConsultaMobile
            ? obterDataCivilFinanceiro().slice(0, 7) : financeiro.filter;
        var resumo = calcularResumoFinanceiro(registros, periodoInicio);
        atualizarIndicador(
            ".financeiro-renda-texto",
            resumo.saldo === null ? "Saldo indisponível: pagamentos legados sem data efetiva" : formatarMoeda(resumo.saldo)
        );
        atualizarIndicador(
            ".financeiro-indicador-pago .financeiro-indicador-valor strong",
            formatarMoeda(resumo.pagas)
        );
        atualizarIndicador(
            ".financeiro-indicador-prioritaria .financeiro-indicador-valor strong",
            resumo.prioridade ? resumo.prioridade.titulo : "Nenhuma"
        );
        var atrasadasAlvo = dashboardFinanceiro.querySelector(
            ".financeiro-indicador-atrasadas .financeiro-indicador-valor strong"
        );
        if (atrasadasAlvo) {
            var spanAtrasadas = atrasadasAlvo.querySelector(".financeiro-atrasadas-numero");
            if (spanAtrasadas) {
                spanAtrasadas.textContent = String(resumo.atrasadas.length);
                var textoTotal = spanAtrasadas.nextSibling;
                if (textoTotal && textoTotal.nodeType === 3) {
                    textoTotal.nodeValue = " de " + resumo.totalSaidas;
                } else {
                    atrasadasAlvo.appendChild(
                        document.createTextNode(" de " + resumo.totalSaidas)
                    );
                }
            } else {
                atrasadasAlvo.textContent =
                    resumo.atrasadas.length + " de " + resumo.totalSaidas;
            }
        }
        atualizarIndicador(
            ".financeiro-indicador-valor-atrasado .financeiro-indicador-valor strong",
            formatarMoeda(resumo.valorAtrasado)
        );
        var barra = dashboardFinanceiro.querySelector(".financeiro-progresso");
        if (barra) {
            barra.setAttribute("aria-valuenow", String(resumo.progresso));
            var percentual = barra.querySelector(".financeiro-progresso-percentual");
            if (percentual) percentual.textContent = resumo.progresso + "%";
            var preenchimento = barra.querySelector(".financeiro-progresso-preenchimento");
            if (preenchimento) preenchimento.style.width = resumo.progresso + "%";
        }

        if (listaVencidas) {
    limpar(listaVencidas);
    resumo.atrasadas
        .slice()
        .sort(function (a, b) {
            return a.data.localeCompare(b.data);
        })
        .slice(0, 10)
        .forEach(function (registro) {
            listaVencidas.appendChild(
                criarLinhaConta(registro)
            );
        });
            criarEstadoVazio(listaVencidas, "Nenhuma conta vencida.", {
                icon: "calendar",
                title: "Nenhuma conta vencida",
                description: "As contas vencidas serão exibidas aqui.",
                variant: "warning"
            });
        }
        if (!preservarAgenda) renderizarListaDiaFinanceiro();
    }

    function atualizarRotuloDiaFinanceiro() {
        var botaoDia = headerDia && headerDia.querySelector(".check-finance-day-label");
        if (!botaoDia) return;
        var data = dataConsultadaAgendaFinanceiro;
        botaoDia.textContent = data ? nomeDiaFinanceiro(data) : "TODAS";
        botaoDia.setAttribute("aria-label", data
            ? "Selecionar data: " + formatarData(data)
            : "Todas as despesas. Selecionar uma data específica.");
    }

    function atualizarTempoFinanceiro() {
        var hoje = obterDataCivilFinanceiro();
        if (hoje === ultimaDataRenderizadaFinanceiro) return;
        ultimaDataRenderizadaFinanceiro = hoje;
        if (!dataConsultadaAgendaFinanceiro) referenciaNavegacaoFinanceiro = hoje;
        var mudouConsultaMensal = financeiro.intencaoConsultaMensal === "automatica" &&
            financeiro.filter !== hoje.slice(0, 7);
        if (mudouConsultaMensal) financeiro.filter = hoje.slice(0, 7);
        sincronizarMesFinanceiro();
        if (mudouConsultaMensal) {
            financeiro.render();
        } else {
            try {
                var registros = escopo.CheckData.listar("financeiro");
                if (typeof financeiro.atualizarGraficoFinanceiro === "function") {
    financeiro.atualizarGraficoFinanceiro(registros);
}
                escopo.CheckFinanceiroRenderizadores.atualizarEstadosTemporais(financeiro.list, registros);
                renderizarResumoFinanceiro(financeiro.summary, registros, financeiro.filter, null);
            } catch (erro) {
                financeiro.render();
            }
        }
        atualizarRotuloDiaFinanceiro();
        renderizarFinanceiroInicio(true);
    }

    function instalarAtualizacaoTemporalFinanceiro() {
        if (atualizacaoTemporalFinanceiroInstalada) return;
        atualizacaoTemporalFinanceiroInstalada = true;
        escopo.addEventListener("check:tempo-alterado", atualizarTempoFinanceiro);
        // Também consome o snapshot mais recente se a instalação for tardia.
        atualizarTempoFinanceiro();
    }

    var aberturaMeusPlanosPendente;
    function abrirPaginaMeusPlanos(modulo, opcoes) {
        if (aberturaMeusPlanosPendente) {
            aberturaMeusPlanosPendente.abort();
            aberturaMeusPlanosPendente = null;
        }
        var mobile = typeof escopo.matchMedia === "function" &&
            escopo.matchMedia("(max-width: 652px)").matches;
        if (mobile && !escopo.CheckApp.retornoInterface) {
            if (document.readyState !== "loading") {
                throw new Error("Meus Planos: navegação mobile indisponível.");
            }
            // Os atalhos e o cálculo do contorno são instalados por mobile.js.
            var espera = new escopo.AbortController();
            aberturaMeusPlanosPendente = espera;
            escopo.addEventListener("check:inicio-retornado", function () { espera.abort(); },
                { once: true, signal: espera.signal });
            document.addEventListener("DOMContentLoaded", function () {
                if (escopo.CheckApp.retornoInterface) abrirPaginaMeusPlanos(modulo, opcoes);
                else {
                    espera.abort();
                    console.warn("Meus Planos: navegação mobile indisponível.");
                }
            }, { once: true, signal: espera.signal });
            return;
        }
        opcoes = opcoes || {};
        var manager = modulos[modulo];
        if (!manager) {
            throw new Error("O módulo " + (nomes[modulo] || modulo) +
                " ainda não foi inicializado.");
        }
        var atalho = document.querySelector(
            '.meus-planos-atalho[aria-label="' + nomes[modulo] + '"]'
        );
        if (!atalho) throw new Error("Atalho do painel " + nomes[modulo] + " não encontrado.");
        document.body.classList.add("pagina-meus-planos-ativa");
        try {
            escopo.localStorage.setItem("check-pagina-ativa", "meus-planos");
        } catch (erro) {
            atribuirStatus(manager, "Não foi possível guardar a página ativa.", "erro");
        }
        atalho.click();
        try {
            if (manager.definirFiltroComprovantes) manager.definirFiltroComprovantes(opcoes.comprovantes);
            else manager.onlyReceipts = Boolean(opcoes.comprovantes);
            manager.render();
        } catch (erro) {
            if (mobile && !document.body.classList.contains("meus-planos-prontos") &&
                escopo.CheckApp.retornoInterface) escopo.CheckApp.retornoInterface.retornarInicio();
            throw erro;
        }
        if (mobile &&
            !escopo.dispatchEvent(new escopo.CustomEvent("check:preparar-meus-planos", {
                cancelable: true
            }))) return;
        if (opcoes.abrirFormulario) {
            var opcoesFormulario = {};
            if (opcoes.data || (modulo !== "compromisso" && modulo !== "lembrete" && modulo !== "rotina")) {
                opcoesFormulario.data = opcoes.data || referenciaNavegacaoFinanceiro;
            }
            if (modulo === "estudo" && opcoes.data) {
                opcoesFormulario.dataCalendario = opcoes.data;
            }
            if (opcoes.tipo) opcoesFormulario.tipo = opcoes.tipo;
            manager.openForm(null, opcoesFormulario);
        }
    }


    var app = escopo.CheckApp || {};
    app.abrirModulo = abrirPaginaMeusPlanos;
    app.abrirCadastroInicio = function (modulo, opcoes) {
        if (!["estudo", "rotina", "compromisso", "lembrete"].includes(modulo)) return;
        if (typeof escopo.matchMedia !== "function" || !escopo.matchMedia("(max-width: 652px)").matches) {
            return abrirPaginaMeusPlanos(modulo, Object.assign({}, opcoes, { abrirFormulario: true }));
        }
        var manager = modulos[modulo];
        if (!manager || (manager.formDialog && manager.formDialog.open)) return;
        var dados = Object.assign({}, opcoes, { sobreInicio: true });
        if (modulo === "estudo") {
            dados.data = dados.data || referenciaNavegacaoFinanceiro;
            if (opcoes && opcoes.data) dados.dataCalendario = opcoes.data;
        }
        manager.openForm(null, dados);
    };
    app.criarPlanoNaData = function (chave) {
        return escopo.CheckCalendarioPainel.criarPlanoNaData(chave);
    };
    app.abrirComprovantes = function () {
        if (escopo.matchMedia('(max-width: 652px)').matches) {
            escopo.CheckComprovantes.abrir(modulos.financeiro,
                document.body.classList.contains('pagina-meus-planos-ativa') ? 'meus-planos' : 'inicio');
            return;
        }
        abrirPaginaMeusPlanos("financeiro", { comprovantes: true });
    };
    app.registrarModulo = function (manager) {
        modulos[manager.config.id] = manager;
    };
    app.modulos = modulos;
    app.criarPainel = criarPainel;
    app.criarBotao = criarBotao;
    app.criarMetrica = criarMetrica;
    app.dataMaisDias = dataMaisDias;
    app.dataInicioSemana = dataInicioSemana;
    app.obterFaixaVisualizacao = obterFaixaVisualizacao;
    app.elemento = elemento;
    app.limpar = limpar;
    app.formatarData = formatarData;
    app.formatarMoeda = formatarMoeda;
    app.dataISO = dataISO;
    app.atribuirStatus = atribuirStatus;
    app.criarMesSelect = criarMesSelect;
    app.criarEstadoVazioMobile = criarEstadoVazioMobile;
    app.adicionarEstadoVazioMobile = adicionarEstadoVazioMobile;
    escopo.CheckApp = app;

    instalarMesInicio();
    instalarNavegacaoDia();
    financeiro.render();
    renderizarFinanceiroInicio();

    if (dashboardFinanceiro) {
        var botaoDespesa = dashboardFinanceiro.querySelector(".botao-nova-despesa");
        if (botaoDespesa) {
            botaoDespesa.addEventListener("click", function () {
            financeiro.abrirNovoRegistroFinanceiro(obterDataReferenciaFormularioFinanceiro());
        });
        }
        var botaoComprovantes = dashboardFinanceiro.querySelector(".botao-comprovantes");
        if (botaoComprovantes) {
            var extratoOriginal = dashboardFinanceiro.querySelector(".botao-extrato");
            var consultaAcoesMobile = escopo.matchMedia("(max-width: 652px)");

            function sincronizarAcoesInicio() {
                var mobile = consultaAcoesMobile.matches;
                var rotulo = botaoComprovantes.querySelector("span:not(.comprovantes-reflexo)");

                if (rotulo) rotulo.textContent = mobile ? "Extrato" : "Comprovantes";

                if (extratoOriginal) {
                    extratoOriginal.hidden = mobile;
                    extratoOriginal.style.display = mobile ? "none" : "";
                }
            }

            consultaAcoesMobile.addEventListener("change", sincronizarAcoesInicio);
            sincronizarAcoesInicio();
            botaoComprovantes.addEventListener("click", function () {
                app.abrirComprovantes();
            });
        }
        dashboardFinanceiro.addEventListener("click", function (evento) {
            var botao = evento.target.closest("[data-check-action]");
            if (!botao || !dashboardFinanceiro.contains(botao)) return;
            var artigo = botao.closest("[data-record-id]");
            if (!artigo) return;
            var id = artigo.dataset.recordId;
            try {
                var registro = escopo.CheckData.listar("financeiro")
                    .find(function (item) { return item.id === id; });
                if (!registro) throw new Error("O registro não existe mais.");
                var acao = botao.dataset.checkAction;
                if (acao === "excluir") {
                    if (!escopo.confirm("Deseja excluir este registro?")) return;
                    escopo.CheckData.remover("financeiro", id);
                } else if (acao === "alternar-pagamento" && registro.tipo !== "receita") {
                    financeiro.financeiroFormulario.alternarPagamento(registro);
                } else if (acao === "alternar-prioridade") {
                    escopo.CheckData.atualizar("financeiro", id, {
                        prioritaria: !registro.prioritaria
                    });
                }
            } catch (erro) {
                if (statusFinanceiroInicio) {
                    statusFinanceiroInicio.textContent = erro.message;
                    statusFinanceiroInicio.hidden = false;
                }
            }
        });
    }

    document.querySelectorAll(".card-financeiro .botao-detalhes")
        .forEach(function (botao) {
            botao.setAttribute("role", "button");
            botao.setAttribute("tabindex", "0");
            botao.addEventListener("click", function () {
                abrirPaginaMeusPlanos("financeiro");
            });
            botao.addEventListener("keydown", function (evento) {
                if (evento.key === "Enter" || evento.key === " ") {
                    evento.preventDefault();
                    abrirPaginaMeusPlanos("financeiro");
                }
            });
        });

    /* NAVEGAÇÃO DIRETA ENTRE OS PAINÉIS PRINCIPAIS */

document.querySelector("#navegacao-global")
    .addEventListener("click", function (evento) {

        var botao = evento.target.closest(".botao-menu");

        if (!botao || botao.hasAttribute("data-menu-lateral-toggle")) return;

        var rotulo = botao.querySelector(".botao-texto");

        var modulo = rotulo && Object.keys(nomes).find(function (nome) {
            return nomes[nome] === rotulo.textContent.trim();
        });

        if (!modulo || !modulos[modulo]) return;

        if (typeof app.navegarPainelInicial === "function") {
            app.navegarPainelInicial(modulo);
        }

    });

    escopo.addEventListener("check:dados-alterados", function (evento) {
        var modulo = evento.detail && evento.detail.modulo;
        if (modulo === "financeiro") {
            var registros;
            try { registros = escopo.CheckData.listar("financeiro"); }
            catch (erro) { modulos.financeiro.render(); renderizarFinanceiroInicio(); return; }
            try { modulos.financeiro.render(registros); }
            finally { renderizarFinanceiroInicio(false, registros); }
        } else if (modulos[modulo]) modulos[modulo].render();
    });

    if (seletorMesInicio) sincronizarMesFinanceiro();
    instalarAtualizacaoTemporalFinanceiro();
})(window);

/* ==========================================================
   CHECK APP — MÓDULO DE ESTUDO
========================================================== */
(function configurarModuloEstudo(escopo) {
    "use strict";

    escopo.CheckEstudoPainel.configurarDependencias({
        app: escopo.CheckApp,
        CheckData: escopo.CheckData,
        document: document,
        eventTarget: escopo
    });
    escopo.CheckEstudoPainel.inicializar();
})(window);
/* ==========================================================
   CHECK APP — MÓDULO DE ROTINA
========================================================== */
(function configurarModuloRotina(escopo) {
    "use strict";
    escopo.CheckRotinaPainel.configurarDependencias({
        app: escopo.CheckApp,
        CheckData: escopo.CheckData,
        document: document,
        eventTarget: escopo,
        confirm: function (mensagem) { return escopo.confirm(mensagem); }
    });
    escopo.CheckRotinaPainel.inicializar();
})(window);

/* ==========================================================
   CHECK APP — MÓDULO DE COMPROMISSO
========================================================== */
(function configurarModuloCompromisso(escopo) {
    "use strict";
        escopo.CheckCompromissoPainel.configurarDependencias({
        CheckAgenda: escopo.CheckAgenda,
        app: escopo.CheckApp,
        CheckData: escopo.CheckData,
        document: document,
        eventTarget: escopo
    });
    escopo.CheckCompromissoPainel.inicializar();
})(window);

/* ==========================================================
   CHECK APP — MÓDULO DE LEMBRETE
========================================================== */
(function configurarModuloLembrete(escopo) {
    "use strict";
        escopo.CheckLembretePainel.configurarDependencias({
        CheckAgenda: escopo.CheckAgenda,
        app: escopo.CheckApp,
        CheckData: escopo.CheckData,
        document: document,
        eventTarget: escopo
    });
    escopo.CheckLembretePainel.inicializar();
})(window);

/* ==========================================================
   CHECK CALENDAR — DIAS, FERIADOS E PLANOS SALVOS
========================================================== */
window.CheckCalendarioPainel.inicializar();
