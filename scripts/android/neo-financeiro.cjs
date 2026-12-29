"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { APP_HOMOLOGACAO, validarPacoteHomologacao } = require("./pacote-homologacao.cjs");

const contratoV2 = {
    titulo: "rgb(9, 44, 32)",
    cabecalho: "rgb(231, 243, 237)",
    molduraCabecalho: "rgb(231, 243, 237)",
    despesas: "rgb(231, 243, 237)",
    relevoDespesa: "3px 5px 8px",
    campos: "rgb(237, 247, 241)",
    textos: "rgb(9, 44, 32)",
    curvaDespesa: "rgb(92, 157, 123)",
    atraso: "rgb(187, 61, 87)",
    valorAtrasado: "rgb(187, 61, 87)",
    curvaVerde: "rgb(25, 103, 71)",
    etiqueta: "rgb(7, 90, 57)",
    etiquetaDespesa: "rgb(7, 90, 57)",
    etiquetaVermelha: "rgb(137, 22, 47)",
    setas: "rgb(9, 44, 32)",
    calendario: "rgb(9, 44, 32)"
};

const contratoV3 = {
    ...contratoV2,
    molduraCabecalho: "none",
    sombraPseudoCabecalho: "none",
    molduraPrincipal: "4px 7px 12px",
    espessuraTitulo: "0.22px",
    superficieAtraso: "rgb(229, 174, 184)",
    superficieValorAtrasado: "rgb(229, 174, 184)",
    atraso: "rgb(178, 45, 75)",
    valorAtrasado: "rgb(178, 45, 75)",
    iconesNeutros: "rgb(6, 71, 46)",
    iconesAlerta: "rgb(134, 22, 46)"
};

const contratoV4 = {
    ...contratoV3,
    cabecalho: "rgb(233, 244, 238)",
    relevoDespesa: "3px 6px 10px",
    espessuraTitulo: "0.38px",
    espessuraValores: "0.38px",
    espessuraCabecalho: "0.38px",
    divisaoCabecalho: "none",
    sombraDivisao: "none",
    fundoDivisao: "rgba(0, 0, 0, 0)",
    pseudoTitulo: "none",
    pseudoCabecalhoFinal: "none",
    strokeVencidas: "rgb(156, 25, 51)",
    fillVencidas: "none",
    opacidadeVencidas: "1",
    opacidadePinturaVencidas: "1",
    moedaDespesa: "rgb(6, 71, 46)"
};

const contratoV5 = {
    ...contratoV4,
    cabecalho: "none",
    molduraCabecalho: "rgb(233, 244, 238)",
    sombraPseudoCabecalho: "3px 6px 12px",
    relevoDespesa: "3px 6px 12px",
    etiqueta: "rgb(7, 80, 56)",
    etiquetaDespesa: "rgb(7, 80, 56)",
    faixaVisual: "78% / centralizada / 10px",
    detalhesCapsula: "999px",
    trilhoDespesas: "rgb(167, 205, 188)",
    cursorDespesas: "rgb(7, 80, 56)",
    trilhoVencidas: "rgb(237, 185, 195)",
    cursorVencidas: "rgb(173, 40, 72)"
};

const contratoV6 = { ...contratoV5,
    trilhoVencidas: "90deg, rgb(255, 175, 191)",
    cursorVencidas: "90deg, rgb(255, 175, 191)"
};

async function medirPintura(com, sem, caixa, cursor = false) {
    async function abrir(base64) {
        return createImageBitmap(new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: "image/png" }));
    }
    const a = await abrir(com);
    const b = await abrir(sem);
    const canvas = new OffscreenCanvas(a.width, a.height);
    const ctx = canvas.getContext("2d");
    const escala = a.width / innerWidth;
    const x0 = Math.round(caixa.x * escala);
    const y0 = Math.round(caixa.y * escala);
    const w = Math.round(caixa.width * escala);
    const h = Math.round(caixa.height * escala);
    if (x0 < 0 || y0 < 0 || x0 + w > a.width || y0 + h > a.height) throw new Error("Cabecalho fora da captura.");
    function pixels(imagem) {
        ctx.drawImage(imagem, 0, 0);
        return ctx.getImageData(x0, y0, w, h).data;
    }
    const p = pixels(a), q = pixels(b);
    const linhas = [];
    for (let y = Math.floor(h * .35); y < h * .65; y++) {
        const xs = [];
        for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            if (Math.max(...[0, 1, 2].map(c => Math.abs(p[i + c] - q[i + c]))) >= 5) xs.push(x);
        }
        if (xs.length) linhas.push([xs[0], xs.at(-1)]);
    }
    if (!linhas.length && cursor) return { larguraPct: 0 };
    if (!linhas.length) throw new Error("Faixa nao identificada por diferenca de pixels.");
    const esquerda = Math.min(...linhas.map(l => l[0]));
    const direita = Math.max(...linhas.map(l => l[1]));
    return { larguraPct: 100 * (direita - esquerda + 1) / w,
        desvioCentroCss: ((esquerda + direita) / 2 - (w - 1) / 2) / escala,
        cortaExtremidade: esquerda <= 1 || direita >= w - 2 };
}

async function medirCampos(png, campos) {
    const imagem = await createImageBitmap(new Blob([Uint8Array.from(atob(png), c => c.charCodeAt(0))]));
    const canvas = new OffscreenCanvas(imagem.width, imagem.height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imagem, 0, 0);
    const escala = imagem.width / innerWidth;
    return campos.map(r => {
        const x = Math.round((r.x + r.width * .18) * escala);
        const y = Math.round((r.y + r.height * .83) * escala);
        const pixels = ctx.getImageData(x, y, 5, 3).data;
        return [0, 1, 2].map(c => {
            const canal = Array.from({ length: 15 }, (_, i) => pixels[i * 4 + c]).sort((a, b) => a - b);
            return canal[7];
        });
    });
}

async function medirCursor(png, r) {
    const imagem = await createImageBitmap(new Blob([Uint8Array.from(atob(png), c => c.charCodeAt(0))]));
    const canvas = new OffscreenCanvas(imagem.width, imagem.height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imagem, 0, 0);
    const escala = imagem.width / innerWidth;
    const x = Math.max(0, Math.floor((r.x - 2) * escala));
    const y = Math.max(0, Math.floor(r.y * escala));
    const w = Math.min(imagem.width - x, Math.ceil((r.width + 4) * escala));
    const h = Math.min(imagem.height - y, Math.ceil(r.height * escala));
    if (w <= 0 || h <= 0) return 0;
    const pixels = ctx.getImageData(x, y, w, h).data;
    let maximo = 0;
    for (let linha = 0; linha < h; linha++) {
        let faixa = 0;
        for (let coluna = 0; coluna < w; coluna++) {
            const i = 4 * (linha * w + coluna);
            const [vermelho, verde, azul] = pixels.subarray(i, i + 3);
            faixa = verde < 155 && verde - vermelho > 26 && verde - azul > 9 ? faixa + 1 : 0;
            maximo = Math.max(maximo, faixa);
        }
    }
    return maximo / escala;
}

