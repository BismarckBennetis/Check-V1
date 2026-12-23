const { test, expect } = require("@playwright/test");
const { modulos, abrirPainel, abrirModal, registrar, verificarLista, verificarAlvo,
    verificarGeometria, percorrerRolagem, analisarContraste } = require("./support/checklist-mobile.cjs");

test.use({ locale: "pt-BR", timezoneId: "America/Campo_Grande", reducedMotion: "reduce" });
test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.goto("/");
});

for (const modulo of modulos) {
    test(`Checklist mobile: campos, viewport e rolagem - ${modulo.nome}`, async ({ page }, info) => {
        test.setTimeout(90000); // Percurso de todos os campos, nao uma espera artificial.
        const { painel, abrir, modal } = await abrirModal(page, modulo);
        await verificarLista(painel, 0);
        await expect(modal).toHaveRole("dialog");
        await expect(modal).toHaveAccessibleName(/\S/);
        const antes = await page.evaluate(id => window.CheckData.listar(id), modulo.id);
        const salvar = modal.locator(modulo.id === "financeiro" ? ".financeiro-layout-novo__save" : ".check-module-save");
        await salvar.tap();
        const titulo = modal.locator('[name="titulo"]');
        await expect(titulo).toBeFocused();
        expect(await titulo.evaluate(el => el.validity.valueMissing && !!el.validationMessage)).toBe(true);
        await expect(modal).toBeVisible();

        const teclado = [];
        const campos = modal.locator("input:not([type='hidden']),select,textarea");
        for (const campo of await campos.all()) {
            if (!await campo.isVisible() || !await campo.isEnabled()) continue;
            await expect(campo).toHaveAccessibleName(/\S/);
            const descritor = await campo.evaluate(el => ({
                id: el.id, nome: el.name, tag: el.tagName, tipo: el.type,
                inputmode: el.inputMode || "", readonly: el.readOnly,
                ariaLabel: el.getAttribute("aria-label"), ariaLabelledby: el.getAttribute("aria-labelledby"),
                rotulos: [...(el.labels || [])].map(l => l.textContent.trim())
            }));
            teclado.push(descritor);
            expect(descritor.rotulos.some(Boolean) || !!descritor.ariaLabel || !!descritor.ariaLabelledby,
                "Campo precisa de rotulo associado ou referencia ARIA explicita").toBe(true);
            // O controle readonly de parcelas abre outro dialog; seu contrato e registrado,
            // mas nao se confunde esse fluxo com edicao de um campo de texto.
            if (descritor.readonly) continue;
            if (modulo.id === "financeiro" && descritor.nome === "arquivoComprovante") {
                // O input nativo é focável, mas o acionador visível recebe o toque.
                const acionarAnexo = modal.locator(".financeiro-comprovante-compartilhado .fin13-anexo-botao");
                await verificarAlvo(acionarAnexo);
                const [seletor] = await Promise.all([
                    page.waitForEvent("filechooser"),
                    acionarAnexo.tap()
                ]);
                expect(await seletor.element().getAttribute("name")).toBe("arquivoComprovante");
                await seletor.setFiles([]);
                await expect(modal).toBeVisible();
                await campo.focus();
                await expect(campo).toBeFocused();
                await campo.press("Tab");
                continue;
            }
            await verificarAlvo(campo);
            await campo.tap();
            await expect(campo).toBeFocused();
            if (descritor.tag === "SELECT") {
                const valor = await campo.inputValue();
                await campo.selectOption(valor);
                await expect(campo).toHaveValue(valor);
            } else if (["checkbox", "radio"].includes(descritor.tipo)) {
                const original = await campo.isChecked();
                await campo.setChecked(!original);
                await expect(campo).toBeChecked({ checked: !original });
                await campo.setChecked(original);
            } else if (descritor.tipo === "date") {
                await campo.fill("2026-12-12");
                await expect(campo).toHaveValue("2026-12-12");
            } else if (descritor.tipo === "time") {
                await campo.fill("14:35");
                await expect(campo).toHaveValue("14:35");
            } else if (descritor.tipo !== "file") {
                await campo.fill(descritor.nome === "valor" ? "125,50" : descritor.tipo === "number" ? "2" : "Registro sintetico mobile");
            }
            await campo.press("Tab");
        }
        expect(teclado.some(c => c.tipo === "date")).toBe(true);
        if (modulo.id !== "financeiro") expect(teclado.some(c => c.tipo === "time")).toBe(true);
        if (modulo.id === "financeiro") {
            expect(teclado.find(c => c.nome === "valor").inputmode).toBe("decimal");
        }
        await registrar(info, "contratos-de-teclado", { campos: teclado, limite: "Atributos e foco emulados; teclado nativo nao homologado." });
        const valores = () => campos.evaluateAll(els => els.map(el => ({ nome: el.name, valor: el.value, marcado: el.checked })));
        const preenchidos = await valores();
        const original = page.viewportSize();
        const scrollPagina = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
        await page.mouse.wheel(0, 500);
        expect(await page.evaluate(() => ({ x: scrollX, y: scrollY })), "Fundo do modal nao deve rolar").toEqual(scrollPagina);

        await analisarContraste(modal, info, "contraste-campos-preenchidos");
        await analisarContraste(modal, info, "contraste-placeholders", true);
        await page.setViewportSize({ width: original.width, height: Math.floor(original.height * .55) });
        try {
            for (const campo of await campos.all()) {
                if (!await campo.isVisible() || !await campo.isEnabled() || await campo.getAttribute("readonly") !== null) continue;
                if (await campo.getAttribute("type") === "file") {
                    if (modulo.id === "financeiro" && await campo.getAttribute("name") === "arquivoComprovante") {
                        await verificarAlvo(modal.locator(".financeiro-comprovante-compartilhado .fin13-anexo-botao"));
                    }
                    continue;
                }
                await verificarAlvo(campo, {
                    areaDeEdicao: modulo.id === "financeiro" && await campo.getAttribute("id") === "financeiro-descricao-visual"
                });
            }
            await verificarGeometria(modal);
            await percorrerRolagem(modal, info, "rolagem-modal-reduzido");
            await verificarAlvo(salvar);
            const cancelar = modal.locator(modulo.id === "financeiro" ? ".financeiro-layout-novo__cancel" : ".check-module-cancel");
            await verificarAlvo(cancelar);
            expect(await valores(), "Rolagem e resize preservam os campos").toEqual(preenchidos);
        } finally { await page.setViewportSize(original); }
        await verificarGeometria(modal);
        expect(await valores()).toEqual(preenchidos);
        await modal.locator(modulo.id === "financeiro" ? ".financeiro-layout-novo__cancel" : ".check-module-cancel").tap();
        await expect(modal).toBeHidden();
        await expect(abrir).toBeFocused();
        await expect(painel).toBeVisible();
        expect(await page.evaluate(id => window.CheckData.listar(id), modulo.id)).toEqual(antes);
        await abrir.tap();
        await expect(modal).toBeVisible();
        await expect(modal.locator('[name="titulo"]')).toHaveValue("");
        await page.keyboard.press("Escape");
        await expect(modal).toBeHidden();
        await expect(abrir).toBeFocused();
        await abrirPainel(page, modulos.find(m => m.id !== modulo.id));
        await percorrerRolagem(page.locator("body"), info, "rolagem-apos-fechamento");
    });
}

