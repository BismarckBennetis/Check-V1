(function (root, factory) {
    "use strict";

    var api = factory();

    if (typeof module === "object" && module.exports) {
        module.exports = api;
    } else {
        root.CheckFinanceiroFormulario = api;
    }
}(typeof window !== "undefined" ? window : this, function () {
    "use strict";

    var dependencias = null;

    function configurarDependencias(novasDependencias) {
        var obrigatorias = [
            "elemento",
            "criarBotao",
            "criarCampo",
            "lerArquivoComprovante",
            "converterMoeda",
            "atribuirStatus",
            "obterCheckData",
            "confirmar",
            "obterDataReferenciaFormulario",
            "obterDataCadastro",
            "document"
        ];
        if (!novasDependencias || obrigatorias.some(function (nome) {
            return nome === "document"
                ? !novasDependencias.document
                : typeof novasDependencias[nome] !== "function";
        })) {
            throw new TypeError("Configure as dependências compartilhadas do formulário financeiro.");
        }
        dependencias = novasDependencias;
        return dependencias;
    }

    function criarFormulario(manager, raiz) {
        if (!dependencias) {
            throw new Error("Configure as dependências antes de criar o formulário financeiro.");
        }
        var elemento = dependencias.elemento;
        var criarBotao = dependencias.criarBotao;
        var converterMoeda = dependencias.converterMoeda;
        var atribuirStatus = dependencias.atribuirStatus;
        var document = dependencias.document;
        var escopo = {
            CheckData: dependencias.obterCheckData(),
            confirm: dependencias.confirmar
        };
    manager.financeiroNovoDialog = elemento(
    "dialog",
    "financeiro-novo-dialog"
);

manager.financeiroNovoDialog.setAttribute(
    "aria-label",
    "Cadastro de despesa"
);

manager.financeiroNovoDialog.addEventListener("close", function () {
    if (!manager.financeiroNovoDialog.open) {
        manager.financeiroOperacao = null;
        manager.financeiroEditingId = null;
        estadoEdicao = null;
        botaoSalvarVisual.disabled = false;
        limparComprovante();
        if (dialogoPagamento.open) fecharPagamento();
        restaurarContextoPagamento();
    }
    if (!manager.financeiroNovoDialog.open && manager.status.parentElement === manager.financeiroNovoDialog) {
        raiz.appendChild(manager.status);
    }
});

manager.financeiroLayout = elemento(
    "section",
    "financeiro-layout-novo"
);

    manager.financeiroLayout.setAttribute(
        "aria-label",
        "Novo formulário financeiro"
    );

    // CABEÇALHO
    var cabecalhoFinanceiro = elemento(
        "header",
        "financeiro-layout-novo__header"
    );

        var tituloLayoutFinanceiro = elemento(
        "h2",
        "financeiro-layout-novo__title",
        "Cadastrar conta"
    );

    cabecalhoFinanceiro.appendChild(tituloLayoutFinanceiro);
    manager.financeiroLayout.appendChild(cabecalhoFinanceiro);

    // ÁREA INTERNA DO FORMULÁRIO
    manager.financeiroBody = elemento(
        "div",
        "financeiro-layout-novo__body"
    );

    manager.financeiroBody.setAttribute("role", "group");
    manager.financeiroBody.setAttribute(
        "aria-label",
        "Campos do formulário financeiro"
    );

    manager.financeiroLayout.appendChild(
        manager.financeiroBody
    );

    // PRIMEIRA LINHA — DESPESA E VALOR
    var linhaPrincipalFinanceiro = elemento(
        "div",
        "financeiro-layout-novo__row-principal"
    );

    // CAMPO DESPESA
    var campoDespesaVisual = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--despesa"
    );

    var labelDespesaVisual = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Despesa"
    );

    var inputDespesaVisual = document.createElement("input");
    inputDespesaVisual.type = "text";
    inputDespesaVisual.id = "financeiro-despesa-visual";
    inputDespesaVisual.name = "titulo";
    inputDespesaVisual.dataset.field = "titulo";
    inputDespesaVisual.placeholder = "Nome da despesa";
    inputDespesaVisual.maxLength = 160;
    inputDespesaVisual.required = true;

    labelDespesaVisual.htmlFor = inputDespesaVisual.id;

    campoDespesaVisual.appendChild(labelDespesaVisual);
    campoDespesaVisual.appendChild(inputDespesaVisual);

    // CAMPO VALOR
    var campoValorVisual = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--valor"
    );

    var labelValorVisual = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Valor"
    );

    var inputValorVisual = document.createElement("input");
    inputValorVisual.type = "text";
    inputValorVisual.id = "financeiro-valor-visual";
    inputValorVisual.name = "valor";
    inputValorVisual.dataset.field = "valor";
    inputValorVisual.placeholder = "R$ 0,00";
    inputValorVisual.inputMode = "decimal";
    inputValorVisual.required = true;

    labelValorVisual.htmlFor = inputValorVisual.id;

    campoValorVisual.appendChild(labelValorVisual);
    campoValorVisual.appendChild(inputValorVisual);

    // MONTAGEM DA LINHA
    linhaPrincipalFinanceiro.appendChild(campoDespesaVisual);
    linhaPrincipalFinanceiro.appendChild(campoValorVisual);

    manager.financeiroBody.appendChild(linhaPrincipalFinanceiro);

    // SEGUNDA LINHA — TIPO DE LANÇAMENTO E VENCIMENTO
    var linhaTipoData = elemento(
        "div",
        "financeiro-layout-novo__row-tipo-data"
    );

    // CAMPO TIPO DE LANÇAMENTO
    var campoTipo = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--tipo"
    );

    var labelTipo = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Tipo de lançamento"
    );
var seletorTipo = document.createElement("select");
seletorTipo.name = "tipoLancamento";
seletorTipo.dataset.field = "tipoLancamento";
seletorTipo.required = true;
seletorTipo.id = "financeiro-tipo-lancamento-visual";
seletorTipo.className = "financeiro-layout-novo__select";

[
    { value: "avista", label: "Único" },
    { value: "mensal", label: "Fixo" },
    { value: "parcelado", label: "Parcelado" }
].forEach(function (opcao) {
    var option = document.createElement("option");
    option.value = opcao.value;
    option.textContent = opcao.label;
    seletorTipo.appendChild(option);
});

seletorTipo.value = "mensal";

