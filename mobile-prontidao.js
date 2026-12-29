(function () {
    "use strict";
    var mobile = window.matchMedia("(max-width: 652px)");
    if (!mobile.matches) return;

    var raiz = document.documentElement;
    var pendente = "check-inicio-pendente";
    raiz.classList.add(pendente);

    function apresentar(logoPronto) {
        if (!raiz.classList.contains(pendente)) return;
        clearTimeout(limite);
        raiz.classList.toggle("check-logo-estatico", !logoPronto);
        raiz.classList.remove(pendente);
    }

    // Saída de contingência se um recurso ou o próprio bootstrap não responder.
    var limite = setTimeout(function () { apresentar(false); }, 8000);
    var domPronto = new Promise(function (resolver) {
        document.addEventListener("DOMContentLoaded", resolver, { once: true });
    });

    function decodificarCamada(nome) {
        var imagem = new Image();
        imagem.src = "imagens/logo-checkin-" + nome + ".webp";
        return imagem.decode().then(function () { return true; }, function () { return false; });
    }

    var movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
    var camadasProntas = movimentoReduzido.matches || !CSS.supports("mask-image", "url(a)")
        ? [] : ["base", "mascara", "reflexos"].map(decodificarCamada);

    domPronto.then(function () {
        if (!raiz.classList.contains(pendente)) return;
        var original = document.querySelector(".logo-simbolo-original");
        if (!original) {
            apresentar(false);
            return;
        }
        return Promise.all([original.decode().catch(function () {}), ...camadasProntas])
            .then(function (resultados) {
                apresentar(resultados.slice(1).every(Boolean));
            });
    });
})();