test("Checklist mobile: Financeiro anuncia erro sem gravar", async ({ page }, info) => {
    const { painel, modal } = await abrirModal(page, modulos[0]);
    await modal.locator('[name="titulo"]').fill("Despesa sintetica com falha de armazenamento");
    await modal.locator('[name="valor"]').fill("125,50");
    await modal.locator('[name="tipoLancamento"]').selectOption("avista");
    await modal.locator('[name="data"]').fill("2026-12-12");
    await page.evaluate(() => {
        const original = Storage.prototype.setItem;
        window.__restaurarStorageChecklist = () => { Storage.prototype.setItem = original; };
        Storage.prototype.setItem = function (chave, valor) {
            if (this === localStorage && chave.endsWith("financeiro")) throw new DOMException("Quota sintetica", "QuotaExceededError");
            return original.call(this, chave, valor);
        };
    });
    try {
        await modal.locator(".financeiro-layout-novo__save").tap();
        const erro = modal.locator(".check-module-feedback.erro");
        await expect(erro).not.toBeEmpty();
        await expect(erro).toHaveAttribute("role", "status");
        await expect(erro).toHaveAttribute("aria-live", "polite");
        const contido = await modal.evaluate(el => {
            const feedback = document.querySelector('.check-module-feedback.erro');
            return !!feedback && el.contains(feedback);
        });
        await registrar(info, "erro-financeiro", { contido, limite: "ARIA live nao comprova anuncio por leitor real." });
        expect.soft(contido, "Mensagem deve estar acessivel dentro do dialog modal, nao no fundo inerte").toBe(true);
        expect(await page.evaluate(() => window.CheckData.listar("financeiro"))).toHaveLength(0);
        await expect(modal).toBeVisible();
    } finally { await page.evaluate(() => window.__restaurarStorageChecklist()); }
});

