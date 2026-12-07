(function (root, factory) {
    "use strict";
    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckRotinaPainel = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";
    var configuracao = null;
    var instancia = null;

    function configurarDependencias(deps) {
        var metodosApp = [
            "elemento", "criarBotao", "criarMetrica", "dataISO", "dataMaisDias",
            "formatarData", "limpar", "criarMesSelect", "adicionarEstadoVazioMobile",
            "abrirModulo", "criarPainel"
        ];
        var metodosDados = ["listar", "atualizar", "obterMetadado", "definirMetadado"];
        if (!deps || !deps.app || metodosApp.some(function (nome) {
            return typeof deps.app[nome] !== "function";
        }) || !deps.CheckData || metodosDados.some(function (nome) {
            return typeof deps.CheckData[nome] !== "function";
        }) || !deps.document || !deps.eventTarget ||
            typeof deps.eventTarget.addEventListener !== "function" ||
            typeof deps.confirm !== "function") {
            throw new TypeError("Configure app, CheckData, document, eventTarget e confirm da Rotina.");
        }
        configuracao = deps;
        return api;
    }

    function inicializar() {
        if (!configuracao) throw new Error("Configure as dependencias antes de inicializar a Rotina.");
        if (instancia) return instancia;
        var app = configuracao.app;
        var CheckData = configuracao.CheckData;
        var document = configuracao.document;
        var eventTarget = configuracao.eventTarget;
        var confirm = configuracao.confirm;
        var elemento = app.elemento;
        var criarBotao = app.criarBotao;
        var criarMetrica = app.criarMetrica;
        var dataMaisDias = app.dataMaisDias;
        var estadoTemporal = eventTarget.CheckClock && eventTarget.CheckClock.obterEstado();
        if (!estadoTemporal) throw new Error("Inicialize CheckClock antes do painel Rotina.");
        var hoje = estadoTemporal.dataLocal;
        var competenciaOpcoes = hoje.slice(0, 7);
        var dataExibida = hoje;
        var acompanharDataAtual = true;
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
                var hora = estadoTemporal.hora;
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
                    CheckData.atualizar("rotina", registro.id, {
                        concluida: !registro.concluida
                    });
                }
            },
            onFilterChange: function (manager) {
                acompanharDataAtual = false;
                dataExibida = manager.filter + "-01";
                if (seletorMesRotina) seletorMesRotina.value = manager.filter;
                if (calendarioRotina) calendarioRotina.value = dataExibida;
                renderizarInicio();
            }
        });

        function sincronizarMesRotina() {
            var competenciaAtual = hoje.slice(0, 7);
            [rotina.filterSelect, seletorMesRotina].forEach(function (seletor, indice) {
                if (!seletor) return;
                if (seletor.options && (competenciaOpcoes !== competenciaAtual ||
                    !Array.from(seletor.options).some(function (opcao) { return opcao.value === rotina.filter; }))) {
                    app.criarMesSelect(seletor.className, indice ? "Selecionar mês da rotina" : "Filtrar registros por mês",
                        undefined, seletor, rotina.filter);
                }
                seletor.value = rotina.filter;
            });
            competenciaOpcoes = competenciaAtual;
        }

        function estaAtrasada(registro, tempo) {
            tempo = tempo || estadoTemporal;
            var minutoLocal = String(tempo.hora).padStart(2, "0") + ":" +
                String(tempo.minuto).padStart(2, "0");
            return !registro.concluida && (registro.data < tempo.dataLocal ||
                (registro.data === tempo.dataLocal && registro.horario < minutoLocal));
        }

        function criarLinha(registro, lista) {
            var linha = elemento("div", "rotina-item-horario");
            linha.dataset.recordId = registro.id;
            var atrasada = estaAtrasada(registro);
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
            acompanharDataAtual = false;
            dataExibida = data;
            rotina.filter = dataExibida.slice(0, 7);
            sincronizarMesRotina();
            if (seletorMesRotina) seletorMesRotina.value = rotina.filter;
            if (calendarioRotina) calendarioRotina.value = dataExibida;
            rotina.render();
            renderizarInicio();
        }

        function alternarConclusaoDia(data) {
            var confirmacoes = CheckData.obterMetadado(
                "rotina",
                "dias-concluidos"
            ) || {};
            if (!confirmacoes || typeof confirmacoes !== "object" || Array.isArray(confirmacoes)) {
                throw new Error("Os registros de conclusão semanal estão inválidos.");
            }
            if (confirmacoes[data] && confirmacoes[data].concluida) {
                delete confirmacoes[data];
            } else {
                var registros = CheckData.listar("rotina");
                var pendencias = registros.some(function (registro) {
                    return registro.data === data && !registro.concluida;
                });
                if (pendencias && !confirm(
                    "Este dia ainda possui tarefas pendentes. Deseja marcá-lo como concluído sem alterar essas tarefas?"
                )) {
                    return;
                }
                confirmacoes[data] = {
                    concluida: true,
                    pendencias: pendencias
                };
            }
            CheckData.definirMetadado(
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
                registros = CheckData.listar("rotina");
                diasManuais = CheckData.obterMetadado(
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
            sincronizarMesRotina();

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
                    acompanharDataAtual = false;
                    dataExibida = dataMaisDias(
                        dataExibida,
                        botao.classList.contains("rotina-agenda-seta-anterior") ? -1 : 1
                    );
                    rotina.filter = dataExibida.slice(0, 7);
                    sincronizarMesRotina();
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
                var registro = CheckData.listar("rotina").find(function (item) {
                    return item.id === linha.dataset.recordId;
                });
                if (!registro) return;
                if (botao.dataset.checkAction === "alternar-conclusao") {
                    CheckData.atualizar("rotina", registro.id, {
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

        eventTarget.addEventListener("check:dados-alterados", function (evento) {
            if (evento.detail && evento.detail.modulo === "rotina") renderizarInicio();
        });
        function atualizarTempo(evento) {
            var novo = evento.detail;
            if (!novo) return;
            var anterior = estadoTemporal;
            estadoTemporal = novo;
            hoje = novo.dataLocal;
            var mudouExibicao = acompanharDataAtual && dataExibida !== hoje;
            var filtroAnterior = rotina.filter;
            if (mudouExibicao) {
                dataExibida = hoje;
                rotina.filter = dataExibida.slice(0, 7);
                sincronizarMesRotina();
            }
            if (!mudouExibicao && anterior.dataLocal !== hoje) sincronizarMesRotina();
            if (!mudouExibicao && anterior.dataLocal === hoje &&
                    anterior.hora === novo.hora && anterior.minuto === novo.minuto) return;
            var mudouClassificacao;
            try {
                mudouClassificacao = CheckData.listar("rotina").some(function (registro) {
                    return estaAtrasada(registro, anterior) !== estaAtrasada(registro, novo);
                });
            } catch (erro) {
                renderizarInicio();
                return;
            }
            if (mudouExibicao || mudouClassificacao) {
                renderizarInicio();
                if (mudouExibicao && filtroAnterior !== rotina.filter) rotina.render();
            } else if (anterior.dataLocal !== hoje) {
                var painel = document.querySelector("#painel-rotina");
                var titulo = painel && painel.querySelector(".rotina-agenda-hoje .rotina-agenda-cabecalho h3");
                if (titulo) {
                    var nomeDia = isoParaData(dataExibida).toLocaleDateString("pt-BR", { weekday: "long" });
                    titulo.textContent = (dataExibida === hoje ? "Hoje" : app.formatarData(dataExibida)) + " - " + nomeDia;
                }
            }
        }
        eventTarget.addEventListener("check:tempo-alterado", atualizarTempo);
        renderizarInicio();
        instancia = rotina;
        return rotina;
    }

    var api = Object.freeze({ configurarDependencias: configurarDependencias, inicializar: inicializar });
    return api;
}));
