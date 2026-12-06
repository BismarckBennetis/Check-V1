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
var hoje = new Date();
var temporizadorAtualizacao = null;
var mesAtual = hoje.getMonth();
var anoAtual = hoje.getFullYear();
var calendarioAtual = document.getElementById("calendario-atual");

var nomesMeses = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];
var nomesDias = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function preencherCalendario(mes, ano) {
    if (!calendarioAtual) return;

    var titulo = calendarioAtual.querySelector(".calendario-titulo");
    var anoElemento = calendarioAtual.querySelector(".calendario-ano");
    var cabecalhoDias = calendarioAtual.querySelector(".calendario-dias-semana");
    var gradeDias = calendarioAtual.querySelector(".calendario-dias");
    if (!titulo || !anoElemento || !cabecalhoDias || !gradeDias) return;

    titulo.textContent = nomesMeses[mes];
    anoElemento.textContent = ano;
    calendarioAtual.dataset.mes = String(mes);
    calendarioAtual.dataset.ano = String(ano);
    cabecalhoDias.innerHTML = "";
    gradeDias.innerHTML = "";

    nomesDias.forEach(function (nome) {
        var diaSemana = document.createElement("span");
        diaSemana.textContent = nome;
        cabecalhoDias.appendChild(diaSemana);
    });

    var primeiroDia = new Date(ano, mes, 1).getDay();
    var quantidadeDias = new Date(ano, mes + 1, 0).getDate();
    var dataAtual = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());

    for (var i = 0; i < primeiroDia; i++) {
        var espacoVazio = document.createElement("span");
        espacoVazio.setAttribute("aria-hidden", "true");
        gradeDias.appendChild(espacoVazio);
    }

    for (var numeroDia = 1; numeroDia <= quantidadeDias; numeroDia++) {
        var celulaDia = document.createElement("span");
        var dataCelula = new Date(ano, mes, numeroDia);
        var chaveData = String(ano) + "-" +
            String(mes + 1).padStart(2, "0") + "-" +
            String(numeroDia).padStart(2, "0");
        celulaDia.classList.add("calendario-dia");
        celulaDia.setAttribute("role", "button");
        celulaDia.setAttribute("tabindex", "0");
        celulaDia.setAttribute("aria-pressed", "false");
        celulaDia.dataset.date = chaveData;
        celulaDia.setAttribute(
            "aria-label",
            numeroDia + " de " + nomesMeses[mes] + " de " + ano
        );
        celulaDia.textContent = numeroDia;

        if (ehFeriadoNacional(dataCelula)) {
            celulaDia.classList.add("feriado-nacional");
        }
        if (dataCelula < dataAtual) {
            celulaDia.classList.add("dia-passado");
        }
        if (dataCelula.getTime() === dataAtual.getTime()) {
            celulaDia.classList.add("hoje");
        }
        gradeDias.appendChild(celulaDia);
    }

    if (
        window.CheckCalendar &&
        typeof window.CheckCalendar.atualizar === "function"
    ) {
        window.CheckCalendar.atualizar(mes, ano);
    }
}

function navegarCalendario(diferenca) {
    if (!calendarioAtual) return;

    var mes = Number(calendarioAtual.dataset.mes);
    var ano = Number(calendarioAtual.dataset.ano);
    if (!isFinite(mes) || !isFinite(ano)) return;

    mes += diferenca;
    if (mes < 0) {
        mes = 11;
        ano--;
    } else if (mes > 11) {
        mes = 0;
        ano++;
    }
    preencherCalendario(mes, ano);
}

if (calendarioAtual) {
    var setaAnterior = calendarioAtual.querySelector(".seta-anterior");
    var setaProxima = calendarioAtual.querySelector(".seta-proxima");

    if (setaAnterior) {
        setaAnterior.addEventListener("click", function () {
            navegarCalendario(-1);
        });
    }
    if (setaProxima) {
        setaProxima.addEventListener("click", function () {
            navegarCalendario(1);
        });
    }

    preencherCalendario(mesAtual, anoAtual);
}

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

/* Atualiza relógio, data e destaque do dia no calendário mobile. */
function verificarDataEAgendarAtualizacao() {
    var agora = new Date();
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

    var mudouMes = agora.getFullYear() !== hoje.getFullYear() ||
        agora.getMonth() !== hoje.getMonth();
    var mudouDia = mudouMes || agora.getDate() !== hoje.getDate();

    if (mudouDia) {
        hoje = agora;
        if (mudouMes) {
            mesAtual = agora.getMonth();
            anoAtual = agora.getFullYear();
            preencherCalendario(mesAtual, anoAtual);
        } else if (calendarioAtual) {
            preencherCalendario(
                Number(calendarioAtual.dataset.mes),
                Number(calendarioAtual.dataset.ano)
            );
        }
    }

    clearTimeout(temporizadorAtualizacao);
    var proximoMinuto = new Date(
        agora.getFullYear(), agora.getMonth(), agora.getDate(),
        agora.getHours(), agora.getMinutes() + 1
    );
    temporizadorAtualizacao = setTimeout(
        verificarDataEAgendarAtualizacao,
        proximoMinuto.getTime() - agora.getTime()
    );
}

document.addEventListener("visibilitychange", function () {
    if (!document.hidden) verificarDataEAgendarAtualizacao();
});
verificarDataEAgendarAtualizacao();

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
                moverListaPeloCursor(evento.clientX);
            }
            arrastando = true;
            barra.setPointerCapture(evento.pointerId);
            evento.preventDefault();
        });
        barra.addEventListener('pointermove', function (evento) {
            if (!arrastando)
                return;
            moverListaPeloCursor(evento.clientX);
        });
        function finalizarArraste() {
            arrastando = false;
        }
        barra.addEventListener('pointerup', finalizarArraste);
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
            if (["manha", "tarde", "noite"].indexOf(registro.periodo) === -1) {
                erroDeValidacao("Selecione manhã, tarde ou noite.");
            }
            resultado.periodo = registro.periodo;
            resultado.concluida = booleanoValido(registro.concluida, "conclusão");
        } else if (modulo === "compromisso") {
            resultado.data = dataValida(registro.data, "compromisso", true);
            resultado.horario = horarioValido(registro.horario, "compromisso", true);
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
            resultado.concluido = booleanoValido(registro.concluido, "conclusão");
        } else {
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

    function salvarColecao(modulo, registros) {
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
        var novo = normalizarRegistro(modulo, entrada);
        if (registros.some(function (item) { return item.id === novo.id; })) {
            erroDeValidacao("Não foi possível criar um identificador único.");
        }
        salvarColecao(modulo, registros.concat([novo]));
        return novo;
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
        var atualizado = normalizarRegistro(modulo, mesclado, registros[indice]);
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
        atualizar: atualizar,
        remover: remover,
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
    var hojeData = dataISO(new Date());
    var periodoFinanceiro = hojeData.slice(0, 7);
    var dataFinanceiroHoje = hojeData;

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

    var iconesVazios = {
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

    function criarMesSelect(classe, label, formato) {
    var seletor = elemento("select", classe);
    seletor.setAttribute("aria-label", label);

    var agora = new Date();

    for (var deslocamento = -36; deslocamento <= 36; deslocamento++) {
        var data = new Date(
            agora.getFullYear(),
            agora.getMonth() + deslocamento,
            1,
            12
        );

        var valor = dataISO(data).slice(0, 7);

        var mes = data.toLocaleDateString("pt-BR", {
            month: formato === "mes-completo" ? "long" : "short"
        }).replace(/\.$/, "");

        if (formato === "mes-completo") {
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
    }

    seletor.value = periodoFinanceiro;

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

    function criarPainel(configuracao) {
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
    filter: periodoFinanceiro,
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
    manager.list.setAttribute("aria-label", "Registros de " + configuracao.titulo);
    manager.empty.setAttribute("role", "status");
    manager.empty.hidden = true;
    manager.status.textContent = "";

    // BOTÃO NOVO — CABEÇALHO FINANCEIRO
    if (configuracao.id === "financeiro") {
    manager.botaoNovoFinanceiro = criarBotao(
        "+ Novo",
        "check-module-add",
        function () {
    manager.abrirNovoRegistroFinanceiro();
    }
    );

    manager.botaoNovoFinanceiro.setAttribute(
        "aria-label",
        "Adicionar novo registro financeiro"
    );

    cabecalho.appendChild(manager.botaoNovoFinanceiro);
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

            linhaValor.appendChild(valor);
            linhaValor.appendChild(botaoEditarReceita);
            campo.appendChild(linhaValor);

            manager.botaoEditarReceitaMensal = botaoEditarReceita;

            botaoEditarReceita.addEventListener("click", function () {

    if (!manager.financeiroReceitaEscolhaDialog) {

        var dialog = elemento(
            "dialog",
            "financeiro-receita-dialog"
        );

        var conteudo = elemento(
            "section",
            "check-module-form financeiro-receita-escolha"
        );

        var titulo = elemento(
            "h3",
            "",
            "Receita Mensal"
        );

        var mensagem = elemento(
            "p",
            "",
            "O que deseja fazer?"
        );

        mensagem.setAttribute("role", "status");

        var lista = elemento(
            "div",
            "financeiro-receita-escolha-lista"
        );

        var acoes = elemento(
            "div",
            "check-module-form-actions"
        );

        // OPÇÃO EDITAR
        var botaoEditar = criarBotao(
            "Editar",
            "check-module-add",
            function () {

                limpar(lista);

                try {
                    var receitasExtras = escopo.CheckData
                        .listar("financeiro")
                        .filter(function (registro) {
                            return registro.tipo === "receita" &&
                                registro.receitaExtra === true &&
                                registro.data.slice(0, 7) === manager.filter;
                        });

                    if (!receitasExtras.length) {
                        mensagem.textContent =
                            "Nenhuma receita extra cadastrada neste mês.";

                        return;
                    }

                    mensagem.textContent =
                        "Selecione a receita que deseja corrigir:";

                    receitasExtras.sort(function (a, b) {
                        return b.data.localeCompare(a.data);
                    });

                    receitasExtras.forEach(function (registro) {

                        var item = criarBotao(
                            registro.titulo + " — " +
                            formatarMoeda(registro.valorCentavos),
                            "check-module-add",
                            function () {
                                dialog.close();

                                manager.openForm(registro, {
                                    receitaExtra: true
                                });
                            }
                        );

                        lista.appendChild(item);

                    });

                } catch (erro) {
                    mensagem.textContent = erro.message;
                }
            }
        );

        // OPÇÃO ACRESCENTAR
        var botaoAcrescentar = criarBotao(
            "Acrescentar",
            "check-module-save",
            function () {

                dialog.close();

                manager.openForm(null, {
                    tipo: "receita",
                    data: manager.filter + "-01",
                    pago: true,
                    prioritaria: false,
                    receitaExtra: true
                });
            }
        );

        // CANCELAR
        var botaoCancelar = criarBotao(
            "Cancelar",
            "check-module-cancel",
            function () {
                dialog.close();
            }
        );

        acoes.appendChild(botaoEditar);
        acoes.appendChild(botaoAcrescentar);
        acoes.appendChild(botaoCancelar);

        conteudo.appendChild(titulo);
        conteudo.appendChild(mensagem);
        conteudo.appendChild(lista);
        conteudo.appendChild(acoes);

        dialog.appendChild(conteudo);
        raiz.appendChild(dialog);

        manager.financeiroReceitaEscolhaDialog = dialog;
        manager.financeiroReceitaEscolhaMensagem = mensagem;
        manager.financeiroReceitaEscolhaLista = lista;
    }

    // PREPARA A JANELA PARA A PRÓXIMA ABERTURA
    manager.financeiroReceitaEscolhaMensagem.textContent =
        "O que deseja fazer?";

    limpar(manager.financeiroReceitaEscolhaLista);

    manager.financeiroReceitaEscolhaDialog.showModal();

});

        } else {
            campo.appendChild(valor);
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
            manager.filterSelect = criarMesSelect(
                "check-module-month",
                "Filtrar registros por mês"
            );
            manager.filterSelect.addEventListener("change", function () {
                manager.filter = manager.filterSelect.value;
                if (configuracao.id === "financeiro") {
                    periodoFinanceiro = manager.filter;
                    sincronizarMesFinanceiro();
                    renderizarFinanceiroInicio();
                }
                manager.render();
                if (configuracao.onFilterChange) {
                    configuracao.onFilterChange(manager);
                }
            });
            if (configuracao.id === "financeiro") {

        // SELETOR MENSAL EXCLUSIVO DO CABEÇALHO
        manager.financeiroHeaderMonthSelect = criarMesSelect(
            "check-module-month check-finance-header-month",
            "Consultar registros por mês"
        );

        manager.financeiroHeaderMonthSelect.addEventListener(
            "change",
            function () {
                manager.filter = manager.financeiroHeaderMonthSelect.value;
                periodoFinanceiro = manager.filter;

                sincronizarMesFinanceiro();
                manager.render();
                renderizarFinanceiroInicio();
            }
        );

        cabecalho.insertBefore(
            manager.financeiroHeaderMonthSelect,
            manager.botaoNovoFinanceiro
        );

        } else {
            barra.appendChild(manager.filterSelect);
        }
        }
        if (configuracao.id === "financeiro") {
            manager.receiptsButton = criarBotao(
                "Comprovantes",
                "check-module-receipts",
                function () {
                    manager.onlyReceipts = !manager.onlyReceipts;
                    manager.receiptsButton.setAttribute(
                        "aria-pressed",
                        manager.onlyReceipts ? "true" : "false"
                    );
                    manager.render();
                }
            );
            manager.receiptsButton.setAttribute("aria-pressed", "false");
            barra.appendChild(manager.receiptsButton);
        }
        if (configuracao.id !== "financeiro") {
            var adicionar = criarBotao(
                "+ Adicionar",
                "check-module-add",
                function () {
                    manager.onlyReceipts = false;
                    manager.openForm(null, configuracao.defaults());
                }
            );
            barra.appendChild(adicionar);
        }
        raiz.appendChild(manager.summary);
        raiz.appendChild(barra);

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
            raiz.appendChild(manager.financeiroReceitaDialog);
        }

        raiz.appendChild(manager.list);
        raiz.appendChild(manager.empty);

        // NOVO LAYOUT FINANCEIRO — ESTRUTURA VISUAL
        if (configuracao.id === "financeiro") {
    manager.financeiroNovoDialog = elemento(
    "dialog",
    "financeiro-novo-dialog"
);

manager.financeiroNovoDialog.setAttribute(
    "aria-label",
    "Cadastro de despesa"
);

manager.financeiroLayout = elemento(
    "section",
    "financeiro-layout-novo"
);

    manager.financeiroLayout.setAttribute(
        "aria-label",
        "Novo formulário financeiro"
    );

    // CABEÇALHO
    var cabecalhoFinanceiro = elemento(
        "header",
        "financeiro-layout-novo__header"
    );

    var tituloLayoutFinanceiro = elemento(
        "h2",
        "financeiro-layout-novo__title",
        "Financeiro"
    );

    // AÇÕES DO CABEÇALHO
    var acoesLayoutFinanceiro = elemento(
        "div",
        "financeiro-layout-novo__actions"
    );

        // SELETOR FUNCIONAL DE MÊS — REAPROVEITA O FILTRO EXISTENTE
    var mesLayoutFinanceiro = elemento(
        "div",
        "financeiro-layout-novo__month"
    );

    var rotuloMesFinanceiro = elemento(
        "span",
        "financeiro-layout-novo__month-label"
    );

    var partesMesLayoutFinanceiro = periodoFinanceiro.split("-");

    var dataMesLayoutFinanceiro = new Date(
        Number(partesMesLayoutFinanceiro[0]),
        Number(partesMesLayoutFinanceiro[1]) - 1,
        1,
        12
    );

    var nomeMesLayoutFinanceiro =
        dataMesLayoutFinanceiro.toLocaleDateString(
            "pt-BR",
            { month: "long" }
        );

    rotuloMesFinanceiro.textContent =
        nomeMesLayoutFinanceiro.charAt(0).toLocaleUpperCase("pt-BR") +
        nomeMesLayoutFinanceiro.slice(1);

    manager.financeiroMonthLabel = rotuloMesFinanceiro;

    var setaMesFinanceiro = elemento(
        "span",
        "financeiro-layout-novo__month-chevron"
    );

    setaMesFinanceiro.setAttribute("aria-hidden", "true");

    manager.filterSelect.classList.add(
        "financeiro-layout-novo__month-select"
    );

    manager.filterSelect.setAttribute(
        "aria-label",
        "Selecionar mês do Financeiro"
    );

    mesLayoutFinanceiro.appendChild(rotuloMesFinanceiro);
    mesLayoutFinanceiro.appendChild(setaMesFinanceiro);
    mesLayoutFinanceiro.appendChild(manager.filterSelect);

    acoesLayoutFinanceiro.appendChild(mesLayoutFinanceiro);

    cabecalhoFinanceiro.appendChild(tituloLayoutFinanceiro);
    cabecalhoFinanceiro.appendChild(acoesLayoutFinanceiro);

    manager.financeiroLayout.appendChild(cabecalhoFinanceiro);

    // ÁREA INTERNA DO FORMULÁRIO
    manager.financeiroBody = elemento(
        "div",
        "financeiro-layout-novo__body"
    );

    manager.financeiroBody.setAttribute(
        "aria-label",
        "Campos do formulário financeiro"
    );

    manager.financeiroLayout.appendChild(
        manager.financeiroBody
    );

    // PRIMEIRA LINHA — DESPESA E VALOR
    var linhaPrincipalFinanceiro = elemento(
        "div",
        "financeiro-layout-novo__row-principal"
    );

    // CAMPO DESPESA
    var campoDespesaVisual = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--despesa"
    );

    var labelDespesaVisual = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Despesa"
    );

    var inputDespesaVisual = document.createElement("input");
    inputDespesaVisual.type = "text";
    inputDespesaVisual.id = "financeiro-despesa-visual";
    inputDespesaVisual.name = "titulo";
    inputDespesaVisual.dataset.field = "titulo";
    inputDespesaVisual.placeholder = "Nome da despesa";
    inputDespesaVisual.maxLength = 160;
    inputDespesaVisual.required = true;

    labelDespesaVisual.htmlFor = inputDespesaVisual.id;

    campoDespesaVisual.appendChild(labelDespesaVisual);
    campoDespesaVisual.appendChild(inputDespesaVisual);

    // CAMPO VALOR
    var campoValorVisual = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--valor"
    );

    var labelValorVisual = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Valor"
    );

    var inputValorVisual = document.createElement("input");
    inputValorVisual.type = "text";
    inputValorVisual.id = "financeiro-valor-visual";
    inputValorVisual.name = "valor";
    inputValorVisual.dataset.field = "valor";
    inputValorVisual.placeholder = "R$ 0,00";
    inputValorVisual.inputMode = "decimal";
    inputValorVisual.required = true;

    labelValorVisual.htmlFor = inputValorVisual.id;

    campoValorVisual.appendChild(labelValorVisual);
    campoValorVisual.appendChild(inputValorVisual);

    // MONTAGEM DA LINHA
    linhaPrincipalFinanceiro.appendChild(campoDespesaVisual);
    linhaPrincipalFinanceiro.appendChild(campoValorVisual);

    manager.financeiroBody.appendChild(linhaPrincipalFinanceiro);

    // SEGUNDA LINHA — TIPO DE LANÇAMENTO E VENCIMENTO
    var linhaTipoData = elemento(
        "div",
        "financeiro-layout-novo__row-tipo-data"
    );

    // CAMPO TIPO DE LANÇAMENTO
    var campoTipo = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--tipo"
    );

    var labelTipo = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Tipo de lançamento"
    );
var seletorTipo = document.createElement("select");
seletorTipo.name = "tipoLancamento";
seletorTipo.dataset.field = "tipoLancamento";
seletorTipo.required = true;
seletorTipo.id = "financeiro-tipo-lancamento-visual";
seletorTipo.className = "financeiro-layout-novo__select";

[
    { value: "avista", label: "Único" },
    { value: "mensal", label: "Fixo" },
    { value: "parcelado", label: "Parcelado" }
].forEach(function (opcao) {
    var option = document.createElement("option");
    option.value = opcao.value;
    option.textContent = opcao.label;
    seletorTipo.appendChild(option);
});

seletorTipo.value = "mensal";

