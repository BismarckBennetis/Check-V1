(function (root, factory) {
    "use strict";
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckLembretePainel = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";
    var configuracao = null;
    var instancia = null;
    function configurarDependencias(deps) {
        var metodosApp = [
            "elemento", "criarBotao", "criarMetrica", "dataMaisDias", "dataInicioSemana",
            "dataISO", "obterFaixaVisualizacao", "limpar", "formatarData",
            "criarEstadoVazioMobile", "adicionarEstadoVazioMobile", "abrirModulo", "criarPainel"
        ];
        if (!deps || !deps.app || metodosApp.some(function (nome) {
            return typeof deps.app[nome] !== "function";
        }) || !deps.CheckData || typeof deps.CheckData.listar !== "function" ||
            typeof deps.CheckData.atualizar !== "function" || !deps.document ||
            typeof deps.document.querySelector !== "function" || !deps.eventTarget ||
            typeof deps.eventTarget.addEventListener !== "function") {
            throw new TypeError("Configure app, CheckData, document e eventTarget do Lembrete.");
        }
        configuracao = deps;
        return api;
    }
    // Ontem é a data do registro, não da conclusão.
    // Categorias dependem do texto; erro de leitura mantém progresso/indicadores.
    function inicializar() {
        if (!configuracao) throw new Error("Configure as dependencias antes de inicializar o Lembrete.");
        if (instancia) return instancia;
        var app = configuracao.app;
        var CheckData = configuracao.CheckData;
        var document = configuracao.document;
        var eventTarget = configuracao.eventTarget;
        var elemento = app.elemento;
        var criarBotao = app.criarBotao;
        var criarMetrica = app.criarMetrica;
        var dataMaisDias = app.dataMaisDias;
        var dataInicioSemana = app.dataInicioSemana;
        var estadoTemporal = eventTarget.CheckClock && eventTarget.CheckClock.obterEstado();
        if (!estadoTemporal) throw new Error("Inicialize CheckClock antes do painel Lembrete.");
        var hoje = estadoTemporal.dataLocal;
        var competenciaOpcoes = hoje.slice(0, 7);
        var dataExibida = hoje;
        var acompanharDataAtual = true;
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

        function estaVencido(registro, tempo) {
            tempo = tempo || estadoTemporal;
            var minutoLocal = String(tempo.hora).padStart(2, "0") + ":" +
                String(tempo.minuto).padStart(2, "0");
            return registro.data < tempo.dataLocal ||
                (registro.data === tempo.dataLocal && registro.horario < minutoLocal);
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
            acompanharDataAtual = false;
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
                registros = CheckData.listar("lembrete").sort(function (a, b) {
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
                    CheckData.atualizar("lembrete", registro.id, {
                        concluido: !registro.concluido
                    });
                }
            },
            onFilterChange: function (manager) {
                manager.intencaoConsultaMensal = "manual";
                sincronizarMesLembrete();
                acompanharDataAtual = false;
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

        lembrete.filter = hoje.slice(0, 7);
        lembrete.intencaoConsultaMensal = "automatica";

        function sincronizarMesLembrete() {
            var seletor = lembrete.filterSelect;
            var competenciaAtual = hoje.slice(0, 7);
            if (seletor) {
                if (seletor.options && (competenciaOpcoes !== competenciaAtual ||
                    !Array.from(seletor.options).some(function (opcao) { return opcao.value === lembrete.filter; }))) {
                    app.criarMesSelect(seletor.className, "Filtrar registros por mês", undefined, seletor, lembrete.filter);
                }
                seletor.value = lembrete.filter;
            }
            competenciaOpcoes = competenciaAtual;
        }

        if (painelInicio) {
            var cartaoMes = painelInicio.querySelector(".lembrete-mes-card");
            if (cartaoMes) {
                seletorData = elemento("input", "check-reminder-date-picker");
                seletorData.type = "date";
                seletorData.setAttribute("aria-label", "Selecionar data dos lembretes");
                cartaoMes.appendChild(seletorData);
                seletorData.addEventListener("change", function () {
                    if (!seletorData.value) return;
                    acompanharDataAtual = false;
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
                    var registro = CheckData.listar("lembrete").find(function (item) {
                        return item.id === artigo.dataset.recordId;
                    });
                    if (!registro) return;
                    if (acao.dataset.checkAction === "alternar-conclusao") {
                        CheckData.atualizar("lembrete", registro.id, {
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

        eventTarget.addEventListener("check:dados-alterados", function (evento) {
            if (evento.detail && evento.detail.modulo === "lembrete") {
                renderizarInicio();
            }
        });
        function atualizarTempo(evento) {
            var novo = evento.detail;
            if (!novo) return;
            var anterior = estadoTemporal;
            var mudouDia = anterior.dataLocal !== novo.dataLocal;
            estadoTemporal = novo;
            hoje = novo.dataLocal;
            var mudouConsultaMensal = lembrete.intencaoConsultaMensal === "automatica" && lembrete.filter !== hoje.slice(0, 7);
            if (mudouConsultaMensal) lembrete.filter = hoje.slice(0, 7);
            if (mudouDia) sincronizarMesLembrete();
            if (acompanharDataAtual && mudouDia) dataExibida = hoje;
            if (!mudouDia && anterior.hora === novo.hora && anterior.minuto === novo.minuto) return;
            var mudouClassificacao;
            var mudouOntem = false;
            try {
                var registros = CheckData.listar("lembrete");
                mudouClassificacao = registros.some(function (registro) {
                    return !registro.concluido && estaVencido(registro, anterior) !== estaVencido(registro, novo);
                });
                if (mudouDia && !acompanharDataAtual) {
                    var faixa = faixaVisualizacao();
                    var ontemAnterior = dataMaisDias(anterior.dataLocal, -1);
                    var ontemAtual = dataMaisDias(hoje, -1);
                    mudouOntem = registros.some(function (registro) {
                        return registro.concluido &&
                            (registro.data < faixa.inicio || registro.data > faixa.fim) &&
                            (registro.data === ontemAnterior || registro.data === ontemAtual);
                    });
                }
            } catch (erro) {
                lembrete.render();
                renderizarInicio();
                return;
            }
            if (mudouClassificacao || mudouConsultaMensal) lembrete.render();
            if ((mudouDia && acompanharDataAtual) || mudouClassificacao || mudouOntem) {
                renderizarInicio();
            } else if (mudouDia && painelInicio && visualizacaoLembrete === "hoje") {
                var titulo = painelInicio.querySelector("#card-lembrete-hoje > h3");
                if (titulo) titulo.textContent = dataExibida === hoje ? "Hoje" : app.formatarData(dataExibida);
            }
        }
        eventTarget.addEventListener("check:tempo-alterado", atualizarTempo);
        sincronizarMesLembrete();
        renderizarInicio();
        instancia = lembrete;
        return lembrete;
    }
    var api = Object.freeze({ configurarDependencias: configurarDependencias, inicializar: inicializar });
    return api;
}));