// CONTROLE DA QUANTIDADE DE PARCELAS
var quantidadeParcelasFinanceiro = null;
var ultimoTipoLancamentoFinanceiro = seletorTipo.value;

        // FIN-17.5 — DIÁLOGO PERSONALIZADO DE PARCELAS

    var dialogoQuantidadeParcelas = elemento(
        "dialog",
        "financeiro-parcelas-dialog"
    );

    dialogoQuantidadeParcelas.setAttribute(
        "aria-label",
        "Quantidade de parcelas"
    );

    var formularioQuantidadeParcelas = elemento(
        "form",
        "financeiro-parcelas-dialog__form"
    );

    formularioQuantidadeParcelas.noValidate = true;

    var tituloQuantidadeParcelas = elemento(
        "h3",
        "financeiro-parcelas-dialog__title",
        "Quantidade de parcelas"
    );

    var labelQuantidadeParcelas = elemento(
        "label",
        "financeiro-parcelas-dialog__label",
        "Quantidade:"
    );

    var inputQuantidadeParcelas = document.createElement("input");

    inputQuantidadeParcelas.type = "number";
    inputQuantidadeParcelas.min = "2";
    inputQuantidadeParcelas.step = "1";
    inputQuantidadeParcelas.inputMode = "numeric";
    inputQuantidadeParcelas.required = true;
    inputQuantidadeParcelas.id = "financeiro-quantidade-parcelas";
    inputQuantidadeParcelas.placeholder = "Ex.: 12";

    inputQuantidadeParcelas.setAttribute(
        "aria-label",
        "Quantidade de parcelas"
    );

    labelQuantidadeParcelas.appendChild(inputQuantidadeParcelas);

    var erroQuantidadeParcelas = elemento(
        "p",
        "financeiro-parcelas-dialog__error",
        "Informe um número inteiro a partir de 2."
    );

    erroQuantidadeParcelas.hidden = true;
    erroQuantidadeParcelas.setAttribute("role", "alert");

    var acoesQuantidadeParcelas = elemento(
        "div",
        "financeiro-parcelas-dialog__actions"
    );

    var botaoCancelarParcelas = elemento(
        "button",
        "financeiro-parcelas-dialog__cancel",
        "Cancelar"
    );

    botaoCancelarParcelas.type = "button";

    var botaoConfirmarParcelas = elemento(
        "button",
        "financeiro-parcelas-dialog__confirm",
        "Confirmar"
    );

    botaoConfirmarParcelas.type = "submit";

    acoesQuantidadeParcelas.appendChild(botaoConfirmarParcelas);
    acoesQuantidadeParcelas.appendChild(botaoCancelarParcelas);

    formularioQuantidadeParcelas.appendChild(tituloQuantidadeParcelas);
    formularioQuantidadeParcelas.appendChild(labelQuantidadeParcelas);
    formularioQuantidadeParcelas.appendChild(erroQuantidadeParcelas);
    formularioQuantidadeParcelas.appendChild(acoesQuantidadeParcelas);

    dialogoQuantidadeParcelas.appendChild(formularioQuantidadeParcelas);
    document.body.appendChild(dialogoQuantidadeParcelas);

    function sincronizarQuantidadeParcelasVisual() {
        inputQuantidadeParcelas.value = quantidadeParcelasFinanceiro === null ? "" : String(quantidadeParcelasFinanceiro);
        inputQuantidadeParcelasVisual.value = quantidadeParcelasFinanceiro === null ? "" : quantidadeParcelasFinanceiro + "x";
    }
    function abrirDialogoQuantidadeParcelas() {
        if (manager.financeiroContextoPagamento || (estadoEdicao && estadoEdicao.original.grupoParcelamentoId)) return;
        inputQuantidadeParcelas.value = quantidadeParcelasFinanceiro !== null
            ? String(quantidadeParcelasFinanceiro)
            : "";
        erroQuantidadeParcelas.hidden = true;

        if (!dialogoQuantidadeParcelas.open) {
            dialogoQuantidadeParcelas.showModal();
        }

        inputQuantidadeParcelas.focus({ preventScroll: true });
        inputQuantidadeParcelas.select();
    }

    function cancelarQuantidadeParcelas() {
    sincronizarQuantidadeParcelasVisual();
        seletorTipo.value = ultimoTipoLancamentoFinanceiro;
        erroQuantidadeParcelas.hidden = true;

        if (dialogoQuantidadeParcelas.open) {
            dialogoQuantidadeParcelas.close();
        }
    }

    formularioQuantidadeParcelas.addEventListener("submit", function (evento) {
        if (manager.financeiroContextoPagamento || (estadoEdicao && estadoEdicao.original.grupoParcelamentoId)) { evento.preventDefault(); return; }
        evento.preventDefault();

        var valorInformado = inputQuantidadeParcelas.value.trim();
        var quantidadeInformada = Number(valorInformado);

        if (
            !valorInformado ||
            !Number.isSafeInteger(quantidadeInformada) ||
            quantidadeInformada < 2
        ) {
            erroQuantidadeParcelas.hidden = false;
            inputQuantidadeParcelas.focus({ preventScroll: true });
            return;
        }

        quantidadeParcelasFinanceiro = quantidadeInformada;

    sincronizarQuantidadeParcelasVisual();

    ultimoTipoLancamentoFinanceiro = "parcelado";
    erroQuantidadeParcelas.hidden = true;
    dialogoQuantidadeParcelas.close();
    });

    botaoCancelarParcelas.addEventListener(
        "click",
        cancelarQuantidadeParcelas
    );

    dialogoQuantidadeParcelas.addEventListener("cancel", function () {
    sincronizarQuantidadeParcelasVisual();
        seletorTipo.value = ultimoTipoLancamentoFinanceiro;
        erroQuantidadeParcelas.hidden = true;
    });

    seletorTipo.addEventListener("change", function () {
        if (manager.financeiroContextoPagamento || (estadoEdicao && estadoEdicao.original.grupoParcelamentoId)) return;
        atualizarRotuloSalvar();
        if (seletorTipo.value === "parcelado") {
            abrirDialogoQuantidadeParcelas();
            return;
        }

        quantidadeParcelasFinanceiro = null;
    sincronizarQuantidadeParcelasVisual();
        ultimoTipoLancamentoFinanceiro = seletorTipo.value;
    });

    dialogoQuantidadeParcelas.addEventListener("close", function () {
        seletorTipo.focus({ preventScroll: true });
    });

    labelTipo.htmlFor = seletorTipo.id;

    campoTipo.appendChild(labelTipo);
    campoTipo.appendChild(seletorTipo);


    manager.financeiroBody.appendChild(linhaTipoData);
    var areaComprovante = elemento("div", "financeiro-comprovante-compartilhado");
    var campoComprovante = dependencias.criarCampo({
        name: "arquivoComprovante", label: "Comprovante", type: "file",
        accept: "application/pdf,image/jpeg,image/png,image/webp"
    });
    var inputComprovante = campoComprovante.querySelector("input");
    areaComprovante.appendChild(campoComprovante);
    manager.financeiroBody.appendChild(areaComprovante);
    function limparComprovante() {
        inputComprovante.value = "";
        campoComprovante.comprovanteOriginal = null;
        campoComprovante.comprovanteRemovido = false;
        campoComprovante.atualizarComprovante();
        atualizarRotuloSalvar();
    }

    // CAMPO INDEPENDENTE — QUANTIDADE DE PARCELAS
