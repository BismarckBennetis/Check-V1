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
    var document, eventTarget, calcularPascoa, ehFeriadoNacional, hoje;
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
    // Duas fases, uma chamada de cada: grade antes do relógio; integração após os painéis.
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
            eventTarget.CheckCalendar &&
            typeof eventTarget.CheckCalendar.atualizar === "function"
        ) {
            eventTarget.CheckCalendar.atualizar(mes, ano);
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

    function prepararGrade(dataAtual) {
        if (!configuracao) throw new Error("Configure as dependencias do Calendario geral.");
        hoje = dataAtual;
        mesAtual = hoje.getMonth();
        anoAtual = hoje.getFullYear();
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
    function sincronizarData(agora, mudouMes) {
        hoje = agora;
        if (mudouMes) {
            mesAtual = agora.getMonth();
            anoAtual = agora.getFullYear();
            preencherCalendario(mesAtual, anoAtual);
        } else if (calendarioAtual) {
            preencherCalendario(Number(calendarioAtual.dataset.mes), Number(calendarioAtual.dataset.ano));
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
        app.limpar(status);
        status.appendChild(app.elemento("strong", "", "Criar plano em " + app.formatarData(chave)));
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
        status.appendChild(rotulo);
        status.appendChild(app.criarBotao(
            "Continuar",
            "check-calendario-acao",
            function () {
                app.abrirModulo(seletor.value, {
                    abrirFormulario: true,
                    data: chave
                });
            }
        ));
    }
    function inicializar() {
        if (!configuracao) throw new Error("Configure as dependencias do Calendario geral.");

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
            configuracao.obterCheckData().modulos.forEach(function (modulo) {
                configuracao.obterCheckData().listar(modulo).forEach(function (registro) {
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
                            configuracao.obterApp() &&
                            typeof configuracao.obterApp().criarPlanoNaData === "function"
                        ) {
                            configuracao.obterApp().criarPlanoNaData(chave);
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
        atualizar(
            Number(calendarioAtual.dataset.mes),
            Number(calendarioAtual.dataset.ano)
        );
    }
    var api = Object.freeze({
        configurarDependencias: configurarDependencias,
        prepararGrade: prepararGrade,
        inicializar: inicializar,
        sincronizarData: sincronizarData,
        criarPlanoNaData: criarPlanoNaData
    });
    return api;
}));
