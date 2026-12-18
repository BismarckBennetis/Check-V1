(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.CheckRotinaPainel = api;
  }
})(typeof window !== "undefined" ? window : this, function () {
  "use strict";
  var configuracao = null;
  var instancia = null;

  function configurarDependencias(deps) {
    var metodosApp = [
      "elemento",
      "criarBotao",
      "criarMetrica",
      "dataISO",
      "dataMaisDias",
      "formatarData",
      "limpar",
      "criarMesSelect",
      "abrirModulo",
      "criarPainel",
    ];
    var metodosDados = [
      "listar",
      "atualizar",
      "obterMetadado",
      "definirMetadado",
    ];
    if (
      !deps ||
      !deps.app ||
      metodosApp.some(function (nome) {
        return typeof deps.app[nome] !== "function";
      }) ||
      !deps.CheckData ||
      metodosDados.some(function (nome) {
        return typeof deps.CheckData[nome] !== "function";
      }) ||
      !deps.document ||
      !deps.eventTarget ||
      typeof deps.eventTarget.addEventListener !== "function" ||
      typeof deps.confirm !== "function"
    ) {
      throw new TypeError(
        "Configure app, CheckData, document, eventTarget e confirm da Rotina.",
      );
    }
    configuracao = deps;
    return api;
  }

  function inicializar() {
    if (!configuracao)
      throw new Error(
        "Configure as dependencias antes de inicializar a Rotina.",
      );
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
    var estadoTemporal =
      eventTarget.CheckClock && eventTarget.CheckClock.obterEstado();
    if (!estadoTemporal)
      throw new Error("Inicialize CheckClock antes do painel Rotina.");
    var hoje = estadoTemporal.dataLocal;
    var competenciaOpcoes = hoje.slice(0, 7);
    var dataExibida = hoje;
    var acompanharDataAtual = true;
    var periodoSelecionado = "";
    var gestoLista = null;
    var calendarioRotina = null;
    var calendarioRotinaAmanha = null;
    var dataExibidaAmanha = dataMaisDias(hoje, 1);
    var acompanharDataAmanha = true;

    function calcularResumo(registros) {
      var dia = registros.filter(function (registro) {
        return (
          registro.data === dataExibida &&
          (!periodoSelecionado || registro.periodo === periodoSelecionado)
        );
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
          ? Math.round(
              (dia.filter(function (registro) {
                return registro.concluida;
              }).length /
                dia.length) *
                100,
            )
          : 0,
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
          : 0,
      };
      container.appendChild(criarMetrica("Atividades", String(resumo.total)));
      container.appendChild(
        criarMetrica("Pendentes", String(resumo.pendentes)),
      );
      container.appendChild(
        criarMetrica("Concluídas", String(resumo.concluidas)),
      );
      container.appendChild(
        criarMetrica("Progresso do mês", resumo.progresso + "%"),
      );
    }

    function renderizarRegistro(registro) {
      var artigo = elemento("article", "check-record check-routine-record");
      artigo.dataset.recordId = registro.id;
      var cabecalho = elemento("header", "check-record-header");
      cabecalho.appendChild(elemento("h3", "", registro.titulo));
      cabecalho.appendChild(
        elemento(
          "span",
          "check-record-state",
          registro.concluida ? "Concluída" : "Pendente",
        ),
      );
      artigo.appendChild(cabecalho);
      artigo.appendChild(
        elemento(
          "p",
          "check-record-meta",
          app.formatarData(registro.data) +
            " · " +
            registro.horario +
            " · " +
            registro.periodo,
        ),
      );
      if (registro.descricao) {
        artigo.appendChild(
          elemento("p", "check-record-description", registro.descricao),
        );
      }
      var acoes = elemento("div", "check-record-actions");
      var concluir = criarBotao(
        registro.concluida ? "Marcar pendente" : "Marcar concluída",
        "check-record-action",
        null,
      );
      concluir.dataset.checkAction = "alternar-conclusao";
      acoes.appendChild(concluir);
      var editar = criarBotao("Editar", "check-record-action", null);
      editar.dataset.checkAction = "editar";
      acoes.appendChild(editar);
      var excluir = criarBotao(
        "Excluir",
        "check-record-action check-record-delete",
        null,
      );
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
        {
          name: "titulo",
          label: "Atividade",
          type: "text",
          required: true,
          maxLength: 160,
        },
        {
          name: "descricao",
          label: "Descrição",
          type: "textarea",
          maxLength: 2000,
        },
        { name: "data", label: "Data", type: "date", required: true },
        { name: "horario", label: "Horário", type: "time", required: true },

        { name: "concluida", label: "Atividade concluída", type: "checkbox" },
      ],
      defaults: function () {
    return {
        data: dataExibida,
        horario: "09:00",
        concluida: false
    };
},
      fillForm: function (form, dados) {
        form.elements.titulo.value = dados.titulo || "";
        form.elements.descricao.value = dados.descricao || "";
        form.elements.data.value = dados.data || dataExibida;
        form.elements.horario.value = dados.horario || "09:00";

        form.elements.concluida.checked = Boolean(dados.concluida);
      },
      prepareForm: function (form) {
        return {
          titulo: form.elements.titulo.value,
          descricao: form.elements.descricao.value,
          data: form.elements.data.value,
          horario: form.elements.horario.value,

          concluida: form.elements.concluida.checked,
        };
      },
      filterRecords: function (registros, periodo) {
        return registrosDoMes(registros, periodo);
      },
      sort: function (a, b) {
        return (
          a.data.localeCompare(b.data) ||
          a.horario.localeCompare(b.horario) ||
          a.titulo.localeCompare(b.titulo, "pt-BR")
        );
      },
      isDuplicate: function (existente, novo) {
        return (
          existente.data === novo.data &&
          existente.horario === novo.horario &&
          existente.titulo.toLocaleLowerCase("pt-BR") ===
            novo.titulo.trim().toLocaleLowerCase("pt-BR")
        );
      },
      renderSummary: renderizarResumo,
      renderItem: renderizarRegistro,
      handleAction: function (acao, registro) {
        if (acao === "alternar-conclusao") {
          CheckData.atualizar("rotina", registro.id, {
            concluida: !registro.concluida,
          });
        }
      },
      onFilterChange: function (manager) {
        acompanharDataAtual = false;
        dataExibida = manager.filter + "-01";
        if (calendarioRotina) calendarioRotina.value = dataExibida;
        renderizarInicio();
      },
    });

        function sincronizarMesRotina() {
      var competenciaAtual = hoje.slice(0, 7);
      var seletor = rotina.filterSelect;

      if (seletor) {
        if (
          seletor.options &&
          (competenciaOpcoes !== competenciaAtual ||
            !Array.from(seletor.options).some(function (opcao) {
              return opcao.value === rotina.filter;
            }))
        ) {
          app.criarMesSelect(
            seletor.className,
            "Filtrar registros por mês",
            undefined,
            seletor,
            rotina.filter,
          );
        }

        seletor.value = rotina.filter;
      }

      competenciaOpcoes = competenciaAtual;
    }

    function estaAtrasada(registro, tempo) {
      tempo = tempo || estadoTemporal;
      var minutoLocal =
        String(tempo.hora).padStart(2, "0") +
        ":" +
        String(tempo.minuto).padStart(2, "0");
      return (
        !registro.concluida &&
        (registro.data < tempo.dataLocal ||
          (registro.data === tempo.dataLocal && registro.horario < minutoLocal))
      );
    }

    function criarLinha(registro, lista) {
      var modelo = !registro;
      var pendencia = lista.id === "lista-pendencias-rotina";
      var linha = elemento(
        "div",
        pendencia ? "rotina-pendencia-item" : "rotina-item-horario",
      );
      if (modelo) {
        linha.setAttribute("data-rotina-modelo", "true");
        linha.setAttribute("aria-hidden", "true");
      } else linha.dataset.recordId = registro.id;
      var atrasada = !modelo && estaAtrasada(registro);
      var estado = elemento(
        "span",
        (pendencia ? "rotina-pendencia-status " : "") +
          "rotina-status " +
          (modelo
            ? "rotina-status-neutro"
            : registro.concluida
              ? "rotina-status-ok"
              : "rotina-status-pendente" +
                (atrasada ? " check-routine-overdue" : "")),
      );
      if (!modelo)
        estado.setAttribute(
          "aria-label",
          registro.concluida
            ? "Atividade concluída"
            : atrasada
              ? "Atividade atrasada"
              : "Atividade pendente",
        );
      if (!modelo)
        estado.setAttribute(
          "title",
          registro.concluida ? "Concluída" : atrasada ? "Atrasada" : "Pendente",
        );
      linha.appendChild(estado);
      if (pendencia && !modelo && modeloAlertaPendencia) {
        estado.appendChild(modeloAlertaPendencia.cloneNode(true));
      }
      var hora = elemento(
        pendencia ? "span" : "strong",
        pendencia ? "rotina-pendencia-horario" : "rotina-horario",
        modelo ? "" : registro.horario + "h",
      );
      linha.appendChild(hora);
      if (pendencia)
        linha.appendChild(
          elemento(
            "span",
            "rotina-pendencia-dia",
            modelo ? "" : nomeDiaVisual(registro.data, false),
          ),
        );
      linha.appendChild(
        elemento(
          "span",
          pendencia ? "rotina-pendencia-atividade" : "rotina-atividade",
          modelo ? "" : registro.titulo,
        ),
      );
      if (modelo || pendencia) return linha;
      var acao = criarBotao(
        registro.concluida ? "Reabrir" : "Concluir",
        "check-dashboard-action",
        null,
      );
      acao.dataset.checkAction = "alternar-conclusao";
      acao.classList.add("rotina-linha-acao");
      acao.setAttribute(
        "aria-label",
        (registro.concluida ? "Reabrir " : "Concluir ") + registro.titulo,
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
        12,
      );
    }

    function nomeDiaVisual(data, maiusculas) {
      var nome = isoParaData(data)
        .toLocaleDateString("pt-BR", { weekday: "long" })
        .replace("-feira", "");
      return maiusculas
        ? nome.toLocaleUpperCase("pt-BR")
        : nome.charAt(0).toLocaleUpperCase("pt-BR") + nome.slice(1);
    }

    function atualizarRotulosAgenda(painel) {
      var amanha = dataMaisDias(hoje, 1);

      [
        [".rotina-agenda-hoje", dataExibida, hoje, "Hoje"],
        [".rotina-agenda-ontem", dataExibidaAmanha, amanha, "Amanhã"],
      ].forEach(function (item) {
        var titulo = painel.querySelector(
          item[0] + " .rotina-agenda-cabecalho h3",
        );

        if (!titulo) return;

        var rotulo = item[1] === item[2] ? item[3] : app.formatarData(item[1]);

        titulo.textContent = rotulo;
        titulo.setAttribute("aria-label", rotulo);

        var cabecalho = painel.querySelector(
          item[0] + " .rotina-agenda-cabecalho",
        );

        if (cabecalho) {
          cabecalho.setAttribute(
            "data-rotina-historica",
            String(item[1] !== item[2]),
          );

          var retorno = cabecalho.querySelector(".rotina-agenda-retorno");

          if (retorno) {
            retorno.hidden = item[1] === item[2];
          }
        }
      });
    }

    function alterarDataExibida(data) {
      acompanharDataAtual = false;
      dataExibida = data;
      rotina.filter = dataExibida.slice(0, 7);
      sincronizarMesRotina();
      if (calendarioRotina) calendarioRotina.value = dataExibida;
      rotina.render();
      renderizarInicio();
    }

    function alternarConclusaoDia(data) {
      var confirmacoes =
        CheckData.obterMetadado("rotina", "dias-concluidos") || {};
      if (
        !confirmacoes ||
        typeof confirmacoes !== "object" ||
        Array.isArray(confirmacoes)
      ) {
        throw new Error("Os registros de conclusão semanal estão inválidos.");
      }
      if (confirmacoes[data] && confirmacoes[data].concluida) {
        delete confirmacoes[data];
      } else {
        var registros = CheckData.listar("rotina");
        var pendencias = registros.some(function (registro) {
          return registro.data === data && !registro.concluida;
        });
        if (
          pendencias &&
          !confirm(
            "Este dia ainda possui tarefas pendentes. Deseja marcá-lo como concluído sem alterar essas tarefas?",
          )
        ) {
          return;
        }
        confirmacoes[data] = {
          concluida: true,
          pendencias: pendencias,
        };
      }
      CheckData.definirMetadado("rotina", "dias-concluidos", confirmacoes);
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
        diasManuais =
          CheckData.obterMetadado("rotina", "dias-concluidos") || {};
        if (typeof diasManuais !== "object" || Array.isArray(diasManuais)) {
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

      var ontem = dataExibidaAmanha;
      var hojeRegistros = registros.filter(function (registro) {
        return (
          registro.data === dataExibida &&
          (!periodoSelecionado || registro.periodo === periodoSelecionado)
        );
      });
      var ontemRegistros = registros.filter(function (registro) {
        return (
          registro.data === ontem &&
          (!periodoSelecionado || registro.periodo === periodoSelecionado)
        );
      });
      var pendentes = registros.filter(function (registro) {
        return estaAtrasada(registro);
      });
      [
        [hojeLista, hojeRegistros],
        [ontemLista, ontemRegistros],
        [pendenciasLista, pendentes],
      ].forEach(function (par) {
        var lista = par[0];
        if (!lista) return;
        app.limpar(lista);
        par[1]
          .slice()
          .sort(function (a, b) {
            return (
              a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario)
            );
          })
          .forEach(function (registro) {
            lista.appendChild(criarLinha(registro, lista));
          });
        if (!par[1].length) {
          var quantidadeModelos = lista === pendenciasLista ? 5 : 7;
          for (var modelo = 0; modelo < quantidadeModelos; modelo += 1) {
            lista.appendChild(criarLinha(null, lista));
          }
        }
      });

      var dataEscolhida = isoParaData(dataExibida);
      atualizarRotulosAgenda(painel);
      if (calendarioRotina) calendarioRotina.value = dataExibida;
      if (calendarioRotinaAmanha) {
        calendarioRotinaAmanha.value = dataExibidaAmanha;
      }

      rotina.filter = dataExibida.slice(0, 7);
      sincronizarMesRotina();

      var resumo = calcularResumo(registros);
      var progresso = painel.querySelector(".rotina-progresso");
      if (progresso) {
        progresso.setAttribute("aria-valuenow", String(resumo.progresso));
        var texto = progresso.querySelector("strong");
        if (texto) texto.textContent = resumo.progresso + "%";
        var preenchimento = progresso.querySelector(
          ".rotina-progresso-preenchimento",
        );
        if (preenchimento) preenchimento.style.width = resumo.progresso + "%";
      }

      var semanaInicio = dataMaisDias(dataExibida, -dataEscolhida.getDay());
      var diasSemana = Array.prototype.slice.call(
        painel.querySelectorAll("#card-rotina-semanal .rotina-dia"),
      );
      diasSemana.forEach(function (diaElemento, indice) {
        var dataDia = dataMaisDias(semanaInicio, indice);
        var tarefas = registros.filter(function (registro) {
          return (
            registro.data === dataDia &&
            (!periodoSelecionado || registro.periodo === periodoSelecionado)
          );
        });
        var estado = diaElemento.querySelector(".rotina-dia-status");
        if (!estado) return;
        estado.classList.remove("neutro", "pendente", "concluido", "feito");
        var registroManual = diasManuais[dataDia];
        var comPendenciasMarcadas =
          registroManual &&
          registroManual.concluida &&
          registroManual.pendencias &&
          dataDia < dataExibida;
        var concluidas =
          tarefas.length &&
          tarefas.every(function (tarefa) {
            return tarefa.concluida;
          });
        var estadoDoDia = comPendenciasMarcadas
          ? "pendente"
          : (registroManual && registroManual.concluida) || concluidas
            ? "concluido"
            : tarefas.length
              ? "pendente"
              : "neutro";
        estado.classList.add(estadoDoDia);
        while (estado.firstChild) {
          estado.removeChild(estado.firstChild);
        }
        var modeloStatus =
          estadoDoDia === "pendente"
            ? modeloStatusRotinaPendente
            : estadoDoDia === "concluido"
              ? modeloStatusRotinaConcluido
              : null;
        if (modeloStatus) estado.appendChild(modeloStatus.cloneNode(true));
        diaElemento.setAttribute(
          "aria-label",
          diaElemento.querySelector("span").textContent.trim() + ", " +
            app.formatarData(dataDia) +
            (comPendenciasMarcadas
              ? ": marcado manualmente com atividades pendentes"
              : registroManual && registroManual.concluida
                ? ": dia confirmado manualmente"
                : tarefas.length
                  ? ": " + tarefas.length + " atividade(s)"
                  : ": sem atividades"),
        );
        diaElemento.dataset.date = dataDia;
        diaElemento.setAttribute(
          "aria-pressed",
          registroManual && registroManual.concluida ? "true" : "false",
        );
      });
    }

    var painelRotina = document.querySelector("#painel-rotina");
    var modeloAlertaPendencia =
      painelRotina && painelRotina.querySelector(".rotina-pendencia-alerta");
    var modeloStatusRotinaConcluido =
      painelRotina &&
      painelRotina.querySelector(
        "#card-rotina-semanal .rotina-dia-status .rotina-status-svg--check",
      );
    var modeloStatusRotinaPendente =
      painelRotina &&
      painelRotina.querySelector(
        "#card-rotina-semanal .rotina-dia-status .rotina-status-svg--alerta",
      );
    if (painelRotina) {

      function criarCalendarioAgenda(
        cabecalho,
        data,
        id,
        rotulo,
        aoAlterar,
        dataPadrao,
        rotuloRetorno,
      ) {
        if (!cabecalho) return null;

        var campo = elemento("input", "check-routine-date-picker");

        campo.type = "date";
        campo.id = id;
        campo.setAttribute("aria-label", rotulo);
        campo.value = data;

        campo.addEventListener("click", function (evento) {
          if (typeof campo.showPicker === "function") {
            campo.showPicker();
            evento.preventDefault();
          }
        });

        campo.addEventListener("change", function () {
          if (campo.value) aoAlterar(campo.value);
        });

        var icone = cabecalho.querySelector(".rotina-agenda-icone");

        if (icone) {
          icone.removeAttribute("aria-hidden");

          var desenho = icone.querySelector("svg");

          if (desenho) desenho.setAttribute("aria-hidden", "true");
        }

        (icone || cabecalho).appendChild(campo);

        var retorno = elemento("button", "rotina-agenda-retorno");

        retorno.type = "button";
        retorno.hidden = data === dataPadrao();
        retorno.setAttribute("aria-label", rotuloRetorno);
        retorno.setAttribute("title", rotuloRetorno);

        retorno.innerHTML = [
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" class="rotina-agenda-retorno-svg">',
          '<path class="rotina-agenda-retorno-arco" d="M5 8 A8 8 0 1 1 5 16"/>',
          '<path class="rotina-agenda-retorno-seta" d="M5 2 V8 H11"/>',
          "</svg>",
        ].join("");

        retorno.addEventListener("click", function () {
          aoAlterar(dataPadrao());
        });

        cabecalho.appendChild(retorno);

        return campo;
      }

      var cabecalhoHoje = painelRotina.querySelector(
        ".rotina-agenda-hoje .rotina-agenda-cabecalho",
      );

      var cabecalhoAmanha = painelRotina.querySelector(
        ".rotina-agenda-ontem .rotina-agenda-cabecalho",
      );

      calendarioRotina = criarCalendarioAgenda(
        cabecalhoHoje,
        dataExibida,
        "rotina-calendario-hoje",
        "Selecionar data da agenda superior",
        function (data) {
          alterarDataExibida(data);
          acompanharDataAtual = data === hoje;
        },
        function () {
          return hoje;
        },
        "Voltar para Hoje",
      );

      calendarioRotinaAmanha = criarCalendarioAgenda(
        cabecalhoAmanha,
        dataExibidaAmanha,
        "rotina-calendario-amanha",
        "Selecionar data da agenda inferior",
        function (data) {
          acompanharDataAmanha = data === dataMaisDias(hoje, 1);
          dataExibidaAmanha = data;
          renderizarInicio();
        },
        function () {
          return dataMaisDias(hoje, 1);
        },
        "Voltar para Amanhã",
      );

      var cartoesPeriodo = Array.prototype.slice.call(
        painelRotina.querySelectorAll(".rotina-periodo-card"),
      );
      cartoesPeriodo.forEach(function (cartao) {
        var tituloPeriodo = cartao.querySelector("h3");
        var rotulo = tituloPeriodo
          ? tituloPeriodo.textContent.trim().toLowerCase()
          : "";
        var codigo =
          rotulo === "manhã" || rotulo === "manha"
            ? "manha"
            : rotulo === "tarde"
              ? "tarde"
              : "noite";
        cartao.dataset.periodo = codigo;
        cartao.setAttribute("role", "button");
        cartao.setAttribute("tabindex", "0");
        cartao.setAttribute("aria-pressed", "false");
        function selecionarPeriodo() {
          periodoSelecionado = periodoSelecionado === codigo ? "" : codigo;
          cartoesPeriodo.forEach(function (item) {
            item.setAttribute(
              "aria-pressed",
              item.dataset.periodo === periodoSelecionado ? "true" : "false",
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
          app.abrirCadastroInicio("rotina", {
            abrirFormulario: true, acionador: adicionar,
            data: dataExibida,
          });
        });
      }
      painelRotina
        .querySelectorAll(".rotina-agenda-seta")
        .forEach(function (botao) {
          botao.addEventListener("click", function () {
            acompanharDataAtual = false;
            dataExibida = dataMaisDias(
              dataExibida,
              botao.classList.contains("rotina-agenda-seta-anterior") ? -1 : 1,
            );
            rotina.filter = dataExibida.slice(0, 7);
            sincronizarMesRotina();
            renderizarInicio();
            rotina.render();
          });
        });
      painelRotina
        .querySelectorAll("#card-rotina-semanal .rotina-dia")
        .forEach(function (dia) {
          dia.setAttribute("role", "button");
          dia.setAttribute("tabindex", "0");
        });
      // Observe movement only: native scrolling and the shared bars retain control.
      painelRotina.addEventListener(
        "pointerdown",
        function (evento) {
          gestoLista = null;
          if (evento.button !== 0) return;
          var lista = evento.target.closest(
            ".rotina-lista-horarios, .rotina-lista-pendencias",
          );
          if (!lista || !painelRotina.contains(lista)) return;
          gestoLista = {
            id: evento.pointerId,
            x: evento.clientX,
            y: evento.clientY,
            moveu: false,
          };
        },
        { passive: true },
      );
      painelRotina.addEventListener(
        "pointermove",
        function (evento) {
          if (!gestoLista || evento.pointerId !== gestoLista.id) return;
          if (
            Math.hypot(
              evento.clientX - gestoLista.x,
              evento.clientY - gestoLista.y,
            ) >= 8
          ) {
            gestoLista.moveu = true;
          }
        },
        { passive: true },
      );
      painelRotina.addEventListener("click", function (evento) {
        var foiArraste = gestoLista && gestoLista.moveu && evento.detail !== 0;
        gestoLista = null;
        if (foiArraste) {
          evento.preventDefault();
          evento.stopPropagation();
          return;
        }
        var diaClicado = evento.target.closest(
          "#card-rotina-semanal .rotina-dia",
        );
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
            concluida: !registro.concluida,
          });
        }
      });
      painelRotina.addEventListener("keydown", function (evento) {
        var diaClicado = evento.target.closest(
          "#card-rotina-semanal .rotina-dia",
        );
        if (diaClicado && (evento.key === "Enter" || evento.key === " ")) {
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
      var detalhes = painelRotina.querySelector(
        ".rotina-cabecalho .botao-detalhes",
      );
      if (detalhes) {
        detalhes.setAttribute("role", "button");
        detalhes.setAttribute("tabindex", "0");
        detalhes.addEventListener("click", function () {
          app.abrirModulo("rotina");
        });
        detalhes.addEventListener("keydown", function (evento) {
          if (evento.key === "Enter" || evento.key === " ") {
            evento.preventDefault();
            app.abrirModulo("rotina");
          }
        });
      }
    }

    eventTarget.addEventListener("check:dados-alterados", function (evento) {
      if (evento.detail && evento.detail.modulo === "rotina")
        renderizarInicio();
    });
    function atualizarTempo(evento) {
      var novo = evento.detail;
      if (!novo) return;
      var anterior = estadoTemporal;
      estadoTemporal = novo;
      hoje = novo.dataLocal;
      var mudouAmanha =
        acompanharDataAmanha && dataExibidaAmanha !== dataMaisDias(hoje, 1);

      if (mudouAmanha) {
        dataExibidaAmanha = dataMaisDias(hoje, 1);
      }
      var mudouExibicao = acompanharDataAtual && dataExibida !== hoje;
      var filtroAnterior = rotina.filter;
      if (mudouExibicao) {
        dataExibida = hoje;
        rotina.filter = dataExibida.slice(0, 7);
        sincronizarMesRotina();
      }
      if (!mudouExibicao && anterior.dataLocal !== hoje) sincronizarMesRotina();
      if (
        !mudouExibicao &&
        anterior.dataLocal === hoje &&
        anterior.hora === novo.hora &&
        anterior.minuto === novo.minuto
      )
        return;
      var mudouClassificacao;
      try {
        mudouClassificacao = CheckData.listar("rotina").some(
          function (registro) {
            return (
              estaAtrasada(registro, anterior) !== estaAtrasada(registro, novo)
            );
          },
        );
      } catch (erro) {
        renderizarInicio();
        return;
      }
      if (mudouExibicao || mudouClassificacao || mudouAmanha) {
        renderizarInicio();
        if (mudouExibicao && filtroAnterior !== rotina.filter) rotina.render();
      } else if (anterior.dataLocal !== hoje) {
        var painel = document.querySelector("#painel-rotina");
        if (painel) atualizarRotulosAgenda(painel);
      }
    }
    eventTarget.addEventListener("check:tempo-alterado", atualizarTempo);
    renderizarInicio();
    instancia = rotina;
    return rotina;
  }

  var api = Object.freeze({
    configurarDependencias: configurarDependencias,
    inicializar: inicializar,
  });
  return api;
});