var campoQuantidadeParcelasVisual = elemento(
    "div",
    "financeiro-layout-novo__field financeiro-layout-novo__field--parcelas"
);

var labelQuantidadeParcelasVisual = elemento(
    "label",
    "financeiro-layout-novo__label",
    "Parcelas"
);

var inputQuantidadeParcelasVisual = document.createElement("input");

inputQuantidadeParcelasVisual.type = "text";
inputQuantidadeParcelasVisual.id = "financeiro-quantidade-parcelas-visual";
inputQuantidadeParcelasVisual.readOnly = true;
inputQuantidadeParcelasVisual.setAttribute("role", "button");
inputQuantidadeParcelasVisual.setAttribute("aria-haspopup", "dialog");
function reabrirSelecaoParcelas() {
    if (manager.financeiroContextoPagamento || (estadoEdicao && estadoEdicao.original.grupoParcelamentoId)) return;
    if (seletorTipo.value !== "parcelado" || dialogoQuantidadeParcelas.open) return;
    sincronizarQuantidadeParcelasVisual();
    abrirDialogoQuantidadeParcelas();
}
inputQuantidadeParcelasVisual.addEventListener("click", reabrirSelecaoParcelas);
inputQuantidadeParcelasVisual.addEventListener("keydown", function (evento) {
    if (evento.key === "Enter" || evento.key === " ") {
        evento.preventDefault();
        reabrirSelecaoParcelas();
    }
});
inputQuantidadeParcelasVisual.placeholder = "";
inputQuantidadeParcelasVisual.setAttribute(
    "aria-label",
    "Quantidade de parcelas"
);

labelQuantidadeParcelasVisual.htmlFor =
    inputQuantidadeParcelasVisual.id;

campoQuantidadeParcelasVisual.appendChild(
    labelQuantidadeParcelasVisual
);

campoQuantidadeParcelasVisual.appendChild(
    inputQuantidadeParcelasVisual
);

    // CAMPO VENCIMENTO
var campoVencimento = elemento(
    "div",
    "financeiro-layout-novo__field financeiro-layout-novo__field--vencimento"
);

var labelVencimento = elemento(
    "label",
    "financeiro-layout-novo__label",
    "Vencimento"
);

var dataWrap = elemento(
    "div",
    "financeiro-layout-novo__date-wrap"
);

dataWrap.style.position = "relative";
dataWrap.style.maxWidth = "100%";
dataWrap.style.boxSizing = "border-box";

// TEXTO VISUAL DA DATA
var textoDataVencimento = elemento(
    "span",
    "financeiro-layout-novo__date-display",
    "dd/mm/aa"
);

textoDataVencimento.style.position = "absolute";
textoDataVencimento.style.left = "10px";
textoDataVencimento.style.top = "50%";
textoDataVencimento.style.transform = "translateY(-50%)";
textoDataVencimento.style.color = "#edf5ef";
textoDataVencimento.style.pointerEvents = "none";
textoDataVencimento.style.zIndex = "1";

// CAMPO REAL DA DATA
var inputVencimento = document.createElement("input");

inputVencimento.type = "date";
inputVencimento.id = "financeiro-vencimento-visual";
inputVencimento.name = "data";
inputVencimento.dataset.field = "data";
inputVencimento.className = "financeiro-layout-novo__date";
inputVencimento.required = true;

inputVencimento.style.position = "absolute";
inputVencimento.style.inset = "0";
inputVencimento.style.width = "100%";
inputVencimento.style.height = "100%";
inputVencimento.style.opacity = "0";
inputVencimento.style.cursor = "pointer";
inputVencimento.style.zIndex = "2";

// ÍCONE DO CALENDÁRIO
var iconeCalendario = elemento(
    "span",
    "financeiro-layout-novo__calendar-icon"
);

iconeCalendario.style.position = "absolute";
iconeCalendario.style.right = "10px";
iconeCalendario.style.top = "50%";
iconeCalendario.style.transform = "translateY(-50%)";
iconeCalendario.style.pointerEvents = "none";
iconeCalendario.style.zIndex = "1";

labelVencimento.htmlFor = inputVencimento.id;

// ATUALIZAÇÃO VISUAL
function atualizarDataVencimentoVisual() {
    var partes = inputVencimento.value.split("-");

    textoDataVencimento.textContent = partes.length === 3
        ? partes[2] + "/" + partes[1] + "/" + partes[0].slice(-2)
        : "dd/mm/aa";
}

inputVencimento.addEventListener(
    "change",
    atualizarDataVencimentoVisual
);

dataWrap.appendChild(textoDataVencimento);
dataWrap.appendChild(iconeCalendario);
dataWrap.appendChild(inputVencimento);

campoVencimento.appendChild(labelVencimento);
campoVencimento.appendChild(dataWrap);

    // AGRUPAMENTO — TIPO DE LANÇAMENTO E PARCELAS

var campoTipoParcelas = elemento(
    "div",
    "financeiro-layout-novo__field financeiro-layout-novo__field--tipo-parcelas"
);

var linhaCamposTipoParcelas = elemento(
    "div",
    "financeiro-layout-novo__row-tipo-parcelas"
);

// Retira os títulos individuais dos campos
campoTipo.removeChild(labelTipo);
campoQuantidadeParcelasVisual.removeChild(
    labelQuantidadeParcelasVisual
);

