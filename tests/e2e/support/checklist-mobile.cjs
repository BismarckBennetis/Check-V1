const { expect } = require("@playwright/test");

const modulos = [
    { id: "financeiro", nome: "Financeiro", card: ".card-financeiro" },
    { id: "estudo", nome: "Estudo", card: ".card-estudo" },
    { id: "rotina", nome: "Rotina", card: "#painel-rotina" },
    { id: "compromisso", nome: "Compromisso", card: "#painel-compromisso" },
    { id: "lembrete", nome: "Lembrete", card: "#painel-lembrete" }
];

async function abrirPainel(page, modulo, detalhes = false) {
    await page.locator("#navegacao-global .botao-menu").filter({ hasText: modulo.nome }).tap();
    const card = page.locator(".grade-cards > " + modulo.card);
    await expect(card).toBeVisible();
    if (!detalhes) return card;
    await card.locator(".botao-detalhes").tap();
    const painel = page.locator('.meus-planos-painel[data-painel="' + modulo.id + '"]');
    await expect(painel).toBeVisible();
    return painel;
}

async function abrirModal(page, modulo) {
    const painel = await abrirPainel(page, modulo, true);
    const abrir = modulo.id === "financeiro"
        ? painel.getByRole("button", { name: "Adicionar nova despesa financeira", exact: true })
        : painel.locator(".check-module-add");
    await abrir.tap();
    const modal = page.locator("dialog:modal");
    await expect(modal).toBeVisible();
    return { painel, abrir, modal };
}

async function registrar(info, nome, dados) {
    await info.attach(nome + ".json", { body: JSON.stringify(dados, null, 2), contentType: "application/json" });
}

async function verificarLista(painel, quantidade) {
    const lista = painel.locator(".check-module-list");
    await expect(lista).toHaveRole("list");
    await expect(lista).toHaveAccessibleName(/Registros de \S+/);
    await expect(lista.locator(':scope > [role="listitem"]')).toHaveCount(quantidade);
    await expect(lista.locator(":scope > :not([role='listitem'])")).toHaveCount(0);
    if (!quantidade) await expect(painel.locator(".check-module-empty")).toBeVisible();
}

async function verificarAlvo(alvo, { areaDeEdicao = false } = {}) {
    await alvo.scrollIntoViewIfNeeded();
    if (areaDeEdicao) {
        await expect(alvo).toBeEditable();
        await alvo.focus();
        await expect(alvo).toBeFocused();
        const area = await alvo.evaluate(el => {
            const r = el.getBoundingClientRect(), s = getComputedStyle(el);
            const util = {
                esquerda: r.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft),
                direita: r.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight),
                topo: r.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop),
                base: r.bottom - parseFloat(s.borderBottomWidth) - parseFloat(s.paddingBottom)
            };
            const limites = { esquerda: 0, direita: innerWidth, topo: 0, base: innerHeight };
            for (let pai = el.parentElement; pai; pai = pai.parentElement) {
                const ps = getComputedStyle(pai), pr = pai.getBoundingClientRect();
                if (/^(hidden|clip|auto|scroll)$/.test(ps.overflowX)) {
                    limites.esquerda = Math.max(limites.esquerda, pr.left + pai.clientLeft);
                    limites.direita = Math.min(limites.direita, pr.left + pai.clientLeft + pai.clientWidth);
                }
                if (/^(hidden|clip|auto|scroll)$/.test(ps.overflowY)) {
                    limites.topo = Math.max(limites.topo, pr.top + pai.clientTop);
                    limites.base = Math.min(limites.base, pr.top + pai.clientTop + pai.clientHeight);
                }
            }
            return { util, limites, visivel: util.direita > util.esquerda && util.base > util.topo &&
                util.esquerda >= limites.esquerda && util.direita <= limites.direita &&
                util.topo >= limites.topo && util.base <= limites.base };
        });
        expect(area, "Area util de edicao deve ficar integralmente exposta apos rolagem").toMatchObject({ visivel: true });
    } else {
        await expect(alvo).toBeInViewport({ ratio: 1 });
    }
    const geometria = await alvo.evaluate(el => {
        const r = el.getBoundingClientRect();
        const centro = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { largura: r.width, altura: r.height, atingivel: centro === el || el.contains(centro) };
    });
    expect(geometria.atingivel, "Alvo coberto por outro elemento").toBe(true);
    return geometria;
}

