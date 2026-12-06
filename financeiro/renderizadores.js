(function (root, factory) {
    "use strict";

    var api = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckFinanceiroRenderizadores = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    var dependencias = null;

    function configurarDependencias(novasDependencias) {
        var nomes = [
            "elemento",
            "criarBotao",
            "dataISO",
            "formatarData",
            "formatarMoeda",
            "obterModeloSvg"
        ];

        if (!novasDependencias || nomes.some(function (nome) {
            return typeof novasDependencias[nome] !== "function";
        })) {
            throw new TypeError(
                "Configure elemento, criarBotao, dataISO, formatarData, formatarMoeda e obterModeloSvg."
            );
        }

        dependencias = novasDependencias;
        return api;
    }

    function exigirDependencias() {
        if (!dependencias) {
            throw new Error(
                "Configure as dependências antes de renderizar registros financeiros."
            );
        }
    }

    function criarLinkComprovante(comprovante) {
        var link = dependencias.elemento("a", "check-receipt-link", "Baixar comprovante");
        link.href = comprovante.dados;
        link.download = comprovante.nome.replace(/[\\/:*?"<>|]/g, "_");
        link.rel = "noopener";
        return link;
    }

    function criarRegistroFinanceiro(registro, manager) {
        exigirDependencias();

        var hoje = dependencias.dataISO(new Date());
        var artigo = dependencias.elemento("article", "check-record check-financial-record");
        artigo.dataset.recordId = registro.id;
        var cabecalho = dependencias.elemento("header", "check-record-header");
        var titulo = dependencias.elemento("h3", "", registro.titulo);
        var estado = registro.tipo === "receita"
            ? (registro.pago ? "Recebida" : "Prevista")
            : (registro.pago ? "Paga" :
                (registro.data < hoje ? "Atrasada" : "Pendente"));
        cabecalho.appendChild(titulo);
        cabecalho.appendChild(dependencias.elemento("span", "check-record-state", estado));
        artigo.appendChild(cabecalho);
        artigo.appendChild(dependencias.elemento(
            "p",
            "check-record-meta",
            registro.tipo.charAt(0).toUpperCase() + registro.tipo.slice(1) +
                " · " + dependencias.formatarData(registro.data)
        ));
        artigo.appendChild(dependencias.elemento(
            "strong",
            "check-record-amount",
            dependencias.formatarMoeda(registro.valorCentavos)
        ));
        if (registro.descricao) {
            artigo.appendChild(dependencias.elemento("p", "check-record-description", registro.descricao));
        }
        if (registro.prioritaria) {
            artigo.appendChild(dependencias.elemento("span", "check-record-priority", "Conta Prioritária"));
        }
        if (registro.comprovante) {
            var recibo = dependencias.elemento("div", "check-record-receipt");
            recibo.appendChild(criarLinkComprovante(registro.comprovante));
            var removerComprovante = dependencias.criarBotao(
                "Remover comprovante",
                "check-record-action",
                null
            );
            removerComprovante.dataset.checkAction = "remover-comprovante";
            recibo.appendChild(removerComprovante);
            artigo.appendChild(recibo);
        } else {
            artigo.appendChild(dependencias.elemento(
                "p",
                "check-record-receipt-empty",
                "Sem comprovante"
            ));
        }

        var acoes = dependencias.elemento("div", "check-record-actions");
        if (registro.tipo !== "receita") {
            acoes.appendChild(dependencias.criarBotao(
                registro.pago ? "Marcar pendente" : "Marcar paga",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-pagamento";
            acoes.appendChild(dependencias.criarBotao(
                registro.prioritaria ? "Remover prioridade" : "Marcar prioritária",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-prioridade";
        } else {
            acoes.appendChild(dependencias.criarBotao(
                registro.pago ? "Marcar não recebida" : "Marcar recebida",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-pagamento";
        }
        acoes.appendChild(dependencias.criarBotao("Editar", "check-record-action", null));
        acoes.lastElementChild.dataset.checkAction = "editar";
        acoes.appendChild(dependencias.criarBotao("Excluir", "check-record-action check-record-delete", null));
        acoes.lastElementChild.dataset.checkAction = "excluir";
        artigo.appendChild(acoes);
        return artigo;
    }

    function criarLinhaConta(registro, iconeModelo) {
        exigirDependencias();

        if (typeof iconeModelo === "undefined") {
            iconeModelo = dependencias.obterModeloSvg("iconeContaModelo");
        }

        var linha = dependencias.elemento("li", "financeiro-conta");
        linha.dataset.recordId = registro.id;

        var nome = dependencias.elemento("span", "financeiro-conta-nome");
        var icone = dependencias.elemento("span", "financeiro-conta-icone");
        icone.setAttribute("aria-hidden", "true");

        if (iconeModelo) {
            icone.appendChild(iconeModelo.cloneNode(true));
        }

        nome.appendChild(icone);
        nome.appendChild(
            dependencias.elemento("span", "financeiro-conta-nome-texto", registro.titulo)
        );

        linha.appendChild(nome);

        var vencimento = dependencias.elemento("span", "financeiro-conta-vencimento");

        vencimento.appendChild(
            dependencias.elemento("span", "financeiro-conta-vencimento-rotulo", "Vencimento:")
        );

        var partesData = String(registro.data || "").split("-");

        var dataCurta = partesData.length === 3
            ? partesData[2] + "/" + partesData[1] + "/" + partesData[0].slice(-2)
            : dependencias.formatarData(registro.data);

        var tempo = dependencias.elemento(
            "time",
            "financeiro-conta-data",
            dataCurta
        );

        tempo.dateTime = registro.data;
        vencimento.appendChild(tempo);

        linha.appendChild(vencimento);

        var valorFormatado = dependencias.formatarMoeda(registro.valorCentavos)
            .replace(/^R\$\s*/u, "");

        var indiceDecimal = valorFormatado.lastIndexOf(",");

        var valorInteiro = indiceDecimal >= 0
            ? valorFormatado.slice(0, indiceDecimal)
            : valorFormatado;

        var valorDecimal = indiceDecimal >= 0
            ? valorFormatado.slice(indiceDecimal)
            : ",00";

        var valor = dependencias.elemento("strong", "financeiro-conta-valor");

        valor.appendChild(
            dependencias.elemento("span", "financeiro-valor-prefixo", "R$")
        );

        valor.appendChild(
            dependencias.elemento("span", "financeiro-valor-inteiro", valorInteiro)
        );

        valor.appendChild(
            dependencias.elemento("span", "financeiro-valor-decimal", valorDecimal)
        );

        linha.appendChild(valor);

        return linha;
    }

    function criarDespesaDoDia(registro) {
        exigirDependencias();

        var artigo = dependencias.elemento(
            "article",
            "compromisso-evento financeiro-despesa-preenchida"
        );

        artigo.dataset.recordId = registro.id;

        var cabecalho = dependencias.elemento(
            "header",
            "compromisso-evento-cabecalho"
        );

        var iconeDespesaHojeModelo = dependencias.obterModeloSvg("iconeDespesaHojeModelo");
        if (iconeDespesaHojeModelo) {
            cabecalho.appendChild(
                iconeDespesaHojeModelo.cloneNode(true)
            );
        }

        var alfinete = dependencias.elemento("span", "compromisso-fixar");
        alfinete.setAttribute("aria-hidden", "true");

        var iconeFixarHojeModelo = dependencias.obterModeloSvg("iconeFixarHojeModelo");
        if (iconeFixarHojeModelo) {
            alfinete.appendChild(
                iconeFixarHojeModelo.cloneNode(true)
            );
        }

        cabecalho.appendChild(alfinete);
        artigo.appendChild(cabecalho);

        var tiposLancamento = {
            avista: "À vista (único)",
            mensal: "Mensal (fixo)",
            parcelado: "Parcelado"
        };

        var tipoLancamento =
            tiposLancamento[registro.tipoLancamento] || "Não informado";

        var dados = dependencias.elemento("div", "compromisso-evento-dados");

        var campos = [
            {
                rotulo: "Despesa",
                valor: registro.titulo || "—"
            },
            {
                rotulo: "Vencimento",
                valor: dependencias.formatarData(registro.data)
            },
            {
                rotulo: "Modo de Pagamento",
                valor: tipoLancamento
            },
            {
                rotulo: "Valor",
                valor: dependencias.formatarMoeda(registro.valorCentavos)
            }
        ];

        campos.forEach(function (item) {
            var campo = dependencias.elemento(
                "div",
                "compromisso-evento-dado campo-extra-mobile"
            );

            campo.appendChild(
                dependencias.elemento("span", "", item.rotulo)
            );

            campo.appendChild(
                dependencias.elemento("strong", "", item.valor)
            );

            dados.appendChild(campo);
        });

        artigo.appendChild(dados);

        return artigo;
    }

    function criarDespesaVaziaDoDia(indice) {
        exigirDependencias();

        var artigo = dependencias.elemento("article", "compromisso-evento financeiro-despesa-vazia");
        artigo.setAttribute("aria-hidden", "true");
        artigo.dataset.slot = String(indice);

        var cabecalho = dependencias.elemento("header", "compromisso-evento-cabecalho");
        var iconeDespesaHojeModelo = dependencias.obterModeloSvg("iconeDespesaHojeModelo");
        if (iconeDespesaHojeModelo) {
            cabecalho.appendChild(iconeDespesaHojeModelo.cloneNode(true));
        }
        var alfinete = dependencias.elemento("span", "compromisso-fixar");
        alfinete.setAttribute("aria-hidden", "true");
        var iconeFixarHojeModelo = dependencias.obterModeloSvg("iconeFixarHojeModelo");
        if (iconeFixarHojeModelo) {
            alfinete.appendChild(iconeFixarHojeModelo.cloneNode(true));
        }
        cabecalho.appendChild(alfinete);
        artigo.appendChild(cabecalho);

        var dados = dependencias.elemento("div", "compromisso-evento-dados");
        ["Despesa", "Vencimento", "Modo de Pagamento", "Valor"].forEach(function (rotulo) {
            var campo = dependencias.elemento("div", "compromisso-evento-dado campo-extra-mobile");
            campo.appendChild(dependencias.elemento("span", "", rotulo));
            var valor = dependencias.elemento("strong", "", "\u00a0");
            valor.setAttribute("aria-hidden", "true");
            campo.appendChild(valor);
            dados.appendChild(campo);
        });
        artigo.appendChild(dados);
        return artigo;
    }

    var api = Object.freeze({
        configurarDependencias: configurarDependencias,
        criarRegistroFinanceiro: criarRegistroFinanceiro,
        criarLinhaConta: criarLinhaConta,
        criarDespesaDoDia: criarDespesaDoDia,
        criarDespesaVaziaDoDia: criarDespesaVaziaDoDia
    });

    return api;
}));