// CONTROLE DA QUANTIDADE DE PARCELAS
var quantidadeParcelasFinanceiro = null;
var ultimoTipoLancamentoFinanceiro = seletorTipo.value;

    // DIÁLOGO PERSONALIZADO — QUANTIDADE DE PARCELAS
    var dialogoQuantidadeParcelas = elemento(
        "dialog",
        "financeiro-parcelas-dialog"
    );

    dialogoQuantidadeParcelas.setAttribute(
        "aria-label",
        "Quantidade de parcelas"
    );

    dialogoQuantidadeParcelas.style.cssText = [
        "position:fixed",
        "top:50%",
        "left:50%",
        "transform:translate(-50%,-50%)",
        "margin:0",
        "box-sizing:border-box",
        "width:min(320px,calc(100vw - 36px))",
        "max-width:calc(100vw - 36px)",
        "padding:20px",
        "border:1px solid #424653",
        "border-radius:14px",
        "background:#242730",
        "color:#f5f6f8",
        "box-shadow:0 18px 55px rgba(0,0,0,.45)",
        "font-family:inherit"
    ].join(";");

    var formularioQuantidadeParcelas = elemento(
        "form",
        "financeiro-parcelas-dialog__form"
    );
    formularioQuantidadeParcelas.noValidate = true;
    formularioQuantidadeParcelas.style.cssText =
        "display:flex;flex-direction:column;gap:14px;margin:0";

    var labelQuantidadeParcelas = elemento(
        "label",
        "financeiro-parcelas-dialog__label",
        "Quantidade:"
    );
    labelQuantidadeParcelas.style.cssText =
        "display:block;margin:0;color:inherit;font-size:14px;font-weight:600;line-height:1.4";

    var inputQuantidadeParcelas = document.createElement("input");
    inputQuantidadeParcelas.type = "number";
    inputQuantidadeParcelas.min = "2";
    inputQuantidadeParcelas.step = "1";
    inputQuantidadeParcelas.inputMode = "numeric";
    inputQuantidadeParcelas.required = true;
    inputQuantidadeParcelas.id = "financeiro-quantidade-parcelas";
    inputQuantidadeParcelas.setAttribute(
        "aria-label",
        "Quantidade de parcelas"
    );
    inputQuantidadeParcelas.style.cssText = [
        "display:block",
        "box-sizing:border-box",
        "width:100%",
        "height:44px",
        "margin-top:8px",
        "padding:0 12px",
        "border:1px solid #555b69",
        "border-radius:8px",
        "outline:none",
        "background:#171a21",
        "color:#ffffff",
        "font:inherit",
        "font-size:16px"
    ].join(";");

    labelQuantidadeParcelas.appendChild(inputQuantidadeParcelas);

    var erroQuantidadeParcelas = elemento(
        "p",
        "financeiro-parcelas-dialog__error",
        "Informe um número inteiro a partir de 2."
    );
    erroQuantidadeParcelas.hidden = true;
    erroQuantidadeParcelas.setAttribute("role", "alert");
    erroQuantidadeParcelas.style.cssText =
        "margin: -5px 0 0;color:#ff7777;font-size:12px;line-height:1.4";

    var acoesQuantidadeParcelas = elemento(
        "div",
        "financeiro-parcelas-dialog__actions"
    );
    acoesQuantidadeParcelas.style.cssText =
        "display:flex;justify-content:flex-end;gap:8px;margin-top:2px";

    var botaoCancelarParcelas = elemento(
        "button",
        "financeiro-parcelas-dialog__cancel",
        "Cancelar"
    );
    botaoCancelarParcelas.type = "button";
    botaoCancelarParcelas.style.cssText = [
        "min-width:92px",
        "height:40px",
        "padding:0 14px",
        "border:1px solid #555b69",
        "border-radius:8px",
        "background:#343946",
        "color:#f5f6f8",
        "font:inherit",
        "font-size:14px",
        "font-weight:600",
        "cursor:pointer"
    ].join(";");

    var botaoConfirmarParcelas = elemento(
        "button",
        "financeiro-parcelas-dialog__confirm",
        "OK"
    );
    botaoConfirmarParcelas.type = "submit";
    botaoConfirmarParcelas.style.cssText = [
        "min-width:76px",
        "height:40px",
        "padding:0 18px",
        "border:0",
        "border-radius:8px",
        "background:#4778e8",
        "color:#ffffff",
        "font:inherit",
        "font-size:14px",
        "font-weight:700",
        "cursor:pointer"
    ].join(";");

    acoesQuantidadeParcelas.appendChild(botaoCancelarParcelas);
    acoesQuantidadeParcelas.appendChild(botaoConfirmarParcelas);
    formularioQuantidadeParcelas.appendChild(labelQuantidadeParcelas);
    formularioQuantidadeParcelas.appendChild(erroQuantidadeParcelas);
    formularioQuantidadeParcelas.appendChild(acoesQuantidadeParcelas);
    dialogoQuantidadeParcelas.appendChild(formularioQuantidadeParcelas);
    document.body.appendChild(dialogoQuantidadeParcelas);

    var estiloDialogoQuantidadeParcelas = document.createElement("style");
    estiloDialogoQuantidadeParcelas.textContent =
        ".financeiro-parcelas-dialog::backdrop{background:rgba(0,0,0,.62)}" +
        ".financeiro-parcelas-dialog__cancel:hover{background:#424856!important}" +
        ".financeiro-parcelas-dialog__confirm:hover{background:#3769d8!important}";
    document.head.appendChild(estiloDialogoQuantidadeParcelas);

    function abrirDialogoQuantidadeParcelas() {
        inputQuantidadeParcelas.value = quantidadeParcelasFinanceiro !== null
            ? String(quantidadeParcelasFinanceiro)
            : "";
        erroQuantidadeParcelas.hidden = true;

        if (!dialogoQuantidadeParcelas.open) {
            dialogoQuantidadeParcelas.showModal();
        }

        inputQuantidadeParcelas.focus({ preventScroll: true });
        inputQuantidadeParcelas.select();
    }

    function cancelarQuantidadeParcelas() {
        quantidadeParcelasFinanceiro = null;
        seletorTipo.value = ultimoTipoLancamentoFinanceiro;
        erroQuantidadeParcelas.hidden = true;

        if (dialogoQuantidadeParcelas.open) {
            dialogoQuantidadeParcelas.close();
        }
    }

    formularioQuantidadeParcelas.addEventListener("submit", function (evento) {
        evento.preventDefault();

        var valorInformado = inputQuantidadeParcelas.value.trim();
        var quantidadeInformada = Number(valorInformado);

        if (
            !valorInformado ||
            !Number.isSafeInteger(quantidadeInformada) ||
            quantidadeInformada < 2
        ) {
            erroQuantidadeParcelas.hidden = false;
            inputQuantidadeParcelas.focus({ preventScroll: true });
            return;
        }

        quantidadeParcelasFinanceiro = quantidadeInformada;

    inputQuantidadeParcelasVisual.value =
        quantidadeInformada + "x";

    ultimoTipoLancamentoFinanceiro = "parcelado";
    erroQuantidadeParcelas.hidden = true;
    dialogoQuantidadeParcelas.close();
    });

    botaoCancelarParcelas.addEventListener(
        "click",
        cancelarQuantidadeParcelas
    );

    dialogoQuantidadeParcelas.addEventListener("cancel", function () {
        quantidadeParcelasFinanceiro = null;
        seletorTipo.value = ultimoTipoLancamentoFinanceiro;
        erroQuantidadeParcelas.hidden = true;
    });

    seletorTipo.addEventListener("change", function () {
        if (seletorTipo.value === "parcelado") {
            abrirDialogoQuantidadeParcelas();
            return;
        }

        quantidadeParcelasFinanceiro = null;
        ultimoTipoLancamentoFinanceiro = seletorTipo.value;
    });

    dialogoQuantidadeParcelas.addEventListener("close", function () {
        seletorTipo.focus({ preventScroll: true });
    });

    labelTipo.htmlFor = seletorTipo.id;

    campoTipo.appendChild(labelTipo);
    campoTipo.appendChild(seletorTipo);


    manager.financeiroBody.appendChild(linhaTipoData);

    // CAMPO INDEPENDENTE — QUANTIDADE DE PARCELAS
var campoQuantidadeParcelasVisual = elemento(
    "div",
    "financeiro-layout-novo__field financeiro-layout-novo__field--parcelas"
);

var labelQuantidadeParcelasVisual = elemento(
    "label",
    "financeiro-layout-novo__label",
    "Parcelas"
);

var inputQuantidadeParcelasVisual = document.createElement("input");

inputQuantidadeParcelasVisual.type = "text";
inputQuantidadeParcelasVisual.id = "financeiro-quantidade-parcelas-visual";
inputQuantidadeParcelasVisual.readOnly = true;
inputQuantidadeParcelasVisual.placeholder = "";
inputQuantidadeParcelasVisual.setAttribute(
    "aria-label",
    "Quantidade de parcelas"
);

inputQuantidadeParcelasVisual.style.transform = "translateY(-20px)";

labelQuantidadeParcelasVisual.htmlFor =
    inputQuantidadeParcelasVisual.id;

campoQuantidadeParcelasVisual.appendChild(
    labelQuantidadeParcelasVisual
);

campoQuantidadeParcelasVisual.appendChild(
    inputQuantidadeParcelasVisual
);

    // CAMPO VENCIMENTO
var campoVencimento = elemento(
    "div",
    "financeiro-layout-novo__field financeiro-layout-novo__field--vencimento"
);

var labelVencimento = elemento(
    "label",
    "financeiro-layout-novo__label",
    "Vencimento"
);

labelVencimento.style.marginLeft = "22px";

var dataWrap = elemento(
    "div",
    "financeiro-layout-novo__date-wrap"
);

dataWrap.style.position = "relative";
dataWrap.style.width = "120px";
dataWrap.style.marginLeft = "11px";
dataWrap.style.maxWidth = "100%";
dataWrap.style.boxSizing = "border-box";

// TEXTO VISUAL DA DATA
var textoDataVencimento = elemento(
    "span",
    "financeiro-layout-novo__date-display",
    "dd/mm/aa"
);

textoDataVencimento.style.position = "absolute";
textoDataVencimento.style.left = "10px";
textoDataVencimento.style.top = "50%";
textoDataVencimento.style.transform = "translateY(-50%)";
textoDataVencimento.style.color = "#edf5ef";
textoDataVencimento.style.fontSize = "15px";
textoDataVencimento.style.pointerEvents = "none";
textoDataVencimento.style.zIndex = "1";

// CAMPO REAL DA DATA
var inputVencimento = document.createElement("input");

inputVencimento.type = "date";
inputVencimento.id = "financeiro-vencimento-visual";
inputVencimento.name = "data";
inputVencimento.dataset.field = "data";
inputVencimento.className = "financeiro-layout-novo__date";
inputVencimento.required = true;

inputVencimento.style.position = "absolute";
inputVencimento.style.inset = "0";
inputVencimento.style.width = "100%";
inputVencimento.style.height = "100%";
inputVencimento.style.opacity = "0";
inputVencimento.style.cursor = "pointer";
inputVencimento.style.zIndex = "2";

// ÍCONE DO CALENDÁRIO
var iconeCalendario = elemento(
    "span",
    "financeiro-layout-novo__calendar-icon"
);

iconeCalendario.style.position = "absolute";
iconeCalendario.style.right = "10px";
iconeCalendario.style.top = "50%";
iconeCalendario.style.transform = "translateY(-50%)";
iconeCalendario.style.pointerEvents = "none";
iconeCalendario.style.zIndex = "1";

labelVencimento.htmlFor = inputVencimento.id;

// ATUALIZAÇÃO VISUAL
function atualizarDataVencimentoVisual() {
    var partes = inputVencimento.value.split("-");

    textoDataVencimento.textContent = partes.length === 3
        ? partes[2] + "/" + partes[1] + "/" + partes[0].slice(-2)
        : "dd/mm/aa";
}

inputVencimento.addEventListener(
    "change",
    atualizarDataVencimentoVisual
);

dataWrap.appendChild(textoDataVencimento);
dataWrap.appendChild(iconeCalendario);
dataWrap.appendChild(inputVencimento);

campoVencimento.appendChild(labelVencimento);
campoVencimento.appendChild(dataWrap);

    // AGRUPAMENTO — TIPO DE LANÇAMENTO E PARCELAS

var campoTipoParcelas = elemento(
    "div",
    "financeiro-layout-novo__field financeiro-layout-novo__field--tipo-parcelas"
);

var linhaCamposTipoParcelas = elemento(
    "div",
    "financeiro-layout-novo__row-tipo-parcelas"
);

// Retira os títulos individuais dos campos
campoTipo.removeChild(labelTipo);
campoQuantidadeParcelasVisual.removeChild(
    labelQuantidadeParcelasVisual
);

// Usa o título Tipo de lançamento para os dois campos
campoTipoParcelas.appendChild(labelTipo);

campoTipoParcelas.style.display = "flex";
campoTipoParcelas.style.flexDirection = "column";
campoTipoParcelas.style.alignItems = "stretch";

labelTipo.style.display = "block";
labelTipo.style.width = "100%";
labelTipo.style.textAlign = "left";
labelTipo.style.transform = "translateY(-20px)";

// Organiza o seletor e a quantidade lado a lado
linhaCamposTipoParcelas.style.display = "grid";
linhaCamposTipoParcelas.style.gridTemplateColumns =
    "minmax(0, 1fr) 54px";

linhaCamposTipoParcelas.style.gap = "6px";

linhaCamposTipoParcelas.appendChild(campoTipo);
linhaCamposTipoParcelas.appendChild(campoQuantidadeParcelasVisual);

campoTipoParcelas.appendChild(linhaCamposTipoParcelas);
campoTipoParcelas.style.minWidth = "0";

// MONTAGEM DA LINHA — TIPO/PARCELAS E VENCIMENTO

linhaTipoData.style.display = "grid";

linhaTipoData.style.gridTemplateColumns =
    "minmax(0, 1.4fr) minmax(112px, 1fr)";

linhaTipoData.style.gap = "8px";

linhaTipoData.appendChild(campoTipoParcelas);
linhaTipoData.appendChild(campoVencimento);

manager.financeiroBody.appendChild(linhaTipoData);

    // CAMPO DESCRIÇÃO
    var campoDescricao = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--descricao"
    );

    var labelDescricao = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Descrição"
    );

    var textareaDescricao = document.createElement("textarea");

    textareaDescricao.id = "financeiro-descricao-visual";
    textareaDescricao.className = "financeiro-layout-novo__textarea";
    textareaDescricao.placeholder = "Adicione um comentário...";
    textareaDescricao.name = "descricao";
    textareaDescricao.dataset.field = "descricao";
    textareaDescricao.maxLength = 2000;

    labelDescricao.htmlFor = textareaDescricao.id;

    campoDescricao.appendChild(labelDescricao);
    campoDescricao.appendChild(textareaDescricao);

    manager.financeiroBody.appendChild(campoDescricao);

    // CAMPO DE PRIORIDADE
    var prioridadeVisual = elemento(
        "label",
        "financeiro-layout-novo__priority"
    );

    var checkboxPrioridade = document.createElement("input");
    checkboxPrioridade.type = "checkbox";
    checkboxPrioridade.name = "prioritaria";
    checkboxPrioridade.dataset.field = "prioritaria";
    checkboxPrioridade.id = "financeiro-prioridade-visual";

    var textoPrioridade = elemento(
        "span",
        "financeiro-layout-novo__priority-label",
        "Marca como prioridade?"
    );

    prioridadeVisual.appendChild(checkboxPrioridade);
    prioridadeVisual.appendChild(textoPrioridade);

    manager.financeiroBody.appendChild(prioridadeVisual);

    // BOTÃO SALVAR — PRÉVIA VISUAL
    var botaoSalvarVisual = elemento(
        "button",
        "financeiro-layout-novo__save"
    );

    botaoSalvarVisual.type = "button";
botaoSalvarVisual.disabled = false;

botaoSalvarVisual.setAttribute(
    "aria-label",
    "Salvar registro financeiro"
);

// EVENTO DE SALVAMENTO
botaoSalvarVisual.addEventListener("click", function () {

    var camposObrigatorios = [
        inputDespesaVisual,
        inputValorVisual,
        seletorTipo,
        inputVencimento
    ];

    for (var i = 0; i < camposObrigatorios.length; i++) {
        if (!camposObrigatorios[i].reportValidity()) {
            return;
        }
    }

    if (
        seletorTipo.value === "parcelado" &&
        (!Number.isSafeInteger(quantidadeParcelasFinanceiro) ||
            quantidadeParcelasFinanceiro < 2)
    ) {
        atribuirStatus(
            manager,
            "Informe a quantidade de parcelas antes de salvar.",
            "erro"
        );
        return;
    }

    try {

        var dados = {
    tipo: "despesa",
    titulo: inputDespesaVisual.value.trim(),
    descricao: textareaDescricao.value.trim(),
    valorCentavos: converterMoeda(inputValorVisual.value),
    data: inputVencimento.value,
    tipoLancamento: seletorTipo.value,
    quantidadeParcelas: seletorTipo.value === "parcelado"
        ? quantidadeParcelasFinanceiro
        : null,
    prioritaria: checkboxPrioridade.checked
};

        var registrosAtuais = escopo.CheckData.listar("financeiro");

var idEdicao = manager.financeiroEditingId;

var registroEmEdicao = idEdicao
    ? registrosAtuais.find(function (registro) {
        return registro.id === idEdicao;
    })
    : null;

if (idEdicao && !registroEmEdicao) {
    throw new Error("Este registro não existe mais.");
}

var duplicado = registrosAtuais.some(function (registro) {
    return registro.id !== idEdicao &&
        registro.tipo === dados.tipo &&
        registro.tipoLancamento === dados.tipoLancamento &&
        registro.data === dados.data &&
        registro.valorCentavos === dados.valorCentavos &&
        registro.titulo.toLocaleLowerCase("pt-BR") ===
            dados.titulo.toLocaleLowerCase("pt-BR");
});

if (duplicado) {
    if (!escopo.confirm(
        "Já existe um lançamento com os mesmos dados. Deseja cadastrá-lo mesmo assim?"
    )) {
        return;
    }
}

if (idEdicao) {

    escopo.CheckData.atualizar(
        "financeiro",
        idEdicao,
        dados
    );

} else {

    escopo.CheckData.adicionar(
        "financeiro",
        dados
    );

}

manager.financeiroEditingId = null;

manager.financeiroNovoDialog.close();

        // LIMPAR CAMPOS APÓS SALVAR
        inputDespesaVisual.value = "";
        inputValorVisual.value = "";
        seletorTipo.value = "mensal";
        quantidadeParcelasFinanceiro = null;
        ultimoTipoLancamentoFinanceiro = seletorTipo.value;
        inputVencimento.value = "";
        textareaDescricao.value = "";
        checkboxPrioridade.checked = false;

        atribuirStatus(manager, "Registro salvo.", "sucesso");

    } catch (erro) {

        atribuirStatus(manager, erro.message, "erro");

    }

    });

    // ÍCONE DE SALVAR
    var iconeSalvarVisual = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );

    iconeSalvarVisual.setAttribute("viewBox", "0 0 24 24");
    iconeSalvarVisual.setAttribute("width", "24");
    iconeSalvarVisual.setAttribute("height", "24");
    iconeSalvarVisual.setAttribute("fill", "none");
    iconeSalvarVisual.setAttribute("stroke", "currentColor");
    iconeSalvarVisual.setAttribute("stroke-width", "1.8");
    iconeSalvarVisual.setAttribute("stroke-linecap", "round");
    iconeSalvarVisual.setAttribute("stroke-linejoin", "round");
    iconeSalvarVisual.setAttribute("aria-hidden", "true");

    var caminhoSalvarVisual = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
    );

    caminhoSalvarVisual.setAttribute(
        "d",
        "M4 3h13l4 4v14H3V3h1zm3 0v6h10V3M7 21v-8h10v8"
    );

    iconeSalvarVisual.appendChild(caminhoSalvarVisual);

    // TEXTO
    var textoSalvarVisual = elemento(
        "span",
        "financeiro-layout-novo__save-label",
        "Salvar"
    );

// AÇÕES DO FORMULÁRIO
var acoesFinanceiro = elemento(
    "div",
    "financeiro-layout-novo__footer-actions"
);

// BOTÃO SALVAR
botaoSalvarVisual.appendChild(iconeSalvarVisual);
botaoSalvarVisual.appendChild(textoSalvarVisual);
acoesFinanceiro.appendChild(botaoSalvarVisual);

// BOTÃO CANCELAR
var botaoCancelarVisual = elemento(
    "button",
    "financeiro-layout-novo__cancel",
    "Cancelar"
);

botaoCancelarVisual.type = "button";

botaoCancelarVisual.setAttribute(
    "aria-label",
    "Cancelar preenchimento do formulário financeiro"
);

