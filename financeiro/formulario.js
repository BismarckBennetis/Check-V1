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
            "converterMoeda",
            "atribuirStatus",
            "obterCheckData",
            "confirmar",
            "obterDataReferenciaFormulario",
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
botaoSalvarVisual.addEventListener("click", function () {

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

    try {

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

var registroEmEdicao = idEdicao
    ? registrosAtuais.find(function (registro) {
        return registro.id === idEdicao;
    })
    : null;

if (idEdicao && !registroEmEdicao) {
    throw new Error("Este registro não existe mais.");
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

if (idEdicao) {

    escopo.CheckData.atualizar(
        "financeiro",
        idEdicao,
        dados
    );

} else {

    escopo.CheckData.adicionar(
        "financeiro",
        dados
    );

}

manager.financeiroEditingId = null;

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

        atribuirStatus(manager, erro.message, "erro");
        manager.status.scrollIntoView({ block: "nearest" });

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

    manager.financeiroEditingId = null;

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

        tituloLayoutFinanceiro.textContent = "Cadastrar conta";

    if (manager.definirFiltroComprovantes) manager.definirFiltroComprovantes(false);
    else manager.onlyReceipts = false;
    manager.financeiroEditingId = null;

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
        manager.financeiroEditingId = registro.id;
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
        atribuirStatus(manager, "Despesa carregada para edição.", "sucesso");
        manager.financeiroNovoDialog.appendChild(manager.status);
        manager.financeiroNovoDialog.showModal();
        inputDespesaVisual.focus({ preventScroll: true });
    }

    manager.financeiroFormulario = {
        editar: editarDespesaFinanceira
    };
    return manager.financeiroFormulario;
}

    return {
        configurarDependencias: configurarDependencias,
        criarFormulario: criarFormulario
    };
}));