test("Checklist mobile: toque, alvos e menu", async ({ page }, info) => {
    const alvos = [];
    for (const modulo of modulos) {
        const card = await abrirPainel(page, modulo);
        await expect.poll(() => card.evaluate(el => Math.abs(el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left))).toBeLessThan(5);
        await verificarGeometria(card);
        const nomes = {
            financeiro: ["Criar nova despesa", "Dia anterior", "Próximo dia"],
            estudo: ["Adicionar planejamento"],
            rotina: ["Adicionar atividade à rotina"],
            compromisso: ["Adicionar compromisso"],
            lembrete: ["Adicionar lembrete semanal"]
        };
        for (const nome of nomes[modulo.id]) {
            // getByRole sem includeHidden exige exposicao na arvore, nao apenas aria-label no DOM.
            const simbolico = card.getByRole("button", { name: nome, exact: true });
            await expect(simbolico).toBeVisible();
            await expect(simbolico).toHaveAccessibleName(nome);
        }
        const botao = page.locator("#navegacao-global .botao-menu").filter({ hasText: modulo.nome });
        alvos.push({ modulo: modulo.id, ...await verificarAlvo(botao) });
    }
    const simbolos = [
        [".seta-calendario.seta-anterior", "Mês anterior"],
        [".seta-calendario.seta-proxima", "Próximo mês"]
    ];
    for (const [seletor, nome] of simbolos) {
        const botao = page.locator(seletor);
        await expect(botao).toBeVisible();
        await expect(botao).toHaveAccessibleName(nome);
    }
    const financeiro = await abrirPainel(page, modulos[0], true);
    for (const nome of ["Total Despesa", "Valor Pago", "Valor Pendente"]) {
        const botao = financeiro.getByRole("button", { name: "Sobre " + nome, exact: true });
        await expect(botao).toHaveCount(0);
    }
    await abrirPainel(page, modulos[0]);
    const toggle = page.locator("[data-menu-lateral-toggle]");
    await toggle.tap();
    await expect(page.locator("#painel-esquerdo")).toBeVisible();
    await toggle.tap();
    await expect(page.locator("#painel-esquerdo")).toBeHidden();
    await abrirPainel(page, modulos[0]);
    const areas = await page.locator("#navegacao-global .botao-menu").evaluateAll(els => els.map(el => {
        const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height };
    }));
    for (let i = 0; i < areas.length; i++) {
        const a = areas[i];
        // WCAG 2.2 AA: alvo >=24x24 CSS px OU espacamento equivalente.
        for (let j = i + 1; j < areas.length; j++) {
            const b = areas[j];
            const distancia = Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2);
            if (a.w < 24 || a.h < 24 || b.w < 24 || b.h < 24) expect.soft(distancia).toBeGreaterThanOrEqual(24);
            expect.soft(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y).toBe(false);
        }
    }
    await registrar(info, "alvos-de-toque", { alvos, areas, limite: "Geometria emulada; nao mede erros humanos de toque." });
});

