(function (root, factory) {
    "use strict";

    var api = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckFinanceiroAgenda = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    function planejar(registros, dataFiltro) {
        var despesas = registros.filter(function (registro) {
            return registro.tipo !== "receita" &&
                (!dataFiltro || registro.data === dataFiltro);
        }).sort(function (a, b) {
            if (a.prioritaria !== b.prioritaria) {
                return a.prioritaria ? -1 : 1;
            }

            var ordemData = a.data.localeCompare(b.data);
            if (ordemData !== 0) return ordemData;

            return a.titulo.localeCompare(b.titulo, "pt-BR");
        });

        var itens = despesas.map(function (registro) {
            return { tipo: "despesa", registro: registro };
        });

        while (itens.length < 3) {
            itens.push({ tipo: "vazio", slot: itens.length + 1 });
        }

        return itens;
    }

    function renderizar(lista, checkData, dataFiltro, criarDespesa, criarVazio, limite) {
    var registros = checkData.listar("financeiro");
    var itens = planejar(registros, dataFiltro);

    var itensVisiveis = Number.isInteger(limite) && limite > 0
        ? itens.slice(0, limite)
        : itens;

    while (lista.firstChild) {
        lista.removeChild(lista.firstChild);
    }

    itensVisiveis.forEach(function (item) {
        lista.appendChild(item.tipo === "vazio"
            ? criarVazio(item.slot)
            : criarDespesa(item.registro));
    });

    return itens;
}

    return Object.freeze({
        planejar: planejar,
        renderizar: renderizar
    });
}));