async function verificarGeometria(raiz) {
    const problemas = await raiz.evaluate(root => {
        const erros = [];
        const caixa = root.getBoundingClientRect();
        const verificarRecorte = (el, rect, nome, texto) => {
            let alcanceHorizontalPorRolagem = false;
            const alcance = { X: { minimo: 0, maximo: 0 }, Y: { minimo: 0, maximo: 0 } };
            for (let ancestral = texto ? el : el.parentElement; ancestral; ancestral = ancestral.parentElement) {
                const estilo = getComputedStyle(ancestral);
                const borda = ancestral.getBoundingClientRect();
                // client* descreve a area de recorte, sem incluir as bordas.
                const escalaX = ancestral.offsetWidth ? borda.width / ancestral.offsetWidth : 1;
                const escalaY = ancestral.offsetHeight ? borda.height / ancestral.offsetHeight : 1;
                for (const eixo of ["X", "Y"]) {
                    const overflow = estilo["overflow" + eixo];
                    if (!/^(hidden|clip|auto|scroll)$/.test(overflow)) continue;
                    const horizontal = eixo === "X";
                    const escala = horizontal ? escalaX : escalaY;
                    const inicio = (horizontal ? borda.left : borda.top) +
                        (horizontal ? ancestral.clientLeft : ancestral.clientTop) * escala;
                    const rolavel = /^(auto|scroll)$/.test(overflow);
                    if (horizontal && rolavel && ancestral.scrollWidth > ancestral.clientWidth) alcanceHorizontalPorRolagem = true;
                    // Nao confundir uma parte alcancavel por rolagem com texto perdido.
                    const deslocamento = rolavel ? (horizontal ? ancestral.scrollLeft : ancestral.scrollTop) * escala : 0;
                    const tamanho = rolavel
                        ? (horizontal ? ancestral.scrollWidth : ancestral.scrollHeight)
                        : (horizontal ? ancestral.clientWidth : ancestral.clientHeight);
                    const minimo = inicio - deslocamento;
                    const maximo = minimo + tamanho * escala;
                    const faixa = alcance[eixo];
                    const inicioConteudo = horizontal ? rect.left : rect.top;
                    const fimConteudo = horizontal ? rect.right : rect.bottom;
                    // Propagar os deslocamentos possiveis dos scrollers internos ate o recorte externo.
                    // O intervalo precisa permitir exibir o retangulo inteiro, nao apenas um fragmento.
                    const viavelMinimo = Math.max(faixa.minimo, minimo - 2 - inicioConteudo);
                    const viavelMaximo = Math.min(faixa.maximo, maximo + 2 - fimConteudo);
                    if (viavelMinimo > viavelMaximo) {
                        erros.push({ nome, motivo: texto ? "texto recortado por ancestral" : "controle recortado por ancestral",
                            eixo, overflow, ancestral: ancestral.id || ancestral.className || ancestral.tagName,
                            limite: { minimo, maximo }, conteudo: { inicio: horizontal ? rect.left : rect.top, fim: horizontal ? rect.right : rect.bottom } });
                    } else {
                        faixa.minimo = viavelMinimo;
                        faixa.maximo = viavelMaximo;
                    }
                    if (rolavel) {
                        const atual = horizontal ? ancestral.scrollLeft : ancestral.scrollTop;
                        const maxScroll = horizontal ? ancestral.scrollWidth - ancestral.clientWidth : ancestral.scrollHeight - ancestral.clientHeight;
                        faixa.minimo -= (maxScroll - atual) * escala;
                        faixa.maximo += atual * escala;
                    }
                }
                if (ancestral === root) break;
            }
            return alcanceHorizontalPorRolagem;
        };
        for (const el of root.querySelectorAll("input,select,textarea,button,label,h2,h3")) {
            const s = getComputedStyle(el), r = el.getBoundingClientRect();
            if (!r.width || !r.height || s.visibility === "hidden" || el.type === "hidden") continue;
            const nome = el.id || el.name || el.className || el.tagName;
            const rolavelHorizontal = verificarRecorte(el, r, nome, false);
            // A rolagem vertical e intencional; nao se exige que todo o modal caiba de uma vez.
            if (!rolavelHorizontal && (r.left < Math.max(0, caixa.left) - 2 || r.right > Math.min(innerWidth, caixa.right) + 2)) {
                erros.push({ nome, motivo: "controle fora dos limites horizontais" });
            }
            if (!["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName)) {
                for (const node of el.childNodes) {
                    if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
                    const range = document.createRange();
                    range.setStart(node, node.textContent.search(/\S/));
                    range.setEnd(node, node.textContent.search(/\s*$/));
                    for (const texto of range.getClientRects()) {
                        const textoRolavel = verificarRecorte(el, texto, nome, true);
                        // overflow:visible permite sair da propria caixa, nao da area horizontal do painel.
                        if (!textoRolavel && (texto.left < Math.max(0, caixa.left) - 2 || texto.right > Math.min(innerWidth, caixa.right) + 2)) {
                            erros.push({ nome, motivo: "texto fora dos limites horizontais" });
                        }
                    }
                }
            }
        }
        return erros;
    });
    expect.soft(problemas, "Cortes e limites dos controles").toEqual([]);
}

async function percorrerRolagem(raiz, info, nome) {
    const dados = await raiz.evaluate(root => {
        const elementos = [root, ...root.querySelectorAll("*")];
        return elementos.flatMap((el, indice) => {
            const s = getComputedStyle(el), r = el.getBoundingClientRect();
            if (!r.width || !r.height || s.visibility === "hidden") return [];
            return ["x", "y"].flatMap(eixo => {
                const horizontal = eixo === "x";
                const maximo = horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
                const overflow = horizontal ? s.overflowX : s.overflowY;
                return maximo > 2 && /auto|scroll/.test(overflow) ? [{ indice, eixo, maximo, nome: el.id || el.className }] : [];
            });
        });
    });
    for (const dado of dados) {
        // O indice inclui a raiz; criar o handle pela mesma lista evita depender de :scope no locator.
        const handle = await raiz.evaluateHandle((root, indice) => [root, ...root.querySelectorAll("*")][indice], dado.indice);
        try {
            await handle.evaluate((el, d) => { if (d.eixo === "x") el.scrollLeft = d.maximo; else el.scrollTop = d.maximo; }, dado);
            await expect.poll(() => handle.evaluate((el, eixo) => eixo === "x" ? el.scrollLeft : el.scrollTop, dado.eixo)).toBeGreaterThan(0);
            await handle.evaluate((el, eixo) => { if (eixo === "x") el.scrollLeft = 0; else el.scrollTop = 0; }, dado.eixo);
            await expect.poll(() => handle.evaluate((el, eixo) => eixo === "x" ? el.scrollLeft : el.scrollTop, dado.eixo)).toBe(0);
        } finally { await handle.dispose(); }
    }
    await registrar(info, nome, dados);
    if (!dados.length) info.annotations.push({ type: "sem-overflow", description: nome + ": nenhum recipiente rolavel neste estado; nao comprova gesto nativo." });
    return dados;
}

async function analisarContraste(raiz, info, nome, pseudo = false) {
    const resultados = await raiz.evaluate((root, pseudo) => {
        const rgba = value => {
            const match = value.match(/^rgba?\(([^)]+)\)$/);
            if (!match) return null;
            const valores = match[1].split(/[,\s/]+/).filter(Boolean).map(Number);
            return valores.length === 3 ? [...valores, 1] : valores;
        };
        const luminancia = c => c.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
            .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
        const saida = [];
        for (const el of [root, ...root.querySelectorAll("*")]) {
            const r = el.getBoundingClientRect(), estilo = getComputedStyle(el);
            const texto = pseudo ? el.getAttribute("placeholder") : [...el.childNodes].filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join("").trim() ||
                (el.matches("input,textarea") ? el.value : "");
            if (!texto || !r.width || !r.height || estilo.visibility === "hidden") continue;
            const s = pseudo ? getComputedStyle(el, "::placeholder") : estilo;
            const item = { elemento: el.id || el.className || el.tagName, texto, cor: s.color, estado: "inconclusivo", motivos: [] };
            if (el.matches(":disabled")) item.motivos.push("controle desabilitado: requisito de contraste nao aplicavel");
            const cor = rgba(s.color);
            if (!cor || cor[3] !== 1) item.motivos.push("cor de texto transparente/nao suportada");
            if (Number(s.opacity) !== 1) item.motivos.push("opacidade do texto/placeholder");
            if (s.textShadow !== "none" || estilo.webkitTextFillColor === "transparent") item.motivos.push("sombra ou preenchimento especial do texto");
            let fundo = null;
            for (let atual = el; atual; atual = atual.parentElement) {
                const a = getComputedStyle(atual);
                if (Number(a.opacity) !== 1 || a.filter !== "none" || a.mixBlendMode !== "normal") item.motivos.push("composicao/efeito em ancestral");
                if (a.backgroundImage !== "none" && !fundo) item.motivos.push(a.backgroundImage.includes("gradient") ? "gradiente" : "imagem");
                for (const p of ["::before", "::after"]) {
                    const ps = getComputedStyle(atual, p);
                    if (!["none", "normal"].includes(ps.content) && ps.display !== "none") item.motivos.push("pseudoelemento: requer conferir intersecao");
                }
                if (atual.querySelector(":scope > svg, :scope > img")) item.motivos.push("imagem decorativa: requer conferir pintura");
                if (!fundo) {
                    const bg = rgba(a.backgroundColor);
                    if (bg && bg[3] === 1) fundo = bg;
                    else if (bg && bg[3] > 0) item.motivos.push("fundo translucido");
                }
            }
            const x = r.x + r.width / 2, y = r.y + r.height / 2;
            const frente = document.elementFromPoint(x, y);
            if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight || !frente || !(frente === el || el.contains(frente))) item.motivos.push("fora da viewport ou sobreposicao");
            if (!fundo) item.motivos.push("fundo nao determinado");
            item.motivos = [...new Set(item.motivos)];
            if (!item.motivos.length) {
                const f = luminancia(cor), b = luminancia(fundo);
                item.fundo = fundo;
                item.razao = (Math.max(f, b) + .05) / (Math.min(f, b) + .05);
                const tamanho = parseFloat(s.fontSize), peso = parseInt(s.fontWeight, 10);
                item.minimo = tamanho >= 24 || tamanho >= 18.6667 && peso >= 700 ? 3 : 4.5;
                item.estado = item.razao >= item.minimo ? "adequado" : "insuficiente";
            }
            saida.push(item);
        }
        return saida;
    }, pseudo);
    await registrar(info, nome, resultados);
    if (!pseudo) expect(resultados.length, "Amostra de contraste nao pode ser vazia").toBeGreaterThan(0);
    else if (!resultados.length) info.annotations.push({ type: "sem-placeholder", description: nome + ": nenhum placeholder neste estado." });
    expect.soft(resultados.filter(r => r.estado === "insuficiente"), nome).toEqual([]);
    const inconclusivos = resultados.filter(r => r.estado === "inconclusivo").length;
    if (inconclusivos) info.annotations.push({ type: "revisao-manual", description: nome + ": " + inconclusivos + " contrastes nao determinaveis; consultar anexo." });
    return resultados;
}

module.exports = { modulos, abrirPainel, abrirModal, registrar, verificarLista, verificarAlvo, verificarGeometria, percorrerRolagem, analisarContraste };