test("Checklist mobile: calendario e estados combinados", async ({ page }, info) => {
    const calendario = page.locator("#calendario-atual");
    await calendario.scrollIntoViewIfNeeded();
    const titulo = calendario.locator(".calendario-titulo");
    await calendario.getByRole("button", { name: "Próximo mês", exact: true }).tap();
    await expect(titulo).toHaveText("Janeiro");
    await calendario.getByRole("button", { name: "Mês anterior", exact: true }).tap();
    await expect(titulo).toHaveText("Dezembro");
    const ano = calendario.locator(".calendario-ano");
    await ano.tap();
    await ano.locator("input").fill("2026");
    await ano.locator("input").press("Enter");
    await expect(ano).toHaveAccessibleName("Selecionar ano 2026");
    const hoje = calendario.locator('[data-date="2026-12-12"]');
    await expect(hoje).toHaveClass(/hoje/);
    await hoje.tap();
    await expect(hoje).toHaveAttribute("aria-pressed", "true");
    await expect(hoje).toBeFocused();
    const antes = await page.evaluate(() => window.CheckData.listar("financeiro"));
    const estados = [
        ["normal", calendario.locator('[data-date="2026-12-15"]')],
        ["passado", calendario.locator('[data-date="2026-12-10"]')],
        ["hoje", hoje],
        ["feriado", calendario.locator('[data-date="2026-12-25"]')]
    ];
    for (const [nome, dia] of estados) {
        await dia.scrollIntoViewIfNeeded();
        await analisarContraste(dia, info, "calendario-" + nome);
        await dia.hover();
        await analisarContraste(dia, info, "calendario-" + nome + "-hover");
        await dia.focus();
        await expect(dia).toBeFocused();
        await dia.tap();
        await expect(dia).toHaveAttribute("aria-pressed", "true");
    }
    // Gerar combinacoes reais pelo relogio do teste, sem injetar classes no produto.
    for (const [data, nome] of [["2026-12-25", "feriado-hoje"], ["2026-12-26", "feriado-passado"]]) {
        await page.clock.setFixedTime(new Date(data + "T12:00:00-04:00"));
        await page.reload();
        const feriado = page.locator('#calendario-atual [data-date="2026-12-25"]');
        await expect(feriado).toHaveClass(nome === "feriado-hoje" ? /hoje/ : /dia-passado/);
        await feriado.scrollIntoViewIfNeeded();
        await analisarContraste(feriado, info, nome);
        await feriado.hover();
        await analisarContraste(feriado, info, nome + "-hover");
        await feriado.tap();
        await expect(feriado).toHaveAttribute("aria-pressed", "true");
    }
    expect(await page.evaluate(() => window.CheckData.listar("financeiro"))).toEqual(antes);
});

