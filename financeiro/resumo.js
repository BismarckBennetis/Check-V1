(function (root, factory) {
    "use strict";

    var api = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckFinanceiroResumo = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    var obterDataHoje = null;

    function configurarDependencias(dependencias) {
        if (!dependencias || typeof dependencias.obterDataHoje !== "function") {
            throw new TypeError("A dependência obterDataHoje deve ser uma função.");
        }

        obterDataHoje = dependencias.obterDataHoje;
        return api;
    }

    function registrosDoMes(registros, periodo) {
        return registros.filter(function (registro) {
            return registro.data.slice(0, 7) === periodo;
        });
    }

    function calcularResumoFinanceiro(registros, periodo) {
        if (typeof obterDataHoje !== "function") {
            throw new Error(
                "Configure a dependência obterDataHoje antes de calcular o resumo financeiro."
            );
        }

        var hoje = obterDataHoje();

        // Registros do mês selecionado
        var mes = registrosDoMes(registros, periodo);

        // Despesas do mês selecionado
        var saidas = mes.filter(function (item) {
            return item.tipo !== "receita";
        });

        // Todas as despesas, independentemente do mês
        var saidasTodas = registros.filter(function (item) {
            return item.tipo !== "receita";
        });

        var receitas = mes.filter(function (item) {
            return item.tipo === "receita";
        });

        var pagas = saidas.filter(function (item) {
            return item.pago;
        });

        var pendentes = saidas.filter(function (item) {
            return !item.pago;
        });

        // Contas vencidas de todos os meses
        var atrasadas = saidasTodas.filter(function (item) {
            return !item.pago && item.data < hoje;
        });

        var prioridade = saidas.filter(function (item) {
            return item.prioritaria;
        }).sort(function (a, b) {
            return a.data.localeCompare(b.data);
        })[0] || null;

        function somar(itens) {
            return itens.reduce(function (total, item) {
                return total + item.valorCentavos;
            }, 0);
        }

        return {
            receitas: somar(receitas),
            rendaDisponivel: somar(receitas.filter(function (item) {
                return item.pago;
            })),
            despesas: somar(saidas),
            pagas: somar(pagas),
            pendentes: somar(pendentes),
            saldo: somar(receitas) - somar(saidas),
            atrasadas: atrasadas,
            totalSaidas: saidasTodas.length,
            valorAtrasado: somar(atrasadas),
            saidas: saidas,
            prioridade: prioridade,
            progresso: saidas.length
                ? Math.round((pagas.length / saidas.length) * 100)
                : 0
        };
    }

    var api = Object.freeze({
        configurarDependencias: configurarDependencias,
        registrosDoMes: registrosDoMes,
        calcularResumoFinanceiro: calcularResumoFinanceiro
    });

    return api;
}));
