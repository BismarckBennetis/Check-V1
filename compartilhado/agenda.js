(function (root, factory) {
    "use strict";

    var api = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckAgenda = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    function criar(deps) {
        if (!deps || !deps.app || !deps.CheckData || !deps.document ||
            typeof deps.app.elemento !== "function" ||
            typeof deps.app.limpar !== "function" ||
            typeof deps.app.dataISO !== "function" ||
            typeof deps.app.formatarData !== "function" ||
            typeof deps.CheckData.listar !== "function" ||
            typeof deps.document.querySelector !== "function" ||
            typeof deps.obterDataHoje !== "function" ||
            (deps.modulo !== "compromisso" && deps.modulo !== "lembrete")) {
            throw new TypeError("Configure as dependências da agenda compartilhada.");
        }

        var app = deps.app;
        var CheckData = deps.CheckData;
        var document = deps.document;
        var elemento = app.elemento;
        var obterDataHoje = deps.obterDataHoje;
        var modulo = deps.modulo;
        var prefixo = "#" + modulo;
        var singular = modulo;
        var plural = modulo + "s";

        function abrirAgendaHoje(modo, dataSelecionada) {
            var dialog = document.querySelector(prefixo + "-hoje-dialog");
            var lista = document.querySelector(prefixo + "-hoje-lista");
            var data = document.querySelector(prefixo + "-hoje-data");
            var tituloDialog = document.querySelector(prefixo + "-hoje-titulo");
            var seletorDias = document.querySelector(prefixo + "-semanal-dias");
            var anterior = document.querySelector(prefixo + "-mensal-anterior");
            var proximo = document.querySelector(prefixo + "-mensal-proximo");

            if (!dialog || !lista || !data || !tituloDialog ||
                !seletorDias || !anterior || !proximo) return false;

            var dataReal = obterDataHoje();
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
                registros = CheckData.listar(modulo)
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
                    "Não foi possível carregar os " + plural + "."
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
                            "Nenhum " + singular + " neste mês."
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
                            "Nenhum " + singular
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

        return abrirAgendaHoje;
    }

    return Object.freeze({ criar: criar });
}));
