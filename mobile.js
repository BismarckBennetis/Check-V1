/* MOB-03.6: progresso real, eixo fixo e finalizador unico. */
(function () {
    "use strict";
    var limites = Object.freeze({ toque: 10, minimoRapido: 40, velocidade: 0.35, eixo: 1.6,
        margem: 10, quieto: 100, inercia: 500, precisao: 2 });
    var faixa = document.querySelector('.grade-cards');
    var rodape = document.querySelector('.rodape');
    if (!faixa || !rodape) return;
    var estado = 0, gesto = null, pendente = null, timer = null;
    var ultimoScroll = 0, reserva = null, tocando = false;
    var controles = 'button,a,input,select,textarea,label,form,dialog,[role="button"],' +
        '[role="slider"],[role="scrollbar"],[contenteditable],#painel-esquerdo';
    function agora() { return performance.now(); }
    function disponivel() {
        return innerWidth <= 652 && !document.hidden &&
            !document.body.matches('.pagina-meus-planos-ativa,.menu-lateral-aberto') &&
            !document.querySelector('dialog[open], .check-radial-overlay:not([hidden])') &&
            !(document.activeElement && document.activeElement.matches('input,select,textarea,[contenteditable]'));
    }
    function maximo() {
        var raiz = document.scrollingElement || document.documentElement;
        return Math.max(0, raiz.scrollHeight - raiz.clientHeight);
    }
    function topo() {
        return Math.max(0, scrollY + faixa.getBoundingClientRect().top +
            parseFloat(getComputedStyle(faixa).paddingTop) -
            (window.visualViewport ? window.visualViewport.offsetTop : 0) - limites.margem);
    }
    function pontos() { return [0, Math.min(topo(), maximo())]; }
    function sobrePainel(x, y) {
        return Array.prototype.some.call(faixa.children, function (painel) {
            var r = painel.getBoundingClientRect();
            return !painel.hidden && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        });
    }
    function porPosicao(origem) {
        var destino = topo();
        var progresso = destino > 0 ? Math.max(0, Math.min(1, scrollY / destino)) : 0;
        return progresso === 0.5 ? origem : (progresso > 0.5 ? 1 : 0);
    }
    function classificar(g, toque) {
        g.ultimo = toque;
        var dx = Math.abs(toque.clientX - g.x), dy = Math.abs(toque.clientY - g.y);
        if (!g.eixo && Math.max(dx, dy) >= limites.toque) {
            g.eixo = dy >= dx * limites.eixo ? 'vertical' :
                (dx >= dy * limites.eixo ? 'horizontal' : 'ambiguo');
        }
    }    function prepararGeometria() {
        // Extensao ANTES do rodape: ele continua visivel no final, nao fica atras de padding vazio.
        // O trecho terminal minimo corresponde a altura real do proprio rodape.
        var falta = Math.ceil(topo() + rodape.getBoundingClientRect().height - maximo());
        if (falta <= 0) return;
        var estilo = rodape.style;
        if (!reserva) reserva = { valor: estilo.getPropertyValue('margin-top'),
            prioridade: estilo.getPropertyPriority('margin-top') };
        var base = parseFloat(getComputedStyle(rodape).marginTop) || 0;
        estilo.setProperty('margin-top', (base + falta) + 'px');
    }
    function restaurarGeometria() {
        if (!reserva) return;
        if (reserva.valor) rodape.style.setProperty('margin-top', reserva.valor, reserva.prioridade);
        else rodape.style.removeProperty('margin-top');
        reserva = null;
    }
    function cancelar() {
        clearTimeout(timer);
        gesto = pendente = null;
    }
    function interromper() {
        if (pendente && pendente.fase === 'encaixe') window.scrollTo({ top: scrollY, behavior: 'instant' });
        cancelar();
        estado = null; // Retomada/navegacao nao executam encaixe; rebase apenas no proximo gesto.
    }
    function listaConsome(alvo, direcao) {
        for (var el = alvo; el && el !== document.body; el = el.parentElement) {
            if (el.scrollHeight > el.clientHeight + limites.precisao &&
                /auto|scroll/.test(getComputedStyle(el).overflowY) &&
                (direcao < 0 ? el.scrollTop > limites.precisao :
                    el.scrollTop + el.clientHeight < el.scrollHeight - limites.precisao)) return true;
        }
        return false;
    }
    function agendar() { clearTimeout(timer); timer = setTimeout(estabilizar, limites.quieto); }
    function estabilizar() {
        if (!pendente) return;
        if (!disponivel()) { interromper(); return; }
        if (tocando) { agendar(); return; }
        if (agora() - ultimoScroll < limites.quieto && agora() - pendente.inicio < limites.inercia) {
            agendar(); return;
        }
        if (pendente.posicional && pendente.fase === 'gesto') pendente.estado = porPosicao(pendente.origem);
        var destino = pontos()[pendente.estado];
        if (pendente.fase === 'gesto') {
            estado = pendente.estado;
            pendente.fase = 'encaixe';
            pendente.inicio = agora();
            // Interrompe a inercia remanescente antes da unica transicao autorizada.
            window.scrollTo({ top: scrollY, behavior: 'instant' });
            window.scrollTo({ top: destino, behavior:
                window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
            agendar(); return;
        }
        if (Math.abs(scrollY - destino) > limites.precisao) {
            window.scrollTo({ top: destino, behavior: 'instant' });
        }
        pendente = null;
        if (estado === 0) restaurarGeometria();
    }
    document.addEventListener('touchstart', function (e) {
        tocando = true;
        var origem = pendente ? pendente.estado : estado;
        if (pendente) window.scrollTo({ top: scrollY, behavior: 'instant' });
        cancelar(); // invalida o unico callback antigo antes de aceitar novo gesto/reversao
        var calendario = e.target.closest('.painel-calendarios');
        var botaoCalendario = calendario && e.target.closest('button,[role="button"]') &&
            !e.target.closest('input,select,textarea,form,dialog,[contenteditable]');
        if (e.touches.length !== 1 || !disponivel() || (e.target.closest(controles) && !botaoCalendario)) {
            estado = null; return;
        }
        if (origem === null) origem = porPosicao(0);
        estado = origem;
        gesto = { x: e.touches[0].clientX, y: e.touches[0].clientY, instante: agora(),
            estado: origem, scroll: scrollY, alvo: e.target, eixo: null, ultimo: e.touches[0],
            painel: sobrePainel(e.touches[0].clientX, e.touches[0].clientY),
            sobe: listaConsome(e.target, 1), desce: listaConsome(e.target, -1) };
    }, { capture: true, passive: true });
    document.addEventListener('touchmove', function (e) {
        if (!gesto) return;
        if (e.touches.length !== 1) { interromper(); return; }
        classificar(gesto, e.touches[0]);
        // So o diagonal ambiguo e retido; pan vertical/horizontal permanece nativo.
        if (gesto.eixo === 'ambiguo' && e.cancelable) e.preventDefault();
    }, { capture: true, passive: false });
    function concluirGesto(e) {
        tocando = e.touches.length > 0;
        if (!gesto) return;
        if (e.touches.length) { cancelar(); return; }
        var g = gesto, t = e.changedTouches[0] || g.ultimo;
        classificar(g, t);
        gesto = null;
        var dy = g.y - t.clientY, direcao = dy >= 0 ? 1 : -1;
        var mudou = Math.abs(scrollY - g.scroll) >= limites.precisao;
        if (!disponivel() || g.eixo === 'horizontal') return;
        if (!g.eixo && !mudou && e.type !== 'touchcancel') return;
        var interna = (direcao > 0 ? g.sobe : g.desce) || listaConsome(g.alvo, direcao);
        if (interna && !mudou) return;
        var rapido = g.eixo === 'vertical' && !interna && Math.abs(dy) >= limites.minimoRapido &&
            Math.abs(dy) / Math.max(1, agora() - g.instante) >= limites.velocidade;
        if (g.estado === 1 && !g.painel && !interna && g.eixo === 'vertical' &&
            (direcao > 0 || (!rapido && scrollY >= topo()))) return;
        prepararGeometria();
        var destino = interna || g.eixo === 'ambiguo' ? g.estado :
            (rapido ? (direcao > 0 ? 1 : 0) : porPosicao(g.estado));
        pendente = { estado: destino, origem: g.estado,
            posicional: !rapido && !interna && g.eixo !== 'ambiguo' && e.type === 'touchcancel',
            fase: 'gesto', inicio: agora() };
        agendar();
    }
    document.addEventListener('touchend', concluirGesto, { capture: true, passive: true });
    document.addEventListener('touchcancel', concluirGesto, { capture: true, passive: true });    window.addEventListener('scroll', function () { ultimoScroll = agora(); }, { capture: true, passive: true });
    ['click', 'keydown', 'visibilitychange'].forEach(function (nome) {
        document.addEventListener(nome, interromper, true);
    });
    ['pagehide', 'pageshow', 'blur'].forEach(function (nome) {
        window.addEventListener(nome, interromper);
    });
    window.addEventListener('resize', function () {
        if (!reserva || !disponivel() || estado === null) { interromper(); return; }
        cancelar(); prepararGeometria();
        pendente = { estado: estado, fase: 'gesto', inicio: agora() }; agendar();
    });
})();
/* ==========================================================
   CHECK — MOBILE.JS
   Responsabilidade: comportamentos exclusivos da interface mobile.
   - abertura e recolhimento do menu lateral;
   - formato curto das datas de vencimento;
   - efeito de profundidade no carrossel horizontal.
========================================================== */

(function () {
    "use strict";

    /* ==========================================================
       ID: JAM-001 | MENU LATERAL MOBILE
    ========================================================== */
    var botaoMenu = document.querySelector("[data-menu-lateral-toggle]");
    var painelLateral = document.getElementById("painel-esquerdo");
    var atualizarEstado = null;

    if (botaoMenu && painelLateral) {

        atualizarEstado = function (aberto, animarEntrada) {
            var estavaFechado = painelLateral.hidden;
            painelLateral.hidden = !aberto;

            /* ID: JAM-001A | CONTROLAR O ESTADO VISUAL DO FUNDO */
            document.body.classList.toggle("menu-lateral-aberto", aberto);

            if (aberto && animarEntrada && estavaFechado) {
                painelLateral.classList.remove("painel-abrindo");

                /* Reinicia a animação a cada abertura. */
                void painelLateral.offsetWidth;
                painelLateral.classList.add("painel-abrindo");

            } else if (!aberto) {
                painelLateral.classList.remove("painel-abrindo");
            }

            botaoMenu.setAttribute(
                "aria-expanded",
                aberto ? "true" : "false"
            );

            botaoMenu.setAttribute(
                "aria-label",
                aberto ? "Recolher menu lateral" : "Abrir menu lateral"
            );
        };

        /* O menu inicia recolhido no Check mobile. */
        atualizarEstado(false, false);

        /* ID: JAM-009 | ABRIR E FECHAR MENU */
        botaoMenu.addEventListener("click", function () {
            atualizarEstado(painelLateral.hidden, true);
        });

        /* Clique fora recolhe o menu aberto. */
        document.addEventListener("click", function (evento) {
            if (painelLateral.hidden) return;
            if (
                painelLateral.contains(evento.target) ||
                botaoMenu.contains(evento.target)
            ) {
                return;
            }
            atualizarEstado(false, false);
        }, false);

        /* Escape recolhe o menu e devolve o foco ao botão. */
        document.addEventListener("keydown", function (evento) {
            if (painelLateral.hidden) return;
            if (evento.key === "Escape" || evento.key === "Esc") {
                atualizarEstado(false, false);
                botaoMenu.focus();
            }
        }, false);
    }

    /* ==========================================================
   ID: JAM-005 | ABRIR E RESTAURAR MEUS PLANOS
========================================================== */

var CHAVE_PAGINA_ATIVA = "check-pagina-ativa";
var telaMeusPlanosMobile = window.matchMedia("(max-width: 652px)");

var botaoMeusPlanos = document.querySelector(
    "[data-abrir-meus-planos]"
);

var paginaMeusPlanos = document.getElementById(
    "pagina-meus-planos"
);

/* RESTAURAR A ÚLTIMA PÁGINA AO RECARREGAR */
if (paginaMeusPlanos) {
    try {
        if (
            window.localStorage.getItem(CHAVE_PAGINA_ATIVA) === "meus-planos"
        ) {
            document.body.classList.add("pagina-meus-planos-ativa");
        }
    } catch (erro) {
        console.warn("Não foi possível restaurar a página ativa.", erro);
    }
}

    /* ABRIR MEUS PLANOS */
    if (botaoMeusPlanos && paginaMeusPlanos) {
        botaoMeusPlanos.addEventListener("click", function (evento) {
            evento.preventDefault();

            document.body.classList.add("pagina-meus-planos-ativa");

            try {
                window.localStorage.setItem(
                    CHAVE_PAGINA_ATIVA,
                    "meus-planos"
                );
            } catch (erro) {
                console.warn("Não foi possível salvar a página ativa.", erro);
            }

            if (typeof atualizarEstado === "function") {
                atualizarEstado(false, false);
            }
        });
    }

    /* ==========================================================
   ID: JAM-006 | RETORNAR À PÁGINA INICIAL PELO LOGO OU NOME
========================================================== */

function retornarPaginaInicial(destinoDireto) {

    document.body.classList.remove(
        "pagina-meus-planos-ativa", "meus-planos-prontos"
    );

    document.documentElement.classList.remove(
        "check-restaurar-meus-planos"
    );

    try {
        localStorage.removeItem(CHAVE_PAGINA_ATIVA);
    } catch (erro) {
        console.warn(
            "Não foi possível limpar a página salva.",
            erro
        );
    }

    if (typeof atualizarEstado === "function") {
        atualizarEstado(false, false);
    }
    window.dispatchEvent(new CustomEvent("check:inicio-retornado", {
        detail: { destino: destinoDireto || null }
    }));
}

function carrosselDisponivel(faixa) {
    return !document.body.classList.contains("pagina-meus-planos-ativa") &&
        faixa.clientWidth > 0 && faixa.getClientRects().length > 0;
}

var logoInicio = document.querySelector(
    "header.cabecalho a.logo"
);

if (logoInicio) {
    logoInicio.addEventListener("click", function (evento) {
        evento.preventDefault();
        retornarPaginaInicial();
    });
}

/* ==========================================================
   ID: JAM-007 | ALTERNAR PAINÉIS DE MEUS PLANOS
========================================================== */

(function () {

    var botoesAtalhosMeusPlanos = document.querySelectorAll(
        ".meus-planos-atalho"
    );

    var paineisMeusPlanos = document.querySelectorAll(
        ".meus-planos-painel"
    );

    var mapaPainelMeusPlanos = {
        "Financeiro": "financeiro",
        "Estudo": "estudo",
        "Rotina": "rotina",
        "Compromisso": "compromisso",
        "Lembrete": "lembrete"
    };

    var CHAVE_PAINEL_MEUS_PLANOS = "check-meus-planos-painel-ativo";
    var painelInicialMeusPlanos = "financeiro";
    var paineisValidosMeusPlanos = [
        "financeiro",
        "estudo",
        "rotina",
        "compromisso",
        "lembrete"
    ];

    /* RESTAURAR A ÚLTIMA ABA INTERNA SELECIONADA */
    try {
        var painelSalvoMeusPlanos = window.localStorage.getItem(
            CHAVE_PAINEL_MEUS_PLANOS
        );

        if (paineisValidosMeusPlanos.indexOf(painelSalvoMeusPlanos) !== -1) {
            painelInicialMeusPlanos = painelSalvoMeusPlanos;
        }
    } catch (erro) {
        console.warn("Não foi possível restaurar a aba de Meus Planos.", erro);
    }

    /* MOSTRAR O PAINEL SELECIONADO */
    function exibirPainelMeusPlanos(nomePainel, salvarSelecao) {

        if (paineisValidosMeusPlanos.indexOf(nomePainel) === -1) {
            return;
        }

        paineisMeusPlanos.forEach(function (painel) {

            painel.hidden =
                painel.getAttribute("data-painel") !== nomePainel;

        });

        botoesAtalhosMeusPlanos.forEach(function (botao) {

            var nomeBotao = botao.getAttribute("aria-label");

            var painelBotao = mapaPainelMeusPlanos[nomeBotao];

            botao.setAttribute(
                "aria-pressed",
                painelBotao === nomePainel ? "true" : "false"
            );

        });

        if (salvarSelecao) {
            try {
                window.localStorage.setItem(
                    CHAVE_PAINEL_MEUS_PLANOS,
                    nomePainel
                );
            } catch (erro) {
                console.warn("Não foi possível salvar a aba de Meus Planos.", erro);
            }
        }
    }

    /* CONECTAR OS CINCO BOTÕES */
    botoesAtalhosMeusPlanos.forEach(function (botao) {

        botao.addEventListener("click", function () {

            var nomeBotao = botao.getAttribute("aria-label");

            var nomePainel = mapaPainelMeusPlanos[nomeBotao];

            if (nomePainel) {
                exibirPainelMeusPlanos(nomePainel, true);
            }

        });

    });

    /* PAINEL INICIAL: RESTAURA A ÚLTIMA SELEÇÃO OU USA FINANCEIRO */
    if (paineisMeusPlanos.length > 0) {
        exibirPainelMeusPlanos(painelInicialMeusPlanos, false);
    }

})();



/* ==========================================================
   ID: JAM-008 | CURVA CONTÍNUA DOS MEUS PLANOS
   FUNÇÃO: ELIMINAR TRECHOS HORIZONTAIS E SEGUIR O TRAÇADO
========================================================== */

(function () {

    var moldura = document.getElementById("pagina-meus-planos");

    if (!moldura) return;

    var svg = moldura.querySelector(
        ".meus-planos-contorno-dinamico"
    );

    var linha = moldura.querySelector(
        ".meus-planos-contorno-linha"
    );

    var preenchimento = moldura.querySelector(
    ".meus-planos-contorno-preenchimento"
    );

    var interno = moldura.querySelector(
        ".meus-planos-contorno-interno"
    );

    var botoes = Array.from(
        document.querySelectorAll(".meus-planos-atalho")
        
    );

    var barraAtalhos = document.querySelector(".meus-planos-atalhos");
    var elementosDisponiveis = svg && linha && preenchimento && barraAtalhos && botoes.length === 5;
    if (!elementosDisponiveis) {
        console.warn("JAM-008: elementos não encontrados.");
    }

    if (telaMeusPlanosMobile.matches && linha) linha.setAttribute("d", "");

    var botaoSelecionado = botoes.find(function (b) {
        return b.getAttribute("aria-pressed") === "true";
    }) || botoes[0];

    function arredondar(valor) {
        return Number(valor.toFixed(2));
    }

    /* ==================================================
   ANIMAÇÃO SUAVE DA CURVA — BOTÕES FIXOS
================================================== */

var quadroAnimacaoCurva = null;
var DURACAO_CURVA = 250;

function cancelarAnimacaoCurva() {
    if (quadroAnimacaoCurva === null) return;
    window.cancelAnimationFrame(quadroAnimacaoCurva);
    quadroAnimacaoCurva = null;
}

/* APLICAR O CONTORNO E O PREENCHIMENTO. */

function montarAreaPreenchimento(caminho, inicio, fim, altura) {

    return [
        caminho,
        "L", arredondar(fim), arredondar(altura),
        "L", arredondar(inicio), arredondar(altura),
        "Z"
    ].join(" ");
}

function aplicarCaminho(caminho, areaOuInicio, fim, altura) {

    linha.setAttribute("d", caminho);

    /* NEUMORFISMO INTERNO: MESMO CONTORNO, FECHADO */
    if (interno) {
        interno.setAttribute("d", caminho + " Z");
    }

    var area = typeof areaOuInicio === "string"
        ? areaOuInicio
        : montarAreaPreenchimento(
            caminho,
            areaOuInicio,
            fim,
            altura
        );
    preenchimento.setAttribute("d", area);
}

/* INTERPOLAR OS PONTOS DE UM CAMINHO SVG. */
function interpolarCaminho(origem, destino, progresso) {

    var regex = /-?\d+(?:\.\d+)?/g;

    var numerosOrigem = origem
        ? origem.match(regex)
        : null;

    var numerosDestino = destino.match(regex);

    if (
        !numerosOrigem ||
        !numerosDestino ||
        numerosOrigem.length !== numerosDestino.length
    ) {
        return destino;
    }

    var indice = 0;

    return destino.replace(regex, function (numeroDestino) {

        var valorOrigem = Number(numerosOrigem[indice]);
        var valorDestino = Number(numeroDestino);

        indice++;

        return String(
            arredondar(
                valorOrigem +
                (valorDestino - valorOrigem) * progresso
            )
        );
    });
}

/* ANIMAR CONTORNO E PREENCHIMENTO JUNTOS. */
function animarCaminho(caminhoDestino, areaOuInicio, fim, altura) {

    var areaDestino = typeof areaOuInicio === "string"
        ? areaOuInicio
        : montarAreaPreenchimento(
            caminhoDestino,
            areaOuInicio,
            fim,
            altura
        );

    var caminhoAtual = linha.getAttribute("d");
    var areaAtual = preenchimento.getAttribute("d");

    cancelarAnimacaoCurva();

    var movimentoReduzido = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var numerosLinhaAtual = caminhoAtual
        ? caminhoAtual.match(/-?\d+(?:\.\d+)?/g)
        : null;

    var numerosLinhaDestino =
        caminhoDestino.match(/-?\d+(?:\.\d+)?/g);

    var numerosAreaAtual = areaAtual
        ? areaAtual.match(/-?\d+(?:\.\d+)?/g)
        : null;

    var numerosAreaDestino =
        areaDestino.match(/-?\d+(?:\.\d+)?/g);

    if (
        movimentoReduzido ||
        !numerosLinhaAtual ||
        !numerosAreaAtual ||
        !numerosLinhaDestino ||
        !numerosAreaDestino ||
        numerosLinhaAtual.length !== numerosLinhaDestino.length ||
        numerosAreaAtual.length !== numerosAreaDestino.length
    ) {
        aplicarCaminho(caminhoDestino, areaDestino);
        return;
    }

    var tempoInicial = null;
    var quadro;

    function agendarQuadroAnimacao() {
        quadro = window.requestAnimationFrame(executarAnimacao);
        quadroAnimacaoCurva = quadro;
    }

    function executarAnimacao(agora) {

        if (quadroAnimacaoCurva !== quadro || (telaMeusPlanosMobile.matches && !paginaAtiva())) return;

        if (tempoInicial === null) {
            tempoInicial = agora;
        }

        var progresso = Math.min(
            (agora - tempoInicial) / DURACAO_CURVA,
            1
        );

        var suavizacao = progresso < 0.5
            ? 4 * progresso * progresso * progresso
            : 1 - Math.pow(-2 * progresso + 2, 3) / 2;

        var linhaInterpolada = interpolarCaminho(
            caminhoAtual,
            caminhoDestino,
            suavizacao
        );

        var areaInterpolada = interpolarCaminho(
            areaAtual,
            areaDestino,
            suavizacao
        );

        aplicarCaminho(
            linhaInterpolada,
            areaInterpolada
        );

        if (progresso < 1) {
            agendarQuadroAnimacao();
        } else {
            quadroAnimacaoCurva = null;
        }
    }

    agendarQuadroAnimacao();
}

    /* ======================================================
       CALCULAR O POSICIONAMENTO DA CURVA
    ====================================================== */

    function atualizarCurva(botao, aplicarDireto) {

        if (!elementosDisponiveis) return;
        var retSVG = svg.getBoundingClientRect();
        var retMoldura = moldura.getBoundingClientRect();

        if (!retSVG.width || !retSVG.height) return;

        var viewBox = svg.viewBox.baseVal;
        if (aplicarDireto && (
            !retMoldura.width || !retMoldura.height ||
            !viewBox.width || !viewBox.height || !botao.getBoundingClientRect().width
        )) return;

        var escalaX = viewBox.width / retSVG.width;
        var escalaY = viewBox.height / retSVG.height;

        /* CONVERTER O EFEITO NEUMÓRFICO (PX REAIS) PARA O VIEWBOX,
           COMPENSANDO A DEFORMAÇÃO DO preserveAspectRatio="none" */
        var filtroNeu = svg.querySelector("#meus-planos-neumorfismo-interno");

        if (filtroNeu) {
            var raioNeu = parseFloat(filtroNeu.getAttribute("data-neu-raio")) || 5;
            var distNeu = parseFloat(filtroNeu.getAttribute("data-neu-deslocamento")) || 4;

            filtroNeu.querySelectorAll("[data-neu-blur]").forEach(function (el) {
                el.setAttribute(
                    "stdDeviation",
                    arredondar(raioNeu * escalaX) + " " + arredondar(raioNeu * escalaY)
                );
            });

            filtroNeu.querySelectorAll("[data-neu-off]").forEach(function (el) {
                var sinal = Number(el.getAttribute("data-neu-off"));
                el.setAttribute("dx", arredondar(sinal * distNeu * escalaX));
                el.setAttribute("dy", arredondar(sinal * distNeu * escalaY));
            });
        }

        var estilo = getComputedStyle(moldura);

        var raio = parseFloat(
            estilo.borderBottomLeftRadius
        ) || 8;

        /* PONTO DE SAÍDA DA LATERAL ESQUERDA */
        var inicio = (
            retMoldura.left + raio - retSVG.left
        ) * escalaX;

        /* PONTO DE CHEGADA À LATERAL DIREITA */
        var fim = (
            retMoldura.right - raio - retSVG.left
        ) * escalaX;

        /* ALTURA REAL DO ENCONTRO COM OS CANTOS */
        var yBase = (
            retMoldura.bottom - retSVG.top
        ) * escalaY;

        /* ==================================================
        LIMITES DO CONTORNO COMPLETO DA MOLDURA
        ================================================== */

        var xMolduraEsquerda = (
            retMoldura.left - retSVG.left
        ) * escalaX;

        var xMolduraDireita = (
            retMoldura.right - retSVG.left
        ) * escalaX;

        var yMolduraTopo = (
            retMoldura.top - retSVG.top
        ) * escalaY;

        var raioX = raio * escalaX;
        var raioY = raio * escalaY;

        /* ==================================================
        RECUO AUTOMÁTICO DOS ATALHOS
        OBJETIVO: MANTER A MESMA LARGURA NOS CINCO BOTÕES
        ================================================== */

        var retAtalhos = barraAtalhos.getBoundingClientRect();

        if (!retAtalhos.width) return;

        var inicioTela = retSVG.left + inicio / escalaX;
        var fimTela = retSVG.left + fim / escalaX;

        var larguraBotaoBase =
            botoes[0].getBoundingClientRect().width || 44;

        var recuoMinimo = 4;

        var recuoMaximo = Math.max(
            recuoMinimo,
            (retAtalhos.width - botoes.length * larguraBotaoBase) / 2
        );

        var recuoInferior = recuoMinimo;
        var recuoSuperior = recuoMaximo;

        /* ENCONTRAR O RECUO NECESSÁRIO PARA UNIFORMIZAR A CURVA. */
        for (var tentativaRecuo = 0; tentativaRecuo < 24; tentativaRecuo++) {

            var recuoTeste = (recuoInferior + recuoSuperior) / 2;

            var larguraColunaTeste = (
                retAtalhos.width - 2 * recuoTeste
            ) / botoes.length;

            var meiaLarguraTeste = Math.min(
                90,
                larguraColunaTeste * 0.90
            );

            var centroPrimeiroTeste =
                retAtalhos.left + recuoTeste + larguraColunaTeste / 2;

            var centroUltimoTeste =
                retAtalhos.right - recuoTeste - larguraColunaTeste / 2;

            var espacoEsquerdoTeste =
                centroPrimeiroTeste - inicioTela - 2;

            var espacoDireitoTeste =
                fimTela - centroUltimoTeste - 2;

            if (
                espacoEsquerdoTeste >= meiaLarguraTeste &&
                espacoDireitoTeste >= meiaLarguraTeste
            ) {
                recuoSuperior = recuoTeste;
            } else {
                recuoInferior = recuoTeste;
            }
        }

        var recuoFinal = Math.ceil(recuoSuperior * 100) / 100;

        var paddingAtual = parseFloat(
            getComputedStyle(barraAtalhos).paddingLeft
        ) || 0;

        if (Math.abs(paddingAtual - recuoFinal) > 0.1) {
            barraAtalhos.style.paddingLeft = recuoFinal + "px";
            barraAtalhos.style.paddingRight = recuoFinal + "px";
        }

        /* CENTRO DO BOTÃO SELECIONADO */
        var retBotao = botao.getBoundingClientRect();

        var centro = (
            retBotao.left +
            retBotao.width / 2 -
            retSVG.left
        ) * escalaX;

        var indice = botoes.indexOf(botao);

        if (indice < 0) return;

        centro = Math.max(
            inicio + 2,
            Math.min(fim - 2, centro)
        );

        /* ==================================================
           PROFUNDIDADE DA CURVA
        ================================================== */

        var profundidade = (
            retBotao.bottom + 5 - retSVG.top
        ) * escalaY;

        profundidade = Math.max(
            yBase + 8,
            Math.min(viewBox.height - 2, profundidade)
        );

       
/* ==================================================
   NOTCH LOCALIZADO — BASEADO NO CÓDIGO DO CLAUDE
================================================== */

/* DISTÂNCIA ENTRE O BOTÃO ATIVO E OS VIZINHOS. */
function obterCentroBotao(item) {
    var ret = item.getBoundingClientRect();

    return (
        ret.left + ret.width / 2 - retSVG.left
    ) * escalaX;
}

var distanciaAnterior = indice > 0
    ? (centro - obterCentroBotao(botoes[indice - 1]))
    : Infinity;

var distanciaProxima = indice < botoes.length - 1
    ? (obterCentroBotao(botoes[indice + 1]) - centro)
    : Infinity;

var distanciaVizinho = Math.min(
    distanciaAnterior,
    distanciaProxima
);
/* LARGURA DO RECORTE EM TORNO DO BOTÃO. */
var margem = 2 * escalaX;

var espacoEsquerdo = Math.max(
    0,
    centro - inicio - margem
);

var espacoDireito = Math.max(
    0,
    fim - centro - margem
);

var meiaLargura = Math.min(
    90 * escalaX,
    distanciaVizinho * 0.90,
    espacoEsquerdo,
    espacoDireito
);

/* LIMITES SIMÉTRICOS DA CURVA. */
var esquerda = centro - meiaLargura;
var direita = centro + meiaLargura;

var larguraEsquerda = meiaLargura;
var larguraDireita = meiaLargura;

if (meiaLargura < 1) return;

/* CONTROLES DA CURVA DE DESCIDA E SUBIDA. */
var caminho = [

    "M", arredondar(inicio), arredondar(yBase),

    /* TRECHO RETO ANTES DO RECORTE. */
    "L", arredondar(esquerda), arredondar(yBase),

    /* DESCIDA. */
    "C",
    arredondar(esquerda + larguraEsquerda * 0.5),
    arredondar(yBase),

    arredondar(centro - larguraEsquerda * 0.6),
    arredondar(profundidade),

    arredondar(centro),
    arredondar(profundidade),

    /* SUBIDA. */
    "C",
    arredondar(centro + larguraDireita * 0.6),
    arredondar(profundidade),

    arredondar(direita - larguraDireita * 0.5),
    arredondar(yBase),

    arredondar(direita),
    arredondar(yBase),

    /* CONTINUAÇÃO DA BORDA. */
    "L", arredondar(fim), arredondar(yBase)

].join(" ");

/* ==================================================
   CONTORNO COMPLETO — UM ÚNICO TRAÇADO SVG
================================================== */

/* CONTORNO INFERIOR RETO DA MOLDURA. */
var caminhoInferior = [
    "M", arredondar(inicio), arredondar(yBase),
    "L", arredondar(fim), arredondar(yBase)
].join(" ");


/* CONTORNAR TODA A MOLDURA. */
var caminho = [

    caminhoInferior,

    /* CANTO INFERIOR DIREITO. */
    "Q",
    arredondar(xMolduraDireita),
    arredondar(yBase),
    arredondar(xMolduraDireita),
    arredondar(yBase - raioY),

    /* LATERAL DIREITA. */
    "L",
    arredondar(xMolduraDireita),
    arredondar(yMolduraTopo + raioY),

    /* CANTO SUPERIOR DIREITO. */
    "Q",
    arredondar(xMolduraDireita),
    arredondar(yMolduraTopo),
    arredondar(xMolduraDireita - raioX),
    arredondar(yMolduraTopo),

    /* BORDA SUPERIOR. */
    "L",
    arredondar(xMolduraEsquerda + raioX),
    arredondar(yMolduraTopo),

    /* CANTO SUPERIOR ESQUERDO. */
    "Q",
    arredondar(xMolduraEsquerda),
    arredondar(yMolduraTopo),
    arredondar(xMolduraEsquerda),
    arredondar(yMolduraTopo + raioY),

    /* LATERAL ESQUERDA. */
    "L",
    arredondar(xMolduraEsquerda),
    arredondar(yBase - raioY),

    /* CANTO INFERIOR ESQUERDO. */
    "Q",
    arredondar(xMolduraEsquerda),
    arredondar(yBase),
    arredondar(inicio),
    arredondar(yBase)

].join(" ");


/* PREENCHIMENTO DA ÁREA INFERIOR. */
var caminhoPreenchimento = [

    caminhoInferior,

    "L", arredondar(fim), arredondar(viewBox.height),
    "L", arredondar(inicio), arredondar(viewBox.height),
    "Z"

].join(" ");


/* ANIMAR O CONTORNO E O PREENCHIMENTO. */
if (aplicarDireto) {
    cancelarAnimacaoCurva();
    aplicarCaminho(caminho, caminhoPreenchimento);
} else {
    animarCaminho(caminho, caminhoPreenchimento);
}

        botaoSelecionado = botao;
        return true;
    }

    /* ======================================================
       ATUALIZAR POSIÇÃO APÓS O CLIQUE
    ====================================================== */

    var quadroAtualizacao = null;

    function paginaAtiva() {
        return document.body.classList.contains("pagina-meus-planos-ativa");
    }

    function cancelarAtualizacao() {
        if (quadroAtualizacao === null) return;
        window.cancelAnimationFrame(quadroAtualizacao);
        quadroAtualizacao = null;
    }

    function prepararMeusPlanos() {
        if (!paginaAtiva()) return false;
        if (document.body.classList.contains("meus-planos-prontos")) return true;

        var painel = moldura.querySelector(".meus-planos-painel:not([hidden])");
        var selecionado = obterAtalhoSelecionado();
        var modulos = window.CheckApp && window.CheckApp.modulos;
        try {
            if (interno && painel && modulos && modulos[painel.dataset.painel] &&
                painel.querySelector(":scope > .check-module-panel") && selecionado &&
                atualizarCurva(selecionado, true)) {
                document.body.classList.add("meus-planos-prontos");
                return true;
            }
            console.warn("JAM-008: painel ou geometria de Meus Planos indisponível.");
        } catch (erro) {
            console.warn("JAM-008: falha ao preparar Meus Planos.", erro);
        }
        retornarPaginaInicial();
        return false;
    }

    function obterAtalhoSelecionado() {
        return barraAtalhos && barraAtalhos.querySelector('.meus-planos-atalho[aria-pressed="true"]');
    }

    function agendarAtualizacao(botao) {
        if (!telaMeusPlanosMobile.matches) {
            window.requestAnimationFrame(function () {
                if (!telaMeusPlanosMobile.matches) atualizarCurva(botao);
            });
            return;
        }
        if (!paginaAtiva()) return;

        cancelarAtualizacao();
        cancelarAnimacaoCurva();
        var quadro = window.requestAnimationFrame(function executarAtualizacaoMeusPlanos() {
            if (quadroAtualizacao !== quadro) return;
            quadroAtualizacao = null;
            if (!paginaAtiva()) return;
            if (!telaMeusPlanosMobile.matches || document.body.classList.contains("meus-planos-prontos")) {
                atualizarCurva(obterAtalhoSelecionado() || botao);
            } else {
                prepararMeusPlanos();
            }
        });
        quadroAtualizacao = quadro;
    }

    // Abertura programática: renderização e geometria precedem o foco do formulário.
    window.addEventListener("check:preparar-meus-planos", function (evento) {
        if (!telaMeusPlanosMobile.matches || document.body.classList.contains("meus-planos-prontos")) return;
        cancelarAtualizacao();
        if (!prepararMeusPlanos()) evento.preventDefault();
    });

    window.addEventListener("check:inicio-retornado", function () {
        if (!telaMeusPlanosMobile.matches) return;
        cancelarAtualizacao();
        cancelarAnimacaoCurva();
    });

    /* CONECTAR OS CINCO BOTÕES */
    botoes.forEach(function (botao) {

        botao.addEventListener("click", function () {
            agendarAtualizacao(botao);
        });

    });

    /* ATUALIZAR AO ABRIR MEUS PLANOS */
    var botaoAbrir = document.querySelector(
        "[data-abrir-meus-planos]"
    );

    if (botaoAbrir) {

        botaoAbrir.addEventListener("click", function () {
            agendarAtualizacao(botaoSelecionado);
        });

    }

    /* ATUALIZAR AO REDIMENSIONAR A TELA */
    window.addEventListener("resize", function () {
        agendarAtualizacao(botaoSelecionado);
    });

    window.addEventListener("orientationchange", function () {
        agendarAtualizacao(botaoSelecionado);
    });

    /* RESTAURAR POSIÇÃO INICIAL */
    if (document.body.classList.contains("pagina-meus-planos-ativa")) {
        agendarAtualizacao(botaoSelecionado);
    }

})();



    /* ==========================================================
       ID: JAM-002 | FORMATO CURTO DAS DATAS DE VENCIMENTO
    ========================================================== */
    function atualizarFormatoDatasVencimento() {
        var datas = document.querySelectorAll(".financeiro-conta-data[datetime]");

        datas.forEach(function (elemento) {
            var dataISO = elemento.getAttribute("datetime");
            var partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataISO || "");
            if (!partes) return;

            var dataCurta = partes[3] + "/" + partes[2] + "/" + partes[1].slice(-2);
            if (elemento.textContent.trim() !== dataCurta) {
                elemento.textContent = dataCurta;
            }
        });
    }

    atualizarFormatoDatasVencimento();

    /* ==========================================================
       ID: JAM-003 | EFEITO DE PROFUNDIDADE DO CARROSSEL MOBILE
    ========================================================== */
    function configurarEfeitoProfundidadeCarrossel() {
        var faixaCarrossel = document.querySelector(".grade-cards");
        if (!faixaCarrossel || !faixaCarrossel.children || !faixaCarrossel.children.length) {
            return;
        }

        var paineisCarrossel = [];
        for (var indicePainel = 0; indicePainel < faixaCarrossel.children.length; indicePainel++) {
            var painelAtual = faixaCarrossel.children[indicePainel];
            var identificador = painelAtual.getAttribute("id");
            var classesPainel = painelAtual.classList;

            if (
                (classesPainel && classesPainel.contains("card-financeiro")) ||
                (classesPainel && classesPainel.contains("card-estudo")) ||
                identificador === "painel-rotina" ||
                identificador === "painel-compromisso" ||
                identificador === "painel-lembrete"
            ) {
                paineisCarrossel.push(painelAtual);
            }
        }

        if (!paineisCarrossel.length) return;

        var quadroPendente = false;

        function atualizarEfeitoCarrossel() {
            if (!carrosselDisponivel(faixaCarrossel)) return;
            var larguraPainel = faixaCarrossel.clientWidth;
            var estiloFaixa = window.getComputedStyle(faixaCarrossel);
            var espacamentoPainel = parseFloat(estiloFaixa.columnGap) || 0;
            var passoPainel = larguraPainel + espacamentoPainel;
            if (!passoPainel) return;

            var posicaoAtual = faixaCarrossel.scrollLeft / passoPainel;
            posicaoAtual = Math.max(0, Math.min(paineisCarrossel.length - 1, posicaoAtual));

            for (var indice = 0; indice < paineisCarrossel.length; indice++) {
                var progresso = Math.max(-1, Math.min(1, posicaoAtual - indice));
                var distancia = Math.abs(progresso);
                var escala = 1 - (distancia * 0.13);
                var opacidade = 1 - (distancia * 0.52);
                var rotacao = (progresso * -18).toFixed(2) + "deg";

                paineisCarrossel[indice].style.setProperty("--ci-carrossel-escala", escala.toFixed(3));
                paineisCarrossel[indice].style.setProperty("--ci-carrossel-opacidade", opacidade.toFixed(3));
                paineisCarrossel[indice].style.setProperty("--ci-carrossel-rotacao", rotacao);
            }
        }

        function solicitarAtualizacaoCarrossel() {
            if (!carrosselDisponivel(faixaCarrossel)) return;
            if (typeof window.requestAnimationFrame !== "function") {
                atualizarEfeitoCarrossel();
                return;
            }
            if (quadroPendente) return;

            quadroPendente = true;
            window.requestAnimationFrame(function () {
                quadroPendente = false;
                atualizarEfeitoCarrossel();
            });
        }

        if (typeof faixaCarrossel.addEventListener !== "function") return;
        if (!paineisCarrossel[0].style || typeof paineisCarrossel[0].style.setProperty !== "function") return;

        faixaCarrossel.addEventListener("scroll", solicitarAtualizacaoCarrossel, false);
        window.addEventListener("resize", solicitarAtualizacaoCarrossel, false);
        window.addEventListener("orientationchange", solicitarAtualizacaoCarrossel, false);
        window.addEventListener("check:inicio-retornado", solicitarAtualizacaoCarrossel, false);
        window.addEventListener("check:carrossel-recomposto", solicitarAtualizacaoCarrossel, false);
        solicitarAtualizacaoCarrossel();
    }

    configurarEfeitoProfundidadeCarrossel();

    /* ==========================================================
       ID: JAM-004 | RESTAURAR PAINEL ATIVO APÓS ATUALIZAÇÃO
       REF: APP.MOBILE.CAROUSEL.STATE.RESTORE

       FUNÇÃO:
       - Salvar o painel atualmente selecionado.
       - Preservar a seleção durante a atualização.
       - Restaurar o mesmo painel após o carregamento.
       - Evitar flash do primeiro painel.
       - Não alterar a estrutura nem a posição dos painéis.
    ========================================================== */

    function configurarRestauracaoPainelAtivo() {

        var CHAVE_ESTADO = "check_mobile_painel_ativo";
        var CLASSE_RESTAURACAO = "check-restaurando-painel";

        var faixaCarrossel = document.querySelector(".grade-cards");

        var bloquearGravacao = true;
        var indiceSalvo = null;
        var versaoRetorno = 0;


        /* LIBERAR VISUALIZAÇÃO */

        function liberarCarrossel() {

            document.documentElement.classList.remove(
                CLASSE_RESTAURACAO
            );

        }


        /* VERIFICAR CARROSSEL */

        if (!faixaCarrossel) {

            liberarCarrossel();
            return;

        }


        /* IDENTIFICAR OS CINCO PAINÉIS */

        var paineis = [];

        for (var i = 0; i < faixaCarrossel.children.length; i++) {

            var painel = faixaCarrossel.children[i];

            var id = painel.getAttribute("id");
            var classes = painel.classList;

            if (
                classes.contains("card-financeiro") ||
                classes.contains("card-estudo") ||
                id === "painel-rotina" ||
                id === "painel-compromisso" ||
                id === "painel-lembrete"
            ) {

                paineis.push(painel);

            }

        }


        if (!paineis.length) {

            liberarCarrossel();
            return;

        }


        /* LER PAINEL SALVO */

        try {

            var estadoSalvo = sessionStorage.getItem(CHAVE_ESTADO);

            if (estadoSalvo !== null) {

                var numeroSalvo = Number(estadoSalvo);

                if (
                    Number.isInteger(numeroSalvo) &&
                    numeroSalvo >= 0 &&
                    numeroSalvo < paineis.length
                ) {

                    indiceSalvo = numeroSalvo;

                }

            }

        } catch (erro) {

            indiceSalvo = null;

        }


        /* CALCULAR DISTÂNCIA ENTRE OS PAINÉIS */

        function obterPassoPainel() {
            if (!carrosselDisponivel(faixaCarrossel) || paineis[0].offsetWidth <= 0) return 0;

            var estilo = window.getComputedStyle(faixaCarrossel);

            var espacamento = parseFloat(estilo.columnGap) || 0;

            return paineis[0].offsetWidth + espacamento;

        }


        /* IDENTIFICAR PAINEL ATUAL */

        function obterIndiceAtual() {

            var passo = obterPassoPainel();

            if (!passo) return null;

            var indice = Math.round(
                faixaCarrossel.scrollLeft / passo
            );

            return Math.max(
                0,
                Math.min(paineis.length - 1, indice)
            );

        }


        /* SALVAR PAINEL ATIVO */

        function salvarPainelAtivo() {

            if (bloquearGravacao) return;
            var indiceAtual = obterIndiceAtual();
            if (indiceAtual === null) return;
            indiceSalvo = indiceAtual;

            try {

                sessionStorage.setItem(
                    CHAVE_ESTADO,
                    String(indiceAtual)
                );

            } catch (erro) {

                /* Armazenamento indisponível. */

            }

        }

        /* NAVEGAÇÃO DIRETA PELOS BOTÕES SUPERIORES */

function navegarPainelInicial(modulo) {

    var destinos = {
        financeiro: ".card-financeiro",
        estudo: ".card-estudo",
        rotina: "#painel-rotina",
        compromisso: "#painel-compromisso",
        lembrete: "#painel-lembrete"
    };

    if (!destinos[modulo]) return;

    var destino = faixaCarrossel.querySelector(
        destinos[modulo]
    );

    var indice = paineis.indexOf(destino);

    if (indice === -1) return;

    retornarPaginaInicial(modulo);

    if (
        window.getComputedStyle(faixaCarrossel)
            .flexDirection === "row"
    ) {

        var passo = obterPassoPainel();

        var comportamentoOriginal =
            faixaCarrossel.style.scrollBehavior;

        faixaCarrossel.style.scrollBehavior = "auto";

        faixaCarrossel.scrollLeft = indice * passo;

        faixaCarrossel.style.scrollBehavior =
            comportamentoOriginal;

        indiceSalvo = indice;
        bloquearGravacao = false;

        salvarPainelAtivo();
        liberarCarrossel();

    } else {

        destino.scrollIntoView({
            behavior: "auto",
            block: "start",
            inline: "nearest"
        });

    }
}

if (window.CheckApp) {
    window.CheckApp.navegarPainelInicial =
        navegarPainelInicial;
}

        /* ESCUTAR NAVEGAÇÃO ENTRE OS PAINÉIS */

        faixaCarrossel.addEventListener(
            "scroll",
            salvarPainelAtivo,
            { passive: true }
        );


        /* SALVAR ANTES DE ATUALIZAR OU SAIR */

        window.addEventListener(
            "pagehide",
            salvarPainelAtivo
        );


        /* RESTAURAR PAINEL ANTERIOR */

        function restaurarPainelAtivo() {
            var versao = versaoRetorno;

            if (indiceSalvo === null) {

                bloquearGravacao = false;

                liberarCarrossel();

                return;

            }


            window.requestAnimationFrame(function () {
                if (versao !== versaoRetorno) return;

                var passo = obterPassoPainel();

                if (passo > 0) {

                    /* DESATIVAR ROLAGEM SUAVE TEMPORARIAMENTE */

                    var comportamentoOriginal =
                        faixaCarrossel.style.scrollBehavior;

                    faixaCarrossel.style.scrollBehavior = "auto";


                    /* RECUPERAR POSIÇÃO DO PAINEL SALVO */

                    faixaCarrossel.scrollLeft =
                        indiceSalvo * passo;


                    /* AGUARDAR POSICIONAMENTO */

                    window.requestAnimationFrame(function () {

                        faixaCarrossel.style.scrollBehavior =
                            comportamentoOriginal;

                        window.requestAnimationFrame(function () {

                            bloquearGravacao = false;

                            salvarPainelAtivo();

                            /* LIBERAR VISUALIZAÇÃO */

                            liberarCarrossel();

                        });

                    });

                } else {

                    bloquearGravacao = false;

                    liberarCarrossel();

                }

            });

        }

        window.addEventListener("check:inicio-retornado", function (evento) {
            var versao = ++versaoRetorno;
            if (evento.detail && evento.detail.destino) return;
            window.requestAnimationFrame(function () {
                if (versao !== versaoRetorno || !carrosselDisponivel(faixaCarrossel)) return;
                var passo = obterPassoPainel();
                if (passo <= 0) return;
                var comportamento = faixaCarrossel.style.scrollBehavior;
                faixaCarrossel.style.scrollBehavior = "auto";
                faixaCarrossel.scrollLeft = (indiceSalvo === null ? 0 : indiceSalvo) * passo;
                faixaCarrossel.style.scrollBehavior = comportamento;
                window.dispatchEvent(new Event("check:carrossel-recomposto"));
            });
        });


        /* AGUARDAR CARREGAMENTO DA PÁGINA */

        if (document.readyState === "complete") {

            restaurarPainelAtivo();

        } else {

            window.addEventListener(
                "load",
                restaurarPainelAtivo,
                { once: true }
            );

        }

    }


    /* INICIALIZAR RESTAURAÇÃO */

    configurarRestauracaoPainelAtivo();

    // MOB-02: observar arrastes somente nas superficies interativas do app.
    // Nao captura ponteiros nem cancela toque/rolagem; bloqueia apenas o click
    // residual do mesmo gesto. Teclado e novos toques continuam independentes.
    document.querySelectorAll('.conteudo-principal, header.cabecalho, .menu-principal, #painel-esquerdo, dialog').forEach(function (superficie) {
        var gesto = null;
        function observarMovimento(evento) {
            if (!gesto || evento.pointerId !== gesto.id) return;
            if (Math.hypot(evento.clientX - gesto.x, evento.clientY - gesto.y) >= 8) {
                gesto.arraste = true;
            }
            gesto.tempo = evento.timeStamp;
        }
        superficie.addEventListener('pointerdown', function (evento) {
            gesto = evento.isPrimary && evento.button === 0
                ? { id: evento.pointerId, x: evento.clientX, y: evento.clientY,
                    alvo: evento.target, tempo: evento.timeStamp, arraste: false }
                : null;
        }, { capture: true, passive: true });
        superficie.addEventListener('pointermove', observarMovimento, { capture: true, passive: true });
        superficie.addEventListener('pointerup', observarMovimento, { capture: true, passive: true });
        superficie.addEventListener('pointercancel', function (evento) {
            if (gesto && evento.pointerId === gesto.id) {
                gesto.arraste = true;
                gesto.tempo = evento.timeStamp;
            }
        }, { capture: true, passive: true });
        superficie.addEventListener('click', function (evento) {
            var anterior = gesto;
            gesto = null;
            if (!anterior || !anterior.arraste || evento.detail === 0 ||
                evento.timeStamp - anterior.tempo > 800) return;
            if (evento.target !== anterior.alvo &&
                !evento.target.contains(anterior.alvo) && !anterior.alvo.contains(evento.target)) return;
            evento.preventDefault();
            evento.stopImmediatePropagation();
        }, true);
    });

    // NEO V8: mantém o fundo restrito ao Financeiro visível e mede o Extrato sem compressão.
    const painelNeo = document.querySelector(".conteudo-principal > .area-conteudo > .grade-cards > .card-financeiro");
    const acoesNeo = painelNeo?.querySelector(".financeiro-acoes");
    const extratoNeo = acoesNeo?.querySelector(":scope > .botao-comprovantes:not(.botao-extrato)");
    if (extratoNeo) {
        const mobileNeo = matchMedia("(max-width: 652px)");
        function sincronizarFundoNeo() {
            const caixa = painelNeo.getBoundingClientRect();
            const visivel = mobileNeo.matches && Math.abs((caixa.left + caixa.right - innerWidth) / 2) <= 12 &&
                caixa.height > 0 && caixa.bottom > 0 && caixa.top < innerHeight &&
                !document.body.matches(".pagina-meus-planos-ativa,.menu-lateral-aberto") &&
                !document.querySelector("dialog[open]");
            if (visivel) document.body.setAttribute("data-check-neo-exterior", "financeiro");
            else document.body.removeAttribute("data-check-neo-exterior");
        }
        function medirExtratoNeo() {
            acoesNeo.removeAttribute("data-neo-extrato");
            if (!mobileNeo.matches) return;
            const largura = extratoNeo.getBoundingClientRect().width;
            if (largura > 0) {
                acoesNeo.style.setProperty("--neo-extrato-original", largura + "px");
                acoesNeo.setAttribute("data-neo-extrato", "");
            }
        }
        new ResizeObserver(medirExtratoNeo).observe(acoesNeo);
        new MutationObserver(sincronizarFundoNeo).observe(document.body, {
            attributes: true, subtree: true, attributeFilter: ["class", "open"]
        });
        addEventListener("scroll", sincronizarFundoNeo, { capture: true, passive: true });
        addEventListener("resize", sincronizarFundoNeo);
        mobileNeo.addEventListener("change", medirExtratoNeo);
        medirExtratoNeo();
        sincronizarFundoNeo();
    }

    // AND-01.2: compartilha os handlers, sem simular cliques ou Escape globais.
    window.CheckApp = window.CheckApp || {};
    window.CheckApp.retornoInterface = {
        menuAberto: function () { return !!painelLateral && !painelLateral.hidden; },
        fecharMenu: function () {
            if (atualizarEstado) atualizarEstado(false, false);
            if (botaoMenu) botaoMenu.focus();
        },
        retornarInicio: retornarPaginaInicial
    };

})();