// Usa o título Tipo de lançamento para os dois campos
campoTipoParcelas.appendChild(labelTipo);

campoTipoParcelas.style.display = "flex";
campoTipoParcelas.style.flexDirection = "column";
campoTipoParcelas.style.alignItems = "stretch";

labelTipo.style.width = "100%";
labelTipo.style.textAlign = "left";

// Organiza o seletor e a quantidade lado a lado
linhaCamposTipoParcelas.style.display = "grid";
linhaCamposTipoParcelas.style.gridTemplateColumns =
    "minmax(0, 1fr) 54px";

linhaCamposTipoParcelas.style.gap = "6px";

linhaCamposTipoParcelas.appendChild(campoTipo);
linhaCamposTipoParcelas.appendChild(campoQuantidadeParcelasVisual);

campoTipoParcelas.appendChild(linhaCamposTipoParcelas);
campoTipoParcelas.style.minWidth = "0";

// MONTAGEM DA LINHA — TIPO/PARCELAS E VENCIMENTO

linhaTipoData.style.display = "grid";

linhaTipoData.style.gridTemplateColumns =
    "minmax(0, 1.4fr) minmax(112px, 1fr)";

linhaTipoData.style.gap = "8px";

linhaTipoData.appendChild(campoTipoParcelas);
linhaTipoData.appendChild(campoVencimento);

manager.financeiroBody.appendChild(linhaTipoData);
manager.financeiroBody.appendChild(areaComprovante);

    var identificacaoParcela = elemento("p", "financeiro-layout-novo__label");
    identificacaoParcela.id = "financeiro-parcela-identificacao";
    identificacaoParcela.hidden = true;
    manager.financeiroBody.appendChild(identificacaoParcela);
    var campoSituacao = elemento("label", "financeiro-layout-novo__field");
    campoSituacao.appendChild(elemento("span", "financeiro-layout-novo__label", "Situação"));
    var seletorSituacao = elemento("select", "financeiro-layout-novo__select");
    seletorSituacao.id = "financeiro-situacao-visual";
    [{value:"paga",label:"Paga"},{value:"pendente",label:"Pendente"}].forEach(function (item) {
        var opcao = elemento("option", "", item.label); opcao.value = item.value;
        seletorSituacao.appendChild(opcao);
    });
    campoSituacao.appendChild(seletorSituacao);
    campoSituacao.hidden = true;
    manager.financeiroBody.appendChild(campoSituacao);
    var estadoEdicao = null;

    // CAMPO DESCRIÇÃO
    var campoDescricao = elemento(
        "div",
        "financeiro-layout-novo__field financeiro-layout-novo__field--descricao"
    );

    var labelDescricao = elemento(
        "label",
        "financeiro-layout-novo__label",
        "Descrição"
    );

    var textareaDescricao = document.createElement("textarea");

    textareaDescricao.id = "financeiro-descricao-visual";
    textareaDescricao.className = "financeiro-layout-novo__textarea";
    textareaDescricao.placeholder = "Adicione um comentário...";
    textareaDescricao.name = "descricao";
    textareaDescricao.dataset.field = "descricao";
    textareaDescricao.maxLength = 2000;

    labelDescricao.htmlFor = textareaDescricao.id;

    campoDescricao.appendChild(labelDescricao);
    campoDescricao.appendChild(textareaDescricao);

    manager.financeiroBody.appendChild(campoDescricao);

    // CAMPO DE PRIORIDADE
    var prioridadeVisual = elemento(
        "label",
        "financeiro-layout-novo__priority"
    );

    var checkboxPrioridade = document.createElement("input");
    checkboxPrioridade.type = "checkbox";
    checkboxPrioridade.name = "prioritaria";
    checkboxPrioridade.dataset.field = "prioritaria";
    checkboxPrioridade.id = "financeiro-prioridade-visual";

    var textoPrioridade = elemento(
        "span",
        "financeiro-layout-novo__priority-label",
        "Marca como prioridade?"
    );

    prioridadeVisual.appendChild(checkboxPrioridade);
    prioridadeVisual.appendChild(textoPrioridade);

    manager.financeiroBody.appendChild(prioridadeVisual);

    // BOTÃO SALVAR — PRÉVIA VISUAL
    var botaoSalvarVisual = elemento(
        "button",
        "financeiro-layout-novo__save"
    );

    botaoSalvarVisual.type = "button";
botaoSalvarVisual.disabled = false;

botaoSalvarVisual.setAttribute(
    "aria-label",
    "Salvar registro financeiro"
);