test("Checklist mobile: listas preenchidas e rolagem independente", async ({ page }, info) => {
    test.setTimeout(90000);
    for (const modulo of modulos) {
        const painel = await abrirPainel(page, modulo, true);
        await verificarLista(painel, 0);
    }
    await page.evaluate(() => {
        for (let i = 0; i < 24; i++) {
            const base = { titulo: "Registro sintetico " + i, descricao: "Cobertura mobile isolada", data: "2026-12-12" };
            for (const id of ["financeiro", "estudo", "rotina", "compromisso", "lembrete"]) {
                const dados = {
                    financeiro: { tipo: "despesa", tipoLancamento: "avista", valorCentavos: 12550, pago: false, prioritaria: false },
                    estudo: { tipo: "atividade", assunto: "Disciplina sintetica", dataInicio: base.data, dataPrazo: base.data, horasDiarias: 2, dias: [6], concluida: false, prioritaria: false },
                    rotina: { horario: "09:00", concluida: false },
                    compromisso: { horario: "14:30", concluido: false, prioritario: false },
                    lembrete: { horario: "15:30", concluido: false }
                };
                window.CheckData.adicionar(id, { ...base, ...dados[id] });
            }
        }
    });
    const inicial = await page.evaluate(ids => Object.fromEntries(ids.map(id => [id, window.CheckData.listar(id)])), modulos.map(m => m.id));
    const rolaveis = [];
    for (const modulo of modulos) {
        const card = await abrirPainel(page, modulo);
        rolaveis.push(...await percorrerRolagem(card, info, "rolagem-painel-" + modulo.id));
        const painel = await abrirPainel(page, modulo, true);
        await verificarLista(painel, 24);
        rolaveis.push(...await percorrerRolagem(painel, info, "rolagem-lista-" + modulo.id));
        const ultimo = painel.locator('.check-module-list > [role="listitem"]').last();
        await ultimo.scrollIntoViewIfNeeded();
        await expect(ultimo).toBeInViewport();
    }
    expect(rolaveis.some(r => r.eixo === "y"), "Ao menos uma lista preenchida deve permitir rolagem vertical").toBe(true);
    const atual = await page.evaluate(ids => Object.fromEntries(ids.map(id => [id, window.CheckData.listar(id)])), modulos.map(m => m.id));
    expect(atual).toEqual(inicial);
    await percorrerRolagem(page.locator("body"), info, "rolagem-pagina");
    const maximo = await page.evaluate(() => document.scrollingElement.scrollHeight - innerHeight);
    if (maximo > 2) {
        await page.evaluate(() => scrollTo(0, document.scrollingElement.scrollHeight));
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
        await page.evaluate(() => scrollTo(0, 0));
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    }
    await registrar(info, "rolagem-documento", { maximo, aplicavel: maximo > 2 });
});

