(function (root, factory) {
    "use strict";

    var api = factory();
    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckEstudoPainel = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    var configuracao = null;
    var instancia = null;

    function configurarDependencias(novasDependencias) {
        var metodosApp = [
            "elemento",
            "criarBotao",
            "criarMetrica",
            "dataISO",
            "formatarData",
            "limpar",
            "criarEstadoVazioMobile",
            "adicionarEstadoVazioMobile",
            "criarMesSelect",
            "abrirModulo",
            "criarPainel"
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
            throw new TypeError("Configure CheckApp, CheckData, document e o alvo de eventos do Estudo.");
        }
        configuracao = novasDependencias;
        return api;
    }

    function exigirDependencias() {
        if (!configuracao) {
            throw new Error("Configure as dependências antes de inicializar o painel Estudo.");
        }
    }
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
    var dias = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
    var relogio = eventTarget.CheckClock;
    var estadoTemporal = relogio && relogio.obterEstado();
    if (!estadoTemporal) {
        throw new Error("Inicialize CheckClock antes do painel Estudo.");
    }
    var dataCivilAtual = estadoTemporal.dataLocal;
    var competenciaOpcoes = dataCivilAtual.slice(0, 7);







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
        if (registro.dataPrazo && registro.dataPrazo < dataCivilAtual) return "Atrasada";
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

    var contextoDataCalendario = null;

    // Restaura apenas preenchimentos automáticos; vazio digitado também é edição.
    function aplicarDataCalendario(form) {
        if (!contextoDataCalendario) return;
        ["dataInicio", "dataPrazo"].forEach(function (nome) {
            var estado = contextoDataCalendario.campos[nome];
            if (estado.automatico && !estado.editado &&
                form.elements[nome].value === contextoDataCalendario.data) {
                form.elements[nome].value = estado.original;
            }
            estado.automatico = false;
        });
        var nome = form.elements.tipo.value === "assunto" ? "dataInicio" : "dataPrazo";
        var estado = contextoDataCalendario.campos[nome];
        if (!estado.editado) {
            form.elements[nome].value = contextoDataCalendario.data;
            estado.automatico = true;
        }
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
                dataInicio: dataCivilAtual,
                dataPrazo: "",
                horario: "",
                horasDiarias: 0,
                dias: [],
                concluida: false,
                prioritaria: false
            };
        },
        fillForm: function (form, dados) {
            contextoDataCalendario = null;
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
            if (!dados.id && dados.dataCalendario) {
                contextoDataCalendario = { data: dados.dataCalendario, campos: {} };
                ["dataInicio", "dataPrazo"].forEach(function (nome) {
                    contextoDataCalendario.campos[nome] = {
                        original: form.elements[nome].value,
                        automatico: false,
                        editado: false
                    };
                });
                aplicarDataCalendario(form);
            }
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
                CheckData.atualizar("estudo", registro.id, {
                    concluida: !registro.concluida
                });
            }
        },
        onFilterChange: function (manager) {
            manager.intencaoConsultaMensal = "manual";
            sincronizarMesEstudo();
            renderizarInicio();
        }
    });
    estudo.filter = dataCivilAtual.slice(0, 7);
    estudo.intencaoConsultaMensal = "automatica";

    function sincronizarMesEstudo() {
        var competenciaAtual = dataCivilAtual.slice(0, 7);
        [estudo.filterSelect, seletorMesEstudo].forEach(function (seletor, indice) {
            if (!seletor) return;
            if (seletor.options && (competenciaOpcoes !== competenciaAtual ||
                !Array.from(seletor.options).some(function (opcao) { return opcao.value === estudo.filter; }))) {
                app.criarMesSelect(seletor.className, indice ? "Selecionar mês de estudo" : "Filtrar registros por mês",
                    undefined, seletor, estudo.filter);
            }
            seletor.value = estudo.filter;
        });
        competenciaOpcoes = competenciaAtual;
    }

    estudo.form.elements.tipo.addEventListener("change", function () {
        aplicarDataCalendario(estudo.form);
    });
    ["dataInicio", "dataPrazo"].forEach(function (nome) {
        function marcarEdicao() {
            if (contextoDataCalendario) contextoDataCalendario.campos[nome].editado = true;
        }
        estudo.form.elements[nome].addEventListener("input", marcarEdicao);
        estudo.form.elements[nome].addEventListener("change", marcarEdicao);
    });
    estudo.form.addEventListener("reset", function () {
        contextoDataCalendario = null;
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
            todosRegistros = CheckData.listar("estudo");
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
                estudo.intencaoConsultaMensal = "manual";
                sincronizarMesEstudo();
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

    eventTarget.addEventListener("check:dados-alterados", function (evento) {
        if (evento.detail && evento.detail.modulo === "estudo") renderizarInicio();
    });
    function atualizarTempo(evento) {
        var estado = evento.detail;
        if (!estado || estado.dataLocal === dataCivilAtual) return;
        dataCivilAtual = estado.dataLocal;
        if (estudo.intencaoConsultaMensal === "automatica") estudo.filter = dataCivilAtual.slice(0, 7);
        sincronizarMesEstudo();
        estudo.render();
        renderizarInicio();
    }
    eventTarget.addEventListener("check:tempo-alterado", atualizarTempo);
    sincronizarMesEstudo();
    renderizarInicio();

    instancia = estudo;
    return estudo;
    }

    var api = Object.freeze({
        configurarDependencias: configurarDependencias,
        inicializar: inicializar,
        atividades: atividades,
        resumoEstudo: resumoEstudo,
        filtrarMesEstudo: filtrarMesEstudo
    });

    return api;
}));