// EVENTO DE SALVAMENTO
botaoSalvarVisual.addEventListener("click", async function () {
    if (manager.financeiroOperacao || dialogoPagamento.open) return;
    var operacao = { fase: "preparo" };
    manager.financeiroOperacao = operacao;
    botaoSalvarVisual.disabled = true;
    try {

    var contextoPagamento = manager.financeiroContextoPagamento;
    if (contextoPagamento) {
        var camposPagamento = Object.freeze({
            titulo: inputDespesaVisual.value.trim(), valorCentavos: converterMoeda(inputValorVisual.value),
            data: inputVencimento.value, descricao: textareaDescricao.value.trim(), prioritaria: checkboxPrioridade.checked,
            pago: true, comprovante: null
        });
        var arquivoPagamento = inputComprovante.files[0];
        if (!arquivoPagamento) {
            abrirAvisoFicha("sem-arquivo", contextoPagamento.original, camposPagamento, contextoPagamento);
            return;
        }
        operacao.registroId = contextoPagamento.registroId;
        var comprovantePagamento = await dependencias.lerArquivoComprovante(arquivoPagamento);
        if (manager.financeiroOperacao !== operacao || manager.financeiroContextoPagamento !== contextoPagamento) return;
        var contaAtual = revalidarConta(contextoPagamento.original);
        if (contaAtual.pago || contaAtual.comprovante) throw new Error("O estado da conta mudou. Reabra o pagamento.");
        operacao.fase = "persistencia";
        escopo.CheckData.atualizar("financeiro", contextoPagamento.registroId,
            Object.assign({}, camposPagamento, { comprovante: comprovantePagamento }));
        manager.financeiroOperacao = null;
        cancelarFormularioFinanceiro();
        return;
    }

    var camposObrigatorios = [
        inputDespesaVisual,
        inputValorVisual,
        seletorTipo,
        inputVencimento
    ];

    for (var i = 0; i < camposObrigatorios.length; i++) {
        if (!camposObrigatorios[i].reportValidity()) {
            return;
        }
    }

    if (
        seletorTipo.value === "parcelado" &&
        (!Number.isSafeInteger(quantidadeParcelasFinanceiro) ||
            quantidadeParcelasFinanceiro < 2)
    ) {
        atribuirStatus(
            manager,
            "Informe a quantidade de parcelas antes de salvar.",
            "erro"
        );
        return;
    }

        var dados = {
    tipo: "despesa",
    titulo: inputDespesaVisual.value.trim(),
    descricao: textareaDescricao.value.trim(),
    valorCentavos: converterMoeda(inputValorVisual.value),
    data: inputVencimento.value,
    tipoLancamento: seletorTipo.value,
    quantidadeParcelas: seletorTipo.value === "parcelado"
        ? quantidadeParcelasFinanceiro
        : null,
    prioritaria: checkboxPrioridade.checked
};

        var registrosAtuais = escopo.CheckData.listar("financeiro");

var idEdicao = manager.financeiroEditingId;
var dataCadastroParcelamento = !idEdicao && dados.tipoLancamento === "parcelado"
    ? dependencias.obterDataCadastro() : null;

var registroEmEdicao = idEdicao
    ? registrosAtuais.find(function (registro) {
        return registro.id === idEdicao;
    })
    : null;

if (idEdicao && !registroEmEdicao) {
    throw new Error("Este registro não existe mais.");
}
if (registroEmEdicao) dados.tipo = registroEmEdicao.tipo;
if (registroEmEdicao && registroEmEdicao.grupoParcelamentoId) {
    dados.tipoLancamento = registroEmEdicao.tipoLancamento;
    dados.quantidadeParcelas = registroEmEdicao.quantidadeParcelas;
}
if (idEdicao && estadoEdicao) revalidarConta(estadoEdicao.original);

// Identidade, valores e arquivo capturados antes da leitura; persist?ncia ?nica.
var arquivo = inputComprovante.files[0];
var reverter = Boolean(estadoEdicao && estadoEdicao.original.pago && seletorSituacao.value === "pendente");
if (reverter && arquivo) throw new Error("Remova o novo arquivo ou selecione Paga antes de salvar.");
if (!idEdicao && dados.tipoLancamento === "parcelado" && arquivo) {
    throw new Error("Anexe o comprovante individualmente ao pagar cada parcela.");
}
if (arquivo && registroEmEdicao && registroEmEdicao.pago !== true) {
    throw new Error("Comprovante anexado em conta pendente de pagamento");
}
if (!idEdicao) dados.pago = Boolean(arquivo);
if (reverter) { dados.pago = false; dados.comprovante = null; }
if (registroEmEdicao && campoComprovante.comprovanteRemovido) dados.comprovante = null;
var snapshot = Object.freeze(dados);
if (arquivo) dados = Object.assign({}, snapshot, { comprovante: await dependencias.lerArquivoComprovante(arquivo) });
if (manager.financeiroOperacao !== operacao) return;
if (idEdicao && estadoEdicao) revalidarConta(estadoEdicao.original);
if (reverter && estadoEdicao.original.comprovante) {
    abrirAvisoFicha("reversao-edicao", estadoEdicao.original, Object.freeze(dados), estadoEdicao);
    return;
}

var duplicado = registrosAtuais.some(function (registro) {
    return registro.id !== idEdicao &&
        registro.tipo === dados.tipo &&
        registro.tipoLancamento === dados.tipoLancamento &&
        registro.data === dados.data &&
        registro.valorCentavos === dados.valorCentavos &&
        registro.titulo.toLocaleLowerCase("pt-BR") ===
            dados.titulo.toLocaleLowerCase("pt-BR");
});

if (duplicado) {
    if (!escopo.confirm(
        "Já existe um lançamento com os mesmos dados. Deseja cadastrá-lo mesmo assim?"
    )) {
        return;
    }
}

if (manager.financeiroOperacao !== operacao) return;
operacao.fase = "persistencia";

if (idEdicao) {

    escopo.CheckData.atualizar(
        "financeiro",
        idEdicao,
        dados
    );

} else if (dados.tipoLancamento === "parcelado") {

    escopo.CheckData.adicionarParcelamento(dados, dataCadastroParcelamento);

} else {

    escopo.CheckData.adicionar(
        "financeiro",
        dados
    );

}

manager.financeiroEditingId = null;
estadoEdicao = null;
limparComprovante();

manager.financeiroNovoDialog.close();

        // LIMPAR CAMPOS APÓS SALVAR
        inputDespesaVisual.value = "";
        inputValorVisual.value = "";
        seletorTipo.value = "mensal";
        quantidadeParcelasFinanceiro = null;
    sincronizarQuantidadeParcelasVisual();
        ultimoTipoLancamentoFinanceiro = seletorTipo.value;
        inputVencimento.value = "";
        atualizarDataVencimentoVisual();
        textareaDescricao.value = "";
        checkboxPrioridade.checked = false;

        atribuirStatus(manager, "Registro salvo.", "sucesso");

    } catch (erro) {

        if (manager.financeiroOperacao !== operacao) return;
        atribuirStatus(manager, erro.message, "erro");
        manager.status.scrollIntoView({ block: "nearest" });

    } finally {
        if (manager.financeiroOperacao === operacao) {
            manager.financeiroOperacao = null;
            botaoSalvarVisual.disabled = false;
        }
    }

    });

    // ÍCONE DE SALVAR
    var iconeSalvarVisual = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg"
    );

    iconeSalvarVisual.setAttribute("viewBox", "0 0 24 24");
    iconeSalvarVisual.setAttribute("width", "24");
    iconeSalvarVisual.setAttribute("height", "24");
    iconeSalvarVisual.setAttribute("fill", "none");
    iconeSalvarVisual.setAttribute("stroke", "currentColor");
    iconeSalvarVisual.setAttribute("stroke-width", "1.8");
    iconeSalvarVisual.setAttribute("stroke-linecap", "round");
    iconeSalvarVisual.setAttribute("stroke-linejoin", "round");
    iconeSalvarVisual.setAttribute("aria-hidden", "true");

    var caminhoSalvarVisual = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path"
    );

    caminhoSalvarVisual.setAttribute(
        "d",
        "M4 3h13l4 4v14H3V3h1zm3 0v6h10V3M7 21v-8h10v8"
    );

    iconeSalvarVisual.appendChild(caminhoSalvarVisual);

    // TEXTO
    var textoSalvarVisual = elemento(
        "span",
        "financeiro-layout-novo__save-label",
        "Salvar"
    );

    var controlesEstruturais = [seletorTipo, inputQuantidadeParcelasVisual, inputQuantidadeParcelas, seletorSituacao];
    var estadosControles = null;
    var estadosGrupos = null;
    function bloquearEstruturaPagamento() {
        estadosControles = controlesEstruturais.map(function (controle) {
            var anterior = Boolean(controle.disabled); controle.disabled = true;
            return { controle: controle, disabled: anterior };
        });
        estadosGrupos = [];
    }
    function atualizarRotuloSalvar() {
        if (!textoSalvarVisual) return;
        var pagar = Boolean(manager.financeiroContextoPagamento ||
            (!manager.financeiroEditingId && seletorTipo.value !== "parcelado" && inputComprovante.files[0]));
        textoSalvarVisual.textContent = pagar ? "Pagar" : "Salvar";
        botaoSalvarVisual.setAttribute("aria-label", pagar ? "Pagar registro financeiro" : "Salvar registro financeiro");
    }
    function atualizarSituacao() {
        inputComprovante.disabled = Boolean(estadoEdicao && estadoEdicao.original.pago &&
            seletorSituacao.value === "pendente" && !manager.financeiroContextoPagamento);
    }
    inputComprovante.addEventListener("change", atualizarRotuloSalvar);
    campoComprovante.querySelector(".fin13-anexo-remover").addEventListener("click", atualizarRotuloSalvar);
    seletorSituacao.addEventListener("change", atualizarSituacao);
    var origemPagamento = null;
    var idOrigemPagamento = null;
    function restaurarFocoPagamento() {
        var destino = origemPagamento;
        if (destino && !destino.isConnected && document.querySelectorAll && idOrigemPagamento) {
            var artigo = Array.from(document.querySelectorAll('[data-record-id]')).find(function (item) {
                return item.dataset.recordId === idOrigemPagamento && item.getClientRects().length;
            });
            destino = artigo && (artigo.querySelector('[data-check-action="alternar-pagamento"]') ||
                artigo.querySelector('[data-check-action="editar"]'));
        }
        if (destino && destino.isConnected) destino.focus({ preventScroll: true });
    }
    function restaurarContextoPagamento() {
        manager.financeiroContextoPagamento = null;
        if (estadosControles) estadosControles.forEach(function (item) { item.controle.disabled = item.disabled; });
        if (estadosGrupos) estadosGrupos.forEach(function (item) { item.grupo.inert = item.inert; });
        estadosControles = estadosGrupos = null;
        atualizarRotuloSalvar();
        restaurarFocoPagamento();
        origemPagamento = null;
    }
    function obterContaPagamento(id) {
        var atual = escopo.CheckData.listar("financeiro").find(function (r) { return r.id === id; });
        if (!atual || atual.tipo === "receita") throw new Error("A despesa não está disponível.");
        if (!atual.pago && atual.comprovante) {
            throw new Error("Despesa pendente com comprovante: " + id + ". Decisão do proprietário necessária; nenhum dado foi alterado.");
        }
        return atual;
    }
    function revalidarConta(original) {
        var atual = obterContaPagamento(original.id);
        var mudou = Object.keys(original).some(function (chave) {
            if (chave === "comprovante") {
                if (!atual.comprovante || !original.comprovante) return Boolean(atual.comprovante) !== Boolean(original.comprovante);
                return ["nome", "tipo", "dados"].some(function (campo) { return atual.comprovante[campo] !== original.comprovante[campo]; });
            }
            return atual[chave] !== original[chave];
        });
        if (mudou) throw new Error("O estado da conta mudou. Cancele e reabra a ficha para tentar novamente.");
        return atual;
    }
    function capturarConta(registro) {
        return Object.freeze(Object.assign({}, registro, {
            comprovante: registro.comprovante ? Object.freeze(Object.assign({}, registro.comprovante)) : null
        }));
    }

    // Um unico dialogo para os dois acessos, sem navegacao ou historico artificial.
    var dialogoPagamento = elemento("dialog", "financeiro-pagamento-dialog");
    var tituloPagamento = elemento("h3", "financeiro-parcelas-dialog__title");
    tituloPagamento.id = "financeiro-pagamento-titulo";
    dialogoPagamento.setAttribute("aria-labelledby", tituloPagamento.id);
    var mensagemPagamento = elemento("p");
    var nomePagamento = elemento("p", "fin13-anexo-nome");
    var erroPagamento = elemento("p", "financeiro-parcelas-dialog__error");
    erroPagamento.setAttribute("role", "status");
    var acoesPagamento = elemento("div", "financeiro-parcelas-dialog__actions");
    var principalPagamento = elemento("button", "financeiro-parcelas-dialog__confirm");
    var secundarioPagamento = elemento("button", "financeiro-parcelas-dialog__cancel");
    principalPagamento.type = secundarioPagamento.type = "button";
    acoesPagamento.appendChild(principalPagamento);
    acoesPagamento.appendChild(secundarioPagamento);
    [tituloPagamento, mensagemPagamento, nomePagamento, erroPagamento, acoesPagamento].forEach(function (el) { dialogoPagamento.appendChild(el); });
    document.body.appendChild(dialogoPagamento);
    var acaoPagamento = null;
    function abrirAvisoFicha(modo, original, dados, contexto) {
        acaoPagamento = Object.freeze({ modo: modo, registroId: original.id, original: original, dadosEdicao: dados, contexto: contexto });
        dialogoPagamento.dataset.reversao = modo === "reversao-edicao" ? "true" : "false";
        tituloPagamento.textContent = modo === "reversao-edicao" ? "Desfazer pagamento" : "Não foi anexado comprovante";
        mensagemPagamento.textContent = modo === "reversao-edicao" ? "Há comprovante, deseja excluir?" : "";
        nomePagamento.textContent = erroPagamento.textContent = "";
        principalPagamento.hidden = false;
        principalPagamento.textContent = modo === "reversao-edicao" ? "Confirmar" : "OK";
        secundarioPagamento.textContent = "Cancelar";
        secundarioPagamento.hidden = modo === "sem-arquivo";
        dialogoPagamento.showModal();
    }
    function fecharPagamento() {
        if (manager.financeiroOperacao && manager.financeiroOperacao.fase === "persistencia") return;
        acaoPagamento = null;
        dialogoPagamento.close();
    }
    dialogoPagamento.addEventListener("cancel", function (evento) { evento.preventDefault(); fecharPagamento(); });
    dialogoPagamento.addEventListener("close", function () {
        if (dialogoPagamento.open) return;
        acaoPagamento = null;
        if (!manager.financeiroContextoPagamento && origemPagamento) {
            if (manager.financeiroNovoDialog.open) botaoSalvarVisual.focus({ preventScroll: true });
            else { restaurarFocoPagamento(); origemPagamento = null; }
        }
    });
    function confirmarPagamento(anexar) {
        if (!acaoPagamento || manager.financeiroOperacao) return;
        var acao = acaoPagamento;
        try {
            if (acao.modo) {
                if (manager.financeiroEditingId !== acao.registroId ||
                    (acao.modo === "sem-arquivo" ? manager.financeiroContextoPagamento : estadoEdicao) !== acao.contexto) {
                    throw new Error("A ficha mudou. Reabra a ação.");
                }
                revalidarConta(acao.original);
                if ((acao.modo === "sem-arquivo" && inputComprovante.files[0]) ||
                    (acao.modo === "reversao-edicao" && seletorSituacao.value !== "pendente")) {
                    throw new Error("A seleção mudou. Feche o aviso e tente novamente.");
                }
                manager.financeiroOperacao = { fase: "persistencia", registroId: acao.registroId };
                escopo.CheckData.atualizar("financeiro", acao.registroId,
                    acao.dadosEdicao);
                manager.financeiroOperacao = null;
                fecharPagamento();
                cancelarFormularioFinanceiro();
                return;
            }
            var atual = obterContaPagamento(acao.registroId);
            if (atual.pago !== acao.pago || (atual.comprovante ? atual.comprovante.dados : null) !== acao.dados ||
                (atual.comprovante ? atual.comprovante.nome : null) !== acao.nome ||
                (atual.comprovante ? atual.comprovante.tipo : null) !== acao.tipo) {
                throw new Error("O estado da conta mudou. Reabra a ação.");
            }
            if (anexar && !acao.pago) {
                var origem = origemPagamento;
                // Definir antes de fechar para nao restaurar foco atras do formulario.
                manager.financeiroContextoPagamento = Object.freeze({ registroId: atual.id, modo: "pagamento", original: capturarConta(atual) });
                fecharPagamento();
                editarDespesaFinanceira(atual);
                origemPagamento = origem;
                manager.financeiroContextoPagamento = Object.freeze({ registroId: atual.id, modo: "pagamento", original: capturarConta(atual) });
                bloquearEstruturaPagamento();
                atualizarRotuloSalvar();
                inputComprovante.focus();
                return;
            }
            manager.financeiroOperacao = { fase: "persistencia", registroId: atual.id };
            escopo.CheckData.atualizar("financeiro", atual.id, { pago: true, comprovante: null });
            manager.financeiroOperacao = null;
            fecharPagamento();
        } catch (erro) {
            erroPagamento.textContent = erro.message;
        } finally {
            if (manager.financeiroOperacao && manager.financeiroOperacao.registroId === acao.registroId) manager.financeiroOperacao = null;
        }
    }
    principalPagamento.addEventListener("click", function () { confirmarPagamento(true); });
    secundarioPagamento.addEventListener("click", function () {
        if (!acaoPagamento || acaoPagamento.modo) fecharPagamento();
        else confirmarPagamento(false);
    });
    function alternarPagamento(registro) {
        if (manager.financeiroOperacao || dialogoPagamento.open || manager.financeiroNovoDialog.open) return;
        origemPagamento = document.activeElement;
        idOrigemPagamento = registro.id;
        principalPagamento.hidden = false;
        secundarioPagamento.hidden = false;
        try {
            var atual = obterContaPagamento(registro.id);
            if (atual.pago) return;
            origemPagamento = document.activeElement;
            acaoPagamento = Object.freeze({ registroId: atual.id, pago: atual.pago,
                nome: atual.comprovante ? atual.comprovante.nome : null,
                tipo: atual.comprovante ? atual.comprovante.tipo : null,
                dados: atual.comprovante ? atual.comprovante.dados : null });
            dialogoPagamento.dataset.reversao = "false";
            tituloPagamento.textContent = "Anexar Comprovante de Pagamento";
            mensagemPagamento.textContent = "";
            nomePagamento.textContent = atual.comprovante ? atual.comprovante.nome : "";
            erroPagamento.textContent = "";
            principalPagamento.textContent = "Anexar";
            secundarioPagamento.textContent = "Pagar";
            dialogoPagamento.showModal();
        } catch (erro) {
            acaoPagamento = null;
            dialogoPagamento.dataset.reversao = "true";
            tituloPagamento.textContent = "Pagamento indisponível";
            mensagemPagamento.textContent = erro.message;
            nomePagamento.textContent = erroPagamento.textContent = "";
            principalPagamento.hidden = true;
            secundarioPagamento.textContent = "Cancelar";
            dialogoPagamento.showModal();
        }
    }

