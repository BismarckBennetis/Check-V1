(function (root, factory) {
    "use strict";
    if (typeof module === "object" && module.exports) module.exports = factory;
    else factory(root);
}(typeof window !== "undefined" ? window : this, function instalarRetornoAndroid(root) {
    "use strict";
    var capacitor = root.Capacitor;
    if (!capacitor || capacitor.getPlatform() !== "android" ||
        !capacitor.isNativePlatform()) return null;
    if (root.CheckAndroidBack) return root.CheckAndroidBack;
    var app = capacitor.Plugins && capacitor.Plugins.App;
    if (!app) throw new Error("AND-01.2: sincronize o plugin @capacitor/app no Android.");

    var doc = root.document;
    var pilha = Array.from(doc.querySelectorAll("dialog[open]"));
    // A ordem DOM não representa a ordem de abertura de diálogos reutilizados.
    var observador = new root.MutationObserver(function (registros) {
        registros.forEach(function (registro) {
            var dialogo = registro.target;
            if (dialogo.tagName !== "DIALOG") return;
            pilha = pilha.filter(function (item) { return item !== dialogo; });
            if (registro.oldValue === null) pilha.push(dialogo);
        });
    });
    observador.observe(doc.body, {
        subtree: true, attributes: true, attributeFilter: ["open"], attributeOldValue: true
    });

    var css = doc.createElement("link");
    css.rel = "stylesheet";
    css.href = "android-back.css";
    doc.head.appendChild(css);
    var saida = doc.createElement("dialog");
    saida.className = "android-saida-dialog";
    saida.setAttribute("aria-labelledby", "android-saida-titulo");
    saida.setAttribute("aria-describedby", "android-saida-mensagem");
    saida.innerHTML = '<section class="android-saida-conteudo">' +
        '<svg class="android-saida-icone" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17v3H4V4h6v3M9 12h12m-4-4 4 4-4 4"/></svg>' +
        '<h2 id="android-saida-titulo">Fechar o aplicativo?</h2>' +
        '<p id="android-saida-mensagem">Deseja encerrar o Check.ing agora?</p>' +
        '<div class="check-module-form-actions android-saida-acoes">' +
        '<button type="button" data-saida-cancelar autofocus>Cancelar</button>' +
        '<button type="button" data-saida-confirmar><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v9M7 5.7a8 8 0 1 0 10 0"/></svg>Fechar</button>' +
        '</div><p class="android-saida-erro" role="status" hidden>Não foi possível fechar. Tente novamente.</p></section>';
    doc.body.appendChild(saida);
    saida.querySelector("[data-saida-cancelar]").addEventListener("click", function () {
        saida.close();
    });
    var confirmar = saida.querySelector("[data-saida-confirmar]");
    var erro = saida.querySelector(".android-saida-erro");
    var encerrando = false;
    confirmar.addEventListener("click", function () {
        if (encerrando) return;
        encerrando = true;
        confirmar.disabled = true;
        Promise.resolve().then(function () { return app.exitApp(); }).catch(function (falha) {
            encerrando = false;
            confirmar.disabled = false;
            erro.hidden = false;
            root.console.error("AND-01.2: falha ao encerrar", falha);
        });
    });

    function cancelarDialogo(dialogo) {
        // Financeiro tem limpeza específica no botão Cancelar, não no evento cancel.
        var cancelar = dialogo.matches(".financeiro-parcelas-dialog")
            ? dialogo.querySelector(".financeiro-parcelas-dialog__cancel")
            : dialogo.matches(".financeiro-novo-dialog")
                ? dialogo.querySelector(".financeiro-layout-novo__cancel") : null;
        if (cancelar) { cancelar.click(); return; }
        var modulos = (root.CheckApp || {}).modulos || {};
        var manager = Object.values(modulos).find(function (item) {
            return item.financeiroReceitaDialog === dialogo;
        });
        if (manager) { manager.closeForm(); return; }
        // Preserva os handlers cancel (incluindo preventDefault) e close existentes.
        if (dialogo.dispatchEvent(new root.Event("cancel", { cancelable: true })) && dialogo.open) {
            dialogo.close();
        }
    }

    function voltar() {
        // IME, seletores e confirmações nativas consomem o gesto antes deste evento.
        var dialogo = pilha.slice().reverse().find(function (item) {
            return item.open && item.isConnected;
        });
        if (dialogo) { cancelarDialogo(dialogo); return; }
        var check = root.CheckApp || {};
        var formulario = Object.values(check.modulos || {}).find(function (manager) {
            return manager.form && !manager.form.hidden && manager.form.getClientRects().length;
        });
        if (formulario) { formulario.closeForm(); return; }
        var navegacao = check.retornoInterface;
        if (navegacao && navegacao.menuAberto()) { navegacao.fecharMenu(); return; }
        if (doc.body.classList.contains("pagina-meus-planos-ativa")) {
            navegacao.retornarInicio();
            return;
        }
        confirmar.disabled = encerrando;
        erro.hidden = true;
        saida.showModal();
    }

    // Não ouvir também o evento Cordova backbutton emitido pelo mesmo plugin.
    var estado = { voltar: voltar, pronto: null };
    root.CheckAndroidBack = estado;
    estado.pronto = Promise.resolve(app.addListener("backButton", voltar));
    estado.pronto.catch(function (falha) {
        root.console.error("AND-01.2: falha ao registrar Voltar", falha);
    });
    return estado;
}));