async function medirTrilho(png, r) {
    const imagem = await createImageBitmap(new Blob([Uint8Array.from(atob(png), c => c.charCodeAt(0))]));
    const canvas = new OffscreenCanvas(imagem.width, imagem.height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imagem, 0, 0);
    const escala = imagem.width / innerWidth;
    const x = Math.floor((r.x - 2) * escala), y = Math.floor(r.y * escala);
    const w = Math.ceil((r.width + 4) * escala), h = Math.ceil(r.height * escala);
    if (x < 0 || y < 0 || x + w > imagem.width || y + h > imagem.height || h < 5) return null;
    const pixels = ctx.getImageData(x, y, w, h).data;
    const linha = Math.floor(h * .8);
    let maior = 0, sequencia = 0;
    for (let coluna = 0; coluna < w; coluna++) {
        const i = 4 * (linha * w + coluna);
        const [vermelho, verde, azul] = pixels.subarray(i, i + 3);
        sequencia = verde >= 155 && verde - vermelho >= 9 && verde - azul >= 3 ? sequencia + 1 : 0;
        maior = Math.max(maior, sequencia);
    }
    return maior / escala;
}

function medirFinanceiro(painel) {
    const alvos = {
        titulo: ["#titulo-financeiro-original", "color"],
        cabecalho: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho", "backgroundImage"],
        molduraCabecalho: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho", "backgroundImage", "::before"],
        sombraPseudoCabecalho: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho", "boxShadow", "::before"],
        espessuraTitulo: ["#titulo-financeiro-original", "webkitTextStrokeWidth"],
        espessuraValores: [".financeiro-renda-texto, .financeiro-indicador-valor strong, #lista-financeiro-hoje .compromisso-evento-dado > strong", "webkitTextStrokeWidth"],
        espessuraCabecalho: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho h3", "webkitTextStrokeWidth"],
        divisaoCabecalho: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho h3, #agenda-financeiro-hoje .check-finance-day-controls, #agenda-financeiro-hoje .check-finance-day-arrow", "backgroundImage"],
        sombraDivisao: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho h3, #agenda-financeiro-hoje .check-finance-day-controls, #agenda-financeiro-hoje .check-finance-day-arrow", "boxShadow"],
        fundoDivisao: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho h3, #agenda-financeiro-hoje .check-finance-day-controls, #agenda-financeiro-hoje .check-finance-day-arrow", "backgroundColor"],
        pseudoTitulo: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho h3", "backgroundImage", "::before"],
        pseudoCabecalhoFinal: ["#agenda-financeiro-hoje .compromisso-agenda-cabecalho", "backgroundImage", "::after"],
        strokeVencidas: ["#lista-financeiro-vencidas .check-mobile-empty-icon svg path", "stroke"],
        fillVencidas: ["#lista-financeiro-vencidas .check-mobile-empty-icon svg path", "fill"],
        opacidadeVencidas: ["#lista-financeiro-vencidas .check-mobile-empty-icon svg path", "strokeOpacity"],
        opacidadePinturaVencidas: ["#lista-financeiro-vencidas .check-mobile-empty-icon, #lista-financeiro-vencidas .check-mobile-empty-icon svg, #lista-financeiro-vencidas .check-mobile-empty-icon svg path", "opacity"],
        moedaDespesa: ["#lista-financeiro-hoje .compromisso-evento-cabecalho > svg :is(circle,path)", "stroke"],
        despesas: ["#lista-financeiro-hoje > .compromisso-evento", "backgroundImage"],
        relevoDespesa: ["#lista-financeiro-hoje > .compromisso-evento", "boxShadow"],
        campos: ["#lista-financeiro-hoje .compromisso-evento-dado", "backgroundImage"],
        textos: ["#lista-financeiro-hoje .compromisso-evento-dado :is(strong,b)", "color"],
        curvaDespesa: ["#lista-financeiro-hoje .compromisso-evento-dado", "backgroundImage", "::after"],
        atraso: [".financeiro-indicador-atrasadas", "backgroundImage", "::after"],
        valorAtrasado: [".financeiro-indicador-valor-atrasado", "backgroundImage", "::after"],
        superficieAtraso: [".financeiro-indicador-atrasadas", "backgroundImage"],
        superficieValorAtrasado: [".financeiro-indicador-valor-atrasado", "backgroundImage"],
        iconesNeutros: [".financeiro-renda-icone svg, .financeiro-alfinete-icone svg", "color"],
        iconesAlerta: [".financeiro-alerta-icone svg, .financeiro-valor-atrasado-icone svg", "color"],
        curvaVerde: [".financeiro-indicador-prioritaria", "backgroundImage", "::after"],
        etiqueta: [".financeiro-indicador-prioritaria .financeiro-indicador-rotulo", "backgroundImage"],
        etiquetaDespesa: ["#lista-financeiro-hoje .compromisso-evento-dado > span:first-child", "backgroundImage"],
        etiquetaVermelha: [".financeiro-indicador-atrasadas .financeiro-indicador-rotulo", "backgroundImage"],
        setas: ["#agenda-financeiro-hoje .compromisso-agenda-seta", "color"],
        calendario: ["#agenda-financeiro-hoje .check-finance-day-calendar svg", "color"]
    };
    const faixa = getComputedStyle(painel.querySelector("#agenda-financeiro-hoje > .compromisso-agenda-cabecalho"), "::before");
    const largura = parseFloat(faixa.width);
    const inicio = parseFloat(faixa.insetInlineStart);
    const fim = parseFloat(faixa.insetInlineEnd);
    const proporcao = Math.round(100 * largura / (largura + inicio + fim));
    Object.assign(alvos, {
        detalhesCapsula: [".financeiro-cabecalho > .botao-detalhes", "borderRadius"],
        trilhoDespesas: ["#barra-vertical-financeiro-hoje .ci-scrollbar-trilho", "backgroundImage"],
        cursorDespesas: ["#barra-vertical-financeiro-hoje .ci-scrollbar-cursor", "backgroundImage"],
        trilhoVencidas: ["#barra-horizontal-financeiro-vencidas .rotina-barra-trilho", "backgroundImage"],
        cursorVencidas: ["#barra-horizontal-financeiro-vencidas .rotina-barra-cursor", "backgroundImage"]
    });
    return { faixaVisual: [`${proporcao}% / ${inicio === fim ? "centralizada" : "descentralizada"} / ${faixa.borderRadius}`],
        molduraPrincipal: [getComputedStyle(painel).boxShadow], ...Object.fromEntries(Object.entries(alvos).map(([nome, [seletor, propriedade, pseudo]]) => [
        nome, [...new Set([...painel.querySelectorAll(seletor)].map(el => getComputedStyle(el, pseudo)[propriedade]))]
    ])) };
}