// AÇÕES DO FORMULÁRIO
var acoesFinanceiro = elemento(
    "div",
    "financeiro-layout-novo__footer-actions"
);

// BOTÃO SALVAR
botaoSalvarVisual.appendChild(iconeSalvarVisual);
botaoSalvarVisual.appendChild(textoSalvarVisual);
acoesFinanceiro.appendChild(botaoSalvarVisual);

// BOTÃO CANCELAR
var botaoCancelarVisual = elemento(
    "button",
    "financeiro-layout-novo__cancel",
    "Cancelar"
);

botaoCancelarVisual.type = "button";

botaoCancelarVisual.setAttribute(
    "aria-label",
    "Cancelar preenchimento do formulário financeiro"
);

function cancelarFormularioFinanceiro() {
    if (manager.financeiroOperacao && manager.financeiroOperacao.fase === "persistencia") return;
    manager.financeiroOperacao = null;
    botaoSalvarVisual.disabled = false;
    limparComprovante();

    manager.financeiroEditingId = null;
    estadoEdicao = null;
    seletorTipo.disabled = inputQuantidadeParcelas.disabled = inputQuantidadeParcelasVisual.disabled = false;
    campoSituacao.hidden = true;
    inputComprovante.disabled = false;

    inputDespesaVisual.value = "";
    inputValorVisual.value = "";

    seletorTipo.value = "mensal";

    quantidadeParcelasFinanceiro = null;
    sincronizarQuantidadeParcelasVisual();
    inputQuantidadeParcelas.value = "";
    inputQuantidadeParcelasVisual.value = "";

    ultimoTipoLancamentoFinanceiro = seletorTipo.value;

    inputVencimento.value = "";
    atualizarDataVencimentoVisual();
    textareaDescricao.value = "";
    checkboxPrioridade.checked = false;

    atribuirStatus(manager, "", "");

    manager.financeiroNovoDialog.close();
    restaurarContextoPagamento();

}
botaoCancelarVisual.addEventListener("click", cancelarFormularioFinanceiro);
manager.financeiroNovoDialog.addEventListener("cancel", function (evento) {
    evento.preventDefault();
    cancelarFormularioFinanceiro();
});

