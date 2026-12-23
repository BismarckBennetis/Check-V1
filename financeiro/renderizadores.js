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
            "obterDataHoje",
            "formatarData",
            "formatarMoeda",
            "obterModeloSvg"
        ];

        if (!novasDependencias || nomes.some(function (nome) {
            return typeof novasDependencias[nome] !== "function";
        })) {
            throw new TypeError(
                "Configure elemento, criarBotao, obterDataHoje, formatarData, formatarMoeda e obterModeloSvg."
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

        var partes = typeof comprovante.dados === "string"
            ? /^data:(application\/pdf|image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(comprovante.dados)
            : null;

        var permitido =
            partes &&
            partes[0] === comprovante.dados &&
            partes[2].length % 4 === 0 &&
            typeof comprovante.nome === "string" &&
            (
                typeof comprovante.tipo === "undefined" ||
                comprovante.tipo === partes[1]
            );

        if (!permitido) {

            var aviso = dependencias.elemento(
                "span",
                "check-receipt-link",
                "Comprovante indisponível"
            );

            aviso.setAttribute("aria-disabled", "true");

            aviso.title =
                "Formato incompatível. Remova ou substitua o comprovante.";

            return aviso;
        }

        var link = dependencias.elemento(
            "a",
            "check-receipt-link",
            "Baixar comprovante"
        );

        link.href = comprovante.dados;

        link.download = comprovante.nome.replace(
            /[\\/:*?"<>|]/g, "_"
        );

        link.rel = "noopener";

        return link;
    }

    function criarRegistroFinanceiro(registro, manager) {
        exigirDependencias();

        var hoje = dependencias.obterDataHoje();
        var artigo = dependencias.elemento("article", "check-record check-financial-record");
        artigo.dataset.recordId = registro.id;
        artigo.dataset.tipo = registro.tipo;
        var cabecalho = dependencias.elemento("header", "check-record-header");
        var titulo = dependencias.elemento("h3", "", registro.titulo);
        cabecalho.appendChild(titulo);
        if (registro.tipo !== "receita") {
            var estado = registro.pago ? "Paga" : (registro.data < hoje ? "Atrasada" : "Pendente");
            artigo.dataset.estado = estado;
            cabecalho.appendChild(dependencias.elemento("span", "check-record-state", estado));
        }
        artigo.appendChild(cabecalho);
        var meta = dependencias.elemento(
        registro.tipo === "receita" ? "div" : "p",
        "check-record-meta"
        );

        if (registro.tipo === "receita") {
            meta.appendChild(dependencias.elemento(
                "span", "check-receita-tipo", "Receita"
            ));

            meta.lastElementChild.insertAdjacentHTML("afterbegin", `
                <svg width="16" height="16" viewBox="0 0 24 24"
                    fill="none" stroke="#65ef96" stroke-width="1.6"
                    stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <ellipse cx="12" cy="5" rx="8" ry="3"/>
                    <path d="M4 5 V19 C4 23 20 23 20 19 V5"/>
                    <path d="M4 12 C4 16 20 16 20 12"/>
                </svg>
            `);

            meta.appendChild(dependencias.elemento(
                "span", "check-receita-data",
                dependencias.formatarData(registro.data)
            ));

            meta.lastElementChild.insertAdjacentHTML("afterbegin", `
            <svg width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="#65ef96" stroke-width="1.6"
                stroke-linecap="round" stroke-linejoin="round"
                aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2"/>
                <path d="M7 3 V7"/>
                <path d="M17 3 V7"/>
                <path d="M3 10 H21"/>
            </svg>
        `);

        } else {
            meta.textContent =
                registro.tipo.charAt(0).toUpperCase() +
                registro.tipo.slice(1) +
                " · " + dependencias.formatarData(registro.data);
            var parcela = descreverParcela(registro);
            if (parcela) meta.appendChild(dependencias.elemento("span", "check-record-parcela", parcela));
        }

        var valor = dependencias.elemento(
            "strong",
            "check-record-amount",
            dependencias.formatarMoeda(registro.valorCentavos)
        );

        if (registro.tipo === "receita") {
            artigo.appendChild(valor);
            artigo.appendChild(meta);
        } else {
            artigo.appendChild(meta);
            artigo.appendChild(valor);
        }
        if (registro.descricao) {
            artigo.appendChild(dependencias.elemento("p", "check-record-description", registro.descricao));
        }
        if (registro.prioritaria) {
            artigo.appendChild(dependencias.elemento("span", "check-record-priority", "Conta Prioritária"));
        }
               if (registro.comprovante && registro.tipo === "receita") {
            var linkComprovante = criarLinkComprovante(registro.comprovante);

            if (linkComprovante.href) {
    linkComprovante.textContent = "1 COMPROVANTE";
    linkComprovante.title = "Baixar comprovante";
}

            artigo.appendChild(linkComprovante);

        } else if (registro.comprovante) {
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

        if (registro.tipo === "receita") {
            var comprovante = artigo.lastElementChild;

            comprovante.insertAdjacentHTML("afterbegin", `
                <svg width="16" height="16" viewBox="0 0 24 24"
                    fill="none" stroke="#65ef96" stroke-width="1.6"
                    stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="M6 3 H14 L20 9 V21 H6 Z"/>
                    <path d="M14 3 V9 H20"/>
                    <path d="M9 13 H17"/>
                    <path d="M9 17 H15"/>
                </svg>
            `);

            meta.appendChild(comprovante);
        }

        var acoes = dependencias.elemento("div", "check-record-actions");
        if (registro.tipo !== "receita") {
            if (!registro.pago) {
            acoes.appendChild(dependencias.criarBotao(
                "Marcar paga",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-pagamento";
            }
            acoes.appendChild(dependencias.criarBotao(
                registro.prioritaria ? "Remover prioridade" : "Marcar prioritária",
                "check-record-action",
                null
            ));
            acoes.lastElementChild.dataset.checkAction = "alternar-prioridade";
        }
        acoes.appendChild(dependencias.criarBotao("Editar", "check-record-action", null));
        acoes.lastElementChild.dataset.checkAction = "editar";
        if (registro.tipo === "receita") {
            var botaoEditar = acoes.lastElementChild;

            botaoEditar.setAttribute("aria-label", "Editar receita");
            botaoEditar.title = "Editar receita";

            botaoEditar.innerHTML = `
                <svg width="20" height="20" viewBox="0 0 24 24"
                    fill="none" stroke="#65ef96" stroke-width="1.8"
                    stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="M15 5 L19 9"/>
                    <path d="M4 20 L5 15 L16 4
                            Q18 2 20 4
                            Q22 6 20 8
                            L9 19 Z"/>
                </svg>
            `;
        }
        acoes.appendChild(dependencias.criarBotao("Excluir", "check-record-action check-record-delete", null));
        acoes.lastElementChild.dataset.checkAction = "excluir";
        if (registro.tipo === "receita") {
        var botaoExcluir = acoes.lastElementChild;

        botaoExcluir.setAttribute("aria-label", "Excluir receita");
        botaoExcluir.title = "Excluir receita";

        botaoExcluir.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" stroke-width="1.8"
                stroke-linecap="round" stroke-linejoin="round"
                aria-hidden="true">
                <path d="M3 6 H21"/>
                <path d="M8 6 V3 H16 V6"/>
                <path d="M5 6 L6 21 H18 L19 6"/>
                <path d="M10 10 V17"/>
                <path d="M14 10 V17"/>
            </svg>
        `;
    }

        artigo.appendChild(acoes);
        return artigo;
    }

    function atualizarEstadosTemporais(lista, registros) {
        exigirDependencias();
        var hoje = dependencias.obterDataHoje();
        var porId = Object.create(null);
        registros.forEach(function (registro) { porId[registro.id] = registro; });
        Array.from(lista.children).forEach(function (cartao) {
            var registro = porId[cartao.dataset.recordId];
            if (!registro || registro.tipo === "receita" || registro.pago) return;
            var alvo = cartao.querySelector(".check-record-state");
            var texto = registro.data < hoje ? "Atrasada" : "Pendente";
            if (alvo && alvo.textContent !== texto) {
            alvo.textContent = texto;
            cartao.dataset.estado = texto;
        }
        });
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

    function criarLinhaComprovante(registro) {
        exigirDependencias();
        var linha = dependencias.elemento('article', 'comprovantes-registro');
        linha.dataset.tipo = registro.tipo;
        linha.dataset.recordId = registro.id;
        linha.setAttribute('role', 'listitem');
        linha.appendChild(dependencias.elemento('h3', 'comprovantes-dia', dependencias.formatarData(registro.data)));
        var link = criarLinkComprovante(registro.comprovante);
        link.classList.add('comprovantes-documento');
        link.textContent = '';
        var icone = dependencias.elemento('span', 'comprovantes-icone');
        icone.setAttribute('aria-hidden', 'true');
        icone.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><path d="M5 2h10l4 4v16H5zM15 2v5h4M8 11h8M8 15h8"/></svg>';
        var detalhes = dependencias.elemento('span', 'comprovantes-detalhes');
        detalhes.appendChild(dependencias.elemento('strong', '', registro.titulo));
        var tipo = (registro.comprovante.tipo || '').split('/')[1] || 'Documento';
        detalhes.appendChild(dependencias.elemento('small', '', tipo.toUpperCase()));
        link.appendChild(icone);
        link.appendChild(detalhes);
        link.appendChild(dependencias.elemento('strong', 'comprovantes-valor',
            (registro.tipo === 'receita' ? '+ ' : '− ') + dependencias.formatarMoeda(registro.valorCentavos)));
        var chevron = dependencias.elemento('span', '', '›');
        chevron.setAttribute('aria-hidden', 'true');
        link.appendChild(chevron);
        linha.appendChild(link);
        return linha;
    }

    function descreverParcela(registro) {
        if (registro.tipoLancamento !== "parcelado") return "";
        if (registro.grupoParcelamentoId && Number.isSafeInteger(registro.numeroParcela) &&
            Number.isSafeInteger(registro.quantidadeParcelas) && registro.numeroParcela >= 1 &&
            registro.numeroParcela <= registro.quantidadeParcelas) {
            return "Parcela: " + registro.numeroParcela + " de " + registro.quantidadeParcelas;
        }
        return "Parcela: posição não identificada" +
            (Number.isSafeInteger(registro.quantidadeParcelas) ? " · total " + registro.quantidadeParcelas : "");
    }

    var api = Object.freeze({
        descreverParcela: descreverParcela,
        criarLinhaComprovante: criarLinhaComprovante,
        configurarDependencias: configurarDependencias,
        criarRegistroFinanceiro: criarRegistroFinanceiro,
        atualizarEstadosTemporais: atualizarEstadosTemporais,
        criarLinhaConta: criarLinhaConta,
        criarDespesaDoDia: criarDespesaDoDia,
        criarDespesaVaziaDoDia: criarDespesaVaziaDoDia
    });

    return api;
}));