function medirContraste(painel, versao) {
    const pares = [
        ["titulo", "#titulo-financeiro-original", null, 4.5],
        ["numerosAtraso", ".financeiro-indicador-atrasadas .financeiro-indicador-valor strong", ".financeiro-indicador-atrasadas", 4.5],
        ["numeroDestaque", ".financeiro-atrasadas-numero", ".financeiro-indicador-atrasadas", 4.5],
        ["valorAtrasado", ".financeiro-indicador-valor-atrasado .financeiro-indicador-valor strong", ".financeiro-indicador-valor-atrasado", 4.5],
        ["etiquetas", ".financeiro-indicador-atrasadas .financeiro-indicador-rotulo, .financeiro-indicador-valor-atrasado .financeiro-indicador-rotulo", "self", 4.5],
        ["iconeContas", ".financeiro-alerta-icone svg", ".financeiro-indicador-atrasadas", 3],
        ["iconeValor", ".financeiro-valor-atrasado-icone svg", ".financeiro-indicador-valor-atrasado", 3],
        ["iconeRenda", ".financeiro-renda-icone svg", ".financeiro-renda", 3],
        ["iconePrioridade", ".financeiro-alfinete-icone svg", ".financeiro-indicador-prioritaria", 3],
        ["calendario", ".check-finance-day-calendar svg", ".compromisso-agenda-cabecalho", 3],
        ["setas", "#agenda-financeiro-hoje .compromisso-agenda-seta", ".compromisso-agenda-cabecalho", 3],
        ["textosDespesas", "#lista-financeiro-hoje .compromisso-evento-dado > strong", ".compromisso-evento-dado", 4.5]
    ];
    if (["v4", "v5", "v6", "v7", "v8", "v9"].includes(versao)) {
        pares.push(
            ["calendarioVencidas", "#lista-financeiro-vencidas .check-mobile-empty-icon svg path", ".financeiro-vencidas", 3, "stroke"],
            ["moedaDespesa", "#lista-financeiro-hoje .compromisso-evento-cabecalho > svg :is(circle,path)", ".compromisso-evento", 3, "stroke"],
            ["textoCabecalho", "#agenda-financeiro-hoje .compromisso-agenda-cabecalho h3", ".compromisso-agenda-cabecalho", 4.5]
        );
    }
    const cores = valor => [...valor.matchAll(/rgb\((\d+(?:\.\d+)?), (\d+(?:\.\d+)?), (\d+(?:\.\d+)?)\)/g)]
        .map(m => m.slice(1).map(Number));
    const luminancia = rgb => rgb.map(valor => valor / 255)
        .map(valor => valor <= .04045 ? valor / 12.92 : ((valor + .055) / 1.055) ** 2.4)
        .reduce((total, valor, i) => total + valor * [.2126, .7152, .0722][i], 0);
    return Object.fromEntries(pares.map(([nome, seletor, superficie, limite, propriedade = "color"]) => {
        const medidas = [...painel.querySelectorAll(seletor)].map(el => {
            const fundo = superficie === "self" ? el : superficie ? el.closest(superficie) : painel;
            const estilo = fundo && getComputedStyle(fundo, ["v5", "v6", "v7", "v8", "v9"].includes(versao) && superficie === ".compromisso-agenda-cabecalho" ? "::before" : null);
            const tinta = cores(getComputedStyle(el)[propriedade])[0];
            const pontos = cores(estilo?.backgroundImage === "none" ? estilo.backgroundColor : estilo?.backgroundImage || "");
            if (!tinta || !pontos.length) return 0;
            const amostras = pontos.slice();
            for (let i = 1; i < pontos.length; i++) {
                for (let passo = 1; passo < 20; passo++) {
                    amostras.push(pontos[i - 1].map((c, canal) => c + (pontos[i][canal] - c) * passo / 20));
                }
            }
            const principal = luminancia(tinta);
            return Math.min(...amostras.map(rgb => {
                const base = luminancia(rgb);
                return (Math.max(principal, base) + .05) / (Math.min(principal, base) + .05);
            }));
        });
        return [nome, { minimo: medidas.length ? Math.floor(Math.min(...medidas) * 100) / 100 : null, limite }];
    }));
}