acoesFinanceiro.appendChild(botaoCancelarVisual);

manager.financeiroBody.appendChild(acoesFinanceiro);

manager.financeiroNovoDialog.appendChild(
    manager.financeiroLayout
);

// ABRIR O NOVO CADASTRO DIRETAMENTE NO PAINEL FINANCEIRO
manager.abrirNovoRegistroFinanceiro = function (data) {
    if (manager.financeiroOperacao && manager.financeiroOperacao.fase === "persistencia") {
        atribuirStatus(manager, "Salvamento em andamento. Aguarde a conclusão.", "");
        return;
    }
    if (manager.financeiroOperacao) manager.closeForm();
    manager.financeiroOperacao = null;
    botaoSalvarVisual.disabled = false;
    limparComprovante();
    restaurarContextoPagamento();

        tituloLayoutFinanceiro.textContent = "Cadastrar conta";

    if (manager.definirFiltroComprovantes) manager.definirFiltroComprovantes(false);
    else manager.onlyReceipts = false;
    manager.financeiroEditingId = null;
    estadoEdicao = null;
    campoSituacao.hidden = true;
    identificacaoParcela.hidden = true;
    inputComprovante.disabled = false;
    seletorTipo.disabled = inputQuantidadeParcelas.disabled = inputQuantidadeParcelasVisual.disabled = false;
    atualizarRotuloSalvar();

    inputDespesaVisual.value = "";
    inputValorVisual.value = "";

    seletorTipo.value = "mensal";

    quantidadeParcelasFinanceiro = null;
    sincronizarQuantidadeParcelasVisual();
    inputQuantidadeParcelas.value = "";
    inputQuantidadeParcelasVisual.value = "";

    ultimoTipoLancamentoFinanceiro = seletorTipo.value;

    inputVencimento.value = data || dependencias.obterDataReferenciaFormulario();
    atualizarDataVencimentoVisual();
    textareaDescricao.value = "";
    checkboxPrioridade.checked = false;

    atribuirStatus(manager, "", "");

    // Preservar os estilos dos campos após retirar o diálogo
    // da estrutura oculta de Meus Planos.
    manager.financeiroNovoDialog.classList.add("check-module-panel");

    // Colocar o diálogo diretamente no documento principal.
    if (manager.financeiroNovoDialog.parentElement !== document.body) {
        document.body.appendChild(manager.financeiroNovoDialog);
    }

    manager.financeiroNovoDialog.appendChild(manager.status);
    manager.financeiroNovoDialog.showModal();

    inputDespesaVisual.focus({ preventScroll: true });
};

