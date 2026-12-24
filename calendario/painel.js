(function (root, factory) {
    "use strict";
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckCalendarioPainel = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";
    var configuracao = null;
    var inicializado = false;
    var document, eventTarget, calcularPascoa, ehFeriadoNacional;
    var estadoTemporal;
    var acompanharPeriodoAtual = true;
    var dataCriacaoPlano = null;
    var menuRadial = null;
    var estadosRadiais = null;
    var RADIAL_MODULES = [
        { id: "financeiro", color: "#007C38" },
        { id: "estudo", color: "#14B961" },
        { id: "rotina", color: "#25D979" },
        { id: "compromisso", color: "#39DC83" },
        { id: "lembrete", color: "#8AF5B8" }
    ];

    function posicionarOpcoesRadiais(menu, botoes, raioSeguro) {
        var raio = Math.max(0, Math.min(110, (menu.clientWidth - 78) / 2));
        if (typeof raioSeguro === "number") raio = Math.min(raio, raioSeguro);
        menu.style.setProperty("--radial-radius", raio + "px");
        botoes.forEach(function (botao, indice) {
            var angulo = (-90 + indice * 72) * Math.PI / 180;
            botao.style.setProperty("--radial-index", String(indice));
            botao.style.setProperty("--radial-x", Math.cos(angulo) * raio + "px");
            botao.style.setProperty("--radial-y", Math.sin(angulo) * raio + "px");
        });
        menu.querySelectorAll(".check-radial-ray").forEach(function (linha) {
            linha.style.setProperty("--radial-ray-length", Math.max(0, raio - 48) + "px");
        });
    }

    function limparMenuRadial() {
        if (!menuRadial) return;
        menuRadial.fechar(false);
        [menuRadial.camada, menuRadial.reserva].forEach(function (elemento) {
            if (elemento.parentNode) elemento.parentNode.removeChild(elemento);
        });
        menuRadial = null;
    }

    function obterEstadoTemporal() {
        return eventTarget.CheckClock ? eventTarget.CheckClock.obterEstado() : estadoTemporal;
    }
    function configurarDependencias(deps) {
        if (!deps || !deps.document || typeof deps.document.getElementById !== "function" ||
            typeof deps.document.createElement !== "function" || !deps.eventTarget ||
            typeof deps.eventTarget.addEventListener !== "function" ||
            ["obterApp", "obterCheckData", "calcularPascoa", "ehFeriadoNacional",
                "salvarPaginaAtiva", "avisar"].some(function (nome) {
                return typeof deps[nome] !== "function";
            })) {
            throw new TypeError("Configure as dependencias do Calendario geral.");
        }
        configuracao = deps;
        document = deps.document;
        eventTarget = deps.eventTarget;
        calcularPascoa = deps.calcularPascoa;
        ehFeriadoNacional = deps.ehFeriadoNacional;
        return api;
    }
    // Duas fases: grade após o relógio; integração após os painéis.
    // Acesso tardio aos serviços preserva a ordem original e os fallbacks sem CheckApp.
    var mesAtual;
    var anoAtual;
    var calendarioAtual;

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
        anoElemento.textContent = String(ano);
        anoElemento.setAttribute("aria-label", "Selecionar ano " + ano);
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
            if (chaveData < estadoTemporal.dataLocal) {
                celulaDia.classList.add("dia-passado");
            }
            if (chaveData === estadoTemporal.dataLocal) {
                celulaDia.classList.add("hoje");
            }
            gradeDias.appendChild(celulaDia);
        }

        if (
            eventTarget.CheckCalendar &&
            typeof eventTarget.CheckCalendar.atualizar === "function"
        ) {
            eventTarget.CheckCalendar.atualizar(mes, ano);
        }
    }

    function navegarCalendario(diferenca) {
        if (!calendarioAtual) return;
        acompanharPeriodoAtual = false;
        dataCriacaoPlano = null;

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

    function prepararGrade(dataAtual) {
        if (!configuracao) throw new Error("Configure as dependencias do Calendario geral.");
        estadoTemporal = obterEstadoTemporal();
        // Compatibility for standalone callers supplying an explicit date, without a clock.
        if (!estadoTemporal && dataAtual) {
            estadoTemporal = Object.freeze({
                dataLocal: String(dataAtual.getFullYear()) + "-" +
                    String(dataAtual.getMonth() + 1).padStart(2, "0") + "-" +
                    String(dataAtual.getDate()).padStart(2, "0"),
                hora: dataAtual.getHours(), minuto: dataAtual.getMinutes(),
                mes: dataAtual.getMonth() + 1, ano: dataAtual.getFullYear()
            });
        }
        if (!estadoTemporal) throw new Error("Inicialize CheckClock antes do Calendario.");
        mesAtual = estadoTemporal.mes - 1;
        anoAtual = estadoTemporal.ano;
        calendarioAtual = document.getElementById("calendario-atual");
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
    }
    var nomesModulos = {
        financeiro: "Financeiro",
        estudo: "Estudo",
        rotina: "Rotina",
        compromisso: "Compromisso",
        lembrete: "Lembrete"
    };
    function criarPlanoNaData(chave) {
        var app = configuracao.obterApp();
        var status = document.querySelector(".check-calendario-status");
        if (!status) return;
        if (menuRadial && menuRadial.chave === chave) {
            menuRadial.alternar();
            return;
        }
        var mobile = typeof eventTarget.matchMedia === "function" &&
            eventTarget.matchMedia("(max-width: 652px)").matches;
        var acionador = mobile && status.querySelector(".check-calendario-adicionar");
        if (mobile && !acionador) return;
        dataCriacaoPlano = chave;
        if (!acionador) {
            app.limpar(status);
            status.appendChild(app.elemento("strong", "", "Criar plano em " + app.formatarData(chave)));
        }
        var rotulo = app.elemento("label", "check-calendar-module-select");
        rotulo.appendChild(app.elemento("span", "", "Módulo"));
        var seletor = app.elemento("select");
        seletor.setAttribute("aria-label", "Escolher módulo para o plano");
        configuracao.obterCheckData().modulos.forEach(function (modulo) {
            var opcao = app.elemento("option", "", nomesModulos[modulo]);
            opcao.value = modulo;
            seletor.appendChild(opcao);
        });
        rotulo.appendChild(seletor);
        function abrirCadastro() {
            dataCriacaoPlano = null;
            app.abrirModulo(seletor.value, { abrirFormulario: true, data: chave });
        }
        if (!acionador) {
            status.appendChild(rotulo);
            // Consumidor legado fora da apresentacao radial mobile.
            status.appendChild(app.criarBotao("Continuar", "check-calendario-acao", abrirCadastro));
            return;
        }
        // O select continua sendo a fonte da selecao; os radios so mudam sua apresentacao.
        var menu = app.elemento("div", "check-radial-menu");
        var reserva = app.elemento("div", "check-radial-reserva");
        status.insertBefore(reserva, acionador);
        var camada = app.elemento("div", "check-radial-overlay");
        camada.hidden = true;
        camada.setAttribute("role", "dialog");
        camada.setAttribute("aria-modal", "true");
        camada.setAttribute("aria-label", "Criar plano na data selecionada");
        var fundo = app.elemento("div", "check-radial-backdrop");
        fundo.setAttribute("aria-hidden", "true");
        var flutuante = app.elemento("div", "check-radial-floating");
        camada.appendChild(fundo);
        camada.appendChild(flutuante);
        flutuante.appendChild(menu);
        document.body.appendChild(camada);
        menu.appendChild(acionador);
        acionador.classList.add("check-radial-toggle");
        // Simbolo simetrico: nao depende da linha de base do glifo textual.
        acionador.textContent = "";
        var simbolo = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        [["viewBox", "0 0 24 24"], ["width", "16"], ["height", "16"],
            ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "3"],
            ["stroke-linecap", "round"], ["aria-hidden", "true"]].forEach(function (atributo) {
            simbolo.setAttribute(atributo[0], atributo[1]);
        });
        var tracos = document.createElementNS("http://www.w3.org/2000/svg", "path");
        tracos.setAttribute("d", "M6 12H18M12 6V18");
        simbolo.appendChild(tracos);
        acionador.appendChild(simbolo);
        acionador.setAttribute("aria-controls", "check-calendario-modulos");
        var opcoes = app.elemento("div", "check-radial-opcoes");
        opcoes.id = "check-calendario-modulos";
        opcoes.setAttribute("role", "radiogroup");
        opcoes.setAttribute("aria-label", "Escolher módulo para o plano");
        menu.appendChild(opcoes);
        rotulo.classList.add("check-radial-seletor-fonte");
        rotulo.setAttribute("aria-hidden", "true");
        seletor.tabIndex = -1;
        seletor.setAttribute("aria-hidden", "true");
        flutuante.appendChild(rotulo);
        var botoes = RADIAL_MODULES.map(function (modulo, indice) {
            var linha = document.createElement("span");
            linha.className = "check-radial-ray";
            linha.setAttribute("aria-hidden", "true");
            linha.style.setProperty("--radial-angle", (-90 + indice * 72) + "deg");
            linha.style.setProperty("--radial-index", String(indice));
            linha.style.setProperty("--radial-color", modulo.color);
            menu.insertBefore(linha, menu.firstChild);
            var botao = app.criarBotao("", "check-radial-item", function () {
                if (emTransicao() || !menu.classList.contains("is-open")) return;
                seletor.value = modulo.id;
                atualizarSelecao();
                navegacaoAoFechar = function () { app.abrirModulo(modulo.id); };
                definirAberto(false, true);
            });
            botao.setAttribute("role", "radio");
            botao.setAttribute("aria-label", nomesModulos[modulo.id]);
            botao.dataset.modulo = modulo.id;
            botao.style.setProperty("--radial-color", modulo.color);
            var svg = clonarIconeModulo(modulo.id);
            if (svg) { pintarIconeIndicador(svg, "misto", modulo.id); botao.appendChild(svg); }
            opcoes.appendChild(botao);
            return botao;
        });
        seletor.value = "";
        function atualizarSelecao() {
            botoes.forEach(function (botao, indice) {
                var selecionado = seletor.value === RADIAL_MODULES[indice].id;
                botao.classList.toggle("is-selected", selecionado);
                botao.setAttribute("aria-checked", String(selecionado));
            });
        }
        function emTransicao() {
            return typeof menu.getAnimations === "function" && menu.getAnimations({ subtree: true }).some(function (animacao) {
                return animacao.playState === "running" && animacao.transitionProperty === "transform";
            });
        }
        var retornoOriginal = null, retornoIntegrado = null;
        var bloqueados = [], origem = null, versao = 0, devolverFocoAoFechar = false, navegacaoAoFechar = null;
        function reposicionar() {
            var viewport = eventTarget.visualViewport;
            var largura = viewport ? viewport.width : eventTarget.innerWidth;
            var altura = viewport ? viewport.height : eventTarget.innerHeight;
            var esquerda = viewport ? viewport.offsetLeft : 0;
            var topo = viewport ? viewport.offsetTop : 0;
            var estilo = eventTarget.getComputedStyle(camada);
            var margemX = Math.max(8, parseFloat(estilo.paddingLeft) || 0, parseFloat(estilo.paddingRight) || 0);
            var margemY = Math.max(8, parseFloat(estilo.paddingTop) || 0, parseFloat(estilo.paddingBottom) || 0);
            var area = Math.max(0, Math.min(290, largura - 2 * margemX, altura - 2 * margemY));
            camada.style.setProperty("--radial-area", area + "px");
            var rect = reserva.getBoundingClientRect();
            var x = rect.left + rect.width / 2;
            var y = rect.top + 22;
            var metade = area / 2;
            x = Math.min(Math.max(x, esquerda + margemX + metade), esquerda + largura - margemX - metade);
            y = Math.min(Math.max(y, topo + margemY + metade), topo + altura - margemY - metade);
            camada.style.setProperty("--radial-center-x", x + "px");
            camada.style.setProperty("--radial-center-y", y + "px");
            posicionarOpcoesRadiais(menu, botoes, Math.max(0, metade - 39));
        }
        function finalizarFechamento() {
            if (menu.classList.contains("is-open") || camada.hidden) return;
            camada.hidden = true;
            reserva.appendChild(acionador);
            bloqueados.forEach(function (item) { item.elemento.inert = item.inert; });
            bloqueados = [];
            eventTarget.removeEventListener("resize", reposicionar);
            if (eventTarget.visualViewport) {
                eventTarget.visualViewport.removeEventListener("resize", reposicionar);
                eventTarget.visualViewport.removeEventListener("scroll", reposicionar);
            }
            if (retornoIntegrado && app.retornoInterface === retornoIntegrado) app.retornoInterface = retornoOriginal;
            retornoOriginal = retornoIntegrado = null;
            dataCriacaoPlano = null;
            if (origem) {
                status.scrollTop = origem.painel;
                if (devolverFocoAoFechar) acionador.focus({ preventScroll: true });
                if (eventTarget.scrollX !== origem.x || eventTarget.scrollY !== origem.y) {
                    eventTarget.scrollTo({ left: origem.x, top: origem.y, behavior: "instant" });
                }
            }
            if (navegacaoAoFechar) {
                var navegar = navegacaoAoFechar;
                navegacaoAoFechar = null;
                navegar();
            }
        }
        function definirAberto(aberto, devolverFoco, imediato) {
            var atual = ++versao;
            devolverFocoAoFechar = devolverFoco;
            if (aberto) navegacaoAoFechar = null;
            if (aberto && camada.hidden) {
                origem = { x: eventTarget.scrollX, y: eventTarget.scrollY, painel: status.scrollTop };
                camada.hidden = false;
                seletor.value = "";
                atualizarSelecao();
                menu.appendChild(acionador);
                reposicionar();
                // Materializa a origem recolhida antes de iniciar a transicao CSS.
                void menu.offsetWidth;
                bloqueados = Array.prototype.filter.call(document.body.children, function (elemento) {
                    return elemento !== camada;
                }).map(function (elemento) {
                    var item = { elemento: elemento, inert: elemento.inert };
                    elemento.inert = true;
                    return item;
                });
            }
            menu.classList.toggle("is-open", aberto);
            camada.classList.toggle("is-open", aberto);
            acionador.setAttribute("aria-expanded", String(aberto));
            acionador.setAttribute("aria-label", aberto ? "Fechar módulos" : "Criar plano");
            botoes.forEach(function (botao) {
                botao.tabIndex = aberto ? 0 : -1;
                botao.disabled = !aberto;
                botao.setAttribute("aria-hidden", String(!aberto));
            });
            dataCriacaoPlano = chave;
            if (aberto) {
                acionador.focus({ preventScroll: true });
                eventTarget.removeEventListener("resize", reposicionar);
                eventTarget.addEventListener("resize", reposicionar);
                if (eventTarget.visualViewport) {
                    eventTarget.visualViewport.removeEventListener("resize", reposicionar);
                    eventTarget.visualViewport.removeEventListener("scroll", reposicionar);
                    eventTarget.visualViewport.addEventListener("resize", reposicionar);
                    eventTarget.visualViewport.addEventListener("scroll", reposicionar);
                }
                // Formularios e dialogos conservam a prioridade no controlador Android existente.
                if (app.retornoInterface && !retornoIntegrado) {
                    retornoOriginal = app.retornoInterface;
                    retornoIntegrado = Object.assign({}, retornoOriginal, {
                        menuAberto: function () { return true; },
                        fecharMenu: function () {
                            navegacaoAoFechar = null;
                            definirAberto(false, true);
                        }
                    });
                    app.retornoInterface = retornoIntegrado;
                }
            } else if (imediato || !emTransicao()) finalizarFechamento();
            else if (typeof menu.getAnimations === "function") {
                var animacoes = menu.getAnimations({ subtree: true }).filter(function (animacao) { return animacao.finished; });
                if (animacoes.length) Promise.all(animacoes.map(function (animacao) {
                    return animacao.finished.catch(function () {});
                })).then(function () { if (atual === versao) finalizarFechamento(); });
            }
        }
        seletor.addEventListener("change", atualizarSelecao);
        function verificarFechamento() {
            if (!emTransicao()) finalizarFechamento();
        }
        menu.addEventListener("transitionend", verificarFechamento);
        menu.addEventListener("transitioncancel", verificarFechamento);
        fundo.addEventListener("click", function () { navegacaoAoFechar = null; definirAberto(false, true); });
        camada.addEventListener("wheel", function (evento) { evento.preventDefault(); }, { passive: false });
        camada.addEventListener("keydown", function (evento) {
            if (evento.key === "PageDown" || evento.key === "PageUp") { evento.preventDefault(); return; }
            if (evento.key === "Tab") {
                var controles = [acionador].concat(botoes.filter(function (botao) { return !botao.disabled; }));
                var indiceFoco = controles.indexOf(document.activeElement);
                evento.preventDefault();
                controles[(indiceFoco + (evento.shiftKey ? controles.length - 1 : 1)) % controles.length].focus({ preventScroll: true });
                return;
            }
            if (evento.key === "Escape") {
                evento.preventDefault();
                navegacaoAoFechar = null;
                definirAberto(false, true);
                return;
            }
            if (!menu.classList.contains("is-open") || emTransicao()) return;
            var teclas = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
            if (teclas.indexOf(evento.key) < 0) return;
            evento.preventDefault();
            var indice = botoes.indexOf(document.activeElement);
            if (evento.key === "Home") indice = 0;
            else if (evento.key === "End") indice = 4;
            else {
                var reverso = evento.key === "ArrowLeft" || evento.key === "ArrowUp";
                indice = indice < 0 ? (reverso ? 4 : 0) : (indice + (reverso ? 4 : 1)) % 5;
            }
            botoes[indice].focus({ preventScroll: true });
        });
        menuRadial = {
            chave: chave, status: status, menu: menu, camada: camada, reserva: reserva,
            aplicarEstados: function () {
                botoes.forEach(function (botao, indice) {
                    var situacao = estadosRadiais ? estadosRadiais[indice] : "indisponivel";
                    if (botao.dataset.estado === situacao) return;
                    botao.dataset.estado = situacao;
                    var svg = botao.querySelector("svg");
                    botao.style.setProperty("--cal-paint-base", situacao === "misto" && svg ? svg.calGradiente : "currentColor");
                    var textos = { ausente: "sem registros", normal: "sem atraso", atrasado: "todos atrasados", misto: "com e sem atraso", indisponivel: "dados indisponiveis" };
                    botao.setAttribute("aria-label", nomesModulos[RADIAL_MODULES[indice].id] + " - " + textos[situacao]);
                });
            },
            fechar: function (foco) { navegacaoAoFechar = null; definirAberto(false, foco, true); },
            alternar: function () {
                navegacaoAoFechar = null;
                definirAberto(!menu.classList.contains("is-open"), true);
            }
        };
        menuRadial.aplicarEstados();
        atualizarSelecao();
        definirAberto(true, false);
    }
    var sequenciaIndicador = 0;
    function clonarIconeModulo(modulo) {
        var originais = Array.prototype.slice.call(document.querySelectorAll("#navegacao-global .botao-menu"));
        var original = originais.filter(function (item) { return item.textContent.trim() === nomesModulos[modulo]; })[0];
        var svg = original && original.querySelector("svg");
        return svg ? svg.cloneNode(true) : null;
    }
    function pintarIconeIndicador(svg, estado, modulo) {
        var ns = "http://www.w3.org/2000/svg";
        var sufixo = "-cal-ind-" + (++sequenciaIndicador);
        function atributo(no, nome) { return no.getAttribute ? no.getAttribute(nome) : no.attributes[nome]; }
        function percorrer(no, fn) { fn(no); Array.prototype.slice.call(no.children || []).forEach(function (filho) { percorrer(filho, fn); }); }
        var ids = {};
        percorrer(svg, function (no) { var id = atributo(no, "id"); if (id) { ids[id] = id + sufixo; no.setAttribute("id", ids[id]); } });
        percorrer(svg, function (no) {
            ["fill", "stroke", "clip-path", "mask", "filter", "href", "xlink:href"].forEach(function (nome) {
                var valor = atributo(no, nome);
                if (!valor) return;
                Object.keys(ids).forEach(function (id) { valor = valor.split("url(#" + id + ")").join("url(#" + ids[id] + ")"); if (valor === "#" + id) valor = "#" + ids[id]; });
                no.setAttribute(nome, valor);
            });
        });
        var tinta = estado === "atrasado" ? "#f06b6b" : "#41ed86";
        if (estado === "misto") {
            var idGradiente = "check-cal-indicador-misto-" + modulo + sufixo;
            var defs = document.createElementNS(ns, "defs");
            var gradiente = document.createElementNS(ns, "linearGradient");
            gradiente.setAttribute("id", idGradiente);
            var vb = String(atributo(svg, "viewBox") || "0 0 24 24").trim().split(/[ ,]+/).map(Number);
            var cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2, lado = Math.max(vb[2], vb[3]);
            gradiente.setAttribute("gradientUnits", "userSpaceOnUse");
            gradiente.setAttribute("x1", cx - lado / 2); gradiente.setAttribute("y1", cy + lado / 2);
            gradiente.setAttribute("x2", cx + lado / 2); gradiente.setAttribute("y2", cy - lado / 2);
            [["0%", "#41ed86"], ["42%", "#41ed86"], ["50%", "#17221d"], ["58%", "#f06b6b"], ["100%", "#f06b6b"]].forEach(function (par) {
                var stop = document.createElementNS(ns, "stop"); stop.setAttribute("offset", par[0]); stop.setAttribute("stop-color", par[1]); gradiente.appendChild(stop);
            });
            defs.appendChild(gradiente); svg.appendChild(defs); svg.calGradiente = "url(#" + idGradiente + ")";
            // Um espaco de pintura por viewport SVG, nunca por path.
            Array.prototype.slice.call(svg.querySelectorAll("svg")).forEach(function (interno, indice) {
                var box = String(atributo(interno, "viewBox") || "0 0 24 24").trim().split(/[ ,]+/).map(Number);
                var w = Number(atributo(interno, "width")), h = Number(atributo(interno, "height"));
                var escala = Math.min(w / box[2], h / box[3]);
                if (!(escala > 0)) return;
                var ox = Number(atributo(interno, "x") || 0) + (w - box[2] * escala) / 2;
                var oy = Number(atributo(interno, "y") || 0) + (h - box[3] * escala) / 2;
                var alias = document.createElementNS(ns, "linearGradient"), idInterno = "check-cal-interno-" + indice + sufixo;
                alias.setAttribute("id", idInterno); alias.setAttribute("href", "#" + idGradiente);
                alias.setAttribute("gradientUnits", "userSpaceOnUse");
                alias.setAttribute("x1", (cx - lado / 2 - ox) / escala + box[0]);
                alias.setAttribute("x2", (cx + lado / 2 - ox) / escala + box[0]);
                alias.setAttribute("y1", (cy + lado / 2 - oy) / escala + box[1]);
                alias.setAttribute("y2", (cy - lado / 2 - oy) / escala + box[1]);
                defs.appendChild(alias); interno.style.setProperty("--cal-nested-base", "url(#" + idInterno + ")");
            });
        }
        tinta = "var(--cal-icon-paint, currentColor)";
        function pintar(no, fillPai, strokePai) {
            var tag = String(no.tagName).toLowerCase();
            if (["defs", "mask", "clippath"].indexOf(tag) !== -1) return;
            var fill = atributo(no, "fill") || fillPai;
            var stroke = atributo(no, "stroke") || strokePai;
            if (["path", "circle", "rect", "ellipse", "polygon", "polyline", "line", "text", "use"].indexOf(tag) !== -1) {
                if (fill !== "none") no.setAttribute("fill", tinta);
                if (stroke !== "none") no.setAttribute("stroke", tinta);
            }
            Array.prototype.slice.call(no.children || []).forEach(function (filho) { pintar(filho, fill, stroke); });
        }
        pintar(svg, "black", "none");
        svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    }
    function inicializar() {
        if (!configuracao) throw new Error("Configure as dependencias do Calendario geral.");
        if (inicializado) return;

        if (!calendarioAtual) return;

        var gradeDias = calendarioAtual.querySelector(".calendario-dias");
        var anoElemento = calendarioAtual.querySelector(".calendario-ano");
        if (!gradeDias || !anoElemento) return;
        inicializado = true;

        var dataSelecionada = "";
        var avisoCalendario = document.createElement("div");
        avisoCalendario.className = "check-calendario-status";
        avisoCalendario.setAttribute("role", "status");
        avisoCalendario.setAttribute("aria-live", "polite");
        calendarioAtual.appendChild(avisoCalendario);

        var feriadosFixos = {
            "01-01": "Confraternização Universal",
            "04-21": "Tiradentes",
            "05-01": "Dia do Trabalho",
            "09-07": "Independência do Brasil",
            "10-12": "Nossa Senhora Aparecida",
            "11-02": "Finados",
            "11-15": "Proclamação da República",
            "11-20": "Dia da Consciência Negra",
            "12-25": "Natal"
        };

        function limparElemento(elemento) {
            if (elemento === avisoCalendario) limparMenuRadial();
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

        function registroPendente(modulo, registro, estado) {
            var hojeISO = estado.dataLocal;
            var horario = String(estado.hora).padStart(2, "0") + ":" +
                String(estado.minuto).padStart(2, "0");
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
                            registro.horario < horario));
            }
            return !registro.concluido &&
                (registro.data < hojeISO ||
                    (registro.data === hojeISO &&
                        registro.horario < horario));
        }

        function carregarRegistros() {
            var encontrados = [];
            configuracao.obterCheckData().modulos.forEach(function (modulo) {
                configuracao.obterCheckData().listar(modulo).forEach(function (registro) {
                    encontrados.push({ modulo: modulo, registro: registro });
                });
            });
            return encontrados;
        }

        function registroAberto(modulo, registro) {
            if (modulo === "financeiro") return registro.tipo !== "receita" && !registro.pago;
            if (modulo === "estudo") return registro.tipo === "atividade" && !registro.concluida;
            return modulo === "rotina" ? !registro.concluida : !registro.concluido;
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
                configuracao.obterApp() &&
                typeof configuracao.obterApp().abrirModulo === "function"
            ) {
                configuracao.obterApp().abrirModulo(modulo, {
                    data: chave,
                    abrirFormulario: abrirFormulario
                });
                return;
            }

            document.body.classList.add("pagina-meus-planos-ativa");
            try {
                configuracao.salvarPaginaAtiva("meus-planos");
            } catch (erro) {
                configuracao.avisar("Não foi possível salvar a página ativa.", erro);
            }
            var atalho = document.querySelector(
                '.meus-planos-atalho[aria-label="' + nomesModulos[modulo] + '"]'
            );
            if (atalho) atalho.click();
        }

        function criarAcaoPlano(chave, circular) {
            return criarBotao(circular ? "+" : "+ Criar Plano",
                circular ? "check-calendario-adicionar" : "check-calendario-acao",
                function () {
                    if (configuracao.obterApp() &&
                        typeof configuracao.obterApp().criarPlanoNaData === "function") {
                        configuracao.obterApp().criarPlanoNaData(chave);
                    } else {
                        abrirModulo("financeiro", chave, true);
                    }
                });
        }
        function classificarEstadosRadiais(registros, estado) {
            return RADIAL_MODULES.map(function (modulo) {
                var itens = registros.filter(function (item) { return item.modulo === modulo.id; });
                if (!itens.length) return "ausente";
                var atrasados = itens.filter(function (item) { return registroPendente(item.modulo, item.registro, estado); }).length;
                return atrasados === 0 ? "normal" : atrasados === itens.length ? "atrasado" : "misto";
            });
        }
        function mostrarSelecao(chave, todosRegistros, erroDeLeitura, estado) {
            var preservarRadial = menuRadial &&
                menuRadial.chave === chave &&
                !erroDeLeitura;
            dataSelecionada = chave;
            if (preservarRadial) {
                Array.prototype.slice.call(avisoCalendario.children).forEach(function (no) {
                    if (no !== menuRadial.reserva) avisoCalendario.removeChild(no);
                });
            } else limparElemento(avisoCalendario);
            if (!chave) return;

            var mobile = typeof eventTarget.matchMedia === "function" &&
                eventTarget.matchMedia("(max-width: 652px)").matches;
            var registros = erroDeLeitura ? [] : buscarRegistrosDaData(chave, todosRegistros);
            estadosRadiais = erroDeLeitura ? null : classificarEstadosRadiais(registros, estado);
            if (preservarRadial) menuRadial.aplicarEstados();
            if (mobile && !erroDeLeitura && !preservarRadial) {
                var botao = criarAcaoPlano(chave, true);
                botao.setAttribute("aria-label", "Adicionar plano em " + chave.split("-").reverse().join("/"));
                avisoCalendario.appendChild(botao);

            }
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


            var pendentes = registros.filter(function (item) {
                return registroPendente(item.modulo, item.registro, estado);
            });

            if (!registros.length) {
                var vazio = document.createElement("p");
                vazio.textContent = "Nenhum plano cadastrado para esta data.";
                avisoCalendario.appendChild(vazio);
                if (!mobile) avisoCalendario.appendChild(criarAcaoPlano(chave, false));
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
            }
        }

        function atualizar(mes, ano) {
            var dias = gradeDias.querySelectorAll(".calendario-dia");
            var estado = estadoTemporal;
            var todosRegistros = [];
            var erroDeLeitura = null;
            try {
                todosRegistros = carregarRegistros();
            } catch (erro) {
                erroDeLeitura = erro;
            }
            dias.forEach(function (celula) {
                var chave = celula.dataset.date;
                celula.classList.toggle("hoje", chave === estado.dataLocal);
                celula.classList.toggle("dia-passado", chave < estado.dataLocal);
                var feriado = nomeFeriado(chave);
                if (erroDeLeitura) {
                    celula.setAttribute("aria-description", erroDeLeitura.message);
                    celula.classList.remove("tem-plano", "tem-pendencia", "tem-indicador-verde");
                    return;
                }
                celula.removeAttribute("aria-description");
                var registros = buscarRegistrosDaData(chave, todosRegistros);
                var pendencias = registros.filter(function (item) {
                    return registroPendente(item.modulo, item.registro, estado);
                });
                var abertos = registros.filter(function (item) {
                    return registroAberto(item.modulo, item.registro);
                });
                var naoVencidos = abertos.filter(function (item) {
                    return !registroPendente(item.modulo, item.registro, estado);
                });
                celula.classList.toggle("tem-plano", registros.length > 0);
                celula.classList.toggle("tem-pendencia", pendencias.length > 0);
                // Sem tarefas abertas, conservar o indicador de registros ja existente.
                celula.classList.toggle("tem-indicador-verde", naoVencidos.length > 0 ||
                    (abertos.length === 0 && registros.length > 0));
                celula.classList.toggle("feriado-nacional", Boolean(feriado));
                celula.classList.toggle("dia-selecionado", chave === dataSelecionada);
                celula.setAttribute("aria-pressed", chave === dataSelecionada ? "true" : "false");
                var partes = chave.split("-");
                var textoAcessivel = Number(partes[2]) + " de " +
                    nomesMeses[Number(partes[1]) - 1] + " de " + partes[0];
                if (feriado) textoAcessivel += ", feriado: " + feriado;
                if (registros.length) {
                    textoAcessivel += ", " + registros.length + " plano(s)";
                }
                if (pendencias.length) {
                    textoAcessivel += ", " + pendencias.length + " pendência(s)";
                }
                if (naoVencidos.length) {
                    textoAcessivel += ", " + naoVencidos.length + " tarefa(s) aberta(s) não vencida(s)";
                }
                celula.setAttribute("aria-label", textoAcessivel);
                celula.title = feriado || "";
            });

            if (dataSelecionada && (!dataCriacaoPlano || menuRadial)) {
                mostrarSelecao(dataSelecionada, todosRegistros, erroDeLeitura, estado);
            }

        }

        function iniciarSelecaoAno() {
            if (anoElemento.querySelector("input")) return;
            acompanharPeriodoAtual = false;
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
                    limparMenuRadial();
                    avisoCalendario.textContent = "Informe um ano entre 1900 e 2100.";
                    return;
                }
                anoAtual = novoAno;
                acompanharPeriodoAtual = false;
                dataCriacaoPlano = null;
                dataSelecionada = "";
                limparMenuRadial();
                var acaoCircular = avisoCalendario.querySelector(".check-calendario-adicionar");
                if (acaoCircular) avisoCalendario.removeChild(acaoCircular);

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
            acompanharPeriodoAtual = false;
            dataCriacaoPlano = null;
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
            acompanharPeriodoAtual = false;
            dataCriacaoPlano = null;
            atualizar(
                Number(calendarioAtual.dataset.mes),
                Number(calendarioAtual.dataset.ano)
            );
        });

        anoElemento.setAttribute("role", "button");
        anoElemento.setAttribute("tabindex", "0");
        anoElemento.setAttribute("aria-label", "Selecionar ano " + anoElemento.textContent.trim());
        anoElemento.addEventListener("click", iniciarSelecaoAno);
        anoElemento.addEventListener("keydown", function (evento) {
            if (evento.target !== anoElemento) return;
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

        eventTarget.addEventListener("check:dados-alterados", function () {
            atualizar(
                Number(calendarioAtual.dataset.mes),
                Number(calendarioAtual.dataset.ano)
            );
        });

        eventTarget.CheckCalendar = Object.freeze({
            atualizar: atualizar,
            dataSelecionada: function () { return dataSelecionada; }
        });
        function receberTempo(estado) {
            estadoTemporal = estado;
            if (acompanharPeriodoAtual && (
                Number(calendarioAtual.dataset.mes) !== estado.mes - 1 ||
                Number(calendarioAtual.dataset.ano) !== estado.ano
            )) {
                mesAtual = estado.mes - 1;
                anoAtual = estado.ano;
                preencherCalendario(mesAtual, anoAtual);
            } else {
                atualizar(Number(calendarioAtual.dataset.mes), Number(calendarioAtual.dataset.ano));
            }
        }
        eventTarget.addEventListener("check:tempo-alterado", function (evento) {
            receberTempo(evento.detail);
        });
        receberTempo(obterEstadoTemporal());
    }
    var api = Object.freeze({
        configurarDependencias: configurarDependencias,
        prepararGrade: prepararGrade,
        inicializar: inicializar,
        criarPlanoNaData: criarPlanoNaData
    });
    return api;
}));