function verificarCss(css, versao) {
    const folha = new CSSStyleSheet();
    folha.replaceSync(css);
    const [media] = folha.cssRules;
    const [cartao] = media?.cssRules || [];
    const seletor = '.conteudo-principal > .area-conteudo > .grade-cards > .card-financeiro[data-check-neo="financeiro"]';
    if (folha.cssRules.length !== 1 || media.conditionText !== "(max-width: 652px)" ||
        media.cssRules.length > 2 ||
        (media.cssRules.length === 2 && (media.cssRules[0].selectorText !== 'body[data-check-neo-exterior="financeiro"]' ||
            media.cssRules[0].style.cssText !== "background: rgb(35, 75, 59);")) ||
        media.cssRules[media.cssRules.length - 1].selectorText !== seletor) {
        throw new Error("Folha fora do escopo Financeiro Mobile.");
    }
    const permitidas = /^(?:--neo-[a-z-]+|color|background(?:-[a-z-]+)?|border(?:-(?:top|right|bottom|left))?-color|border(?:-(?:top|bottom)-(?:left|right))?-radius|box-shadow|text-shadow|accent-color|outline-color|-webkit-text-stroke-(?:width|color))$/;
    const alvo = media.cssRules[media.cssRules.length - 1];
    const regras = [alvo, ...alvo.cssRules];
    if (regras.length < 2 || regras.slice(1).some(regra =>
        !/^& (?:[.#][\w-]+|\[data-scroll-for=|:is\()/.test(regra.selectorText || "") ||
        /[+~@]|,\s*&|:has\(|:root|\bbody\b|\bhtml\b/.test(regra.selectorText) ||
        regra.cssRules?.length ||
        regra.selectorText.replace(/\([^()]*\)/g, "").includes(","))) {
        throw new Error("Seletor experimental fora do cartao.");
    }
    for (const regra of regras) {
        if (!regra.style?.length) throw new Error("Regra vazia: " + regra.selectorText);
        const invalida = Array.from(regra.style).find(nome => !(permitidas.test(nome) ||
            (/^border-(top|right|bottom|left)-width$/.test(nome) &&
             ["& #barra-vertical-financeiro-hoje .ci-scrollbar-trilho",
              "& #barra-vertical-financeiro-hoje .ci-scrollbar-cursor"].includes(regra.selectorText) &&
             ["0px", "0"].includes(regra.style.getPropertyValue(nome))) ||
            (versao === "v9" && regra.selectorText === "& .financeiro-acoes > .botao-extrato" &&
            ({
                "flex-grow": /^0$/,
                "flex-shrink": /^0$/,
                "flex-basis": /^calc\(\s*var\(\s*--neo-extrato-v8-width\s*\)\s*\*\s*(?:0?\.7|0?\.70+)\s*\)$/,
                "margin-inline-start": /^calc\(\s*var\(\s*--neo-extrato-v8-width\s*\)\s*\*\s*(?:0?\.15|0?\.150+)\s*\)$/,
                "margin-inline-end": /^calc\(\s*var\(\s*--neo-extrato-v8-width\s*\)\s*\*\s*(?:0?\.15|0?\.150+)\s*\)$/,
                "min-width": /^0(?:px)?$/
            })[nome]?.test(regra.style.getPropertyValue(nome).trim())) ||
            (nome === "left" && regra.selectorText === "& #barra-vertical-financeiro-hoje .ci-scrollbar-cursor" &&
            regra.style.getPropertyValue(nome) === "0px") ||
            (nome === "left" && regra.selectorText === "& #barra-vertical-financeiro-hoje .ci-scrollbar-trilho" &&
            ["-10px", "-6px"].includes(regra.style.getPropertyValue(nome))) ||
            (/^(width|transform|box-sizing)$/.test(nome) &&
            ["& #agenda-financeiro-hoje > .compromisso-agenda-cabecalho::before",
                "& #barra-vertical-financeiro-hoje .ci-scrollbar-trilho",
                "& #barra-vertical-financeiro-hoje .ci-scrollbar-cursor"].includes(regra.selectorText)) ||
            (/^inset-inline-(start|end)$/.test(nome) &&
            regra.selectorText === "& #agenda-financeiro-hoje > .compromisso-agenda-cabecalho::before" &&
            regra.style.getPropertyValue(nome).trim() === "11%")) ||
            /url\(|expression\(/i.test(regra.style.getPropertyValue(nome)));
        if (invalida) throw new Error("Declaracao nao exclusivamente visual: " + invalida);
    }
    return regras.length;
}

async function operar(acao, css, validar, medir, medirContraste, esperado, validarContraste) {
    const seletor = ".conteudo-principal > .area-conteudo > .grade-cards > .card-financeiro";
    const atributo = "data-check-neo";
    const id = "check-neo-financeiro-v1";
    const encontrados = document.querySelectorAll(seletor);
    const painel = encontrados[0];
    const anterior = document.getElementById(id);
    if (location.origin !== "https://localhost" || encontrados.length !== 1 ||
        !matchMedia("(max-width: 652px)").matches ||
        document.documentElement.classList.contains("check-inicio-pendente")) {
        throw new Error("A tela inicial Mobile alvo nao esta pronta.");
    }
    if (anterior && (anterior.tagName !== "STYLE" || anterior.dataset.neoOwner !== id)) {
        throw new Error("Identificador ocupado por elemento que nao pertence ao experimento.");
    }
    if (painel.hasAttribute(atributo) &&
        (painel.getAttribute(atributo) !== "financeiro" || !anterior)) {
        throw new Error("Marcador preexistente sem propriedade comprovada.");
    }
    const amostra = () => [painel, ...painel.querySelectorAll(
        "button, a, [role=scrollbar], .financeiro-cabecalho, .financeiro-indicadores, .financeiro-acoes, #lista-financeiro-hoje, #lista-financeiro-vencidas, #titulo-financeiro-original, .financeiro-renda-texto, .financeiro-indicador-valor strong, .compromisso-evento-dado, .compromisso-evento-dado > strong, .check-mobile-empty-icon svg, .compromisso-evento-cabecalho > svg, #agenda-financeiro-hoje > header, .ci-scrollbar-trilho, .ci-scrollbar-cursor, .rotina-barra-trilho, .rotina-barra-cursor"
    )].filter(el => !el.matches("#barra-vertical-financeiro-hoje :is(.ci-scrollbar-trilho,.ci-scrollbar-cursor)")).map(el => {
        const r = el.getBoundingClientRect();
        const extrato = el.matches(".financeiro-acoes > .botao-extrato");
        return [extrato && validarContraste === "v9" ? null : r.x, r.y,
            extrato && validarContraste === "v9" ? null : r.width, r.height,
            extrato && validarContraste === "v9" ? null : el.clientWidth,
            el.id === "barra-vertical-financeiro-hoje" || (extrato && validarContraste === "v9") ? null : el.scrollWidth,
            el.clientHeight, el.scrollHeight, el.scrollTop, el.scrollLeft];
    });
    const posicao = painel.getBoundingClientRect();
    if (/^(capturar|aplicar|atualizar)$/.test(acao) &&
        (document.body.matches(".pagina-meus-planos-ativa,.menu-lateral-aberto") ||
        document.querySelector("dialog[open]") || posicao.width <= 0 || posicao.height <= 0 ||
        posicao.right <= 0 || posicao.left >= innerWidth ||
        posicao.bottom <= 0 || posicao.top >= innerHeight)) {
        throw new Error("Abra o Financeiro inicial e feche menus e dialogs.");
    }
    const aguardarPintura = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (acao === "remover") {
        anterior?.neoExterior?.();
        anterior?.remove();
        painel.removeAttribute(atributo);
        painel.style.removeProperty("--neo-extrato-v8-width");
        await aguardarPintura();
        return { ativo: false };
    }
    if (acao === "inspecionar") {
        return { regras: validar(css, validarContraste), viewport: [innerWidth, innerHeight], ativo: Boolean(anterior), computado: medir(painel) };
    }
    if (acao === "capturar") {
        if (anterior) throw new Error("Remova o experimento antes de registrar a imagem original.");
        return { viewport: [innerWidth, innerHeight] };
    }
    if ((acao === "atualizar") !== Boolean(anterior)) {
        throw new Error("Use aplicar para a primeira ativacao ou atualizar para substituir a folha ativa.");
    }
    const regras = validar(css, validarContraste);
    const extratoEl = painel.querySelector(".financeiro-acoes > .botao-extrato");
    const larguraAnterior = extratoEl.getBoundingClientRect().width;
    const estiloExtratoAntes = getComputedStyle(extratoEl);
    const reserva = estiloExtratoAntes.opacity + "|" + estiloExtratoAntes.font + "|" +
        estiloExtratoAntes.lineHeight + "|" + extratoEl.disabled;
    const imagensAntes = [...extratoEl.querySelectorAll("svg")].map(el => {
        const r = el.getBoundingClientRect(); return [r.width, r.height];
    });
    const variavelAnterior = painel.style.getPropertyValue("--neo-extrato-v8-width");
    if (validarContraste === "v9") painel.style.setProperty("--neo-extrato-v8-width", larguraAnterior + "px");
    else painel.style.removeProperty("--neo-extrato-v8-width");
    const geometria = JSON.stringify(amostra());
    const conteudo = painel.textContent;
    const base = anterior?.textContent;
    const estilo = anterior || document.createElement("style");
    try {
        estilo.id = id;
        estilo.dataset.neoOwner = id;
        estilo.textContent = css;
        painel.setAttribute(atributo, "financeiro");
        if (!anterior) document.head.append(estilo);
        await aguardarPintura();
        if (esperado) {
            const transicoes = painel.getAnimations({ subtree: true }).filter(animacao =>
                animacao instanceof CSSTransition &&
                /^(background|box-shadow|color|border.*color|-webkit-text-stroke|stroke)/.test(animacao.transitionProperty));
            await Promise.allSettled(transicoes.map(animacao => animacao.finished));
        }
        if (!estilo.sheet || getComputedStyle(painel).getPropertyValue("--neo-bg").trim() === "") {
            throw new Error("Folha nao aplicada na WebView.");
        }
        if (geometria !== JSON.stringify(amostra()) || conteudo !== painel.textContent) {
            throw new Error("Geometria, rolagem ou conteudo mudou; reversao executada.");
        }
        if (validarContraste === "v9") {
            const agora = extratoEl.getBoundingClientRect();
            const estiloAtual = getComputedStyle(extratoEl);
            const estado = estiloAtual.opacity + "|" + estiloAtual.font + "|" + estiloAtual.lineHeight + "|" + extratoEl.disabled;
            const imagensDepois = [...extratoEl.querySelectorAll("svg")].map(el => {
                const r = el.getBoundingClientRect(); return [r.width, r.height];
            });
            if (Math.abs(agora.width / larguraAnterior - .7) > .01 || reserva !== estado ||
                JSON.stringify(imagensAntes) !== JSON.stringify(imagensDepois) ||
                extratoEl.scrollWidth > extratoEl.clientWidth) {
                throw new Error("Conteudo, proporcao ou largura do Extrato divergente.");
            }
        }
        const computado = medir(painel);
        if (esperado) {
            const falhas = Object.keys(esperado).filter(nome => !computado[nome]?.length ||
                computado[nome].some(valor => nome.startsWith("opacidade")
                    ? valor !== esperado[nome] : !valor.includes(esperado[nome])));
            if (falhas.length) {
                throw new Error("CSS computado divergente: " + JSON.stringify(
                    Object.fromEntries(falhas.map(nome => [nome, computado[nome]]))));
            }
        }
        const contraste = validarContraste ? medirContraste(painel, validarContraste) : null;
        const insuficientes = contraste && Object.entries(contraste).filter(([, par]) => par.minimo === null || par.minimo < par.limite);
        if (insuficientes?.length) throw new Error("Contraste insuficiente: " + JSON.stringify(Object.fromEntries(insuficientes)));
        estilo.neoExterior?.();
        if (["v8", "v9"].includes(validarContraste)) {
            const controlador = new AbortController();
            const sincronizar = () => {
                const r = painel.getBoundingClientRect();
                const visivel = painel.isConnected && matchMedia("(max-width: 652px)").matches &&
                    Math.abs((r.left + r.right - innerWidth) / 2) <= 12 && r.bottom > 0 && r.top < innerHeight &&
                    !document.body.matches(".pagina-meus-planos-ativa,.menu-lateral-aberto") &&
                    !document.querySelector("dialog[open]");
                if (visivel) document.body.setAttribute("data-check-neo-exterior", "financeiro");
                else document.body.removeAttribute("data-check-neo-exterior");
            };
            const observador = new MutationObserver(sincronizar);
            observador.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["class", "open"] });
            addEventListener("scroll", sincronizar, { capture: true, passive: true, signal: controlador.signal });
            addEventListener("resize", sincronizar, { signal: controlador.signal });
            estilo.neoExterior = () => {
                controlador.abort();
                observador.disconnect();
                document.body.removeAttribute("data-check-neo-exterior");
            };
            sincronizar();
            await aguardarPintura();
        }
        const titulos = [...painel.querySelectorAll("#lista-financeiro-hoje .compromisso-evento-dados > .compromisso-evento-dado:first-child > strong")];
        const simulador = document.createElement("canvas").getContext("2d");
        const textoLongo = "Manutencao preventiva e revisao completa do equipamento financeiro";
        const amostraLonga = titulos[0] && (() => {
            const estilo = getComputedStyle(titulos[0]);
            simulador.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
            return { larguraCampo: titulos[0].clientWidth, larguraTexto: Math.round(simulador.measureText(textoLongo).width),
                espaco: estilo.whiteSpace, quebra: estilo.overflowWrap, excesso: estilo.textOverflow };
        })();
        return { regras, viewport: [innerWidth, innerHeight], ativo: true, geometriaPreservada: true, computado, contraste,
            titulos: { amostraLonga, quantidade: titulos.length, maiorComprimento: Math.max(0, ...titulos.map(el => el.textContent.trim().length)),
                comOverflow: titulos.filter(el => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight).length } };
    } catch (erro) {
        if (variavelAnterior) painel.style.setProperty("--neo-extrato-v8-width", variavelAnterior);
        else painel.style.removeProperty("--neo-extrato-v8-width");
        if (anterior) anterior.textContent = base;
        else {
            estilo.remove();
            painel.removeAttribute(atributo);
        }
        throw erro;
    }
}

async function conectar(endpoint) {
    const ws = new WebSocket(endpoint);
    try {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Timeout da conexao CDP.")), 2500);
            ws.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
            ws.addEventListener("error", () => { clearTimeout(timer); reject(new Error("Conexao CDP falhou.")); }, { once: true });
        });
    } catch (erro) {
        ws.close();
        throw erro;
    }
    let id = 0;
    const chamar = (method, params) => new Promise((resolve, reject) => {
        const atual = ++id;
        const timer = setTimeout(() => finalizar(new Error("Timeout CDP: " + method)), 6000);
        function finalizar(erro, valor) {
            clearTimeout(timer);
            ws.removeEventListener("message", receber);
            if (erro) reject(erro);
            else resolve(valor);
        }
        function receber(evento) {
            const msg = JSON.parse(evento.data);
            if (msg.id !== atual) return;
            const erro = msg.error?.message || msg.result?.exceptionDetails?.exception?.description;
            if (erro || msg.result?.exceptionDetails) finalizar(new Error(erro || "Avaliacao CDP falhou."));
            else finalizar(null, msg.result);
        }
        ws.addEventListener("message", receber);
        ws.send(JSON.stringify({ id: atual, method, params }));
    });
    return { chamar, fechar: () => ws.close() };
}

async function executar() {
    const [, , acao, alvo, pasta] = process.argv;
    if (!/^(inspecionar|contrato-v9|aplicar|atualizar|remover|comparar|(?:comparar|validar)-v[2-9])$/.test(acao || "") ||
        !/^[A-Za-z0-9_.:\[\]-]{1,256}$/.test(alvo || "") || alvo.startsWith("-") ||
        (acao.startsWith("comparar") && !pasta)) throw new Error("Informe acao, auto ou serial atual, e pasta para comparar.");
    const pacote = validarPacoteHomologacao(APP_HOMOLOGACAO);
    const adb = process.env.NEO_ADB || "adb";
    const opcoes = { encoding: "utf8", timeout: 6000, windowsHide: true };
    let serial = alvo;
    if (alvo === "auto") {
        const conectados = execFileSync(adb, ["devices"], opcoes).split(/\r?\n/)
            .map(linha => linha.match(/^([\w.:[\]-]+:\d+)\s+device\s*$/)?.[1]).filter(Boolean);
        if (conectados.length !== 1) throw new Error("Esperado exatamente um aparelho ADB Wi-Fi conectado e autorizado.");
        [serial] = conectados;
    }
    const dispositivo = (...args) => execFileSync(adb, ["-s", serial, ...args],
        { encoding: "utf8", timeout: 6000, windowsHide: true }).trim();
    if (dispositivo("get-state") !== "device" ||
        dispositivo("shell", "getprop", "ro.product.model") !== "SM-M556B" ||
        !dispositivo("shell", "pm", "path", pacote).startsWith("package:")) {
        throw new Error("Aparelho de homologacao ou pacote test nao confirmado.");
    }
    const pid = dispositivo("shell", "pidof", pacote);
    if (!/^[1-9][0-9]*$/.test(pid)) throw new Error("PID do pacote test ausente ou ambiguo.");
    const porta = dispositivo("forward", "tcp:0", "localabstract:webview_devtools_remote_" + pid);
    if (!/^[1-9][0-9]{0,4}$/.test(porta)) throw new Error("Porta CDP invalida.");
    let sessao;
    try {
        const resposta = await fetch("http://127.0.0.1:" + porta + "/json/list",
            { redirect: "error", signal: AbortSignal.timeout(3000) });
        if (!resposta.ok) throw new Error("DevTools indisponivel.");
        const alvos = (await resposta.json()).filter(alvo =>
            alvo.type === "page" && /^https:\/\/localhost\/(?:index\.html)?(?:[#?].*)?$/.test(alvo.url));
        if (alvos.length !== 1) throw new Error("Alvo do pacote test ausente ou ambiguo.");
        const endpoint = new URL(alvos[0].webSocketDebuggerUrl);
        if (endpoint.protocol !== "ws:" || !["127.0.0.1", "localhost"].includes(endpoint.hostname) ||
            endpoint.port !== porta || !/^\/devtools\/page\/[\w-]+$/.test(endpoint.pathname)) {
            throw new Error("Endpoint CDP divergente.");
        }
        endpoint.hostname = "127.0.0.1";
        sessao = await conectar(endpoint);
        const css = acao === "remover" ? "" : fs.readFileSync(path.join(
            __dirname, "../../experiments/check-neo-01/financeiro-v1.css"), "utf8");
        const rodar = async (modo, folha = css, esperado = null, contraste = false) => {
            const expression = `(${operar.toString()})(${JSON.stringify(modo)}, ${JSON.stringify(folha)}, ${verificarCss.toString()}, ${medirFinanceiro.toString()}, ${medirContraste.toString()}, ${JSON.stringify(esperado)}, ${JSON.stringify(contraste)})`;
            const { result } = await sessao.chamar("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
            return result.value;
        };
        const capturar = async nome => {
            const { data } = await sessao.chamar("Page.captureScreenshot", { format: "png", fromSurface: true });
            fs.writeFileSync(path.join(pasta, nome), Buffer.from(data, "base64"), { flag: "wx" });
        };
        const verificarFaixa = async () => {
            const avaliar = async expression => (await sessao.chamar("Runtime.evaluate", {
                expression, awaitPromise: true, returnByValue: true
            })).result.value;
            const seletor = '.card-financeiro[data-check-neo="financeiro"] #agenda-financeiro-hoje > .compromisso-agenda-cabecalho';
            const caixa = await avaliar("document.querySelector(" + JSON.stringify(seletor) + ").getBoundingClientRect().toJSON()");
            const barras = await avaliar('[...document.querySelectorAll("#barra-vertical-financeiro-hoje, #barra-vertical-financeiro-hoje .ci-scrollbar-trilho, #barra-vertical-financeiro-hoje .ci-scrollbar-cursor")].map(e=>e.getBoundingClientRect().width)');
            const png = () => sessao.chamar("Page.captureScreenshot", { format: "png", fromSurface: true });
            const com = await png();
            let sem;
            try {
                await avaliar("document.head.append(Object.assign(document.createElement('style'),{id:'neo-sonda-faixa',textContent:" +
                    JSON.stringify(seletor + "::before{background:none!important}") + "}))");
                sem = await png();
            } finally {
                await avaliar("document.getElementById('neo-sonda-faixa')?.remove()");
            }
            const medida = await avaliar("(" + medirPintura.toString() + ")(" +
                [com.data, sem.data, caixa].map(valor => JSON.stringify(valor)).join(",") + ")");
            if (!medida) throw new Error("Medicao da captura indisponivel.");
            return { ...medida, largurasBarraCss: barras };
        };
        const verificarPinturaV7 = async () => {
            const avaliar = async expression => {
                const resposta = await sessao.chamar("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
                return resposta.result.value;
            };
            const seletor = '.card-financeiro[data-check-neo="financeiro"] #barra-vertical-financeiro-hoje';
            const caixas = await avaliar(`(() => {
                const barra = document.querySelector(${JSON.stringify(seletor)});
                const b = barra.getBoundingClientRect().toJSON();
                const c = barra.querySelector(".ci-scrollbar-cursor").getBoundingClientRect();
                const lista = document.querySelector("#lista-financeiro-hoje");
                const limite = lista.getBoundingClientRect();
                const campos = [...lista.children].map(el => [...el.querySelectorAll(".compromisso-evento-dado")].map(n => n.getBoundingClientRect().toJSON()))
                    .find(lista => lista.length === 4 && lista.every(r => r.top >= Math.max(0, limite.top) &&
                        r.bottom <= Math.min(innerHeight, limite.bottom)));
                const t = barra.querySelector(".ci-scrollbar-trilho").getBoundingClientRect();
                return { barra: b, trilho: t.toJSON(), cursor: { x: c.x, y: c.y, width: c.width, height: c.height }, campos,
                    estilo: [barra, ...barra.querySelectorAll(".ci-scrollbar-trilho,.ci-scrollbar-cursor")].map(el => {
                        const s = getComputedStyle(el);
                        return [s.opacity, s.visibility, s.backgroundImage, s.backgroundColor, s.zIndex];
                    }) };
            })()`);
            if (!caixas?.campos || !caixas.cursor.height) throw new Error("Deixe um cartao de despesas completo e o cursor visiveis.");
            const png = () => sessao.chamar("Page.captureScreenshot", { format: "png", fromSurface: true });
            const com = await png();
            const faixa = { x: caixas.barra.x - 12, y: Math.max(0, caixas.barra.y),
                width: caixas.barra.width + 15,
                height: caixas.barra.height - Math.max(0, -caixas.barra.y) };
            const medida = await avaliar("(" + medirCursor.toString() + ")(" + [com.data, faixa].map(x => JSON.stringify(x)).join(",") + ")");
            const trilhoPintadoCss = await avaliar("(" + medirTrilho.toString() + ")(" + [com.data, caixas.trilho].map(x => JSON.stringify(x)).join(",") + ")");
            const camposRgb = await avaliar("(" + medirCampos.toString() + ")(" + [com.data, caixas.campos].map(x => JSON.stringify(x)).join(",") + ")");
            const pontos = await avaliar(`(() => {
                const r = document.querySelector(".card-financeiro").getBoundingClientRect();
                const top = Math.max(0, r.top), h = Math.min(innerHeight, r.bottom) - top;
                return [.25,.5,.75].flatMap(f => [1,innerWidth-3].map(x => ({x,y:top+h*f,width:0,height:0})));
            })()`);
            const exteriorRgb = await avaliar("(" + medirCampos.toString() + ")(" + [com.data, pontos].map(x => JSON.stringify(x)).join(",") + ")");
            if (medida == null || !camposRgb) throw new Error("Pintura ou tonalidades indisponiveis.");
            const deltaCampos = Math.max(...[[0, 1], [2, 3]].flatMap(([a, b]) =>
                camposRgb[a].map((v, canal) => Math.abs(v - camposRgb[b][canal]))));
            return { cursorPintadoCss: medida, trilhoPintadoCss,
                controleCss: caixas.barra.width, camposRgb, deltaCampos, exteriorRgb, cursor: caixas.cursor, estiloBarra: caixas.estilo };
        };
        let resultado;
        if (acao === "contrato-v9") {
            const v8 = fs.readFileSync(path.join(__dirname, "../../experiments/check-neo-01/financeiro-v8.css"), "utf8");
            const v9 = fs.readFileSync(path.join(__dirname, "../../experiments/check-neo-01/financeiro-v9.css"), "utf8");
            const expression = `(async () => {
                const validar = ${verificarCss.toString()};
                const folhas = ${JSON.stringify({ v8, v9 })};
                const testes = [
                    ["v9_valida", folhas.v9, "v9", true],
                    ["v8_valida", folhas.v8, "v8", true],
                    ["versao_incorreta", folhas.v9, "v8", false],
                    ["seletor_incorreto", folhas.v9.replace("& .financeiro-acoes > .botao-extrato {", "& .financeiro-acoes > .botao-comprovantes {"), "v9", false],
                    ["base_incorreta", folhas.v9.replace("* .7)", "* .8)"), "v9", false],
                    ["margem_incorreta", folhas.v9.replace("* .15)", "* .2)"), "v9", false],
                    ["padding_proibido", folhas.v9.replace("flex-grow: 0;", "flex-grow: 0; padding: 2px;"), "v9", false],
                    ["declaracao_na_v8", folhas.v8.replace("    & #agenda-financeiro-hoje > .compromisso-agenda-cabecalho::before {", "    & .financeiro-acoes > .botao-extrato { flex-basis: calc(var(--neo-extrato-v8-width) * .7); }\\n    & #agenda-financeiro-hoje > .compromisso-agenda-cabecalho::before {"), "v8", false]
                ];
                return testes.map(([nome, texto, versao, esperado]) => {
                    let aceito = false, mensagem = "";
                    try { validar(texto, versao); aceito = true; }
                    catch (erro) { mensagem = erro.message; }
                    return { nome, esperado, aceito, aprovado: aceito === esperado, mensagem };
                });
            })()`;
            resultado = (await sessao.chamar("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
            console.log(JSON.stringify({ pacote, acao, resultados: resultado }, null, 2));
            if (resultado.some(item => !item.aprovado)) process.exitCode = 1;
            return;
        } else if (acao === "comparar") {
            await rodar("capturar");
            await capturar("01-original.png");
            resultado = await rodar("aplicar");
            try {
                await capturar("02-financeiro-v1.png");
                fs.writeFileSync(path.join(pasta, "financeiro-v1.css"), css, { flag: "wx" });
                fs.writeFileSync(path.join(pasta, "comparacao.json"),
                    JSON.stringify({ pacote, ...resultado }, null, 2), { flag: "wx" });
            } catch (erro) {
                await rodar("remover");
                throw erro;
            }
        } else if (acao === "comparar-v2" || acao === "validar-v2") {
            const cssV2 = fs.readFileSync(path.join(__dirname, "../../experiments/check-neo-01/financeiro-v2.css"), "utf8");
            const anterior = await rodar("inspecionar");
            const v1 = await rodar(anterior.ativo ? "atualizar" : "aplicar", css);
            if (acao === "comparar-v2") await capturar("01-financeiro-v1.png");
            resultado = await rodar("atualizar", cssV2, contratoV2);
            if (acao === "validar-v2") {
                await rodar(anterior.ativo ? "atualizar" : "remover", css);
                console.log(JSON.stringify({ pacote, acao, v1, v2: resultado, v1Restaurada: anterior.ativo }, null, 2));
                return;
            }
            try {
                await capturar("02-financeiro-v2.png");
                fs.writeFileSync(path.join(pasta, "financeiro-v2.css"), cssV2, { flag: "wx" });
                fs.writeFileSync(path.join(pasta, "comparacao.json"),
                    JSON.stringify({ pacote, v1, v2: resultado }, null, 2), { flag: "wx" });
            } catch (erro) {
                await rodar("atualizar", css);
                throw erro;
            }
        } else if (/^(comparar|validar)-v[3456789]$/.test(acao)) {
            const lerFolha = versao => fs.readFileSync(path.join(__dirname, `../../experiments/check-neo-01/financeiro-${versao}.css`), "utf8");
            const nova = acao.slice(-2);
            const base = "v" + (Number(nova[1]) - 1);
            const contratos = { v2: contratoV2, v3: contratoV3, v4: contratoV4, v5: contratoV5, v6: contratoV6,
                v7: { ...contratoV6, molduraPrincipal: "0px 0px 6px" }, v8: { ...contratoV6, molduraPrincipal: "2px 4px 5px" }, v9: { ...contratoV6, molduraPrincipal: "2px 4px 5px" } };
            const contratoBase = contratos[base];
            const contratoNovo = contratos[nova];
            const comparar = acao.startsWith("comparar");
            const cssBase = lerFolha(base);
            const cssNovo = lerFolha(nova);
            const anterior = await rodar("inspecionar");
            const medicaoBase = await rodar(anterior.ativo ? "atualizar" : "aplicar", cssBase, contratoBase);
            let manter = false;
            try {
                if (comparar) await capturar(`01-financeiro-${base}.png`);
                if (nova === "v6") medicaoBase.pintura = await verificarFaixa();
                if (["v7", "v8", "v9"].includes(nova)) medicaoBase.pintura = await verificarPinturaV7();
                const medirExtrato = async () => (await sessao.chamar("Runtime.evaluate", { expression:
                    "document.querySelector('.card-financeiro .botao-extrato').getBoundingClientRect().toJSON()", returnByValue: true })).result.value;
                if (nova === "v9") medicaoBase.extrato = await medirExtrato();
                resultado = await rodar("atualizar", cssNovo, contratoNovo, nova);
                if (nova === "v9") {
                    resultado.pintura = await verificarPinturaV7();
                    resultado.extrato = await medirExtrato();
                    resultado.barra = await (async () => {
                        const { result } = await sessao.chamar("Runtime.evaluate", {
                            expression: `(() => {
                                const trilho = document.querySelector("#barra-vertical-financeiro-hoje .ci-scrollbar-trilho");
                                const cursor = trilho.querySelector(".ci-scrollbar-cursor");
                                const caixa = el => { const r = el.getBoundingClientRect(); return { x:r.x, width:r.width, height:r.height }; };
                                return { trilho: caixa(trilho), cursor: caixa(cursor) };
                            })()`, returnByValue: true
                        });
                        return result.value;
                    })();
                    const p = resultado.pintura, b = medicaoBase.pintura;
                    if (Math.abs(p.cursorPintadoCss - 3) > .65 || p.trilhoPintadoCss === null ||
                        Math.abs(p.trilhoPintadoCss - 3) > .8 || p.controleCss !== 10 ||
                        Math.abs(resultado.barra.trilho.width - 3) > .15 ||
                        Math.abs(resultado.barra.cursor.width - 3) > .15 ||
                        Math.abs(resultado.barra.trilho.x - resultado.barra.cursor.x) > .15 ||
                        resultado.barra.trilho.height <= 0 ||
                        Math.abs(resultado.extrato.width / medicaoBase.extrato.width - .7) > .01 ||
                        resultado.extrato.height !== medicaoBase.extrato.height ||
                        p.exteriorRgb.some(rgb => rgb.some((v, i) => Math.abs(v - [35,75,59][i]) > 3)) ||
                        JSON.stringify(p.camposRgb) !== JSON.stringify(b.camposRgb) ||
                        JSON.stringify(medicaoBase.titulos) !== JSON.stringify(resultado.titulos)) {
                        throw new Error("Contrato V9 divergente: " + JSON.stringify({ base: medicaoBase, v9: resultado }));
                    }
                }
                if (nova === "v7") {
                    resultado.pintura = await verificarPinturaV7();
                    const p = resultado.pintura, b = medicaoBase.pintura;
                    if (p.controleCss !== b.controleCss || p.cursorPintadoCss < 6 ||
                        p.deltaCampos > 8 || p.deltaCampos > b.deltaCampos ||
                        JSON.stringify(medicaoBase.titulos) !== JSON.stringify(resultado.titulos)) {
                        throw new Error("Pintura ou capacidade divergente: " + JSON.stringify({ v6: b, v7: p }));
                    }
                }
                if (nova === "v8") {
                    resultado.pintura = await verificarPinturaV7();
                    const p = resultado.pintura, b = medicaoBase.pintura;
                    if (p.controleCss !== b.controleCss || Math.abs(p.cursorPintadoCss - 4) > .65 ||
                        p.exteriorRgb.some(rgb => rgb.some((v, i) => Math.abs(v - [35,75,59][i]) > 3)) ||
                        JSON.stringify(p.camposRgb) !== JSON.stringify(b.camposRgb) ||
                        JSON.stringify(medicaoBase.titulos) !== JSON.stringify(resultado.titulos)) {
                        throw new Error("Pintura V8 divergente: " + JSON.stringify(p));
                    }
                }
                if (nova === "v6") {
                    const p = resultado.pintura = await verificarFaixa();
                    if (p.larguraPct < 75 || p.larguraPct > 81 || Math.abs(p.desvioCentroCss) > 2 ||
                        p.cortaExtremidade || p.largurasBarraCss[0] !== medicaoBase.pintura.largurasBarraCss[0] ||
                        p.largurasBarraCss[1] < 7.5 || p.largurasBarraCss[2] < 6) {
                        throw new Error("Faixa ou barra divergente: " + JSON.stringify({ base: medicaoBase.pintura, v6: p }));
                    }
                }
                if (nova === "v5" && JSON.stringify(medicaoBase.titulos) !== JSON.stringify(resultado.titulos)) {
                    throw new Error("Capacidade dos titulos de despesas divergente; restaurando V4.");
                }
                if (comparar) {
                    await capturar(`02-financeiro-${nova}.png`);
                    fs.writeFileSync(path.join(pasta, `financeiro-${nova}.css`), cssNovo, { flag: "wx" });
                    fs.writeFileSync(path.join(pasta, "comparacao.json"),
                        JSON.stringify({ pacote, [base]: medicaoBase, [nova]: resultado }, null, 2), { flag: "wx" });
                    manter = true;
                }
            } finally {
                if (!manter) await rodar(anterior.ativo ? "atualizar" : "remover", cssBase,
                    anterior.ativo ? contratoBase : null, anterior.ativo && base === "v8" ? "v8" : false);
            }
            console.log(JSON.stringify({ pacote, acao, [base]: medicaoBase, [nova]: resultado,
                estadoFinal: manter ? nova.toUpperCase() : anterior.ativo ? base.toUpperCase() : "original" }, null, 2));
            return;
        } else resultado = await rodar(acao);
        console.log(JSON.stringify({ pacote, acao, ...resultado }, null, 2));
    } finally {
        sessao?.fechar();
        dispositivo("forward", "--remove", "tcp:" + porta);
    }
}

executar().catch(erro => {
    console.error(erro.message);
    process.exitCode = 1;
});