raiz.appendChild(manager.financeiroNovoDialog);
    function editarDespesaFinanceira(registro) {
        if (manager.financeiroOperacao && manager.financeiroOperacao.fase === "persistencia") {
            atribuirStatus(manager, "Salvamento em andamento. Aguarde a conclusão.", "");
            return;
        }
        if (manager.financeiroOperacao) manager.closeForm();
            tituloLayoutFinanceiro.textContent = "Editar conta";
        manager.financeiroOperacao = null;
        botaoSalvarVisual.disabled = false;
        limparComprovante();
        restaurarContextoPagamento();
        manager.financeiroEditingId = registro.id;
        estadoEdicao = Object.freeze({ registroId: registro.id, original: capturarConta(registro) });
        seletorTipo.disabled = inputQuantidadeParcelas.disabled = inputQuantidadeParcelasVisual.disabled = Boolean(registro.grupoParcelamentoId);
        campoSituacao.hidden = registro.pago !== true;
        seletorSituacao.value = registro.pago ? "paga" : "pendente";
        atualizarSituacao();
        campoComprovante.comprovanteOriginal = registro.comprovante;
        campoComprovante.atualizarComprovante();
        inputDespesaVisual.value = registro.titulo || "";
        inputValorVisual.value = typeof registro.valorCentavos === "number"
            ? (registro.valorCentavos / 100).toFixed(2).replace(".", ",")
            : "";
        seletorTipo.value = ["avista", "mensal", "parcelado"].indexOf(
            registro.tipoLancamento
        ) !== -1 ? registro.tipoLancamento : "mensal";
        quantidadeParcelasFinanceiro = Number.isSafeInteger(registro.quantidadeParcelas)
            ? registro.quantidadeParcelas
            : null;
        sincronizarQuantidadeParcelasVisual();
        ultimoTipoLancamentoFinanceiro = seletorTipo.value;
        inputVencimento.value = registro.data || "";
        atualizarDataVencimentoVisual();
        textareaDescricao.value = registro.descricao || "";
        checkboxPrioridade.checked = Boolean(registro.prioritaria);
        identificacaoParcela.textContent = dependencias.descreverParcela(registro);
        identificacaoParcela.hidden = !identificacaoParcela.textContent;
        atualizarRotuloSalvar();
        atribuirStatus(manager, "Despesa carregada para edição.", "sucesso");
        manager.financeiroNovoDialog.appendChild(manager.status);
        manager.financeiroNovoDialog.showModal();
        inputDespesaVisual.focus({ preventScroll: true });
    }

    manager.financeiroFormulario = {
        editar: editarDespesaFinanceira,
        alternarPagamento: alternarPagamento
    };
    return manager.financeiroFormulario;
}

    return {
        configurarDependencias: configurarDependencias,
        criarFormulario: criarFormulario
    };
}));