botaoCancelarVisual.addEventListener("click", function () {

    manager.financeiroEditingId = null;

    inputDespesaVisual.value = "";
    inputValorVisual.value = "";

    seletorTipo.value = "mensal";

    quantidadeParcelasFinanceiro = null;
    inputQuantidadeParcelas.value = "";
    inputQuantidadeParcelasVisual.value = "";

    ultimoTipoLancamentoFinanceiro = seletorTipo.value;

    inputVencimento.value = "";
    textareaDescricao.value = "";
    checkboxPrioridade.checked = false;

    atribuirStatus(manager, "", "");

    manager.financeiroNovoDialog.close();

});

acoesFinanceiro.appendChild(botaoCancelarVisual);

manager.financeiroBody.appendChild(acoesFinanceiro);

manager.financeiroNovoDialog.appendChild(
    manager.financeiroLayout
);

// ABRIR O NOVO CADASTRO DIRETAMENTE NO PAINEL FINANCEIRO
manager.abrirNovoRegistroFinanceiro = function (data) {

    manager.onlyReceipts = false;
    manager.financeiroEditingId = null;

    inputDespesaVisual.value = "";
    inputValorVisual.value = "";

    seletorTipo.value = "mensal";

    quantidadeParcelasFinanceiro = null;
    inputQuantidadeParcelas.value = "";
    inputQuantidadeParcelasVisual.value = "";

    ultimoTipoLancamentoFinanceiro = seletorTipo.value;

    inputVencimento.value = data || dataFinanceiroHoje;
    textareaDescricao.value = "";
    checkboxPrioridade.checked = false;

    atribuirStatus(manager, "", "");

    // Preservar os estilos dos campos após retirar o diálogo
    // da estrutura oculta de Meus Planos.
    manager.financeiroNovoDialog.classList.add("check-module-panel");

    // Colocar o diálogo diretamente no documento principal.
    if (manager.financeiroNovoDialog.parentElement !== document.body) {
        document.body.appendChild(manager.financeiroNovoDialog);
    }

    manager.financeiroNovoDialog.showModal();

    inputDespesaVisual.focus({ preventScroll: true });
};

raiz.appendChild(manager.financeiroNovoDialog);
}

raiz.appendChild(manager.status);
painel.appendChild(raiz);

manager.status = raiz.querySelector(".check-module-feedback");
manager.render = function () {
    var registros;
    try {
        registros = escopo.CheckData.listar(configuracao.id);
    } catch (erro) {
        limpar(manager.list);
        manager.empty.hidden = true;
        configuracao.renderSummary(manager.summary, [], manager.filter, erro);
        atribuirStatus(manager, erro.message, "erro");
        return;
    }
    if (manager.filterSelect) manager.filterSelect.value = manager.filter;
    var filtrados = configuracao.filterRecords(
        registros,
        manager.filter,
        manager.onlyReceipts
    );
    filtrados.sort(configuracao.sort);
    limpar(manager.list);
    filtrados.forEach(function (registro) {
        manager.list.appendChild(
            configuracao.renderItem(registro, manager)
        );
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
            manager.form.reset();
manager.form.hidden = true;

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
        };

        manager.openForm = function (registro, opcoes) {
            opcoes = opcoes || {};
            manager.onlyReceipts = false;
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
            manager.form.elements.tipo.disabled = receitaExtra;

            if (campoDescricao) campoDescricao.hidden = receitaExtra;
            if (campoPrioridade) campoPrioridade.hidden = receitaExtra;
            if (campoComprovante) campoComprovante.hidden = receitaExtra;
            if (campoPago) campoPago.hidden = receitaExtra;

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
            }
            if (configuracao.updateForm) {
                configuracao.updateForm(manager.form, registro);
            }
            manager.form.hidden = false;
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
            if (!manager.form.reportValidity()) return;
            manager.submitButton.disabled = true;
            atribuirStatus(manager, "Salvando…", "");
            try {
                var registrosAtuais = escopo.CheckData.listar(configuracao.id);
                var existente = manager.editingId
                    ? registrosAtuais.find(function (item) {
                        return item.id === manager.editingId;
                    })
                    : null;
                if (manager.editingId && !existente) {
                    throw new Error("Este registro foi removido em outra sessão.");
                }
                var dados = await configuracao.prepareForm(
                    manager.form,
                    existente
                );
                if (manager.editingId) {
                    escopo.CheckData.atualizar(
                        configuracao.id,
                        manager.editingId,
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
                    escopo.CheckData.adicionar(configuracao.id, dados);
                }
                manager.closeForm();
                manager.render();
                atribuirStatus(manager, "Registro salvo.", "sucesso");
            } catch (erro) {
                atribuirStatus(manager, erro.message, "erro");
            } finally {
                manager.submitButton.disabled = false;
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
        registro.tipo === "despesa"
    ) {
        manager.financeiroEditingId = registro.id;

        inputDespesaVisual.value = registro.titulo || "";

        inputValorVisual.value =
            typeof registro.valorCentavos === "number"
                ? (registro.valorCentavos / 100)
                    .toFixed(2)
                    .replace(".", ",")
                : "";

        seletorTipo.value = [
            "avista",
            "mensal",
            "parcelado"
        ].indexOf(registro.tipoLancamento) !== -1
            ? registro.tipoLancamento
            : "mensal";

            // RECUPERAR A QUANTIDADE DE PARCELAS
        quantidadeParcelasFinanceiro =
            Number.isSafeInteger(registro.quantidadeParcelas)
                ? registro.quantidadeParcelas
                : null;

        ultimoTipoLancamentoFinanceiro = seletorTipo.value;

        inputVencimento.value = registro.data || "";
        textareaDescricao.value = registro.descricao || "";
        checkboxPrioridade.checked = Boolean(registro.prioritaria);

        atribuirStatus(manager, "Despesa carregada para edição.", "sucesso");

        manager.financeiroNovoDialog.showModal();

            inputDespesaVisual.focus({ preventScroll: true });

                } else {
                    manager.openForm(registro);
                }

            } else if (acao === "excluir") {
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

    function formatarPeriodo(periodo) {
        var partes = periodo.split("-");
        var data = new Date(Number(partes[0]), Number(partes[1]) - 1, 1, 12);
        return data.toLocaleDateString("pt-BR", {
            month: "long",
            year: "numeric"
        });
    }

    function registrosDoMes(registros, periodo) {
        return registros.filter(function (registro) {
            return registro.data.slice(0, 7) === periodo;
        });
    }

    function calcularResumoFinanceiro(registros, periodo) {
    var hoje = dataISO(new Date());

    // Registros do mês selecionado
    var mes = registrosDoMes(registros, periodo);

    // Despesas do mês selecionado
    var saidas = mes.filter(function (item) {
        return item.tipo !== "receita";
    });

    // Todas as despesas, independentemente do mês
    var saidasTodas = registros.filter(function (item) {
        return item.tipo !== "receita";
    });

    var receitas = mes.filter(function (item) {
        return item.tipo === "receita";
    });

    var pagas = saidas.filter(function (item) {
        return item.pago;
    });

    var pendentes = saidas.filter(function (item) {
        return !item.pago;
    });

    // Contas vencidas de todos os meses
    var atrasadas = saidasTodas.filter(function (item) {
        return !item.pago && item.data < hoje;
    });

    var prioridade = saidas.filter(function (item) {
        return item.prioritaria;
    }).sort(function (a, b) {
        return a.data.localeCompare(b.data);
    })[0] || null;

    function somar(itens) {
        return itens.reduce(function (total, item) {
            return total + item.valorCentavos;
        }, 0);
    }

    return {
        receitas: somar(receitas),
        rendaDisponivel: somar(receitas.filter(function (item) {
            return item.pago;
        })),
        despesas: somar(saidas),
        pagas: somar(pagas),
        pendentes: somar(pendentes),
        saldo: somar(receitas) - somar(saidas),
        atrasadas: atrasadas,
        totalSaidas: saidasTodas.length,
        valorAtrasado: somar(atrasadas),
        saidas: saidas,
        prioridade: prioridade,
        progresso: saidas.length
            ? Math.round((pagas.length / saidas.length) * 100)
            : 0
    };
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
            return;
        }
        var resumo = calcularResumoFinanceiro(registros, periodo);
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
            campoValor.textContent = formatarMoeda(item[1]);
        }
    });
}
        var barraFinanceira = container.parentElement.querySelector(
    ".estudo-progresso"
);

