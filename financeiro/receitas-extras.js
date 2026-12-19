(function (root, factory) {
    "use strict";

    var api = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckFinanceiroReceitasExtras = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    var dependencias = null;

    function configurarDependencias(novasDependencias) {
        var obrigatorias = [
            "elemento",
            "criarBotao",
            "formatarMoeda",
            "limpar",
            "obterCheckData"
        ];

        if (!novasDependencias || obrigatorias.some(function (nome) {
            return typeof novasDependencias[nome] !== "function";
        })) {
            throw new TypeError(
                "Configure elemento, criarBotao, formatarMoeda, limpar e obterCheckData."
            );
        }

        dependencias = novasDependencias;
        return api;
    }

    function exigirDependencias() {
        if (!dependencias) {
            throw new Error(
                "Configure as dependências antes de usar as receitas extras financeiras."
            );
        }
    }

    function criarDialogo(manager, raiz) {
        exigirDependencias();

        function abrir() {
            if (manager.financeiroOperacao && manager.financeiroOperacao.fase === "persistencia") {
                manager.status.textContent = "Salvamento em andamento. Aguarde a conclusão.";
                return;
            }
            if (!manager.financeiroReceitaEscolhaDialog) {

                var dialog = dependencias.elemento(
                    "dialog",
                    "financeiro-receita-dialog financeiro-receita-dialog--escolha"
                );

                var conteudo = dependencias.elemento(
                    "section",
                    "check-module-form financeiro-receita-escolha"
                );

                var titulo = dependencias.elemento(
                    "h3",
                    "",
                    "Receita Mensal"
                );

                var mensagem = dependencias.elemento(
                    "p",
                    "",
                    "O que deseja fazer?"
                );
                mensagem.setAttribute("role", "status");

                var lista = dependencias.elemento(
                    "div",
                    "financeiro-receita-escolha-lista"
                );

                var acoes = dependencias.elemento(
                    "div",
                    "check-module-form-actions"
                );

                var botaoEditar = dependencias.criarBotao(
                    "Editar",
                    "check-module-add",
                    function () {
                        dependencias.limpar(lista);

                        try {
                            var receitasExtras = dependencias.obterCheckData()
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
                                var item = dependencias.criarBotao(
                                    registro.titulo + " — " +
                                        dependencias.formatarMoeda(registro.valorCentavos),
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

                var botaoAcrescentar = dependencias.criarBotao(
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

                var botaoCancelar = dependencias.criarBotao(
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

            manager.financeiroReceitaEscolhaMensagem.textContent =
                "O que deseja fazer?";
            dependencias.limpar(manager.financeiroReceitaEscolhaLista);
            manager.financeiroReceitaEscolhaDialog.showModal();
        }

        return { abrir: abrir };
    }

    var api = Object.freeze({
        configurarDependencias: configurarDependencias,
        criarDialogo: criarDialogo
    });

    return api;
}));
