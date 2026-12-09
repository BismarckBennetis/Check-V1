(function (root, factory) {
    "use strict";

    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckCompromissoPainel = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    var configuracao = null;
    var instancia = null;

    function configurarDependencias(novasDependencias) {
        var metodosApp = [
            "elemento", "criarBotao", "criarMetrica", "dataISO", "dataMaisDias",
            "formatarData", "limpar", "obterFaixaVisualizacao",
            "criarEstadoVazioMobile", "adicionarEstadoVazioMobile",
            "abrirModulo", "criarPainel"
        ];
        if (!novasDependencias || !novasDependencias.app ||
            metodosApp.some(function (nome) {
                return typeof novasDependencias.app[nome] !== "function";
            }) || !novasDependencias.CheckData ||
            typeof novasDependencias.CheckData.listar !== "function" ||
            typeof novasDependencias.CheckData.atualizar !== "function" ||
            !novasDependencias.document ||
            !novasDependencias.eventTarget ||
            typeof novasDependencias.eventTarget.addEventListener !== "function") {
            throw new TypeError("Configure CheckApp, CheckData, document e o alvo de eventos do Compromisso.");
        }
        configuracao = novasDependencias;
        return api;
    }

    function exigirDependencias() {
        if (!configuracao) {
            throw new Error("Configure as dependencias antes de inicializar o painel Compromisso.");
        }
    }

    function inicializar() {
        exigirDependencias();
        if (instancia) return instancia;
        var app = configuracao.app;
        var CheckData = configuracao.CheckData;
        var document = configuracao.document;
        var eventTarget = configuracao.eventTarget;
    var elemento = app.elemento;
    var criarBotao = app.criarBotao;
    var criarMetrica = app.criarMetrica;
    var dataMaisDias = app.dataMaisDias;
    var estadoTemporal = eventTarget.CheckClock && eventTarget.CheckClock.obterEstado();
    if (!estadoTemporal) throw new Error("Inicialize CheckClock antes do painel Compromisso.");
    var dataReal = estadoTemporal.dataLocal;
    var dataExibida = dataReal;
    var acompanharDataAtual = true;
    var visualizacaoCompromisso = "hoje";

    function passou(registro, tempo) {
        tempo = tempo || estadoTemporal;
        var minutoLocal = String(tempo.hora).padStart(2, "0") + ":" +
            String(tempo.minuto).padStart(2, "0");
        return registro.data < tempo.dataLocal ||
            (registro.data === tempo.dataLocal && registro.horario < minutoLocal);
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
            { name: "dataAviso", label: "Me Avise:", type: "date" },
            { name: "horarioAviso", label: "\u00e0s:", type: "time" },
            { name: "concluido", label: "Compromisso concluído", type: "checkbox" },
            { name: "prioritario", label: "Marcar como prioritário", type: "checkbox" }
        ],
        defaults: function () {
            return {
                data: dataReal,
                horario: "09:00",
                local: "",
                dataAviso: "",
                horarioAviso: "",
                concluido: false,
                prioritario: false
            };
        },
        fillForm: function (form, dados) {
            form.elements.titulo.value = dados.titulo || "";
            form.elements.descricao.value = dados.descricao || "";
            form.elements.data.value = dados.data || dataReal;
            form.elements.horario.value = dados.horario || "09:00";
            form.elements.local.value = dados.local || "";
            form.elements.dataAviso.value = dados.dataAviso || "";
            form.elements.horarioAviso.value = dados.horarioAviso || "";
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
                dataAviso: form.elements.dataAviso.value,
                horarioAviso: form.elements.horarioAviso.value,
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
                CheckData.atualizar("compromisso", registro.id, {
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
        var aviso = elemento("div", "compromisso-evento-aviso");
        aviso.setAttribute("aria-label", "Aviso do compromisso");
        [
            ["Me Avise:", registro.dataAviso ? app.formatarData(registro.dataAviso) : ""],
            ["\u00e0s:", registro.horarioAviso || ""]
        ].forEach(function (par) {
            var campoAviso = elemento("div", "compromisso-aviso-campo compromisso-evento-dado");
            campoAviso.appendChild(elemento("span", "", par[0]));
            campoAviso.appendChild(elemento("strong", "", par[1]));
            aviso.appendChild(campoAviso);
        });
        dados.appendChild(aviso);
        artigo.appendChild(dados);
        if (registro.descricao) {
            var descricao = elemento("div", "compromisso-evento-anotacoes");
            descricao.appendChild(elemento("span", "", "Descrição"));
            descricao.appendChild(elemento("p", "", registro.descricao));
            artigo.appendChild(descricao);
        }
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
            registros = CheckData.listar("compromisso").sort(function (a, b) {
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

            if (data) {
                if (prioridade) {
                    data.textContent = app.formatarData(prioridade.data);
                } else {
                    data.innerHTML = '<svg width="54" height="12" viewBox="0 0 54 12" role="img" aria-label="Sem data"><path d="M1 10H9 M13 11L16 2 M20 10H28 M32 11L35 2 M39 10H53" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
                }
            }

            if (horario) {
                if (prioridade) {
                    horario.textContent = prioridade.horario;
                } else {
                    horario.innerHTML = '<svg width="28" height="12" viewBox="0 0 28 12" role="img" aria-label="Sem horário"><path d="M1 10H10 M18 10H27" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="14" cy="4" r="0.9" fill="currentColor"/><circle cx="14" cy="8" r="0.9" fill="currentColor"/></svg>';
                }
            }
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
                if (tituloAgenda && visualizacaoCompromisso === "hoje" &&
            dataExibida === estadoTemporal.dataLocal) {

            var diaCivil = new Date(dataReal + "T12:00:00");

            var nomeCivil = diaCivil.toLocaleDateString("pt-BR", {
                weekday: "long"
            }).slice(0, 3);

            var mesCivil = diaCivil.toLocaleDateString("pt-BR", {
                month: "long"
            });

            nomeCivil = nomeCivil.charAt(0).toUpperCase() + nomeCivil.slice(1);
            mesCivil = mesCivil.charAt(0).toUpperCase() + mesCivil.slice(1);

            app.limpar(tituloAgenda);

            tituloAgenda.appendChild(elemento("strong", "", "HOJE"));


var textoData = elemento("span", "compromisso-agenda-data-texto");

textoData.appendChild(elemento("span", "", " - "));

textoData.appendChild(elemento(
    "em",
    "",
    nomeCivil + ", " +
    String(diaCivil.getDate()).padStart(2, "0") +
    " de " + mesCivil
));

textoData.appendChild(elemento(
    "span",
    "",
    " - " + diaCivil.getFullYear()
));

tituloAgenda.appendChild(textoData);
        }
    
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

                function abrirAgendaHoje(modo, dataSelecionada) {
        var dialog = document.querySelector("#compromisso-hoje-dialog");
        var lista = document.querySelector("#compromisso-hoje-lista");
        var data = document.querySelector("#compromisso-hoje-data");
        var tituloDialog = document.querySelector("#compromisso-hoje-titulo");
        var seletorDias = document.querySelector("#compromisso-semanal-dias");
        var anterior = document.querySelector("#compromisso-mensal-anterior");
        var proximo = document.querySelector("#compromisso-mensal-proximo");

        if (!dialog || !lista || !data || !tituloDialog ||
            !seletorDias || !anterior || !proximo) return false;

        var semanal = modo === "semanal";
        var mensal = modo === "mensal";
        var dataAtiva = (semanal || mensal) && dataSelecionada
            ? dataSelecionada : dataReal;
        var dia = new Date(dataAtiva + "T12:00:00");
        var mesAtivo = dataAtiva.slice(0, 7);

        dialog.setAttribute("data-modo", mensal ? "mensal" : semanal ? "semanal" : "hoje");
        tituloDialog.textContent = mensal ? "Mensal" : semanal ? "Semanal" : "Hoje";

        seletorDias.hidden = !semanal;
        anterior.hidden = !mensal;
        proximo.hidden = !mensal;

        app.limpar(seletorDias);

        function capitalizar(texto) {
            return texto.charAt(0).toUpperCase() + texto.slice(1);
        }

        function nomeDia(valor) {
            return capitalizar(valor.toLocaleDateString("pt-BR", { weekday: "long" }));
        }

        function moverMes(direcao) {
            var novoMes = new Date(dia);

            novoMes.setDate(1);
            novoMes.setMonth(novoMes.getMonth() + direcao);

            abrirAgendaHoje("mensal", app.dataISO(novoMes));
        }

        anterior.onclick = mensal ? function () { moverMes(-1); } : null;
        proximo.onclick = mensal ? function () { moverMes(1); } : null;

        if (mensal) {
            data.textContent = capitalizar(dia.toLocaleDateString("pt-BR", {
                month: "long"
            })) + " / " + dia.getFullYear();

        } else if (semanal) {
            var inicioSemana = new Date(dataReal + "T12:00:00");

            inicioSemana.setDate(inicioSemana.getDate() - inicioSemana.getDay());

            var fimSemana = new Date(inicioSemana);

            fimSemana.setDate(fimSemana.getDate() + 6);

            var formato = { day: "2-digit", month: "2-digit" };

            data.textContent = inicioSemana.toLocaleDateString("pt-BR", formato) +
                " a " + fimSemana.toLocaleDateString("pt-BR", formato);

            ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].forEach(function (nome, indice) {
                var diaBotao = new Date(inicioSemana);

                diaBotao.setDate(inicioSemana.getDate() + indice);

                var dataBotao = app.dataISO(diaBotao);
                var botao = elemento("button", "compromisso-semanal-dia");

                botao.type = "button";

                botao.setAttribute("aria-pressed", String(dataBotao === dataAtiva));
                botao.setAttribute("data-dia", dataBotao);

                botao.appendChild(elemento("span", "", nome));

                botao.appendChild(elemento(
                    "span",
                    "compromisso-semanal-dia-numero",
                    String(diaBotao.getDate()).padStart(2, "0")
                ));

                botao.addEventListener("click", function () {
                    abrirAgendaHoje("semanal", dataBotao);

                    var selecionado = seletorDias.querySelector(
                        '[data-dia="' + dataBotao + '"]'
                    );

                    if (selecionado) {
                        selecionado.focus({ preventScroll: true });
                    }
                });

                seletorDias.appendChild(botao);
            });

        } else {
            data.textContent = nomeDia(dia) + " · " +
                app.formatarData(dataAtiva).slice(0, 5);
        }

        var periodos = [
            {
                titulo: "Manhã",
                inicio: 0,
                fim: 12,
                icone: '<path d="M3 18h18 M7 15a5 5 0 0 1 10 0 M12 2v4 M4 6l3 3 M20 6l-3 3 M2 12h3 M19 12h3"/>'
            },
            {
                titulo: "Tarde",
                inicio: 12,
                fim: 18,
                icone: '<circle cx="12" cy="12" r="5"/><path d="M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2"/>'
            },
            {
                titulo: "Noite",
                inicio: 18,
                fim: 24,
                icone: '<path d="M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z"/>'
            }
        ];

        app.limpar(lista);

        var registros;

        try {
            registros = CheckData.listar("compromisso")
                .filter(function (registro) {
                    return mensal
                        ? registro.data.slice(0, 7) === mesAtivo
                        : registro.data === dataAtiva;
                })
                .sort(function (a, b) {
                    return a.data.localeCompare(b.data) ||
                        a.horario.localeCompare(b.horario);
                });

        } catch (erro) {
            registros = null;

            lista.appendChild(elemento(
                "p",
                "compromisso-hoje-vazio",
                "Não foi possível carregar os compromissos."
            ));
        }

        if (registros) {

            if (mensal) {
                var porData = new Map();

                registros.forEach(function (registro) {
                    if (!porData.has(registro.data)) {
                        porData.set(registro.data, {
                            titulo: nomeDia(new Date(registro.data + "T12:00:00")),
                            numero: registro.data.slice(-2),
                            atividades: []
                        });
                    }

                    porData.get(registro.data).atividades.push(registro);
                });

                periodos = Array.from(porData.values());

                if (!periodos.length) {
                    lista.appendChild(elemento(
                        "p",
                        "compromisso-hoje-vazio",
                        "Nenhum compromisso neste mês."
                    ));
                }
            }

            periodos.forEach(function (periodo) {
                var grupo = elemento(
                    "section",
                    "compromisso-hoje-periodo"
                );

                var titulo = elemento(
                    "h3",
                    "compromisso-hoje-periodo-titulo"
                );

                if (mensal) {
                    titulo.appendChild(elemento(
                        "span",
                        "compromisso-mensal-dia-numero",
                        periodo.numero
                    ));

                } else {
                    var icone = elemento("span");

                    icone.innerHTML =
                        '<svg viewBox="0 0 24 24" fill="none" ' +
                        'stroke="currentColor" stroke-width="1.8" ' +
                        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                        periodo.icone +
                        '</svg>';

                    titulo.appendChild(icone);
                }

                titulo.appendChild(elemento("span", "", periodo.titulo));
                grupo.appendChild(titulo);

                var atividades = mensal
                    ? periodo.atividades
                    : registros.filter(function (registro) {
                        var hora = Number(registro.horario.split(":")[0]);

                        return hora >= periodo.inicio &&
                            hora < periodo.fim;
                    });

                if (!atividades.length) {
                    grupo.appendChild(elemento(
                        "p",
                        "compromisso-hoje-vazio",
                        "Nenhum compromisso"
                    ));

                } else {
                    var linhaTempo = elemento(
                        "ul",
                        "compromisso-hoje-atividades"
                    );

                    atividades.forEach(function (registro) {
                        var atividade = elemento(
                            "li",
                            "compromisso-hoje-atividade"
                        );

                        atividade.appendChild(elemento(
                            "span",
                            "compromisso-hoje-horario",
                            registro.horario
                        ));

                        atividade.appendChild(elemento(
                            "span",
                            "compromisso-hoje-atividade-nome",
                            registro.titulo
                        ));

                        linhaTempo.appendChild(atividade);
                    });

                    grupo.appendChild(linhaTempo);
                }

                lista.appendChild(grupo);
            });
        }

        if (!dialog.open) dialog.showModal();

        lista.scrollTop = 0;

        return true;
    }

    function moverVisualizacaoCompromisso(direcao) {
        acompanharDataAtual = false;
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
                app.abrirModulo("compromisso", { abrirFormulario: true, data: dataReal });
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

                if (
                    typeof eventTarget.matchMedia === "function" &&
                    eventTarget.matchMedia("(max-width: 999px)").matches
                ) {
                    if (
                        textoCategoria.indexOf("hoje") !== -1 &&
                        abrirAgendaHoje("hoje")
                    ) {
                        return;
                    }

                                        if (
                        textoCategoria.indexOf("semanal") !== -1 &&
                        abrirAgendaHoje("semanal")
                    ) {
                        return;
                    }

                    if (
                        textoCategoria.indexOf("mensal") !== -1 &&
                        abrirAgendaHoje("mensal")
                    ) {
                        return;
                    }
                }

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
            var registro = CheckData.listar("compromisso").find(function (item) {
                return item.id === artigo.dataset.recordId;
            });
            if (registro) {
                CheckData.atualizar("compromisso", registro.id, {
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

    eventTarget.addEventListener("check:dados-alterados", function (evento) {
        if (evento.detail && evento.detail.modulo === "compromisso") renderizarInicio();
    });
    function atualizarTempo(evento) {
        var novo = evento.detail;
        if (!novo) return;
        var anterior = estadoTemporal;
        estadoTemporal = novo;
        dataReal = novo.dataLocal;
        var mudouExibicao = acompanharDataAtual && dataExibida !== dataReal;
        if (mudouExibicao) dataExibida = dataReal;
        if (!mudouExibicao && anterior.dataLocal === novo.dataLocal &&
                anterior.hora === novo.hora && anterior.minuto === novo.minuto) return;
        var mudouClassificacao;
        try {
            mudouClassificacao = CheckData.listar("compromisso").some(function (registro) {
                return !registro.concluido && passou(registro, anterior) !== passou(registro, novo);
            });
        } catch (erro) {
            compromisso.render();
            renderizarInicio();
            return;
        }
        if (mudouClassificacao) compromisso.render();
        if (mudouExibicao || mudouClassificacao) renderizarInicio();
    }
    eventTarget.addEventListener("check:tempo-alterado", atualizarTempo);
    renderizarInicio();
    instancia = compromisso;
    return compromisso;
    }

    var api = Object.freeze({
        configurarDependencias: configurarDependencias,
        inicializar: inicializar
    });
    return api;
}));