if (barraFinanceira) {
    barraFinanceira.setAttribute(
        "aria-valuenow",
        String(resumo.progresso)
    );

    var preenchimento = barraFinanceira.querySelector(
        ".estudo-progresso-preenchimento"
    );

    var percentual = barraFinanceira.querySelector(
        ".estudo-progresso-percentual"
    );

    if (preenchimento) {
        preenchimento.style.width = resumo.progresso + "%";
    }

    if (percentual) {
        percentual.textContent = resumo.progresso + "%";
    }
    }
        if (resumo.atrasadas.length) {
            container.appendChild(elemento(
                "p",
                "check-module-overdue",
                resumo.atrasadas.length + " conta(s) atrasada(s) em " +
                    resumo.totalSaidas + " — " + formatarMoeda(resumo.valorAtrasado)
            ));
        }
    }

    function criarLinkComprovante(comprovante) {
        var link = elemento("a", "check-receipt-link", "Baixar comprovante");
        link.href = comprovante.dados;
        link.download = comprovante.nome.replace(/[\\/:*?"<>|]/g, "_");
        link.rel = "noopener";
        return link;
    }

    function criarRegistroFinanceiro(registro, manager) {
        var hoje = dataISO(new Date());
        var artigo = elemento("article", "check-record check-financial-record");
        artigo.dataset.recordId = registro.id;
        var cabecalho = elemento("header", "check-record-header");
        var titulo = elemento("h3", "", registro.titulo);
        var estado = registro.tipo === "receita"
            ? (registro.pago ? "Recebida" : "Prevista")
            : (registro.pago ? "Paga" :
                (registro.data < hoje ? "Atrasada" : "Pendente"));
        cabecalho.appendChild(titulo);
        cabecalho.appendChild(elemento("span", "check-record-state", estado));
        artigo.appendChild(cabecalho);
        artigo.appendChild(elemento(
            "p",
            "check-record-meta",
            registro.tipo.charAt(0).toUpperCase() + registro.tipo.slice(1) +
                " · " + formatarData(registro.data)
        ));
        artigo.appendChild(elemento(
            "strong",
            "check-record-amount",
            formatarMoeda(registro.valorCentavos)
        ));
        if (registro.descricao) {
            artigo.appendChild(elemento("p", "check-record-description", registro.descricao));
        }
        if (registro.prioritaria) {
            artigo.appendChild(elemento("span", "check-record-priority", "Conta Prioritária"));
        }
        if (registro.comprovante) {
            var recibo = elemento("div", "check-record-receipt");
            recibo.appendChild(criarLinkComprovante(registro.comprovante));
            var removerComprovante = criarBotao(
                "Remover comprovante",
                "check-record-action",
                null
            );
            removerComprovante.dataset.checkAction = "remover-comprovante";
            recibo.appendChild(removerComprovante);
            artigo.appendChild(recibo);
        } else {
            artigo.appendChild(elemento(
                "p",
                "check-record-receipt-empty",
                "Sem comprovante"
            ));
        }

        var acoes = elemento("div", "check-record-actions");
        if (registro.tipo !== "receita") {
            acoes.appendChild(criarBotao(
                registro.pago ? "Marcar pendente" : "Marcar paga",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-pagamento";
            acoes.appendChild(criarBotao(
                registro.prioritaria ? "Remover prioridade" : "Marcar prioritária",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-prioridade";
        } else {
            acoes.appendChild(criarBotao(
                registro.pago ? "Marcar não recebida" : "Marcar recebida",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-pagamento";
        }
        acoes.appendChild(criarBotao("Editar", "check-record-action", null));
        acoes.lastElementChild.dataset.checkAction = "editar";
        acoes.appendChild(criarBotao("Excluir", "check-record-action check-record-delete", null));
        acoes.lastElementChild.dataset.checkAction = "excluir";
        artigo.appendChild(acoes);
        return artigo;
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
                data: dataFinanceiroHoje,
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
            form.elements.data.value = dados.data || dataFinanceiroHoje;
            form.elements.pago.checked = Boolean(dados.pago);
            form.elements.prioritaria.checked = Boolean(dados.prioritaria);
        },
        prepareForm: async function (form, existente) {
            var valorCentavos = converterMoeda(form.elements.valor.value);
            var comprovante = existente ? existente.comprovante : null;
            if (form.elements.removerComprovante.checked) comprovante = null;
            var arquivo = form.elements.arquivoComprovante.files[0];
            if (arquivo) comprovante = await lerArquivoComprovante(arquivo);
            return {
                tipo: form.elements.tipo.value,
                receitaExtra: form.dataset.receitaExtra === "true",
                titulo: form.elements.titulo.value,
                descricao: form.elements.descricao.value,
                valorCentavos: valorCentavos,
                data: form.elements.data.value,
                pago: form.elements.pago.checked,
                prioritaria: form.elements.tipo.value !== "receita" &&
                    form.elements.prioritaria.checked,
                comprovante: comprovante
            };
        },
        filterRecords: function (registros, periodo, apenasComprovantes) {
            return registros.filter(function (registro) {
                return registro.data.slice(0, 7) === periodo &&
                    (!apenasComprovantes ||
                        (Boolean(registro.comprovante) && registro.pago));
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
            if (acao === "alternar-pagamento") {
                escopo.CheckData.atualizar("financeiro", registro.id, {
                    pago: !registro.pago
                });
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
    var linha = elemento("li", "financeiro-conta");
    linha.dataset.recordId = registro.id;

    // Ícone e nome
    var nome = elemento("span", "financeiro-conta-nome");
    var icone = elemento("span", "financeiro-conta-icone");
    icone.setAttribute("aria-hidden", "true");

    if (iconeModelo) {
        icone.appendChild(iconeModelo.cloneNode(true));
    }

    nome.appendChild(icone);
    nome.appendChild(
        elemento("span", "financeiro-conta-nome-texto", registro.titulo)
    );

    linha.appendChild(nome);

    // Vencimento e data curta
    var vencimento = elemento("span", "financeiro-conta-vencimento");

    vencimento.appendChild(
        elemento("span", "financeiro-conta-vencimento-rotulo", "Vencimento:")
    );

    var partesData = String(registro.data || "").split("-");

    var dataCurta = partesData.length === 3
        ? partesData[2] + "/" + partesData[1] + "/" + partesData[0].slice(-2)
        : formatarData(registro.data);

    var tempo = elemento(
        "time",
        "financeiro-conta-data",
        dataCurta
    );

    tempo.dateTime = registro.data;
    vencimento.appendChild(tempo);

    linha.appendChild(vencimento);

    // Valor separado para preservar a formatação original
    var valorFormatado = formatarMoeda(registro.valorCentavos)
        .replace(/^R\$\s*/u, "");

    var indiceDecimal = valorFormatado.lastIndexOf(",");

    var valorInteiro = indiceDecimal >= 0
        ? valorFormatado.slice(0, indiceDecimal)
        : valorFormatado;

    var valorDecimal = indiceDecimal >= 0
        ? valorFormatado.slice(indiceDecimal)
        : ",00";

    var valor = elemento("strong", "financeiro-conta-valor");

    valor.appendChild(
        elemento("span", "financeiro-valor-prefixo", "R$")
    );

    valor.appendChild(
        elemento("span", "financeiro-valor-inteiro", valorInteiro)
    );

    valor.appendChild(
        elemento("span", "financeiro-valor-decimal", valorDecimal)
    );

    linha.appendChild(valor);

    return linha;
}

    function criarDespesaDoDia(registro) {
    var artigo = elemento(
        "article",
        "compromisso-evento financeiro-despesa-preenchida"
    );

    artigo.dataset.recordId = registro.id;

    // CABEÇALHO — PRESERVAR OS ÍCONES ORIGINAIS
    var cabecalho = elemento(
        "header",
        "compromisso-evento-cabecalho"
    );

    if (iconeDespesaHojeModelo) {
        cabecalho.appendChild(
            iconeDespesaHojeModelo.cloneNode(true)
        );
    }

    var alfinete = elemento("span", "compromisso-fixar");
    alfinete.setAttribute("aria-hidden", "true");

    if (iconeFixarHojeModelo) {
        alfinete.appendChild(
            iconeFixarHojeModelo.cloneNode(true)
        );
    }

    cabecalho.appendChild(alfinete);
    artigo.appendChild(cabecalho);

    // TIPO DE LANÇAMENTO
    var tiposLancamento = {
        avista: "À vista (único)",
        mensal: "Mensal (fixo)",
        parcelado: "Parcelado"
    };

    var tipoLancamento =
        tiposLancamento[registro.tipoLancamento] || "Não informado";

    // QUATRO CAMPOS DO CONTAINER
    var dados = elemento("div", "compromisso-evento-dados");

    var campos = [
        {
            rotulo: "Despesa",
            valor: registro.titulo || "—"
        },
        {
            rotulo: "Vencimento",
            valor: formatarData(registro.data)
        },
        {
            rotulo: "Modo de Pagamento",
            valor: tipoLancamento
        },
        {
            rotulo: "Valor",
            valor: formatarMoeda(registro.valorCentavos)
        }
    ];

    campos.forEach(function (item) {
        var campo = elemento(
            "div",
            "compromisso-evento-dado campo-extra-mobile"
        );

        campo.appendChild(
            elemento("span", "", item.rotulo)
        );

        campo.appendChild(
            elemento("strong", "", item.valor)
        );

        dados.appendChild(campo);
    });

    artigo.appendChild(dados);

    return artigo;
}

    function criarDespesaVaziaDoDia(indice) {
        var artigo = elemento("article", "compromisso-evento financeiro-despesa-vazia");
        artigo.setAttribute("aria-hidden", "true");
        artigo.dataset.slot = String(indice);

        var cabecalho = elemento("header", "compromisso-evento-cabecalho");
        if (iconeDespesaHojeModelo) {
            cabecalho.appendChild(iconeDespesaHojeModelo.cloneNode(true));
        }
        var alfinete = elemento("span", "compromisso-fixar");
        alfinete.setAttribute("aria-hidden", "true");
        if (iconeFixarHojeModelo) {
            alfinete.appendChild(iconeFixarHojeModelo.cloneNode(true));
        }
        cabecalho.appendChild(alfinete);
        artigo.appendChild(cabecalho);

        var dados = elemento("div", "compromisso-evento-dados");
        ["Despesa", "Vencimento", "Modo de Pagamento", "Valor"].forEach(function (rotulo) {
            var campo = elemento("div", "compromisso-evento-dado campo-extra-mobile");
            campo.appendChild(elemento("span", "", rotulo));
            var valor = elemento("strong", "", "\u00a0");
            valor.setAttribute("aria-hidden", "true");
            campo.appendChild(valor);
            dados.appendChild(campo);
        });
        artigo.appendChild(dados);
        return artigo;
    }

    function nomeDiaFinanceiro(chave) {
        var partes = chave.split("-");
        var selecionada = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]),
            12
        );
        var hoje = new Date();
        hoje.setHours(12, 0, 0, 0);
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

var estadoFinanceiroGeral = null;
    if (dashboardFinanceiro && estadoFinanceiroGeral) {
        estadoFinanceiroGeral.classList.add("check-mobile-finance-featured");
        var cabecalhoFinanceiro = dashboardFinanceiro.querySelector(
            ".financeiro-cabecalho"
        );
        if (cabecalhoFinanceiro) {
            cabecalhoFinanceiro.insertAdjacentElement(
                "afterend",
                estadoFinanceiroGeral
            );
        }
    }

        function sincronizarMesFinanceiro() {
        if (seletorMesInicio && seletorMesInicio.tagName === "SELECT") {
            seletorMesInicio.value = periodoFinanceiro;
        }

        if (financeiro.filterSelect) {
            financeiro.filterSelect.value = periodoFinanceiro;
        }

        if (financeiro.financeiroMonthLabel) {
            var partes = periodoFinanceiro.split("-");

            var data = new Date(
                Number(partes[0]),
                Number(partes[1]) - 1,
                1,
                12
            );

            var nomeMes = data.toLocaleDateString(
                "pt-BR",
                { month: "long" }
            );

            financeiro.financeiroMonthLabel.textContent =
                nomeMes.charAt(0).toLocaleUpperCase("pt-BR") +
                nomeMes.slice(1);
        }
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
            periodoFinanceiro = seletor.value;
            financeiro.filter = periodoFinanceiro;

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
    calendarioDiaInput.value = "";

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
        var filtroAtivo = Boolean(calendarioDiaInput.value);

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
        if (calendarioDiaInput.value) {
            calendarioDiaInput.value = "";
            dataFinanceiroHoje = dataISO(new Date());

            renderizarListaDiaFinanceiro();
            atualizarIconeAcao();

            return;
        }

        abrirSeletorData();
    });

    // SELEÇÃO MANUAL DE UMA DATA
    calendarioDiaInput.addEventListener("change", function () {
        if (!calendarioDiaInput.value) return;

        dataFinanceiroHoje = calendarioDiaInput.value;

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
    var partes = dataFinanceiroHoje.split("-");

    var data = new Date(
        Number(partes[0]),
        Number(partes[1]) - 1,
        Number(partes[2]) + diferenca,
        12
    );

    dataFinanceiroHoje = dataISO(data);

    if (calendarioDiaInput) {
        calendarioDiaInput.value = dataFinanceiroHoje;
    }

    renderizarListaDiaFinanceiro();
}
    
function renderizarListaDiaFinanceiro() {
    if (!listaDia || !headerDia) return;

    // NA PRIMEIRA EXECUÇÃO, MOSTRAR TODAS AS CONTAS
    if (!renderizarListaDiaFinanceiro.inicializada) {
        if (calendarioDiaInput) {
            calendarioDiaInput.value = "";
        }

        renderizarListaDiaFinanceiro.inicializada = true;
    }

    // DATA VAZIA = LISTA COMPLETA
    var dataFiltro = calendarioDiaInput
        ? calendarioDiaInput.value
        : "";

    var botaoDia = headerDia.querySelector(
        ".check-finance-day-label"
    );

    if (botaoDia) {
        botaoDia.textContent = dataFiltro
            ? nomeDiaFinanceiro(dataFiltro)
            : "TODAS";

        botaoDia.setAttribute(
            "aria-label",
            dataFiltro
                ? "Selecionar data: " + formatarData(dataFiltro)
                : "Todas as despesas. Selecionar uma data específica."
        );
    }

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
            criarDespesaVaziaDoDia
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

    function renderizarFinanceiroInicio() {
        if (!dashboardFinanceiro) return;
        var registros;
        try {
            registros = escopo.CheckData.listar("financeiro");
        } catch (erro) {
            if (estadoFinanceiroGeral) estadoFinanceiroGeral.hidden = true;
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
        if (estadoFinanceiroGeral) {
            estadoFinanceiroGeral.hidden = registros.some(function (registro) {
                return registro.tipo === "conta";
            });
        }
        var resumo = calcularResumoFinanceiro(registros, periodoFinanceiro);
        atualizarIndicador(
            ".financeiro-renda-texto",
            formatarMoeda(resumo.rendaDisponivel)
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
                .forEach(function (registro) {
                    listaVencidas.appendChild(
                        criarLinhaConta(registro, iconeContaModelo)
                    );
                });
            criarEstadoVazio(listaVencidas, "Nenhuma conta vencida.", {
                icon: "calendar",
                title: "Nenhuma conta vencida",
                description: "As contas vencidas serão exibidas aqui.",
                variant: "warning"
            });
        }
        renderizarListaDiaFinanceiro();
    }

    function abrirPaginaMeusPlanos(modulo, opcoes) {
        opcoes = opcoes || {};
        var manager = modulos[modulo];
        if (!manager) {
            throw new Error("O módulo " + (nomes[modulo] || modulo) +
                " ainda não foi inicializado.");
        }
        document.body.classList.add("pagina-meus-planos-ativa");
        try {
            escopo.localStorage.setItem("check-pagina-ativa", "meus-planos");
        } catch (erro) {
            atribuirStatus(manager, "Não foi possível guardar a página ativa.", "erro");
        }
        var atalho = document.querySelector(
            '.meus-planos-atalho[aria-label="' + nomes[modulo] + '"]'
        );
        if (!atalho) throw new Error("Atalho do painel " + nomes[modulo] + " não encontrado.");
        atalho.click();
        manager.onlyReceipts = Boolean(opcoes.comprovantes);
        manager.render();
        if (opcoes.abrirFormulario) {
            var opcoesFormulario = {
                data: opcoes.data || dataFinanceiroHoje
            };
            if (opcoes.tipo) opcoesFormulario.tipo = opcoes.tipo;
            manager.openForm(null, opcoesFormulario);
        }
    }

    function criarPlanoNaData(chave) {
        var status = document.querySelector(".check-calendario-status");
        if (!status) return;
        limpar(status);
        status.appendChild(elemento("strong", "", "Criar plano em " + formatarData(chave)));
        var rotulo = elemento("label", "check-calendar-module-select");
        rotulo.appendChild(elemento("span", "", "Módulo"));
        var seletor = elemento("select");
        seletor.setAttribute("aria-label", "Escolher módulo para o plano");
        escopo.CheckData.modulos.forEach(function (modulo) {
            var opcao = elemento("option", "", nomes[modulo]);
            opcao.value = modulo;
            seletor.appendChild(opcao);
        });
        rotulo.appendChild(seletor);
        status.appendChild(rotulo);
        status.appendChild(criarBotao(
            "Continuar",
            "check-calendario-acao",
            function () {
                abrirPaginaMeusPlanos(seletor.value, {
                    abrirFormulario: true,
                    data: chave
                });
            }
        ));
    }

    var app = escopo.CheckApp || {};
    app.abrirModulo = abrirPaginaMeusPlanos;
    app.criarPlanoNaData = criarPlanoNaData;
    app.abrirComprovantes = function () {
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
            financeiro.abrirNovoRegistroFinanceiro(dataFinanceiroHoje);
        });
        }
        var botaoComprovantes = dashboardFinanceiro.querySelector(".botao-comprovantes");
        if (botaoComprovantes) {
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
                } else if (acao === "alternar-pagamento") {
                    escopo.CheckData.atualizar("financeiro", id, {
                        pago: !registro.pago
                    });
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

    document.querySelector("#navegacao-global")
        .addEventListener("click", function (evento) {
            var botao = evento.target.closest(".botao-menu");
            if (!botao || botao.hasAttribute("data-menu-lateral-toggle")) return;
            var rotulo = botao.querySelector(".botao-texto");
            var modulo = rotulo && Object.keys(nomes).find(function (nome) {
                return nomes[nome] === rotulo.textContent.trim();
            });
            if (!modulo || !modulos[modulo]) return;
            try {
                var registros = escopo.CheckData.listar(modulo);
                abrirPaginaMeusPlanos(modulo, {
                    abrirFormulario: registros.length === 0
                });
            } catch (erro) {
                abrirPaginaMeusPlanos(modulo);
                atribuirStatus(modulos[modulo], erro.message, "erro");
            }
        });

    escopo.addEventListener("check:dados-alterados", function (evento) {
        var modulo = evento.detail && evento.detail.modulo;
        if (modulos[modulo]) modulos[modulo].render();
        if (modulo === "financeiro") renderizarFinanceiroInicio();
    });

    if (seletorMesInicio) sincronizarMesFinanceiro();
})(window);

/* ==========================================================
   CHECK APP — MÓDULO DE ESTUDO
========================================================== */
(function configurarModuloEstudo(escopo) {
    "use strict";

    var app = escopo.CheckApp;
    var elemento = app.elemento;
    var criarBotao = app.criarBotao;
    var criarMetrica = app.criarMetrica;
    var dias = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
    var hoje = app.dataISO(new Date());

    function atividades(registros) {
        return registros.filter(function (registro) {
            return registro.tipo === "atividade";
        });
    }

    function resumoEstudo(registros) {
        var lista = atividades(registros);
        var concluidas = lista.filter(function (registro) {
            return registro.concluida;
        }).length;
        return {
            materias: registros.filter(function (registro) {
                return registro.tipo === "assunto";
            }).length,
            atividades: lista.length,
            concluidas: concluidas,
            pendentes: lista.length - concluidas,
            progresso: lista.length
                ? Math.round((concluidas / lista.length) * 100)
                : 0
        };
    }

    function filtrarMesEstudo(registros, periodo) {
        return registros.filter(function (registro) {
            var data = registro.dataPrazo || registro.dataInicio;
            return !data || data.slice(0, 7) === periodo;
        });
    }

    function renderizarResumo(container, registros, periodo, erro) {
        app.limpar(container);
        if (erro) {
            container.appendChild(criarMetrica("Resumo", "Indisponível"));
            return;
        }
        var resumo = resumoEstudo(filtrarMesEstudo(registros, periodo));
        container.appendChild(criarMetrica("Disciplinas", String(resumo.materias)));
        container.appendChild(criarMetrica("Atividades", String(resumo.atividades)));
        container.appendChild(criarMetrica("Concluídas", String(resumo.concluidas)));
        container.appendChild(criarMetrica("Pendentes", String(resumo.pendentes)));
        var progresso = elemento("div", "check-module-progress");
        progresso.setAttribute("role", "progressbar");
        progresso.setAttribute("aria-label", "Progresso das atividades de estudo");
        progresso.setAttribute("aria-valuemin", "0");
        progresso.setAttribute("aria-valuemax", "100");
        progresso.setAttribute("aria-valuenow", String(resumo.progresso));
        var trilho = elemento("span", "check-module-progress-track");
        var preenchimento = elemento("span", "check-module-progress-fill");
        preenchimento.style.width = resumo.progresso + "%";
        trilho.appendChild(preenchimento);
        progresso.appendChild(trilho);
        progresso.appendChild(elemento("strong", "", "Progresso: " + resumo.progresso + "%"));
        container.appendChild(progresso);
    }

    function estadoAtividade(registro) {
        if (registro.tipo === "assunto") return "Disciplina";
        if (registro.concluida) return "Concluída";
        if (registro.dataPrazo && registro.dataPrazo < hoje) return "Atrasada";
        return "Pendente";
    }

    function renderizarRegistro(registro) {
        var artigo = elemento("article", "check-record check-study-record");
        artigo.dataset.recordId = registro.id;
        var cabecalho = elemento("header", "check-record-header");
        cabecalho.appendChild(elemento("h3", "", registro.titulo));
        cabecalho.appendChild(elemento("span", "check-record-state", estadoAtividade(registro)));
        artigo.appendChild(cabecalho);

        if (registro.tipo === "atividade" && registro.assunto) {
            artigo.appendChild(elemento("p", "check-record-meta", "Disciplina: " + registro.assunto));
        }
        var detalhes = [];
        if (registro.dataPrazo) detalhes.push("Prazo: " + app.formatarData(registro.dataPrazo));
        if (registro.dataInicio) detalhes.push("Início: " + app.formatarData(registro.dataInicio));
        if (registro.horario) detalhes.push("Horário: " + registro.horario);
        if (registro.horasDiarias) detalhes.push(registro.horasDiarias + " h/dia");
        if (detalhes.length) {
            artigo.appendChild(elemento("p", "check-record-meta", detalhes.join(" · ")));
        }
        if (registro.dias.length) {
            artigo.appendChild(elemento(
                "p",
                "check-record-meta",
                "Dias: " + registro.dias.map(function (dia) { return dias[dia]; }).join(", ")
            ));
        }
        if (registro.descricao) {
            artigo.appendChild(elemento("p", "check-record-description", registro.descricao));
        }
        if (registro.prioritaria) {
            artigo.appendChild(elemento("span", "check-record-priority", "Prioritária"));
        }

        var acoes = elemento("div", "check-record-actions");
        if (registro.tipo === "atividade") {
            var concluir = criarBotao(
                registro.concluida ? "Marcar pendente" : "Marcar concluída",
                "check-record-action",
                null
            );
            concluir.dataset.checkAction = "alternar-conclusao";
            acoes.appendChild(concluir);
        }
        var editar = criarBotao("Editar", "check-record-action", null);
        editar.dataset.checkAction = "editar";
        acoes.appendChild(editar);
        var excluir = criarBotao("Excluir", "check-record-action check-record-delete", null);
        excluir.dataset.checkAction = "excluir";
        acoes.appendChild(excluir);
        artigo.appendChild(acoes);
        return artigo;
    }

    var estudo = app.criarPainel({
        id: "estudo",
        titulo: "Estudo",
        descricao: "Disciplinas, atividades, prazos e progresso.",
        emptyText: "Nenhuma disciplina ou atividade cadastrada.",
        filtroMensal: true,
        fields: [
            {
                name: "tipo",
                label: "Tipo de registro",
                type: "select",
                required: true,
                options: [
                    { value: "assunto", label: "Disciplina" },
                    { value: "atividade", label: "Atividade" }
                ]
            },
            { name: "titulo", label: "Título", type: "text", required: true, maxLength: 160 },
            { name: "assunto", label: "Disciplina relacionada (obrigatória para atividades)", type: "text", maxLength: 160 },
            { name: "descricao", label: "Descrição", type: "textarea", maxLength: 2000 },
            { name: "dataInicio", label: "Data de início", type: "date" },
            { name: "dataPrazo", label: "Prazo", type: "date" },
            { name: "horario", label: "Horário", type: "time" },
            { name: "horasDiarias", label: "Horas diárias", type: "number", min: "0", max: "24", step: "0.25" },
            {
                name: "dias",
                label: "Dias de estudo",
                type: "weekdays",
                options: dias.map(function (dia, indice) {
                    return { value: indice, label: dia };
                })
            },
            { name: "concluida", label: "Atividade concluída", type: "checkbox" },
            { name: "prioritaria", label: "Marcar como prioridade?", type: "checkbox" }
        ],
        defaults: function () {
            return {
                tipo: "atividade",
                dataInicio: hoje,
                dataPrazo: "",
                horario: "",
                horasDiarias: 0,
                dias: [],
                concluida: false,
                prioritaria: false
            };
        },
        fillForm: function (form, dados) {
            form.elements.tipo.value = dados.tipo || "atividade";
            form.elements.titulo.value = dados.titulo || "";
            form.elements.assunto.value = dados.assunto || "";
            form.elements.descricao.value = dados.descricao || "";
            form.elements.dataInicio.value = dados.dataInicio || "";
            form.elements.dataPrazo.value = dados.dataPrazo || "";
            form.elements.horario.value = dados.horario || "";
            form.elements.horasDiarias.value = String(dados.horasDiarias || 0);
            form.elements.concluida.checked = Boolean(dados.concluida);
            form.elements.prioritaria.checked = Boolean(dados.prioritaria);
            Array.prototype.forEach.call(
                form.querySelectorAll('[name="dias"]'),
                function (checkbox) {
                    checkbox.checked = dados.dias.indexOf(Number(checkbox.value)) !== -1;
                }
            );
        },
        prepareForm: function (form) {
            var tipo = form.elements.tipo.value;
            var assunto = form.elements.assunto.value.trim();
            if (tipo === "atividade" && !assunto) {
                throw new Error("Informe a disciplina relacionada à atividade.");
            }
            return {
                tipo: tipo,
                titulo: form.elements.titulo.value,
                assunto: assunto || (tipo === "assunto" ? form.elements.titulo.value : ""),
                descricao: form.elements.descricao.value,
                dataInicio: form.elements.dataInicio.value,
                dataPrazo: form.elements.dataPrazo.value,
                horario: form.elements.horario.value,
                horasDiarias: Number(form.elements.horasDiarias.value || 0),
                dias: Array.prototype.map.call(
                    form.querySelectorAll('[name="dias"]:checked'),
                    function (checkbox) { return Number(checkbox.value); }
                ),
                concluida: form.elements.concluida.checked,
                prioritaria: form.elements.prioritaria.checked
            };
        },
        filterRecords: function (registros, periodo) {
            return filtrarMesEstudo(registros, periodo);
        },
        sort: function (a, b) {
            if (a.tipo !== b.tipo) return a.tipo === "assunto" ? -1 : 1;
            if (a.prioritaria !== b.prioritaria) return a.prioritaria ? -1 : 1;
            return (a.dataPrazo || "9999-12-31").localeCompare(b.dataPrazo || "9999-12-31") ||
                a.titulo.localeCompare(b.titulo, "pt-BR");
        },
        isDuplicate: function (existente, novo) {
            return existente.tipo === novo.tipo &&
                existente.titulo.toLocaleLowerCase("pt-BR") ===
                    novo.titulo.trim().toLocaleLowerCase("pt-BR") &&
                existente.assunto.toLocaleLowerCase("pt-BR") ===
                    novo.assunto.trim().toLocaleLowerCase("pt-BR") &&
                existente.dataPrazo === novo.dataPrazo;
        },
        renderSummary: renderizarResumo,
        renderItem: renderizarRegistro,
        handleAction: function (acao, registro) {
            if (acao === "alternar-conclusao") {
                escopo.CheckData.atualizar("estudo", registro.id, {
                    concluida: !registro.concluida
                });
            }
        },
        onFilterChange: function (manager) {
            if (manager.filterSelect) seletorMesEstudo.value = manager.filter;
            renderizarInicio();
        }
    });

    function textoOuVazio(no, texto) {
        if (no) no.textContent = texto;
    }

    function renderizarInicio() {
        var cartao = document.querySelector(".card-estudo");
        var lista = cartao && cartao.querySelector("#lista-estudo-atividades");
        if (!cartao || !lista) return;
        var registros;
        var todosRegistros;
        try {
            todosRegistros = escopo.CheckData.listar("estudo");
            registros = filtrarMesEstudo(todosRegistros, estudo.filter);
        } catch (erro) {
            app.limpar(lista);
            var aviso = elemento("p", "check-home-feedback", erro.message);
            aviso.setAttribute("role", "status");
            lista.appendChild(aviso);
            return;
        }

        app.limpar(lista);
        var resumo = resumoEstudo(registros);
        var atividadesEstudo = atividades(registros);
        var semanaVazia = cartao.querySelector(".estudo-semana");
        var estadoPrincipal = cartao.querySelector(".check-study-featured-empty");
        if (!estadoPrincipal) {
            estadoPrincipal = app.criarEstadoVazioMobile({
                icon: "book",
                title: "Nenhum assunto cadastrado",
                description: "Cadastre um assunto, defina seus horários e organize seu cronograma de estudos.",
                actionLabel: "Cadastrar Assunto",
                onAction: function () {
                    app.abrirModulo("estudo", {
                        abrirFormulario: true,
                        tipo: "assunto"
                    });
                }
            });
            estadoPrincipal.classList.add("check-study-featured-empty");
            if (semanaVazia) semanaVazia.insertAdjacentElement("afterend", estadoPrincipal);
        }
        estadoPrincipal.hidden = todosRegistros.some(function (registro) {
            return registro.tipo === "assunto";
        });
        var diasAtivos = Object.create(null);
        var diasPendentes = Object.create(null);
        registros.forEach(function (registro) {
            registro.dias.forEach(function (dia) {
                diasAtivos[dia] = true;
                if (registro.tipo === "atividade" && !registro.concluida) {
                    diasPendentes[dia] = true;
                }
            });
        });

        Array.prototype.forEach.call(
            cartao.querySelectorAll(".estudo-semana-dia"),
            function (item, indice) {
                var indicador = item.querySelector(".estudo-dia-circulo");
                if (!indicador) return;
                indicador.classList.remove("neutro", "pendente", "concluido");
                var estadoDia = diasPendentes[indice]
                    ? "pendente"
                    : (diasAtivos[indice] ? "concluido" : "neutro");
                indicador.classList.add(estadoDia);
                while (indicador.firstChild) {
                    indicador.removeChild(indicador.firstChild);
                }
                var modeloIndicador = estadoDia === "pendente"
                    ? modeloIndicadorEstudoPendente
                    : (estadoDia === "concluido"
                        ? modeloIndicadorEstudoConcluido
                        : null);
                if (modeloIndicador) {
                    indicador.appendChild(modeloIndicador.cloneNode(true));
                }
            }
        );

        var principal = registros.find(function (registro) {
            return registro.prioritaria;
        });
        textoOuVazio(
            cartao.querySelector(".estudo-prioridade-texto"),
            principal ? principal.titulo : "Nenhuma"
        );
        var progresso = cartao.querySelector(".estudo-progresso");
        if (progresso) {
            progresso.setAttribute("aria-valuenow", String(resumo.progresso));
            textoOuVazio(
                progresso.querySelector(".estudo-progresso-percentual"),
                resumo.progresso + "%"
            );
            var preenchimento = progresso.querySelector(".estudo-progresso-preenchimento");
            if (preenchimento) preenchimento.style.width = resumo.progresso + "%";
        }

        var nomesDosDias = Object.keys(diasAtivos)
            .map(Number)
            .sort(function (a, b) { return a - b; });
        var diasLabel = cartao.querySelector(".estudo-dias-lista");
        var pendenciasLabel = cartao.querySelector(".estudo-pendencias-lista");
        if (diasLabel) {
            diasLabel.textContent = nomesDosDias.length
                ? nomesDosDias.map(function (dia) { return dias[dia]; }).join(" / ")
                : "Sem dias";
        }
        if (pendenciasLabel) {
            var pendencias = Object.keys(diasPendentes)
                .map(Number)
                .sort(function (a, b) { return a - b; });
            pendenciasLabel.textContent = pendencias.length
                ? pendencias.map(function (dia) { return dias[dia]; }).join(" / ")
                : "Nenhuma";
        }

        var primeiroRegistro = registros.find(function (registro) {
            return registro.tipo === "assunto";
        }) || atividadesEstudo[0];
        textoOuVazio(
            cartao.querySelector(".estudo-data-inicio .estudo-campo-texto"),
            primeiroRegistro && primeiroRegistro.dataInicio
                ? app.formatarData(primeiroRegistro.dataInicio)
                : "Sem data"
        );
        textoOuVazio(
            cartao.querySelector(".estudo-horario-inicio .estudo-campo-texto"),
            primeiroRegistro && primeiroRegistro.horario
                ? primeiroRegistro.horario
                : "Sem horário"
        );
        textoOuVazio(
            cartao.querySelector(".estudo-horas-diarias .estudo-campo-texto"),
            primeiroRegistro && primeiroRegistro.horasDiarias
                ? primeiroRegistro.horasDiarias + " h"
                : "0 h"
        );

        var iconeModelo = cartao.querySelector(".estudo-atividade-icone");
        var alfineteModelo = cartao.querySelector(".estudo-atividade-alfinete");
        registros.forEach(function (registro) {
            var artigo = elemento("article", "estudo-atividade-card");
            var cabecalho = elemento("header", "estudo-atividade-cabecalho");
            if (iconeModelo) cabecalho.appendChild(iconeModelo.cloneNode(true));
            cabecalho.appendChild(elemento("h3", "", registro.titulo));
            if (registro.prioritaria && alfineteModelo) {
                cabecalho.appendChild(alfineteModelo.cloneNode(true));
            }
            artigo.appendChild(cabecalho);

            var dados = elemento("div", "estudo-atividade-dados");
            [
                ["Tipo", registro.tipo === "assunto" ? "Disciplina" : "Atividade"],
                ["Matéria", registro.assunto || "—"],
                ["Prazo", registro.dataPrazo ? app.formatarData(registro.dataPrazo) : "Sem prazo"],
                ["Início", registro.dataInicio ? app.formatarData(registro.dataInicio) : "—"],
                ["Horário", registro.horario || "—"],
                ["Horas diárias", registro.horasDiarias ? registro.horasDiarias + " h" : "—"],
                ["Dias de estudo", registro.dias.length
                    ? registro.dias.map(function (dia) { return dias[dia]; }).join(" / ")
                    : "—"]
            ].forEach(function (par) {
                var dado = elemento("div", "estudo-atividade-dado");
                dado.appendChild(elemento("span", "", par[0]));
                dado.appendChild(elemento("strong", "", par[1]));
                dados.appendChild(dado);
            });
            var status = elemento("div", "estudo-atividade-dado estudo-atividade-pendencias");
            status.appendChild(elemento("span", "", "Status"));
            status.appendChild(elemento("strong", "", estadoAtividade(registro)));
            dados.appendChild(status);
            artigo.appendChild(dados);
            if (registro.descricao) {
                artigo.appendChild(elemento("p", "check-record-description", registro.descricao));
            }
            lista.appendChild(artigo);
        });
        if (registros.length === 0) {
            app.adicionarEstadoVazioMobile(
                lista,
                {
                    icon: "books",
                    title: todosRegistros.length
                        ? "Nenhum registro neste mês"
                        : "Lista de Assuntos",
                    description: todosRegistros.length
                        ? "Seus assuntos e atividades aparecerão aqui quando houver registros neste período."
                        : "Seus assuntos de estudo aparecerão aqui após o cadastro.",
                    actionLabel: "Adicionar Assunto",
                    onAction: function () {
                        app.abrirModulo("estudo", {
                            abrirFormulario: true,
                            tipo: "assunto"
                        });
                    }
                },
                "Cadastre uma disciplina ou atividade para acompanhar seus estudos."
            );
        }
    }

    var cartaoEstudo = document.querySelector(".card-estudo");
    var modeloIndicadorEstudoConcluido = cartaoEstudo &&
        cartaoEstudo.querySelector(
            ".estudo-semana-dia .estudo-dia-circulo.concluido svg"
        );
    var modeloIndicadorEstudoPendente = cartaoEstudo &&
        cartaoEstudo.querySelector(
            ".estudo-semana-dia .estudo-dia-circulo.pendente svg"
        );
    if (cartaoEstudo) {
        var mesEstudoContainer = cartaoEstudo.querySelector(".estudo-mes-card");
        var seletorMesEstudo = app.criarMesSelect(
            "check-home-month-select",
            "Selecionar mês de estudo"
        );
        if (mesEstudoContainer) {
            app.limpar(mesEstudoContainer);
            mesEstudoContainer.appendChild(seletorMesEstudo);
            seletorMesEstudo.value = estudo.filter;
            seletorMesEstudo.addEventListener("change", function () {
                estudo.filter = seletorMesEstudo.value;
                if (estudo.filterSelect) estudo.filterSelect.value = estudo.filter;
                estudo.render();
                renderizarInicio();
            });
        }
        var adicionar = cartaoEstudo.querySelector(".estudo-botao-adicionar");
        if (adicionar) {
            adicionar.addEventListener("click", function () {
                app.abrirModulo("estudo", { abrirFormulario: true });
            });
        }
        var planejamento = cartaoEstudo.querySelector(".estudo-botao-metas");
        if (planejamento) {
            planejamento.addEventListener("click", function () {
                app.abrirModulo("estudo");
            });
        }
        var detalhes = cartaoEstudo.querySelector(".botao-detalhes");
        if (detalhes) {
            detalhes.setAttribute("role", "button");
            detalhes.setAttribute("tabindex", "0");
            detalhes.addEventListener("click", function () {
                app.abrirModulo("estudo");
            });
            detalhes.addEventListener("keydown", function (evento) {
                if (evento.key === "Enter" || evento.key === " ") {
                    evento.preventDefault();
                    app.abrirModulo("estudo");
                }
            });
        }
    }

    escopo.addEventListener("check:dados-alterados", function (evento) {
        if (evento.detail && evento.detail.modulo === "estudo") renderizarInicio();
    });
    renderizarInicio();
})(window);

/* ==========================================================
   CHECK APP — MÓDULO DE ROTINA
========================================================== */
(function configurarModuloRotina(escopo) {
    "use strict";

    var app = escopo.CheckApp;
    var elemento = app.elemento;
    var criarBotao = app.criarBotao;
    var criarMetrica = app.criarMetrica;
    var dataMaisDias = app.dataMaisDias;
    var hoje = app.dataISO(new Date());
    var dataExibida = hoje;
    var periodoSelecionado = "";
    var seletorMesRotina = null;
    var calendarioRotina = null;

    function calcularResumo(registros) {
        var dia = registros.filter(function (registro) {
            return registro.data === dataExibida &&
                (!periodoSelecionado || registro.periodo === periodoSelecionado);
        });
        return {
            total: registros.length,
            pendentes: registros.filter(function (registro) {
                return !registro.concluida;
            }).length,
            concluidasHoje: dia.filter(function (registro) {
                return registro.concluida;
            }).length,
            totalHoje: dia.length,
            progresso: dia.length
                ? Math.round((dia.filter(function (registro) {
                    return registro.concluida;
                }).length / dia.length) * 100)
                : 0
        };
    }

    function registrosDoMes(registros, periodo) {
        return registros.filter(function (registro) {
            return registro.data.slice(0, 7) === periodo;
        });
    }

    function renderizarResumo(container, registros, periodo, erro) {
        app.limpar(container);
        if (erro) {
            container.appendChild(criarMetrica("Resumo", "Indisponível"));
            return;
        }
        var doMes = registrosDoMes(registros, periodo);
        var concluidas = doMes.filter(function (registro) {
            return registro.concluida;
        }).length;
        var resumo = {
            total: doMes.length,
            pendentes: doMes.length - concluidas,
            concluidas: concluidas,
            progresso: doMes.length
                ? Math.round((concluidas / doMes.length) * 100)
                : 0
        };
        container.appendChild(criarMetrica("Atividades", String(resumo.total)));
        container.appendChild(criarMetrica("Pendentes", String(resumo.pendentes)));
        container.appendChild(criarMetrica("Concluídas", String(resumo.concluidas)));
        container.appendChild(criarMetrica("Progresso do mês", resumo.progresso + "%"));
    }

    function renderizarRegistro(registro) {
        var artigo = elemento("article", "check-record check-routine-record");
        artigo.dataset.recordId = registro.id;
        var cabecalho = elemento("header", "check-record-header");
        cabecalho.appendChild(elemento("h3", "", registro.titulo));
        cabecalho.appendChild(elemento(
            "span",
            "check-record-state",
            registro.concluida ? "Concluída" : "Pendente"
        ));
        artigo.appendChild(cabecalho);
        artigo.appendChild(elemento(
            "p",
            "check-record-meta",
            app.formatarData(registro.data) + " · " + registro.horario +
                " · " + registro.periodo
        ));
        if (registro.descricao) {
            artigo.appendChild(elemento("p", "check-record-description", registro.descricao));
        }
        var acoes = elemento("div", "check-record-actions");
        var concluir = criarBotao(
            registro.concluida ? "Marcar pendente" : "Marcar concluída",
            "check-record-action",
            null
        );
        concluir.dataset.checkAction = "alternar-conclusao";
        acoes.appendChild(concluir);
        var editar = criarBotao("Editar", "check-record-action", null);
        editar.dataset.checkAction = "editar";
        acoes.appendChild(editar);
        var excluir = criarBotao("Excluir", "check-record-action check-record-delete", null);
        excluir.dataset.checkAction = "excluir";
        acoes.appendChild(excluir);
        artigo.appendChild(acoes);
        return artigo;
    }

    var rotina = app.criarPainel({
        id: "rotina",
        titulo: "Rotina",
        descricao: "Atividades diárias organizadas por data e horário.",
        emptyText: "Nenhuma atividade cadastrada neste mês.",
        filtroMensal: true,
        fields: [
            { name: "titulo", label: "Atividade", type: "text", required: true, maxLength: 160 },
            { name: "descricao", label: "Descrição", type: "textarea", maxLength: 2000 },
            { name: "data", label: "Data", type: "date", required: true },
            { name: "horario", label: "Horário", type: "time", required: true },
            {
                name: "periodo",
                label: "Período",
                type: "select",
                required: true,
                options: [
                    { value: "manha", label: "Manhã" },
                    { value: "tarde", label: "Tarde" },
                    { value: "noite", label: "Noite" }
                ]
            },
            { name: "concluida", label: "Atividade concluída", type: "checkbox" }
        ],
        defaults: function () {
            var hora = new Date().getHours();
            return {
                data: dataExibida,
                horario: "09:00",
                periodo: periodoSelecionado ||
                    (hora < 12 ? "manha" : (hora < 18 ? "tarde" : "noite")),
                concluida: false
            };
        },
        fillForm: function (form, dados) {
            form.elements.titulo.value = dados.titulo || "";
            form.elements.descricao.value = dados.descricao || "";
            form.elements.data.value = dados.data || dataExibida;
            form.elements.horario.value = dados.horario || "09:00";
            form.elements.periodo.value = dados.periodo || "manha";
            form.elements.concluida.checked = Boolean(dados.concluida);
        },
        prepareForm: function (form) {
            return {
                titulo: form.elements.titulo.value,
                descricao: form.elements.descricao.value,
                data: form.elements.data.value,
                horario: form.elements.horario.value,
                periodo: form.elements.periodo.value,
                concluida: form.elements.concluida.checked
            };
        },
        filterRecords: function (registros, periodo) {
            return registrosDoMes(registros, periodo);
        },
        sort: function (a, b) {
            return a.data.localeCompare(b.data) ||
                a.horario.localeCompare(b.horario) ||
                a.titulo.localeCompare(b.titulo, "pt-BR");
        },
        isDuplicate: function (existente, novo) {
            return existente.data === novo.data &&
                existente.horario === novo.horario &&
                existente.titulo.toLocaleLowerCase("pt-BR") ===
                    novo.titulo.trim().toLocaleLowerCase("pt-BR");
        },
        renderSummary: renderizarResumo,
        renderItem: renderizarRegistro,
        handleAction: function (acao, registro) {
            if (acao === "alternar-conclusao") {
                escopo.CheckData.atualizar("rotina", registro.id, {
                    concluida: !registro.concluida
                });
            }
        },
        onFilterChange: function (manager) {
            dataExibida = manager.filter + "-01";
            if (seletorMesRotina) seletorMesRotina.value = manager.filter;
            if (calendarioRotina) calendarioRotina.value = dataExibida;
            renderizarInicio();
        }
    });

    function criarLinha(registro, lista) {
        var linha = elemento("div", "rotina-item-horario");
        linha.dataset.recordId = registro.id;
        var atrasada = !registro.concluida &&
            (registro.data < hoje ||
                (registro.data === hoje &&
                    registro.horario < new Date().toTimeString().slice(0, 5)));
        var estado = elemento(
            "span",
            "rotina-status " + (registro.concluida
                ? "rotina-status-ok"
                : "rotina-status-pendente" + (atrasada ? " check-routine-overdue" : ""))
        );
        estado.setAttribute("aria-label", registro.concluida
            ? "Atividade concluída"
            : (atrasada ? "Atividade atrasada" : "Atividade pendente"));
        estado.setAttribute("title", registro.concluida
            ? "Concluída"
            : (atrasada ? "Atrasada" : "Pendente"));
        linha.appendChild(estado);
        var hora = elemento("strong", "rotina-horario", registro.horario);
        linha.appendChild(hora);
        linha.appendChild(elemento("span", "rotina-atividade", registro.titulo));
        var acao = criarBotao(
            registro.concluida ? "Reabrir" : "Concluir",
            "check-dashboard-action",
            null
        );
        acao.dataset.checkAction = "alternar-conclusao";
        acao.setAttribute(
            "aria-label",
            (registro.concluida ? "Reabrir " : "Concluir ") + registro.titulo
        );
        linha.appendChild(acao);
        return linha;
    }

    function isoParaData(valor) {
        var partes = valor.split("-");
        return new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]),
            12
        );
    }

    function alterarDataExibida(data) {
        dataExibida = data;
        rotina.filter = dataExibida.slice(0, 7);
        if (rotina.filterSelect) rotina.filterSelect.value = rotina.filter;
        if (seletorMesRotina) seletorMesRotina.value = rotina.filter;
        if (calendarioRotina) calendarioRotina.value = dataExibida;
        rotina.render();
        renderizarInicio();
    }

    function alternarConclusaoDia(data) {
        var confirmacoes = escopo.CheckData.obterMetadado(
            "rotina",
            "dias-concluidos"
        ) || {};
        if (!confirmacoes || typeof confirmacoes !== "object" || Array.isArray(confirmacoes)) {
            throw new Error("Os registros de conclusão semanal estão inválidos.");
        }
        if (confirmacoes[data] && confirmacoes[data].concluida) {
            delete confirmacoes[data];
        } else {
            var registros = escopo.CheckData.listar("rotina");
            var pendencias = registros.some(function (registro) {
                return registro.data === data && !registro.concluida;
            });
            if (pendencias && !escopo.confirm(
                "Este dia ainda possui tarefas pendentes. Deseja marcá-lo como concluído sem alterar essas tarefas?"
            )) {
                return;
            }
            confirmacoes[data] = {
                concluida: true,
                pendencias: pendencias
            };
        }
        escopo.CheckData.definirMetadado(
            "rotina",
            "dias-concluidos",
            confirmacoes
        );
    }

    function renderizarInicio() {
        var painel = document.querySelector("#painel-rotina");
        if (!painel) return;
        var hojeLista = painel.querySelector("#lista-agenda-hoje");
        var ontemLista = painel.querySelector("#lista-agenda-ontem");
        var pendenciasLista = painel.querySelector("#lista-pendencias-rotina");
        var registros;
        var diasManuais;
        try {
            registros = escopo.CheckData.listar("rotina");
            diasManuais = escopo.CheckData.obterMetadado(
                "rotina",
                "dias-concluidos"
            ) || {};
            if (
                typeof diasManuais !== "object" ||
                Array.isArray(diasManuais)
            ) {
                throw new Error("Os registros de conclusão semanal estão inválidos.");
            }
        } catch (erro) {
            [hojeLista, ontemLista, pendenciasLista].forEach(function (lista) {
                if (!lista) return;
                app.limpar(lista);
                lista.appendChild(elemento("p", "check-home-feedback", erro.message));
            });
            return;
        }

        var ontem = dataMaisDias(dataExibida, -1);
        var hojeRegistros = registros.filter(function (registro) {
            return registro.data === dataExibida &&
                (!periodoSelecionado || registro.periodo === periodoSelecionado);
        });
        var ontemRegistros = registros.filter(function (registro) {
            return registro.data === ontem &&
                (!periodoSelecionado || registro.periodo === periodoSelecionado);
        });
        var pendentes = registros.filter(function (registro) {
            return !registro.concluida;
        });
        [
            [hojeLista, hojeRegistros],
            [ontemLista, ontemRegistros],
            [pendenciasLista, pendentes]
        ].forEach(function (par) {
            var lista = par[0];
            if (!lista) return;
            app.limpar(lista);
            par[1].slice().sort(function (a, b) {
                return a.data.localeCompare(b.data) ||
                    a.horario.localeCompare(b.horario);
            }).forEach(function (registro) {
                lista.appendChild(criarLinha(registro, lista));
            });
            if (!par[1].length) {
                var configuracaoVazia;
                var mensagemVazia;
                if (lista === hojeLista) {
                    configuracaoVazia = {
                        icon: "clipboard",
                        title: registros.length
                            ? "Nenhuma atividade para este dia"
                            : "Nenhuma tarefa cadastrada",
                        description: registros.length
                            ? "As atividades desta data aparecerão aqui."
                            : "Adicione suas atividades para organizar a sua rotina do dia.",
                        actionLabel: "Adicionar Tarefa",
                        onAction: function () {
                            app.abrirModulo("rotina", {
                                abrirFormulario: true,
                                data: dataExibida
                            });
                        }
                    };
                    mensagemVazia = "Nenhuma atividade para este dia.";
                } else if (lista === ontemLista) {
                    configuracaoVazia = {
                        icon: "clipboard",
                        title: "Nenhuma atividade registrada",
                        description: "As atividades do dia anterior serão exibidas aqui."
                    };
                    mensagemVazia = "Nenhuma atividade para este dia.";
                } else {
                    configuracaoVazia = {
                        icon: "warning",
                        title: "Nenhuma pendência",
                        description: "Suas tarefas pendentes aparecerão aqui.",
                        variant: "warning"
                    };
                    mensagemVazia = "Nenhuma atividade pendente.";
                }
                app.adicionarEstadoVazioMobile(
                    lista,
                    configuracaoVazia,
                    mensagemVazia
                );
            }
        });

        var dataEscolhida = isoParaData(dataExibida);
        var nomeDia = dataEscolhida.toLocaleDateString("pt-BR", { weekday: "long" });
        var hojeLabel = dataExibida === hoje
            ? "Hoje - " + nomeDia
            : app.formatarData(dataExibida) + " - " + nomeDia;
        var ontemLabel = app.formatarData(ontem) + " - " +
            isoParaData(ontem).toLocaleDateString("pt-BR", { weekday: "long" });
        var hojeCard = painel.querySelector(".rotina-agenda-hoje .rotina-agenda-cabecalho h3");
        var ontemCard = painel.querySelector(".rotina-agenda-ontem .rotina-agenda-cabecalho h3");
        if (hojeCard) hojeCard.textContent = hojeLabel;
        if (ontemCard) ontemCard.textContent = ontemLabel;
        if (calendarioRotina) calendarioRotina.value = dataExibida;
        if (seletorMesRotina) seletorMesRotina.value = dataExibida.slice(0, 7);
        rotina.filter = dataExibida.slice(0, 7);
        if (rotina.filterSelect) rotina.filterSelect.value = rotina.filter;

        var resumo = calcularResumo(registros);
        var progresso = painel.querySelector(".rotina-progresso");
        if (progresso) {
            progresso.setAttribute("aria-valuenow", String(resumo.progresso));
            var texto = progresso.querySelector("strong");
            if (texto) texto.textContent = resumo.progresso + "%";
            var preenchimento = progresso.querySelector(".rotina-progresso-preenchimento");
            if (preenchimento) preenchimento.style.width = resumo.progresso + "%";
        }

        var semanaInicio = dataMaisDias(dataExibida, -dataEscolhida.getDay());
        var diasSemana = Array.prototype.slice.call(
            painel.querySelectorAll("#card-rotina-semanal .rotina-dia")
        );
        diasSemana.forEach(function (diaElemento, indice) {
            var dataDia = dataMaisDias(semanaInicio, indice);
            var tarefas = registros.filter(function (registro) {
                return registro.data === dataDia &&
                    (!periodoSelecionado || registro.periodo === periodoSelecionado);
            });
            var estado = diaElemento.querySelector(".rotina-dia-status");
            if (!estado) return;
            estado.classList.remove("neutro", "pendente", "concluido", "feito");
            var registroManual = diasManuais[dataDia];
            var comPendenciasMarcadas = registroManual &&
                registroManual.concluida &&
                registroManual.pendencias &&
                dataDia < dataExibida;
            var concluidas = tarefas.length &&
                tarefas.every(function (tarefa) { return tarefa.concluida; });
            var estadoDoDia = comPendenciasMarcadas
                ? "pendente"
                : (registroManual && registroManual.concluida || concluidas
                    ? "concluido"
                    : (tarefas.length ? "pendente" : "neutro"));
            estado.classList.add(estadoDoDia);
            while (estado.firstChild) {
                estado.removeChild(estado.firstChild);
            }
            var modeloStatus = estadoDoDia === "pendente"
                ? modeloStatusRotinaPendente
                : (estadoDoDia === "concluido" ? modeloStatusRotinaConcluido : null);
            if (modeloStatus) estado.appendChild(modeloStatus.cloneNode(true));
            diaElemento.setAttribute("aria-label", app.formatarData(dataDia) +
                (comPendenciasMarcadas
                    ? ": marcado manualmente com atividades pendentes"
                    : (registroManual && registroManual.concluida
                        ? ": dia confirmado manualmente"
                        : (tarefas.length
                            ? ": " + tarefas.length + " atividade(s)"
                            : ": sem atividades"))));
            diaElemento.dataset.date = dataDia;
            diaElemento.setAttribute(
                "aria-pressed",
                registroManual && registroManual.concluida ? "true" : "false"
            );
        });
    }

    var painelRotina = document.querySelector("#painel-rotina");
    var modeloStatusRotinaConcluido = painelRotina &&
        painelRotina.querySelector(
            "#card-rotina-semanal .rotina-dia-status .rotina-status-svg--check"
        );
    var modeloStatusRotinaPendente = painelRotina &&
        painelRotina.querySelector(
            "#card-rotina-semanal .rotina-dia-status .rotina-status-svg--alerta"
        );
    if (painelRotina) {
        var mesRotinaContainer = painelRotina.querySelector(".rotina-mes-card");
        seletorMesRotina = app.criarMesSelect(
            "check-home-month-select",
            "Selecionar mês da rotina"
        );
        if (mesRotinaContainer) {
            app.limpar(mesRotinaContainer);
            mesRotinaContainer.appendChild(seletorMesRotina);
            seletorMesRotina.value = rotina.filter;
            seletorMesRotina.addEventListener("change", function () {
                alterarDataExibida(seletorMesRotina.value + "-01");
            });
        }

        var cabecalhoHoje = painelRotina.querySelector(
            ".rotina-agenda-hoje .rotina-agenda-cabecalho"
        );
        if (cabecalhoHoje) {
            calendarioRotina = elemento("input", "check-routine-date-picker");
            calendarioRotina.type = "date";
            calendarioRotina.setAttribute("aria-label", "Selecionar data da rotina");
            calendarioRotina.value = dataExibida;
            calendarioRotina.addEventListener("change", function () {
                if (calendarioRotina.value) alterarDataExibida(calendarioRotina.value);
            });
            cabecalhoHoje.appendChild(calendarioRotina);
        }

        var cartoesPeriodo = Array.prototype.slice.call(
            painelRotina.querySelectorAll(".rotina-periodo-card")
        );
        cartoesPeriodo.forEach(function (cartao) {
            var tituloPeriodo = cartao.querySelector("h3");
            var rotulo = tituloPeriodo ? tituloPeriodo.textContent.trim().toLowerCase() : "";
            var codigo = rotulo === "manhã" || rotulo === "manha"
                ? "manha"
                : (rotulo === "tarde" ? "tarde" : "noite");
            cartao.dataset.periodo = codigo;
            cartao.setAttribute("role", "button");
            cartao.setAttribute("tabindex", "0");
            cartao.setAttribute("aria-pressed", "false");
            function selecionarPeriodo() {
                periodoSelecionado = periodoSelecionado === codigo ? "" : codigo;
                cartoesPeriodo.forEach(function (item) {
                    item.setAttribute(
                        "aria-pressed",
                        item.dataset.periodo === periodoSelecionado ? "true" : "false"
                    );
                });
                renderizarInicio();
            }
            cartao.addEventListener("click", selecionarPeriodo);
            cartao.addEventListener("keydown", function (evento) {
                if (evento.key === "Enter" || evento.key === " ") {
                    evento.preventDefault();
                    selecionarPeriodo();
                }
            });
        });

        var adicionar = painelRotina.querySelector(".rotina-botao-adicionar");
        if (adicionar) {
            adicionar.addEventListener("click", function () {
                app.abrirModulo("rotina", {
                    abrirFormulario: true,
                    data: dataExibida
                });
            });
        }
        painelRotina.querySelectorAll(".rotina-agenda-seta").forEach(function (botao) {
            botao.addEventListener("click", function () {
                dataExibida = dataMaisDias(
                    dataExibida,
                    botao.classList.contains("rotina-agenda-seta-anterior") ? -1 : 1
                );
                rotina.filter = dataExibida.slice(0, 7);
                if (rotina.filterSelect) rotina.filterSelect.value = rotina.filter;
                if (seletorMesRotina) seletorMesRotina.value = rotina.filter;
                renderizarInicio();
                rotina.render();
            });
        });
        painelRotina.querySelectorAll("#card-rotina-semanal .rotina-dia")
            .forEach(function (dia) {
                dia.setAttribute("role", "button");
                dia.setAttribute("tabindex", "0");
            });
        painelRotina.addEventListener("click", function (evento) {
            var diaClicado = evento.target.closest("#card-rotina-semanal .rotina-dia");
            if (diaClicado && painelRotina.contains(diaClicado)) {
                try {
                    alternarConclusaoDia(diaClicado.dataset.date);
                } catch (erro) {
                    var aviso = painelRotina.querySelector(".check-home-feedback");
                    if (!aviso) {
                        aviso = elemento("p", "check-home-feedback");
                        aviso.setAttribute("role", "status");
                        painelRotina.appendChild(aviso);
                    }
                    aviso.textContent = erro.message;
                }
                return;
            }
            var botao = evento.target.closest("[data-check-action]");
            if (!botao || !painelRotina.contains(botao)) return;
            var linha = botao.closest("[data-record-id]");
            if (!linha) return;
            var registro = escopo.CheckData.listar("rotina").find(function (item) {
                return item.id === linha.dataset.recordId;
            });
            if (!registro) return;
            if (botao.dataset.checkAction === "alternar-conclusao") {
                escopo.CheckData.atualizar("rotina", registro.id, {
                    concluida: !registro.concluida
                });
            }
        });
        painelRotina.addEventListener("keydown", function (evento) {
            var diaClicado = evento.target.closest("#card-rotina-semanal .rotina-dia");
            if (
                diaClicado &&
                (evento.key === "Enter" || evento.key === " ")
            ) {
                evento.preventDefault();
                try {
                    alternarConclusaoDia(diaClicado.dataset.date);
                } catch (erro) {
                    var aviso = painelRotina.querySelector(".check-home-feedback");
                    if (!aviso) {
                        aviso = elemento("p", "check-home-feedback");
                        aviso.setAttribute("role", "status");
                        painelRotina.appendChild(aviso);
                    }
                    aviso.textContent = erro.message;
                }
            }
        });
        var detalhes = painelRotina.querySelector(".rotina-cabecalho .botao-detalhes");
        if (detalhes) {
            detalhes.setAttribute("role", "button");
            detalhes.setAttribute("tabindex", "0");
            detalhes.addEventListener("click", function () { app.abrirModulo("rotina"); });
            detalhes.addEventListener("keydown", function (evento) {
                if (evento.key === "Enter" || evento.key === " ") {
                    evento.preventDefault();
                    app.abrirModulo("rotina");
                }
            });
        }
    }

    escopo.addEventListener("check:dados-alterados", function (evento) {
        if (evento.detail && evento.detail.modulo === "rotina") renderizarInicio();
    });
    renderizarInicio();
})(window);

/* ==========================================================
   CHECK APP — MÓDULO DE COMPROMISSO
========================================================== */
(function configurarModuloCompromisso(escopo) {
    "use strict";

    var app = escopo.CheckApp;
    var elemento = app.elemento;
    var criarBotao = app.criarBotao;
    var criarMetrica = app.criarMetrica;
    var dataMaisDias = app.dataMaisDias;
    var hoje = app.dataISO(new Date());
    var dataExibida = hoje;
    var visualizacaoCompromisso = "hoje";
    var seletorDataCompromisso = null;

    function passou(registro) {
        return registro.data < hoje ||
            (registro.data === hoje &&
                registro.horario < new Date().toTimeString().slice(0, 5));
    }

    function faixaVisualizacao() {
        return app.obterFaixaVisualizacao(
            dataExibida,
            visualizacaoCompromisso
        );
    }

    function status(registro) {
        if (registro.concluido) return "Concluído";
        return passou(registro) ? "Passado" : "Próximo";
    }

    function renderizarResumo(container, registros, periodo, erro) {
        app.limpar(container);
        if (erro) {
            container.appendChild(criarMetrica("Resumo", "Indisponível"));
            return;
        }
        var futuros = registros.filter(function (registro) {
            return !registro.concluido && !passou(registro);
        }).length;
        var passados = registros.filter(function (registro) {
            return !registro.concluido && passou(registro);
        }).length;
        var concluidos = registros.filter(function (registro) {
            return registro.concluido;
        }).length;
        container.appendChild(criarMetrica("Compromissos", String(registros.length)));
        container.appendChild(criarMetrica("Próximos", String(futuros)));
        container.appendChild(criarMetrica("Passados", String(passados)));
        container.appendChild(criarMetrica("Concluídos", String(concluidos)));
    }

    function criarAcoes(registro) {
        var acoes = elemento("div", "check-record-actions");
        var concluir = criarBotao(
            registro.concluido ? "Reabrir" : "Marcar concluído",
            "check-record-action",
            null
        );
        concluir.dataset.checkAction = "alternar-conclusao";
        acoes.appendChild(concluir);
        var editar = criarBotao("Editar", "check-record-action", null);
        editar.dataset.checkAction = "editar";
        acoes.appendChild(editar);
        var excluir = criarBotao("Excluir", "check-record-action check-record-delete", null);
        excluir.dataset.checkAction = "excluir";
        acoes.appendChild(excluir);
        return acoes;
    }

    function renderizarRegistro(registro) {
        var artigo = elemento("article", "check-record check-commitment-record");
        artigo.dataset.recordId = registro.id;
        var cabecalho = elemento("header", "check-record-header");
        cabecalho.appendChild(elemento("h3", "", registro.titulo));
        cabecalho.appendChild(elemento("span", "check-record-state", status(registro)));
        artigo.appendChild(cabecalho);
        artigo.appendChild(elemento(
            "p",
            "check-record-meta",
            app.formatarData(registro.data) + " · " + registro.horario +
                (registro.local ? " · " + registro.local : "")
        ));
        if (registro.prioritario) {
            artigo.appendChild(elemento("span", "check-record-priority", "Prioritário"));
        }
        if (registro.descricao) {
            artigo.appendChild(elemento("p", "check-record-description", registro.descricao));
        }
        artigo.appendChild(criarAcoes(registro));
        return artigo;
    }

    var compromisso = app.criarPainel({
        id: "compromisso",
        titulo: "Compromisso",
        descricao: "Compromissos ordenados por data e horário.",
        emptyText: "Nenhum compromisso cadastrado.",
        fields: [
            { name: "titulo", label: "Título", type: "text", required: true, maxLength: 160 },
            { name: "descricao", label: "Descrição", type: "textarea", maxLength: 2000 },
            { name: "data", label: "Data", type: "date", required: true },
            { name: "horario", label: "Horário", type: "time", required: true },
            { name: "local", label: "Localização", type: "text", maxLength: 240 },
            { name: "concluido", label: "Compromisso concluído", type: "checkbox" },
            { name: "prioritario", label: "Marcar como prioritário", type: "checkbox" }
        ],
        defaults: function () {
            return {
                data: hoje,
                horario: "09:00",
                local: "",
                concluido: false,
                prioritario: false
            };
        },
        fillForm: function (form, dados) {
            form.elements.titulo.value = dados.titulo || "";
            form.elements.descricao.value = dados.descricao || "";
            form.elements.data.value = dados.data || hoje;
            form.elements.horario.value = dados.horario || "09:00";
            form.elements.local.value = dados.local || "";
            form.elements.concluido.checked = Boolean(dados.concluido);
            form.elements.prioritario.checked = Boolean(dados.prioritario);
        },
        prepareForm: function (form) {
            return {
                titulo: form.elements.titulo.value,
                descricao: form.elements.descricao.value,
                data: form.elements.data.value,
                horario: form.elements.horario.value,
                local: form.elements.local.value,
                concluido: form.elements.concluido.checked,
                prioritario: form.elements.prioritario.checked
            };
        },
        filterRecords: function (registros) {
            return registros;
        },
        sort: function (a, b) {
            return a.data.localeCompare(b.data) ||
                a.horario.localeCompare(b.horario) ||
                a.titulo.localeCompare(b.titulo, "pt-BR");
        },
        isDuplicate: function (existente, novo) {
            return existente.data === novo.data &&
                existente.horario === novo.horario &&
                existente.titulo.toLocaleLowerCase("pt-BR") ===
                    novo.titulo.trim().toLocaleLowerCase("pt-BR");
        },
        renderSummary: renderizarResumo,
        renderItem: renderizarRegistro,
        handleAction: function (acao, registro) {
            if (acao === "alternar-conclusao") {
                escopo.CheckData.atualizar("compromisso", registro.id, {
                    concluido: !registro.concluido
                });
            }
        }
    });

    var painel = document.querySelector("#painel-compromisso");
    var listaHoje = painel && painel.querySelector("#lista-compromissos-hoje");
    var iconeModelo = listaHoje &&
        listaHoje.querySelector(".compromisso-evento-cabecalho > svg");

    function criarEventoHome(registro, pendente) {
        var artigo = elemento(
            "article",
            pendente ? "compromisso-pendencia-item" : "compromisso-evento"
        );
        artigo.dataset.recordId = registro.id;
        var cabecalho = elemento("header", "compromisso-evento-cabecalho");
        if (iconeModelo) cabecalho.appendChild(iconeModelo.cloneNode(true));
        cabecalho.appendChild(elemento("h4", "compromisso-evento-titulo", registro.titulo));
        cabecalho.appendChild(elemento(
            "span",
            "check-record-state",
            status(registro)
        ));
        artigo.appendChild(cabecalho);
        var dados = elemento("div", "compromisso-evento-dados");
        [
            ["Local", registro.local || "Não informado"],
            ["Data", app.formatarData(registro.data)],
            ["Horário", registro.horario]
        ].forEach(function (par) {
            var dado = elemento("div", "compromisso-evento-dado");
            dado.appendChild(elemento("span", "", par[0]));
            dado.appendChild(elemento("strong", "", par[1]));
            dados.appendChild(dado);
        });
        artigo.appendChild(dados);
        if (registro.descricao) {
            var descricao = elemento("div", "compromisso-evento-anotacoes");
            descricao.appendChild(elemento("span", "", "Descrição"));
            descricao.appendChild(elemento("p", "", registro.descricao));
            artigo.appendChild(descricao);
        }
        var acoes = elemento("div", "check-dashboard-actions");
        var concluir = criarBotao(
            registro.concluido ? "Reabrir" : "Concluir",
            "check-dashboard-action",
            null
        );
        concluir.dataset.checkAction = "alternar-conclusao";
        acoes.appendChild(concluir);
        artigo.appendChild(acoes);
        return artigo;
    }

    function renderizarInicio() {
        if (!painel) return;
        var listas = [
            painel.querySelector("#lista-compromissos-pendentes"),
            painel.querySelector("#lista-compromissos-ontem"),
            listaHoje
        ];
        var registros;
        try {
            registros = escopo.CheckData.listar("compromisso").sort(function (a, b) {
                return a.data.localeCompare(b.data) ||
                    a.horario.localeCompare(b.horario);
            });
        } catch (erro) {
            listas.forEach(function (lista) {
                if (!lista) return;
                app.limpar(lista);
                lista.appendChild(elemento("p", "check-home-feedback", erro.message));
            });
            return;
        }

        var ontem = dataMaisDias(dataExibida, -1);
        var faixa = faixaVisualizacao();
        var pendentes = registros.filter(function (registro) {
            return !registro.concluido;
        });
        var ontemRegistros = registros.filter(function (registro) {
            return registro.data === ontem;
        });
        var agendaRegistros = registros.filter(function (registro) {
            return registro.data >= faixa.inicio && registro.data <= faixa.fim;
        });
        [
            [listas[0], pendentes, true],
            [listas[1], ontemRegistros, false],
            [listas[2], agendaRegistros, false]
        ].forEach(function (par) {
            var lista = par[0];
            if (!lista) return;
            app.limpar(lista);
            par[1].forEach(function (registro) {
                lista.appendChild(criarEventoHome(registro, par[2]));
            });
            if (!par[1].length) {
                var configuracaoVazia;
                var mensagemVazia;
                if (lista === listas[0]) {
                    configuracaoVazia = {
                        icon: "warning",
                        title: "Nenhum compromisso pendente",
                        description: "Seus compromissos em atraso ou não concluídos aparecerão aqui.",
                        variant: "warning"
                    };
                    mensagemVazia = "Nenhum compromisso pendente.";
                } else if (lista === listaHoje) {
                    configuracaoVazia = {
                        icon: "calendar",
                        title: registros.length
                            ? "Nenhum compromisso neste período"
                            : "Nenhum compromisso cadastrado",
                        description: registros.length
                            ? "Os compromissos deste período aparecerão aqui."
                            : "Adicione seus compromissos para organizar sua agenda.",
                        actionLabel: "Cadastrar Compromisso",
                        onAction: function () {
                            app.abrirModulo("compromisso", {
                                abrirFormulario: true,
                                data: dataExibida
                            });
                        }
                    };
                    mensagemVazia = "Nenhum compromisso para este dia.";
                } else {
                    configuracaoVazia = {
                        icon: "calendar",
                        title: "Nenhum compromisso registrado",
                        description: "Os compromissos do dia anterior serão exibidos aqui."
                    };
                    mensagemVazia = "Nenhum compromisso para este dia.";
                }
                app.adicionarEstadoVazioMobile(
                    lista,
                    configuracaoVazia,
                    mensagemVazia
                );
            }
        });

        var prioridade = registros.find(function (registro) {
            return registro.prioritario && !registro.concluido && !passou(registro);
        });
        var prioridadeRoot = painel.querySelector(".compromisso-prioridade");
        if (prioridadeRoot) {
            var titulo = prioridadeRoot.querySelector(".estudo-prioridade-texto");
            var data = prioridadeRoot.querySelector(".compromisso-prioridade-data");
            var horario = prioridadeRoot.querySelector(".compromisso-prioridade-horario");
            if (titulo) titulo.textContent = prioridade ? prioridade.titulo : "Nenhum";
            if (data) data.textContent = prioridade
                ? app.formatarData(prioridade.data)
                : "—";
            if (horario) horario.textContent = prioridade ? prioridade.horario : "—";
            var estadoPrioridade = prioridadeRoot.querySelector(
                ".check-mobile-priority-empty"
            );
            if (!estadoPrioridade) {
                estadoPrioridade = app.criarEstadoVazioMobile({
                    icon: "pin",
                    title: "Nenhum compromisso prioritário",
                    description: "Marque um compromisso como prioritário para destacá-lo aqui."
                });
                estadoPrioridade.classList.add("check-mobile-priority-empty");
                prioridadeRoot.appendChild(estadoPrioridade);
            }
            prioridadeRoot.classList.toggle(
                "check-has-empty-priority",
                !prioridade
            );
            estadoPrioridade.hidden = Boolean(prioridade);
        }
        var tituloOntem = painel.querySelector(
            "#agenda-compromissos-ontem .compromisso-agenda-cabecalho h3"
        );
        var tituloAgenda = painel.querySelector(
            "#agenda-compromissos-hoje .compromisso-agenda-cabecalho h3"
        );
        if (tituloOntem) tituloOntem.textContent = app.formatarData(ontem);
        if (tituloAgenda) {
            tituloAgenda.textContent = visualizacaoCompromisso === "hoje"
                ? app.formatarData(dataExibida)
                : (visualizacaoCompromisso === "semanal"
                    ? app.formatarData(faixa.inicio) + " - " + app.formatarData(faixa.fim)
                    : app.formatarData(faixa.inicio).slice(3));
        }
        if (seletorDataCompromisso) seletorDataCompromisso.value = dataExibida;
        painel.querySelectorAll(".compromisso-categorias .compromisso-categoria")
            .forEach(function (categoria) {
                var texto = categoria.textContent.toLowerCase();
                var modo = texto.indexOf("semanal") !== -1
                    ? "semanal"
                    : (texto.indexOf("mensal") !== -1 ? "mensal" : "hoje");
                categoria.setAttribute(
                    "aria-pressed",
                    modo === visualizacaoCompromisso ? "true" : "false"
                );
            });
    }

    function moverVisualizacaoCompromisso(direcao) {
        if (visualizacaoCompromisso === "mensal") {
            var partes = dataExibida.split("-");
            dataExibida = app.dataISO(new Date(
                Number(partes[0]),
                Number(partes[1]) - 1 + direcao,
                1,
                12
            ));
        } else {
            dataExibida = dataMaisDias(
                dataExibida,
                direcao * (visualizacaoCompromisso === "semanal" ? 7 : 1)
            );
        }
        renderizarInicio();
    }

    if (painel) {
        var adicionar = painel.querySelector(".compromisso-prioridade-adicionar");
        if (adicionar) {
            adicionar.addEventListener("click", function () {
                app.abrirModulo("compromisso", { abrirFormulario: true, data: hoje });
            });
        }
        var detalhes = painel.querySelector(".botao-detalhes");
        if (detalhes) {
            detalhes.setAttribute("role", "button");
            detalhes.setAttribute("tabindex", "0");
            detalhes.addEventListener("click", function () {
                app.abrirModulo("compromisso");
            });
            detalhes.addEventListener("keydown", function (evento) {
                if (evento.key === "Enter" || evento.key === " ") {
                    evento.preventDefault();
                    app.abrirModulo("compromisso");
                }
            });
        }
        var categorias = painel.querySelectorAll(
            ".compromisso-categorias .compromisso-categoria"
        );
        categorias.forEach(function (categoria) {
            categoria.setAttribute("role", "button");
            categoria.setAttribute("tabindex", "0");
        });

        var cabecalhoAgenda = painel.querySelector(
            "#agenda-compromissos-hoje .compromisso-agenda-cabecalho"
        );
        var iconeCalendario = cabecalhoAgenda &&
            cabecalhoAgenda.querySelector(".compromisso-calendario-icone");
        if (iconeCalendario) {
            seletorDataCompromisso = elemento("input", "check-commitment-date-picker");
            seletorDataCompromisso.type = "date";
            seletorDataCompromisso.setAttribute("aria-label", "Selecionar data");
            iconeCalendario.removeAttribute("aria-hidden");
            iconeCalendario.appendChild(seletorDataCompromisso);
            seletorDataCompromisso.addEventListener("change", function () {
                if (!seletorDataCompromisso.value) return;
                dataExibida = seletorDataCompromisso.value;
                visualizacaoCompromisso = "hoje";
                renderizarInicio();
            });
        }

        painel.querySelectorAll(".compromisso-agenda-seta")
            .forEach(function (seta) {
                var anterior = seta.textContent.trim() === "‹";
                seta.setAttribute("role", "button");
                seta.setAttribute("tabindex", "0");
                seta.removeAttribute("aria-hidden");
                seta.setAttribute(
                    "aria-label",
                    anterior ? "Período anterior" : "Próximo período"
                );
            });

        painel.addEventListener("click", function (evento) {
            var categoria = evento.target.closest(
                ".compromisso-categorias .compromisso-categoria"
            );
            if (categoria && painel.contains(categoria)) {
                var textoCategoria = categoria.textContent.toLowerCase();
                visualizacaoCompromisso = textoCategoria.indexOf("semanal") !== -1
                    ? "semanal"
                    : (textoCategoria.indexOf("mensal") !== -1 ? "mensal" : "hoje");
                renderizarInicio();
                return;
            }
            var seta = evento.target.closest(".compromisso-agenda-seta");
            if (seta && painel.contains(seta)) {
                moverVisualizacaoCompromisso(
                    seta.textContent.trim() === "‹" ? -1 : 1
                );
                return;
            }
            var botao = evento.target.closest("[data-check-action]");
            if (!botao || !painel.contains(botao)) return;
            var artigo = botao.closest("[data-record-id]");
            if (!artigo || botao.dataset.checkAction !== "alternar-conclusao") return;
            var registro = escopo.CheckData.listar("compromisso").find(function (item) {
                return item.id === artigo.dataset.recordId;
            });
            if (registro) {
                escopo.CheckData.atualizar("compromisso", registro.id, {
                    concluido: !registro.concluido
                });
            }
        });
        painel.addEventListener("keydown", function (evento) {
            if (evento.key !== "Enter" && evento.key !== " ") return;
            var controle = evento.target.closest(
                ".compromisso-categorias .compromisso-categoria, " +
                ".compromisso-agenda-seta"
            );
            if (!controle || !painel.contains(controle)) return;
            evento.preventDefault();
            controle.click();
        });
    }

    escopo.addEventListener("check:dados-alterados", function (evento) {
        if (evento.detail && evento.detail.modulo === "compromisso") renderizarInicio();
    });
    renderizarInicio();
})(window);

/* ==========================================================
   CHECK APP — MÓDULO DE LEMBRETE
========================================================== */
(function configurarModuloLembrete(escopo) {
    "use strict";

    var app = escopo.CheckApp;
    var elemento = app.elemento;
    var criarBotao = app.criarBotao;
    var criarMetrica = app.criarMetrica;
    var dataMaisDias = app.dataMaisDias;
    var dataInicioSemana = app.dataInicioSemana;
    var hoje = app.dataISO(new Date());
    var dataExibida = hoje;
    var visualizacaoLembrete = "hoje";
    var seletorData = null;
    var painelInicio = document.querySelector("#painel-lembrete");
    var modeloIndicadorConcluido = painelInicio && painelInicio.querySelector(
        ".lembrete-compromissos-semana .compromisso-dia-status " +
        ".rotina-status-svg--check"
    );
    var modeloIndicadorPendente = painelInicio && painelInicio.querySelector(
        ".lembrete-compromissos-semana .compromisso-dia-status " +
        ".rotina-status-svg--alerta"
    );
    var progressoMobile = null;
    var progressoMobilePreenchimento = null;
    var progressoMobilePercentual = null;
    if (painelInicio) {
        progressoMobile = elemento("div", "check-mobile-reminder-progress");
        progressoMobile.setAttribute("role", "progressbar");
        progressoMobile.setAttribute("aria-label", "Progresso dos lembretes");
        progressoMobile.setAttribute("aria-valuemin", "0");
        progressoMobile.setAttribute("aria-valuemax", "100");
        progressoMobile.setAttribute("aria-valuenow", "0");
        var trilhoProgresso = elemento("span", "check-mobile-reminder-progress-track");
        progressoMobilePreenchimento = elemento(
            "span",
            "check-mobile-reminder-progress-fill"
        );
        trilhoProgresso.appendChild(progressoMobilePreenchimento);
        progressoMobile.appendChild(trilhoProgresso);
        progressoMobilePercentual = elemento(
            "strong",
            "check-mobile-reminder-progress-value",
            "0%"
        );
        progressoMobile.appendChild(progressoMobilePercentual);
        var proximosPainel = painelInicio.querySelector(".lembrete-proximos");
        if (proximosPainel) {
            proximosPainel.insertAdjacentElement("afterend", progressoMobile);
        } else {
            painelInicio.appendChild(progressoMobile);
        }
    }

    function faixaVisualizacao() {
        return app.obterFaixaVisualizacao(
            dataExibida,
            visualizacaoLembrete
        );
    }

    function estaVencido(registro) {
        return registro.data < hoje ||
            (registro.data === hoje &&
                registro.horario < new Date().toTimeString().slice(0, 5));
    }

    function estadoLembrete(registro) {
        if (registro.concluido) return "Concluído";
        return estaVencido(registro) ? "Atrasado" : "Pendente";
    }

    function renderizarResumo(container, registros, periodo, erro) {
        app.limpar(container);
        if (erro) {
            container.appendChild(criarMetrica("Resumo", "Indisponível"));
            return;
        }
        var doMes = registros.filter(function (registro) {
            return registro.data.slice(0, 7) === periodo;
        });
        var concluidos = doMes.filter(function (registro) {
            return registro.concluido;
        }).length;
        var atrasados = doMes.filter(function (registro) {
            return !registro.concluido && estaVencido(registro);
        }).length;
        var futuros = doMes.filter(function (registro) {
            return !registro.concluido && !estaVencido(registro);
        }).length;
        container.appendChild(criarMetrica("Lembretes", String(doMes.length)));
        container.appendChild(criarMetrica("Pendentes", String(futuros)));
        container.appendChild(criarMetrica("Atrasados", String(atrasados)));
        container.appendChild(criarMetrica("Concluídos", String(concluidos)));
    }

    function criarAcoes(registro) {
        var acoes = elemento("div", "check-record-actions");
        var concluir = criarBotao(
            registro.concluido ? "Reabrir" : "Marcar concluído",
            "check-record-action",
            null
        );
        concluir.dataset.checkAction = "alternar-conclusao";
        acoes.appendChild(concluir);
        var editar = criarBotao("Editar", "check-record-action", null);
        editar.dataset.checkAction = "editar";
        acoes.appendChild(editar);
        var excluir = criarBotao(
            "Excluir",
            "check-record-action check-record-delete",
            null
        );
        excluir.dataset.checkAction = "excluir";
        acoes.appendChild(excluir);
        return acoes;
    }

    function renderizarRegistro(registro) {
        var artigo = elemento("article", "check-record check-reminder-record");
        artigo.dataset.recordId = registro.id;
        var cabecalho = elemento("header", "check-record-header");
        cabecalho.appendChild(elemento("h3", "", registro.titulo));
        cabecalho.appendChild(elemento("span", "check-record-state", estadoLembrete(registro)));
        artigo.appendChild(cabecalho);
        artigo.appendChild(elemento(
            "p",
            "check-record-meta",
            app.formatarData(registro.data) + " · " + registro.horario
        ));
        if (registro.descricao) {
            artigo.appendChild(elemento(
                "p",
                "check-record-description",
                registro.descricao
            ));
        }
        artigo.appendChild(criarAcoes(registro));
        return artigo;
    }

    function mudarData(dias) {
        dataExibida = dataMaisDias(dataExibida, dias);
        renderizarInicio();
    }

    function nomeMes(valor) {
        var partes = valor.split("-");
        return new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            1,
            12
        ).toLocaleDateString("pt-BR", {
            month: "long",
            year: "numeric"
        });
    }

    function criarLembreteInicio(registro) {
        var artigo = elemento("article", "lembrete-tarefa");
        artigo.dataset.recordId = registro.id;
        var cabecalho = elemento("header", "lembrete-tarefa-cabecalho");
        var icone = painelInicio.querySelector(".lembrete-tarefa-icone svg");
        if (icone) {
            var iconeItem = elemento("span", "lembrete-tarefa-icone");
            iconeItem.setAttribute("aria-hidden", "true");
            iconeItem.appendChild(icone.cloneNode(true));
            cabecalho.appendChild(iconeItem);
        }
        cabecalho.appendChild(elemento("h4", "", registro.titulo));
        cabecalho.appendChild(elemento(
            "span",
            "check-record-state",
            estadoLembrete(registro)
        ));
        artigo.appendChild(cabecalho);

        var dados = elemento("div", "lembrete-tarefa-dados");
        [
            ["Data", app.formatarData(registro.data)],
            ["Horário", registro.horario]
        ].forEach(function (par) {
            var dado = elemento("div", "lembrete-tarefa-dado");
            dado.appendChild(elemento("span", "", par[0]));
            dado.appendChild(elemento("strong", "", par[1]));
            dados.appendChild(dado);
        });
        artigo.appendChild(dados);
        if (registro.descricao) {
            artigo.appendChild(elemento(
                "p",
                "check-record-description",
                registro.descricao
            ));
        }

        var acoes = elemento("div", "check-dashboard-actions");
        var concluir = criarBotao(
            registro.concluido ? "Reabrir" : "Concluir",
            "check-dashboard-action",
            null
        );
        concluir.dataset.checkAction = "alternar-conclusao";
        acoes.appendChild(concluir);
        artigo.appendChild(acoes);
        return artigo;
    }

    function renderizarLista(container, registros, mensagem, estadoVazio) {
        if (!container) return;
        app.limpar(container);
        if (!registros.length) {
            app.adicionarEstadoVazioMobile(
                container,
                estadoVazio,
                mensagem
            );
            return;
        }
        registros.forEach(function (registro) {
            container.appendChild(criarLembreteInicio(registro));
        });
    }

    function renderizarProximos(container, registros) {
        if (!container) return;
        app.limpar(container);
        if (!registros.length) {
            var vazio = elemento("li", "lembrete-proximos-item");
            vazio.appendChild(app.criarEstadoVazioMobile({
                icon: "calendar",
                title: "Nenhum lembrete programado",
                description: "Seus próximos lembretes aparecerão aqui."
            }));
            var fallbackVazio = elemento(
                "strong",
                "check-mobile-empty-fallback",
                "Nenhum próximo lembrete."
            );
            fallbackVazio.setAttribute("role", "status");
            vazio.appendChild(fallbackVazio);
            container.appendChild(vazio);
            return;
        }
        registros.forEach(function (registro) {
            var item = elemento("li", "lembrete-proximos-item");
            item.dataset.recordId = registro.id;
            var identificacao = elemento("span", "lembrete-proximo-identificacao");
            var icone = painelInicio.querySelector(".lembrete-proximo-icone svg");
            if (icone) {
                var iconeItem = elemento("span", "lembrete-proximo-icone");
                iconeItem.setAttribute("aria-hidden", "true");
                iconeItem.appendChild(icone.cloneNode(true));
                identificacao.appendChild(iconeItem);
            }
            identificacao.appendChild(elemento("strong", "", registro.titulo));
            item.appendChild(identificacao);
            item.appendChild(elemento(
                "span",
                "lembrete-proximo-data",
                app.formatarData(registro.data) + " · " + registro.horario
            ));
            container.appendChild(item);
        });
    }

    function atualizarIndicadoresSemanais(registros) {
        var inicio = dataInicioSemana(dataExibida);
        var dias = painelInicio.querySelectorAll(
            ".lembrete-compromissos-semana .compromisso-dia"
        );
        Array.prototype.forEach.call(dias, function (dia, indice) {
            var data = dataMaisDias(inicio, indice);
            var doDia = registros.filter(function (registro) {
                return registro.data === data;
            });
            var indicador = dia.querySelector(".compromisso-dia-status");
            if (!indicador) return;
            indicador.classList.remove("feito", "pendente", "futuro");
            var estado = !doDia.length
                ? "futuro"
                : (doDia.every(function (registro) {
                    return registro.concluido;
                }) ? "feito" : "pendente");
            indicador.classList.add(estado);
            while (indicador.firstChild) {
                indicador.removeChild(indicador.firstChild);
            }
            var modelo = estado === "feito"
                ? modeloIndicadorConcluido
                : (estado === "pendente" ? modeloIndicadorPendente : null);
            if (modelo) indicador.appendChild(modelo.cloneNode(true));
            dia.dataset.date = data;
            dia.setAttribute("aria-label", app.formatarData(data) + ": " +
                (doDia.length
                    ? (doDia.every(function (registro) {
                        return registro.concluido;
                    }) ? "concluídos" : "há lembretes pendentes")
                    : "sem lembretes"));
        });
    }

    function renderizarInicio() {
        if (!painelInicio) return;
        var registros;
        try {
            registros = escopo.CheckData.listar("lembrete").sort(function (a, b) {
                return a.data.localeCompare(b.data) ||
                    a.horario.localeCompare(b.horario) ||
                    a.titulo.localeCompare(b.titulo, "pt-BR");
            });
        } catch (erro) {
            [
                "#lista-lembrete-pendencias-1",
                "#lista-lembrete-ontem-1",
                "#lista-lembrete-hoje-1"
            ].forEach(function (seletor) {
                var listaErro = painelInicio.querySelector(seletor);
                if (!listaErro) return;
                app.limpar(listaErro);
                listaErro.appendChild(elemento("p", "check-home-feedback", erro.message));
            });
            var proximosErro = painelInicio.querySelector("#lista-proximos-lembretes");
            if (proximosErro) {
                app.limpar(proximosErro);
                var avisoProximos = elemento(
                    "li",
                    "lembrete-proximos-item check-home-feedback",
                    erro.message
                );
                avisoProximos.setAttribute("role", "status");
                proximosErro.appendChild(avisoProximos);
            }
            return;
        }

        var faixa = faixaVisualizacao();
        var principais = registros.filter(function (registro) {
            return registro.data >= faixa.inicio && registro.data <= faixa.fim;
        });
        var idsPrincipais = new Set(principais.map(function (registro) {
            return registro.id;
        }));
        var ontem = dataMaisDias(hoje, -1);
        var pendentes = registros.filter(function (registro) {
            return !registro.concluido &&
                estaVencido(registro) &&
                !idsPrincipais.has(registro.id);
        });
        var registrosOntem = registros.filter(function (registro) {
            return registro.data === ontem &&
                registro.concluido &&
                !idsPrincipais.has(registro.id);
        });
        var idsExibidos = new Set(
            Array.from(idsPrincipais).concat(
                pendentes.map(function (registro) { return registro.id; }),
                registrosOntem.map(function (registro) { return registro.id; })
            )
        );
        var proximos = registros.filter(function (registro) {
            return !registro.concluido &&
                !estaVencido(registro) &&
                !idsExibidos.has(registro.id);
        });

        renderizarLista(
            painelInicio.querySelector("#lista-lembrete-pendencias-1"),
            pendentes,
            "Nenhuma pendência.",
            {
                icon: "warning",
                title: "Nenhuma pendência",
                description: "Seus lembretes não cumpridos aparecerão aqui.",
                variant: "warning"
            }
        );
        renderizarLista(
            painelInicio.querySelector("#lista-lembrete-ontem-1"),
            registrosOntem,
            "Nenhum lembrete concluído ontem.",
            {
                icon: "calendar",
                title: "Nenhum lembrete concluído",
                description: "Os lembretes concluídos do dia anterior aparecerão aqui."
            }
        );
        renderizarLista(
            painelInicio.querySelector("#lista-lembrete-hoje-1"),
            principais,
            "Nenhum lembrete neste período.",
            {
                icon: "bell",
                title: registros.length
                    ? "Nenhum lembrete neste período"
                    : "Nenhum lembrete cadastrado",
                description: registros.length
                    ? "Seus lembretes do período selecionado aparecerão aqui."
                    : "Adicione um lembrete para não esquecer de suas tarefas e compromissos.",
                actionLabel: "Cadastrar Lembrete",
                onAction: function () {
                    app.abrirModulo("lembrete", {
                        abrirFormulario: true,
                        data: dataExibida
                    });
                }
            }
        );
        renderizarProximos(
            painelInicio.querySelector("#lista-proximos-lembretes"),
            proximos
        );
        atualizarIndicadoresSemanais(registros);
        if (progressoMobile) {
            var totalConcluidos = registros.filter(function (registro) {
                return registro.concluido;
            }).length;
            var percentualLembretes = registros.length
                ? Math.round(totalConcluidos / registros.length * 100)
                : 0;
            progressoMobile.setAttribute(
                "aria-valuenow",
                String(percentualLembretes)
            );
            progressoMobilePreenchimento.style.width =
                percentualLembretes + "%";
            progressoMobilePercentual.textContent = percentualLembretes + "%";
        }

        var tituloHoje = painelInicio.querySelector("#card-lembrete-hoje > h3");
        if (tituloHoje) {
            if (visualizacaoLembrete === "hoje") {
                tituloHoje.textContent = dataExibida === hoje
                    ? "Hoje"
                    : app.formatarData(dataExibida);
            } else if (visualizacaoLembrete === "semanal") {
                tituloHoje.textContent = "Semana de " +
                    app.formatarData(faixa.inicio) + " a " +
                    app.formatarData(faixa.fim);
            } else {
                tituloHoje.textContent = nomeMes(dataExibida);
            }
        }
        var textoMes = painelInicio.querySelector(".lembrete-mes-texto");
        if (textoMes) textoMes.textContent = nomeMes(dataExibida);
        if (seletorData) seletorData.value = dataExibida;

        painelInicio.querySelectorAll(".lembrete-categorias .lembrete-categoria")
            .forEach(function (categoria) {
                var texto = categoria.textContent.toLowerCase();
                var modo = texto.indexOf("semanal") !== -1
                    ? "semanal"
                    : (texto.indexOf("mensal") !== -1 ? "mensal" : "hoje");
                categoria.setAttribute(
                    "aria-pressed",
                    modo === visualizacaoLembrete ? "true" : "false"
                );
            });
    }

    var lembrete = app.criarPainel({
        id: "lembrete",
        titulo: "Lembrete",
        descricao: "Lembretes organizados por data e horário.",
        emptyText: "Nenhum lembrete cadastrado neste período.",
        filtroMensal: true,
        fields: [
            { name: "titulo", label: "Título", type: "text", required: true, maxLength: 160 },
            { name: "descricao", label: "Descrição", type: "textarea", maxLength: 2000 },
            { name: "data", label: "Data", type: "date", required: true },
            { name: "horario", label: "Horário", type: "time", required: true },
            { name: "concluido", label: "Lembrete concluído", type: "checkbox" }
        ],
        defaults: function () {
            return {
                data: dataExibida,
                horario: "09:00",
                concluido: false
            };
        },
        fillForm: function (form, dados) {
            form.elements.titulo.value = dados.titulo || "";
            form.elements.descricao.value = dados.descricao || "";
            form.elements.data.value = dados.data || dataExibida;
            form.elements.horario.value = dados.horario || "09:00";
            form.elements.concluido.checked = Boolean(dados.concluido);
        },
        prepareForm: function (form) {
            return {
                titulo: form.elements.titulo.value,
                descricao: form.elements.descricao.value,
                data: form.elements.data.value,
                horario: form.elements.horario.value,
                concluido: form.elements.concluido.checked
            };
        },
        filterRecords: function (registros, periodo) {
            return registros.filter(function (registro) {
                return registro.data.slice(0, 7) === periodo;
            });
        },
        sort: function (a, b) {
            return a.data.localeCompare(b.data) ||
                a.horario.localeCompare(b.horario) ||
                a.titulo.localeCompare(b.titulo, "pt-BR");
        },
        isDuplicate: function (existente, novo) {
            return existente.data === novo.data &&
                existente.horario === novo.horario &&
                existente.titulo.toLocaleLowerCase("pt-BR") ===
                    novo.titulo.trim().toLocaleLowerCase("pt-BR");
        },
        renderSummary: renderizarResumo,
        renderItem: renderizarRegistro,
        handleAction: function (acao, registro) {
            if (acao === "alternar-conclusao") {
                escopo.CheckData.atualizar("lembrete", registro.id, {
                    concluido: !registro.concluido
                });
            }
        },
        onFilterChange: function (manager) {
            var partes = manager.filter.split("-");
            dataExibida = app.dataISO(new Date(
                Number(partes[0]),
                Number(partes[1]) - 1,
                1,
                12
            ));
            visualizacaoLembrete = "mensal";
            renderizarInicio();
        }
    });

    if (painelInicio) {
        var cartaoMes = painelInicio.querySelector(".lembrete-mes-card");
        if (cartaoMes) {
            seletorData = elemento("input", "check-reminder-date-picker");
            seletorData.type = "date";
            seletorData.setAttribute("aria-label", "Selecionar data dos lembretes");
            cartaoMes.appendChild(seletorData);
            seletorData.addEventListener("change", function () {
                if (!seletorData.value) return;
                dataExibida = seletorData.value;
                visualizacaoLembrete = "hoje";
                renderizarInicio();
            });
        }

        var cardHoje = painelInicio.querySelector("#card-lembrete-hoje");
        if (cardHoje) {
            [
                ["-1", "Dia anterior", "‹"],
                ["1", "Próximo dia", "›"]
            ].forEach(function (controle) {
                var botao = criarBotao(
                    controle[2],
                    "check-reminder-day-arrow " +
                        (controle[0] === "-1" ? "check-reminder-day-previous" :
                            "check-reminder-day-next"),
                    function () { mudarData(Number(controle[0])); }
                );
                botao.setAttribute("aria-label", controle[1]);
                cardHoje.appendChild(botao);
            });
        }

        painelInicio.querySelectorAll(".lembrete-categorias .lembrete-categoria")
            .forEach(function (categoria) {
                categoria.setAttribute("role", "button");
                categoria.setAttribute("tabindex", "0");
            });
        var adicionar = painelInicio.querySelector(".lembrete-semanal-adicionar");
        if (adicionar) {
            adicionar.addEventListener("click", function () {
                app.abrirModulo("lembrete", {
                    abrirFormulario: true,
                    data: dataExibida
                });
            });
        }
        var detalhes = painelInicio.querySelector(".lembrete-cabecalho .botao-detalhes");
        if (detalhes) {
            detalhes.setAttribute("role", "button");
            detalhes.setAttribute("tabindex", "0");
            detalhes.addEventListener("click", function () {
                app.abrirModulo("lembrete");
            });
            detalhes.addEventListener("keydown", function (evento) {
                if (evento.key === "Enter" || evento.key === " ") {
                    evento.preventDefault();
                    app.abrirModulo("lembrete");
                }
            });
        }
        painelInicio.addEventListener("click", function (evento) {
            var categoria = evento.target.closest(
                ".lembrete-categorias .lembrete-categoria"
            );
            if (categoria && painelInicio.contains(categoria)) {
                var textoCategoria = categoria.textContent.toLowerCase();
                visualizacaoLembrete = textoCategoria.indexOf("semanal") !== -1
                    ? "semanal"
                    : (textoCategoria.indexOf("mensal") !== -1 ? "mensal" : "hoje");
                renderizarInicio();
                return;
            }
            var acao = evento.target.closest("[data-check-action]");
            if (!acao || !painelInicio.contains(acao)) return;
            var artigo = acao.closest("[data-record-id]");
            if (!artigo) return;
            try {
                var registro = escopo.CheckData.listar("lembrete").find(function (item) {
                    return item.id === artigo.dataset.recordId;
                });
                if (!registro) return;
                if (acao.dataset.checkAction === "alternar-conclusao") {
                    escopo.CheckData.atualizar("lembrete", registro.id, {
                        concluido: !registro.concluido
                    });
                }
            } catch (erro) {
                var aviso = painelInicio.querySelector(".check-home-feedback");
                if (!aviso) {
                    aviso = elemento("p", "check-home-feedback");
                    aviso.setAttribute("role", "status");
                    painelInicio.appendChild(aviso);
                }
                aviso.textContent = erro.message;
            }
        });
        painelInicio.addEventListener("keydown", function (evento) {
            if (evento.key !== "Enter" && evento.key !== " ") return;
            var categoria = evento.target.closest(
                ".lembrete-categorias .lembrete-categoria"
            );
            if (!categoria || !painelInicio.contains(categoria)) return;
            evento.preventDefault();
            categoria.click();
        });
    }

    escopo.addEventListener("check:dados-alterados", function (evento) {
        if (evento.detail && evento.detail.modulo === "lembrete") {
            renderizarInicio();
        }
    });
    renderizarInicio();
})(window);

/* ==========================================================
   CHECK CALENDAR — DIAS, FERIADOS E PLANOS SALVOS
========================================================== */
(function configurarCalendarioCheck(escopo) {
    "use strict";

    if (!calendarioAtual) return;

    var gradeDias = calendarioAtual.querySelector(".calendario-dias");
    var anoElemento = calendarioAtual.querySelector(".calendario-ano");
    if (!gradeDias || !anoElemento) return;

    var dataSelecionada = "";
    var avisoCalendario = document.createElement("div");
    avisoCalendario.className = "check-calendario-status";
    avisoCalendario.setAttribute("role", "status");
    avisoCalendario.setAttribute("aria-live", "polite");
    calendarioAtual.appendChild(avisoCalendario);

    var nomesModulos = {
        financeiro: "Financeiro",
        estudo: "Estudo",
        rotina: "Rotina",
        compromisso: "Compromisso",
        lembrete: "Lembrete"
    };

    var feriadosFixos = {
        "01-01": "Confraternização Universal",
        "04-21": "Tiradentes",
        "05-01": "Dia do Trabalho",
        "09-07": "Independência do Brasil",
        "10-12": "Nossa Senhora Aparecida",
        "11-02": "Finados",
        "11-15": "Proclamação da República",
        "11-20": "Dia Nacional de Zumbi e da Consciência Negra",
        "12-25": "Natal"
    };

    function limparElemento(elemento) {
        while (elemento.firstChild) {
            elemento.removeChild(elemento.firstChild);
        }
    }

    function dataLocalISO(data) {
        return String(data.getFullYear()) + "-" +
            String(data.getMonth() + 1).padStart(2, "0") + "-" +
            String(data.getDate()).padStart(2, "0");
    }

    function nomeFeriado(chave) {
        var partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(chave);
        if (!partes) return "";
        var fixo = feriadosFixos[partes[2] + "-" + partes[3]];
        if (fixo) return fixo;

        var data = new Date(
            Number(partes[1]),
            Number(partes[2]) - 1,
            Number(partes[3]),
            12
        );
        if (!ehFeriadoNacional(data)) return "";

        var pascoa = calcularPascoa(data.getFullYear());
        var sextaFeiraSanta = new Date(
            pascoa.getFullYear(),
            pascoa.getMonth(),
            pascoa.getDate() - 2,
            12
        );
        if (dataLocalISO(data) === dataLocalISO(sextaFeiraSanta)) {
            return "Paixão de Cristo";
        }
        return "Feriado nacional";
    }

    function dataDoRegistro(modulo, registro) {
        if (modulo === "estudo") {
            return registro.tipo === "atividade"
                ? registro.dataPrazo
                : registro.dataPrazo || registro.dataInicio;
        }
        return registro.data || "";
    }

    function registroPendente(modulo, registro, hojeISO) {
        if (modulo === "financeiro") {
            return registro.tipo !== "receita" &&
                !registro.pago &&
                registro.data < hojeISO;
        }
        if (modulo === "estudo") {
            return registro.tipo === "atividade" &&
                !registro.concluida &&
                Boolean(registro.dataPrazo) &&
                registro.dataPrazo < hojeISO;
        }
        if (modulo === "rotina") {
            return !registro.concluida &&
                (registro.data < hojeISO ||
                    (registro.data === hojeISO &&
                        registro.horario < String(
                            new Date().getHours()
                        ).padStart(2, "0") + ":" +
                            String(new Date().getMinutes()).padStart(2, "0")));
        }
        return !registro.concluido &&
            (registro.data < hojeISO ||
                (registro.data === hojeISO &&
                    registro.horario < String(
                        new Date().getHours()
                    ).padStart(2, "0") + ":" +
                        String(new Date().getMinutes()).padStart(2, "0")));
    }

    function carregarRegistros() {
        var encontrados = [];
        escopo.CheckData.modulos.forEach(function (modulo) {
            escopo.CheckData.listar(modulo).forEach(function (registro) {
                encontrados.push({ modulo: modulo, registro: registro });
            });
        });
        return encontrados;
    }

    function buscarRegistrosDaData(chave, registros) {
        return registros.filter(function (item) {
            return dataDoRegistro(item.modulo, item.registro) === chave;
        });
    }

    function criarBotao(rotulo, classe, acao) {
        var botao = document.createElement("button");
        botao.type = "button";
        botao.className = classe;
        botao.textContent = rotulo;
        botao.addEventListener("click", acao);
        return botao;
    }

    function abrirModulo(modulo, chave, abrirFormulario) {
        if (
            escopo.CheckApp &&
            typeof escopo.CheckApp.abrirModulo === "function"
        ) {
            escopo.CheckApp.abrirModulo(modulo, {
                data: chave,
                abrirFormulario: abrirFormulario
            });
            return;
        }

        document.body.classList.add("pagina-meus-planos-ativa");
        try {
            escopo.localStorage.setItem("check-pagina-ativa", "meus-planos");
        } catch (erro) {
            console.warn("Não foi possível salvar a página ativa.", erro);
        }
        var atalho = document.querySelector(
            '.meus-planos-atalho[aria-label="' + nomesModulos[modulo] + '"]'
        );
        if (atalho) atalho.click();
    }

    function mostrarSelecao(chave, todosRegistros, erroDeLeitura) {
        dataSelecionada = chave;
        limparElemento(avisoCalendario);
        if (!chave) return;

        var partes = chave.split("-");
        var data = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]),
            12
        );
        var titulo = document.createElement("strong");
        titulo.textContent = data.toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
        avisoCalendario.appendChild(titulo);

        var feriado = nomeFeriado(chave);
        if (feriado) {
            var identificacaoFeriado = document.createElement("p");
            identificacaoFeriado.textContent = "Feriado: " + feriado;
            avisoCalendario.appendChild(identificacaoFeriado);
        }

        if (erroDeLeitura) {
            var avisoErro = document.createElement("p");
            avisoErro.className = "check-calendario-erro";
            avisoErro.textContent = erroDeLeitura.message;
            avisoCalendario.appendChild(avisoErro);
            return;
        }
        var registros = buscarRegistrosDaData(chave, todosRegistros);

        var hojeISO = dataLocalISO(new Date());
        var pendentes = registros.filter(function (item) {
            return registroPendente(item.modulo, item.registro, hojeISO);
        });

        if (!registros.length) {
            var vazio = document.createElement("p");
            vazio.textContent = "Nenhum plano cadastrado para esta data.";
            avisoCalendario.appendChild(vazio);
            avisoCalendario.appendChild(criarBotao(
                "+ Criar Plano",
                "check-calendario-acao",
                function () {
                    if (
                        escopo.CheckApp &&
                        typeof escopo.CheckApp.criarPlanoNaData === "function"
                    ) {
                        escopo.CheckApp.criarPlanoNaData(chave);
                    } else {
                        abrirModulo("financeiro", chave, true);
                    }
                }
            ));
            return;
        }

        var lista = document.createElement("ul");
        lista.className = "check-calendario-registros";
        registros.forEach(function (item) {
            var linha = document.createElement("li");
            var descricao = document.createElement("span");
            descricao.textContent = item.registro.titulo + " — " +
                nomesModulos[item.modulo];
            linha.appendChild(descricao);
            if (pendentes.indexOf(item) !== -1) {
                var estado = document.createElement("strong");
                estado.className = "check-calendario-pendente";
                estado.textContent = "Pendente";
                linha.appendChild(estado);
            }
            lista.appendChild(linha);
        });
        avisoCalendario.appendChild(lista);

        if (pendentes.length) {
            var avisoPendencias = document.createElement("p");
            avisoPendencias.className = "check-calendario-pendente";
            avisoPendencias.textContent = pendentes.length === 1
                ? "Há 1 plano pendente nesta data."
                : "Há " + pendentes.length + " planos pendentes nesta data.";
            avisoCalendario.appendChild(avisoPendencias);
            var modulosPendentes = Array.from(new Set(pendentes.map(function (item) {
                return item.modulo;
            })));
            modulosPendentes.forEach(function (modulo) {
                avisoCalendario.appendChild(criarBotao(
                    "Ver pendências de " + nomesModulos[modulo],
                    "check-calendario-acao",
                    function () {
                        abrirModulo(modulo, chave, false);
                    }
                ));
            });
        }
    }

    function atualizar(mes, ano) {
        var dias = gradeDias.querySelectorAll(".calendario-dia");
        var hojeISO = dataLocalISO(new Date());
        var todosRegistros = [];
        var erroDeLeitura = null;
        try {
            todosRegistros = carregarRegistros();
        } catch (erro) {
            erroDeLeitura = erro;
        }
        dias.forEach(function (celula) {
            var chave = celula.dataset.date;
            var feriado = nomeFeriado(chave);
            if (erroDeLeitura) {
                celula.setAttribute("aria-description", erroDeLeitura.message);
                celula.classList.remove("tem-plano", "tem-pendencia");
                return;
            }
            celula.removeAttribute("aria-description");
            var registros = buscarRegistrosDaData(chave, todosRegistros);
            var pendencias = registros.filter(function (item) {
                return registroPendente(item.modulo, item.registro, hojeISO);
            });
            celula.classList.toggle("tem-plano", registros.length > 0);
            celula.classList.toggle("tem-pendencia", pendencias.length > 0);
            celula.classList.toggle("feriado-nacional", Boolean(feriado));
            celula.classList.toggle("dia-selecionado", chave === dataSelecionada);
            celula.setAttribute("aria-pressed", chave === dataSelecionada ? "true" : "false");
            var partes = chave.split("-");
            var textoAcessivel = partes[2] + " de " +
                nomesMeses[Number(partes[1]) - 1] + " de " + partes[0];
            if (feriado) textoAcessivel += ", feriado: " + feriado;
            if (registros.length) {
                textoAcessivel += ", " + registros.length + " plano(s)";
            }
            if (pendencias.length) {
                textoAcessivel += ", " + pendencias.length + " pendência(s)";
            }
            celula.setAttribute("aria-label", textoAcessivel);
            celula.title = feriado || "";
        });

        if (dataSelecionada) {
            mostrarSelecao(dataSelecionada, todosRegistros, erroDeLeitura);
        }
    }

    function iniciarSelecaoAno() {
        if (anoElemento.querySelector("input")) return;
        var valorAnterior = Number(anoElemento.textContent);
        var entrada = document.createElement("input");
        entrada.type = "number";
        entrada.min = "1900";
        entrada.max = "2100";
        entrada.step = "1";
        entrada.value = String(valorAnterior);
        entrada.className = "check-calendario-ano-input";
        entrada.setAttribute("aria-label", "Selecionar ano entre 1900 e 2100");
        limparElemento(anoElemento);
        anoElemento.appendChild(entrada);
        entrada.focus();
        entrada.select();

        var finalizado = false;
        function encerrar(confirmar) {
            if (finalizado) return;
            finalizado = true;
            var novoAno = Number(entrada.value);
            anoElemento.textContent = String(valorAnterior);
            if (!confirmar) return;
            if (!Number.isInteger(novoAno) || novoAno < 1900 || novoAno > 2100) {
                avisoCalendario.textContent = "Informe um ano entre 1900 e 2100.";
                return;
            }
            anoAtual = novoAno;
            dataSelecionada = "";
            preencherCalendario(Number(calendarioAtual.dataset.mes), novoAno);
        }
        entrada.addEventListener("change", function () { encerrar(true); });
        entrada.addEventListener("blur", function () { encerrar(true); });
        entrada.addEventListener("keydown", function (evento) {
            if (evento.key === "Enter") {
                evento.preventDefault();
                encerrar(true);
            } else if (evento.key === "Escape") {
                evento.preventDefault();
                encerrar(false);
            }
        });
    }

    gradeDias.addEventListener("click", function (evento) {
        var celula = evento.target.closest(".calendario-dia");
        if (!celula || !gradeDias.contains(celula)) return;
        dataSelecionada = celula.dataset.date;
        atualizar(
            Number(calendarioAtual.dataset.mes),
            Number(calendarioAtual.dataset.ano)
        );
    });

    gradeDias.addEventListener("keydown", function (evento) {
        if (evento.key !== "Enter" && evento.key !== " ") return;
        var celula = evento.target.closest(".calendario-dia");
        if (!celula || !gradeDias.contains(celula)) return;
        evento.preventDefault();
        dataSelecionada = celula.dataset.date;
        atualizar(
            Number(calendarioAtual.dataset.mes),
            Number(calendarioAtual.dataset.ano)
        );
    });

    anoElemento.setAttribute("role", "button");
    anoElemento.setAttribute("tabindex", "0");
    anoElemento.setAttribute("aria-label", "Selecionar ano");
    anoElemento.addEventListener("click", iniciarSelecaoAno);
    anoElemento.addEventListener("keydown", function (evento) {
        if (evento.key === "Enter" || evento.key === " ") {
            evento.preventDefault();
            iniciarSelecaoAno();
        }
    });

    calendarioAtual.querySelectorAll(".seta-anterior, .seta-proxima")
        .forEach(function (seta) {
            seta.addEventListener("click", function () {
                dataSelecionada = "";
                limparElemento(avisoCalendario);
                atualizar(
                    Number(calendarioAtual.dataset.mes),
                    Number(calendarioAtual.dataset.ano)
                );
            });
        });

    escopo.addEventListener("check:dados-alterados", function () {
        atualizar(
            Number(calendarioAtual.dataset.mes),
            Number(calendarioAtual.dataset.ano)
        );
    });

    escopo.CheckCalendar = Object.freeze({
        atualizar: atualizar,
        dataSelecionada: function () { return dataSelecionada; }
    });
    atualizar(
        Number(calendarioAtual.dataset.mes),
        Number(calendarioAtual.dataset.ano)
    );
})(window);