test("Checklist mobile: contraste renderizado e fases de animacao", async ({ page }, info) => {
    test.setTimeout(90000);
    for (const modulo of modulos) {
        const card = await abrirPainel(page, modulo);
        await analisarContraste(card, info, "contraste-painel-" + modulo.id);
        const painel = await abrirPainel(page, modulo, true);
        await analisarContraste(painel, info, "contraste-resumo-" + modulo.id);
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator("[data-menu-lateral-toggle]").tap();
    await expect(page.locator("#painel-esquerdo")).toBeVisible();
    const fases = [];
    for (const fracao of [0, .5, .99]) {
        const animacoes = await page.evaluate(fracao => {
            const dados = [];
            for (const animacao of document.getAnimations()) {
                const efeito = animacao.effect, tempo = efeito.getComputedTiming();
                if (typeof tempo.duration !== "number" || tempo.duration <= 0) continue;
                animacao.pause(); animacao.currentTime = tempo.delay + tempo.duration * fracao;
                dados.push({ nome: animacao.animationName || "transition", duracao: tempo.duration });
            }
            return dados;
        }, fracao);
        fases.push({ fracao, animacoes });
        await analisarContraste(page.locator(".cabecalho"), info, "contraste-animacao-" + fracao);
        await info.attach("fase-" + fracao + ".png", { body: await page.screenshot({ animations: "allow" }), contentType: "image/png" });
    }
    await registrar(info, "amostragem-animacoes", { fases, limite: "Tres fases nao provam contraste em todos os instantes; composicoes inconclusivas exigem revisao visual." });
    expect(fases.some(f => f.animacoes.length), "Amostragem deve incluir uma animacao real").toBe(true);
});

// Evidencia adicional nos niveis intermediarios; nao substitui as assercoes homologadas.
async function registrarQuebrasESobreposicoes(raiz, info, nome) {
    const dados = await raiz.evaluate(root => {
        const titulos = [...root.querySelectorAll('h2,h3,label')].flatMap(el => {
            const r = el.getBoundingClientRect(), s = getComputedStyle(el);
            if (!r.width || !r.height || s.visibility === 'hidden') return [];
            const range = document.createRange(); range.selectNodeContents(el);
            return [{ el, nome: el.id || el.textContent.trim(), rect: { x: r.x, y: r.y, width: r.width, height: r.height },
                fragmentos: [...range.getClientRects()].map(t => ({ x: t.x, y: t.y, width: t.width, height: t.height })) }];
        });
        const intersecoesParaRevisao = [];
        for (let i = 0; i < titulos.length; i++) for (let j = i + 1; j < titulos.length; j++) {
            const a = titulos[i], b = titulos[j];
            if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
            const largura = Math.min(a.rect.x + a.rect.width, b.rect.x + b.rect.width) - Math.max(a.rect.x, b.rect.x);
            const altura = Math.min(a.rect.y + a.rect.height, b.rect.y + b.rect.height) - Math.max(a.rect.y, b.rect.y);
            if (largura > 2 && altura > 2) intersecoesParaRevisao.push({ a: a.nome, b: b.nome, largura, altura });
        }
        return { titulos: titulos.map(({ el, ...d }) => d), intersecoesParaRevisao,
            limite: 'Intersecoes de caixas exigem revisao: nao provam sobreposicao de glifos; outros elementos/oclusoes nao sao exaustivamente cobertos.' };
    });
    await registrar(info, 'quebras-sobreposicoes-' + nome, dados);
}

for (const percentual of [150, 175, 200]) {
test(`Checklist mobile: ampliacao de texto a ${percentual} por cento`, async ({ page }, info) => {
    test.setTimeout(90000);
    const estilo = await page.addStyleTag({ content: "* { text-size-adjust: none; -webkit-text-size-adjust: none; }" });
    const ampliados = [];
    async function ampliarTexto(raiz, nome, percentual = 200) {
        const dados = await raiz.evaluate(async (root, fator) => {
            window.__fontesOriginaisChecklist ||= new Map();
            const salvos = window.__fontesOriginaisChecklist;
            const elementos = [root, ...root.querySelectorAll("*")];
            // Medir tudo antes de mutar: heranca e reflow nao podem alterar a referencia.
            const medidas = elementos.map(el => {
                const s = getComputedStyle(el), r = el.getBoundingClientRect();
                if (!salvos.has(el)) salvos.set(el, { valor: el.style.getPropertyValue("font-size"), prioridade: el.style.getPropertyPriority("font-size") });
                const texto = [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
                const campo = el.matches("input:not([type='hidden']):not([type='checkbox']):not([type='radio']),select,textarea");
                const exposto = r.width > 0 && r.height > 0 && s.visibility !== "hidden";
                const textual = el.namespaceURI === "http://www.w3.org/1999/xhtml" || el.tagName.toLowerCase() === "text";
                return { el, tamanho: parseFloat(s.fontSize), alvo: exposto && textual && (texto || campo) };
            });
            // Conservar a fonte dos recipientes e icones: aumentar texto nao significa ampliar a decoracao.
            for (const m of medidas) if (Number.isFinite(m.tamanho)) m.el.style.fontSize = m.tamanho + "px";
            const alvos = medidas.filter(m => m.alvo);
            for (const m of alvos) if (Number.isFinite(m.tamanho)) m.el.style.fontSize = m.tamanho * fator + "px";
            // Mesmo .01ms ainda e uma transicao: a leitura no mesmo frame ve a fonte antiga.
            // Orçamento de 5s, equivalente ao limite padrao de assercoes; nao e pausa fixa.
            let limite;
            try {
                await Promise.race([
                    (async () => {
                        for (;;) {
                            await new Promise(resolve => requestAnimationFrame(resolve));
                            const transicoes = root.getAnimations({ subtree: true }).filter(a =>
                                a.transitionProperty === "font-size" &&
                                a.playState !== "finished" && a.playState !== "idle");
                            if (!transicoes.length) return;
                            // Cancelamento exige nova observacao, nao presume estabilizacao.
                            await Promise.all(transicoes.map(a => a.finished.catch(() => {})));
                        }
                    })(),
                    new Promise((_, reject) => {
                        limite = setTimeout(() => reject(new Error(
                            "Transicoes de font-size nao estabilizaram em 5000ms")), 5000);
                    })
                ]);
            } finally {
                clearTimeout(limite);
            }
            // Ler somente depois de todas as alteracoes; registrar tambem medidas invalidas como falhas.
            return { alvos: alvos.map(m => ({ elemento: m.el.id || m.el.className || m.el.tagName,
                original: m.tamanho, esperado: m.tamanho * fator, ampliado: parseFloat(getComputedStyle(m.el).fontSize) })),
                semTextoExposto: medidas.length - alvos.length };
        }, percentual / 100);
        ampliados.push({ nome, ...dados });
        await registrar(info, "tamanhos-" + percentual + "-" + nome, dados);
        expect.soft(dados.alvos.length, "Amostra de texto exposto nao pode ser vazia").toBeGreaterThan(0);
        expect.soft(dados.alvos.filter(d => !Number.isFinite(d.original) || !Number.isFinite(d.ampliado) ||
            Math.abs(d.ampliado - d.esperado) >= .1), `Todo texto exposto deve atingir ${percentual}% efetivos`).toEqual([]);
    }
    try {
        for (const modulo of modulos) {
            const card = await abrirPainel(page, modulo);
            await ampliarTexto(card, "painel-" + modulo.id, percentual);
            await verificarGeometria(card);
            if (percentual !== 200) await registrarQuebrasESobreposicoes(card, info, 'painel-' + modulo.id);
            await percorrerRolagem(card, info, "ampliacao-painel-" + modulo.id);
        }
        // Escalar font-size, nao apenas reduzir viewport ou aplicar zoom geometrico.
        for (const modulo of modulos) {
            const { modal } = await abrirModal(page, modulo);
            await ampliarTexto(modal, "formulario-" + modulo.id, percentual);
            await info.attach("ampliacao-" + modulo.id + ".png", { body: await modal.screenshot(), contentType: "image/png" });
            await verificarGeometria(modal);
            if (percentual !== 200) await registrarQuebrasESobreposicoes(modal, info, 'formulario-' + modulo.id);
            const cancelar = modal.locator(modulo.id === "financeiro" ? ".financeiro-layout-novo__cancel" : ".check-module-cancel");
            await verificarAlvo(modal.locator(modulo.id === "financeiro" ? ".financeiro-layout-novo__save" : ".check-module-save"));
            await verificarAlvo(cancelar);
            await cancelar.tap();
            await expect(modal).toBeHidden();
        }
    } finally {
        await registrar(info, "ampliacao-textual", { percentual, ampliados, limite: "Simulacao CSS de texto; nao equivale a zoom de pagina, teclado nativo ou preferencia do sistema. Pseudoelementos/placeholders com fonte propria exigem avaliacao separada." });
        await page.evaluate(() => {
            for (const [el, fonte] of window.__fontesOriginaisChecklist || []) {
                if (fonte.valor) el.style.setProperty("font-size", fonte.valor, fonte.prioridade);
                else el.style.removeProperty("font-size");
            }
            delete window.__fontesOriginaisChecklist;
        });
        await estilo.evaluate(el => el.remove());
    }
});
}
