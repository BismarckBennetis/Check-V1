const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const vm = require('node:vm');
const janelaComprovantesReal = {};
vm.runInNewContext(
    fs.readFileSync(path.join(ROOT, 'financeiro/comprovantes.js'), 'utf8'),
    { window: janelaComprovantesReal }
);
const { createCheckDataEnvironment } = require('./support/check-data-environment.cjs');

function matchingBrace(source, openingIndex) {
    let depth = 0;
    let quote = null;
    let state = 'code';
    for (let i = openingIndex; i < source.length; i += 1) {
        const current = source[i];
        const next = source[i + 1] || '';
        if (state === 'line-comment') {
            if (current === '\n') state = 'code';
            continue;
        }
        if (state === 'block-comment') {
            if (current === '*' && next === '/') { state = 'code'; i += 1; }
            continue;
        }
        if (quote) {
            if (current === '\\') i += 1;
            else if (current === quote) quote = null;
            continue;
        }
        if (current === '/' && next === '/') { state = 'line-comment'; i += 1; }
        else if (current === '/' && next === '*') { state = 'block-comment'; i += 1; }
        else if (current === '"' || current === "'" || current === '`') quote = current;
        else if (current === '{') depth += 1;
        else if (current === '}' && --depth === 0) return i;
    }
    throw new Error('A função manager.openForm não foi fechada.');
}

function extractOpenForm() {
    const marker = 'manager.openForm = function (registro, opcoes)';
    const start = script.indexOf(marker);
    assert.notEqual(start, -1, 'manager.openForm não encontrada em script.js');
    const opening = script.indexOf('{', start + marker.length);
    return script.slice(start + 'manager.openForm = '.length, matchingBrace(script, opening) + 1);
}

function extractCreatePanel() {
    const marker = 'function criarPainel(configuracao)';
    const start = script.indexOf(marker);
    assert.notEqual(start, -1, 'criarPainel não encontrada em script.js');
    const opening = script.indexOf('{', start + marker.length);
    return script.slice(start, matchingBrace(script, opening) + 1);
}

const openFormImplementation = extractOpenForm();
const createPanelImplementation = extractCreatePanel();

class PanelNode {
    constructor(tagName, className = '', textContent = '') {
        this.tagName = tagName.toUpperCase();
        this.className = className;
        this.textContent = textContent;
        this.children = [];
        this.attributes = Object.create(null);
        this.dataset = Object.create(null);
        this.listeners = Object.create(null);
        this.style = {};
        this.classList = {
            add: (...names) => { this.className = `${this.className} ${names.join(' ')}`.trim(); },
            contains: (name) => this.className.split(/\s+/).includes(name),
            remove: (...names) => { this.className = this.className.split(/\s+/).filter(n => !names.includes(n)).join(' '); },
            toggle: (name, enabled) => { this[name] = enabled; }
        };
        this.hidden = false;
        this.open = false;
        this.value = '';
        this.checked = false;
        this.disabled = false;
        this.elements = this.tagName === 'FORM' ? Object.create(null) : undefined;
    }
    appendChild(child) {
        if (child.parentElement) child.parentElement.removeChild(child);
        this.children.push(child);
        child.parentElement = this;
        if (this.tagName === 'FORM') this.registerControls(child);
        return child;
    }
    cloneNode(deep = false) {
        const copy = new PanelNode(this.tagName, this.className, this.textContent);
        for (const [name, value] of Object.entries(this.attributes)) copy.setAttribute(name, value);
        Object.assign(copy.dataset, this.dataset);
        if (deep) this.children.forEach(child => copy.appendChild(child.cloneNode(true)));
        return copy;
    }
    registerControls(node) {
        if (node.name) this.elements[node.name] = node;
        for (const child of node.children || []) this.registerControls(child);
    }
    removeChild(child) {
        const index = this.children.indexOf(child);
        if (index !== -1) this.children.splice(index, 1);
        child.parentElement = null;
        return child;
    }
    get childNodes() {
        const elemento = this;
        const nos = this.children.slice();

        if (this.textContent) {
            nos.push({
                nodeType: 3,
                get textContent() { return elemento.textContent; },
                set textContent(valor) {
                    elemento.textContent = String(valor);
                }
            });
        }

        return nos;
    }

    get firstChild() { return this.children[0] || null; }
    get options() { return this.tagName === 'SELECT' ? this.children : undefined; }
    set innerHTML(value) {
        // O DOM simulado aceita apenas limpar ou montar os dois ícones estáticos.
        if (value === '') {
            while (this.firstChild) this.removeChild(this.firstChild);
            this.textContent = '';
            return;
        }
        const calendarioFinanceiro = this.classList.contains('financeiro-consulta-calendario');
        assert.equal(this.tagName, 'BUTTON');
        assert.ok(calendarioFinanceiro || this.classList.contains('rotina-agenda-retorno'));
        const markup = calendarioFinanceiro
            ? value.match(/^<svg\s+([^>]+)>(<use href="#icone-calendario-confirmacao"\s*\/>)<\/svg>$/)
            : value.match(/^<svg\s+([^>]+)>((?:<path\s+[^>]+\/>)+)<\/svg>$/);
        assert.ok(markup, calendarioFinanceiro ? 'SVG do calendário financeiro inválido' : 'SVG de retorno da Rotina inválido');
        const setAttributes = (node, attributes) => {
            for (const match of attributes.matchAll(/([\w:-]+)="([^"]*)"/g)) {
                if (match[1] === 'class') node.className = match[2];
                node.setAttribute(match[1], match[2]);
            }
        };
        const svg = new PanelNode('svg');
        setAttributes(svg, markup[1]);
        for (const match of markup[2].matchAll(/<(path|use)\s+([^>]+)\/>/g)) {
            const parte = svg.appendChild(new PanelNode(match[1]));
            setAttributes(parte, match[2]);
        }
        while (this.firstChild) this.removeChild(this.firstChild);
        this.textContent = '';
        this.appendChild(svg);
    }
    contains(node) { return node === this || this.children.some(c => c.contains(node)); }
    closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) || null; }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    removeAttribute(name) { delete this.attributes[name]; }
    addEventListener(name, listener) { (this.listeners[name] ||= []).push(listener); }
    dispatch(name, event = {}) {
        for (const listener of this.listeners[name] || []) listener({ preventDefault() {}, target: this, currentTarget: this, ...event });
    }
    click() { this.dispatch('click'); }
    reset() { this.dispatch('reset'); }
    reportValidity() { return true; }
    focus() {}
    scrollIntoView() {}
    showModal() { this.open = true; }
    close() { this.open = false; this.dispatch('close'); }
    insertBefore(child, before) {
        const index = this.children.indexOf(before);
        if (index === -1) return this.appendChild(child);
        if (child.parentElement) child.parentElement.removeChild(child);
        this.children.splice(index, 0, child);
        child.parentElement = this;
        return child;
    }
    matches(selector) {
        if (selector.includes(',')) return selector.split(',').some(s => this.matches(s.trim()));
        if (selector === ':disabled') return this.disabled;
        if (selector === '[hidden]') return this.hidden;
        if (selector === '[inert]') return !!this.inert;
        if (selector === "[aria-disabled='true']") return this.attributes['aria-disabled'] === 'true';
        if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
        const dataField = selector.match(/^\[data-field="([^"]+)"\]$/);
        if (dataField) return this.dataset.field === dataField[1];
        return this.tagName === selector.toUpperCase();
    }
    querySelector(selector) {
        if (selector.startsWith('input') || selector.startsWith('select') || selector.startsWith('textarea')) {
            return this.find((node) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(node.tagName)) || null;
        }
        return this.find((node) => node.matches(selector)) || null;
    }
    querySelectorAll(selector) { return this.findAll((node) => node.matches(selector)); }
    find(predicate) {
        for (const child of this.children) {
            if (predicate(child)) return child;
            const nested = child.find(predicate);
            if (nested) return nested;
        }
        return null;
    }
    findAll(predicate) {
        const result = [];
        for (const child of this.children) {
            if (predicate(child)) result.push(child);
            result.push(...child.findAll(predicate));
        }
        return result;
    }
}

function productionMonthSelect(obterDataCivilFinanceiro) {
    const extract = name => {
        const start = script.indexOf('function ' + name + '(');
        assert.notEqual(start, -1);
        return script.slice(start, matchingBrace(script, script.indexOf('{', start)) + 1);
    };
    return new Function('elemento', 'obterDataCivilFinanceiro', 'limpar', `
        var financeiro;
        var competenciaInicialPaineis = obterDataCivilFinanceiro().slice(0, 7);
        ${extract('dataISO')}
        return (${extract('criarMesSelect')});
    `)((tag, cls, text) => new PanelNode(tag, cls, text), obterDataCivilFinanceiro,
        node => { while (node.firstChild) node.removeChild(node.firstChild); });
}

function makePanelConfig(id, fields, defaults, fillForm) {
    return {
        id,
        titulo: id,
        descricao: `${id} description`,
        emptyText: `empty ${id}`,
        fields,
        defaults: () => ({ ...defaults }),
        fillForm,
        prepareForm: () => ({}),
        filterRecords: (records) => records,
        sort: () => 0,
        renderSummary() {},
        renderItem: () => new PanelNode('article')
    };
}

function createRealPanel(config, checkData, options = {}) {
    const panel = new PanelNode('section', 'meus-planos-painel');
    const document = {
        querySelector(selector) {
            return selector.includes(`data-painel="${config.id}"`) ? panel : null;
        },
        createElement: (tag) => new PanelNode(tag),
        createElementNS: (_namespace, tag) => new PanelNode(tag)
    };
    document.body = new PanelNode('body');
    document.activeElement = document.body;
    if (options.mobile) document.body.appendChild(panel);
    const elemento = (tag, className, text) => new PanelNode(tag, className, text || '');
    const criarBotao = (text, className, callback) => {
        const button = elemento('button', className, text);
        if (callback) button.addEventListener('click', callback);
        return button;
    };
    const criarCampo = (descriptor) => {
        const wrapper = elemento('div', 'check-module-field');
        wrapper.dataset.field = descriptor.name;
        const tag = descriptor.type === 'textarea' ? 'textarea'
            : (descriptor.type === 'select' ? 'select' : 'input');
        const control = elemento(tag);
        control.name = descriptor.name;
        control.type = descriptor.type;
        wrapper.appendChild(control);
        return wrapper;
    };
    const limpar = (node) => {
        for (const child of node.children.slice()) node.removeChild(child);
        node.textContent = '';
    };
    const modulos = {};
    const financeiro = {
        specializedDialog: null,
        createCalls: 0
    };
    const aberturasComprovantes = [];
    const escopo = {
        CheckComprovantes: {
            abrir(manager, origem) {
                aberturasComprovantes.push({manager, origem});
            },
            abrirPeriodo: janelaComprovantesReal.CheckComprovantes.abrirPeriodo
        },
    getComputedStyle: el => ({ visibility: el.style.visibility || 'visible' }),
    matchMedia: consulta => {
        const listeners = new Set();

        return {
            media: consulta,
            matches: Boolean(options.mobile),
            addEventListener(tipo, listener) {
                if (tipo === 'change') listeners.add(listener);
            },
            removeEventListener(tipo, listener) {
                if (tipo === 'change') listeners.delete(listener);
            }
        };
    },
    CheckClock: {
        obterEstado: () => ({
            dataLocal: '2026-12-06'
        })
    },
    CheckData: checkData || { listar: () => [] },
        CheckFinanceiroReceitasExtras: {
            criarDialogo() { return { abrir() {} }; }
        },
        CheckFinanceiroFormulario: {
            criarFormulario(manager, root) {
                financeiro.createCalls += 1;
                const dialog = elemento('dialog', 'financeiro-novo-dialog');
                root.appendChild(dialog);
                financeiro.specializedDialog = dialog;
                manager.abrirNovoRegistroFinanceiro = () => dialog.showModal();
                return { editar() {} };
            }
        }
    };

    const inicioMapa = script.indexOf('var iconesVazios = {');
    const inicioIcone = script.indexOf('function criarIconeVazio(');

    assert.notEqual(inicioMapa, -1);
    assert.notEqual(inicioIcone, -1);

    const mapaIcones = script.slice(
        inicioMapa,
        matchingBrace(script, script.indexOf('{', inicioMapa)) + 1
    );

    const funcaoIcone = script.slice(
        inicioIcone,
        matchingBrace(script, script.indexOf('{', inicioIcone)) + 1
    );

        const extrairDependencia = nome => {
        const inicio = script.indexOf('function ' + nome + '(');
        assert.notEqual(inicio, -1);

        return script.slice(
            inicio,
            matchingBrace(
                script,
                script.indexOf('{', inicio)
            ) + 1
        );
    };

    const createPanel = new Function(
        'document', 'limpar', 'elemento', 'competenciaInicialPaineis', 'criarBotao',
        'criarMesSelect', 'criarCampo', 'atribuirStatus', 'modulos', 'escopo',
        'referenciaNavegacaoFinanceiro', 'sincronizarMesFinanceiro', 'renderizarFinanceiroInicio',

        `
        ${mapaIcones};
        ${funcaoIcone}
${extrairDependencia('dataISO')}
${extrairDependencia('obterDataCivilFinanceiro')}
${extrairDependencia('formatarMoeda')}
var financeiro;
        return (${createPanelImplementation});
        `

    )(
        document,
        limpar,
        elemento,
        '2026-12',
        criarBotao,
        options.criarMesSelect || (() => elemento('select')),
        criarCampo,
        (manager, message) => { manager.status.textContent = message; },
        modulos,
        escopo,
        '2026-12-06',
        () => {},
        () => {}
    );
    const manager = createPanel(config);
    return { config, manager, panel, financeiro, document, aberturasComprovantes };
}

function prepararRegressaoFoco(id = 'estudo') {
    const registro = { id: 'registro-foco', titulo: 'Registro sintetico' };
    const config = makePanelConfig(id, [{ name: 'titulo', type: 'text', label: 'Titulo' }],
        { titulo: '' }, (form, dados) => { form.elements.titulo.value = dados.titulo; });
    const h = createRealPanel(config, { listar: () => [registro], adicionar() {}, atualizar() {} }, { mobile: true });
    const instrumentar = botao => {
        Object.defineProperty(botao, 'isConnected', { get: () => h.document.body.contains(botao) });
        botao.getClientRects = () => botao.hidden || botao.style.display === 'none' ? [] : [{}];
        botao.chamadasFoco = 0;
        botao.focus = () => { botao.chamadasFoco++; h.document.activeElement = botao; };
        return botao;
    };
    const adicionar = instrumentar(h.manager.root.querySelector('.check-module-add'));
    const artigo = new PanelNode('article'); artigo.dataset.recordId = registro.id;
    const editar = instrumentar(artigo.appendChild(new PanelNode('button')));
    editar.dataset.checkAction = 'editar';
    editar.closest = seletor => seletor === '[data-check-action]' ? editar : seletor === '[data-record-id]' ? artigo : null;
    h.manager.list.appendChild(artigo);
    return { ...h, adicionar, editar, registro };
}

test('foco compartilhado: Tab e Shift+Tab fecham o ciclo nas bordas sem duplicar listeners', () => {
    for (const id of ['estudo', 'rotina', 'compromisso', 'lembrete']) {
        const h = prepararRegressaoFoco(id); h.adicionar.click();
        const controles = h.manager.formDialog.querySelectorAll('input, select, textarea, button');
        for (const controle of controles) {
            controle.tabIndex = 0;
            controle.getClientRects = () => [{}];
            controle.focus = () => { h.document.activeElement = controle; };
        }
        const primeiro = controles[0], ultimo = controles.at(-1);
        let impedidos = 0;
        const pressionar = shiftKey => h.manager.formDialog.dispatch('keydown', {
            key: 'Tab', shiftKey, preventDefault: () => impedidos++
        });
        primeiro.focus(); pressionar(true);
        assert.equal(h.document.activeElement, ultimo);
        ultimo.focus(); pressionar(false);
        assert.equal(h.document.activeElement, primeiro);
        assert.equal(impedidos, 2);
        h.manager.closeForm(); h.adicionar.click();
        assert.equal(h.manager.formDialog.listeners.keydown.length, 1);
    }
});

test('foco compartilhado: navegacao interna, modificadores e dialogo fechado ficam nativos', () => {
    const h = prepararRegressaoFoco(); h.adicionar.click();
    const controles = h.manager.formDialog.querySelectorAll('input, select, textarea, button');
    for (const controle of controles) {
        controle.tabIndex = 0; controle.getClientRects = () => [{}];
        controle.focus = () => { h.document.activeElement = controle; };
    }
    const pressionar = opcoes => h.manager.formDialog.dispatch('keydown', {
        key: 'Tab', preventDefault() { assert.fail('Nao deve interceptar a navegacao nativa'); }, ...opcoes
    });
    controles[1].focus(); pressionar({}); pressionar({ shiftKey: true });
    controles[0].focus(); pressionar({ ctrlKey: true }); pressionar({ key: 'Escape' });
    pressionar({ defaultPrevented: true });
    h.manager.formDialog.open = false; pressionar({ shiftKey: true });
});

test('foco compartilhado: captura cadastro e edicao sem depender do foco nativo e restaura ao fechar', async () => {
    for (const id of ['estudo', 'rotina', 'compromisso', 'lembrete']) {
        const h = prepararRegressaoFoco(id);
        // Simular clique WebKit sem focar o botao antes da abertura.
        h.adicionar.click();
        assert.equal(h.manager.formTrigger, h.adicionar);
        h.manager.formDialog.dispatch('cancel');
        assert.equal(h.manager.formDialog.open, false);
        assert.equal(h.document.activeElement, h.adicionar);
        assert.equal(h.manager.formTrigger, null);
        h.document.activeElement = h.document.body;
        h.manager.list.dispatch('click', { target: h.editar });
        assert.equal(h.manager.formTrigger, h.editar);
        h.manager.form.querySelector('.check-module-cancel').click();
        assert.equal(h.document.activeElement, h.editar);
        assert.equal(h.manager.formTrigger, null);
        h.adicionar.click();
        h.document.activeElement = h.document.body;
        await h.manager.form.listeners.submit[0]({ preventDefault() {} });
        assert.equal(h.manager.formDialog.open, false);
        assert.equal(h.document.activeElement, h.adicionar);
        assert.equal(h.manager.formTrigger, null);
    }
});

test('foco compartilhado: acionador removido, oculto, inerte ou desabilitado nao recebe foco', () => {
    for (const indisponibilizar of [
        h => h.adicionar.parentElement.removeChild(h.adicionar),
        h => { h.adicionar.hidden = true; },
        h => { h.adicionar.style.display = 'none'; },
        h => { h.adicionar.style.visibility = 'hidden'; },
        h => { h.adicionar.disabled = true; },
        h => { h.adicionar.setAttribute('aria-disabled', 'true'); },
        h => { h.adicionar.parentElement.inert = true; }
    ]) {
        const h = prepararRegressaoFoco(); h.adicionar.click(); indisponibilizar(h);
        h.manager.closeForm();
        assert.equal(h.adicionar.chamadasFoco, 0);
        assert.equal(h.manager.formTrigger, null);
    }
});

test('foco compartilhado: nao interfere em outro dialogo ou foco novo e nao reutiliza acionador antigo', () => {
    for (const outroDialogo of [true, false]) {
        const h = prepararRegressaoFoco(); h.adicionar.click();
        const outro = new PanelNode('button'); h.document.body.appendChild(outro);
        if (outroDialogo) {
            const query = h.document.querySelector.bind(h.document);
            h.document.querySelector = s => s === 'dialog:modal' ? {} : query(s);
        } else h.document.activeElement = outro;
        h.manager.closeForm();
        assert.equal(h.adicionar.chamadasFoco, 0);
        assert.equal(h.manager.formTrigger, null);
    }
    const h = prepararRegressaoFoco(); h.adicionar.click(); h.manager.closeForm();
    h.document.activeElement = h.document.body;
    h.manager.openForm(null);
    assert.equal(h.manager.formTrigger, null);
    h.manager.closeForm();
    assert.equal(h.adicionar.chamadasFoco, 1);
});

function createManager(moduleId, fieldNames, options = {}) {
    const elements = Object.fromEntries(fieldNames.map((name) => [name, {
        value: name === 'tipo' ? (options.tipo || 'despesa') : '',
        checked: false,
        disabled: false
    }]));
    const wrappers = Object.fromEntries(fieldNames.map((name) => [name, {
        hidden: false,
        querySelector() { return null; }
    }]));
    const form = {
        dataset: {}, elements, hidden: true,
        reset() {},
        querySelector(selector) {
            const match = selector.match(/^\[data-field="([^"]+)"\]$/);
            return match ? wrappers[match[1]] || null : { focus() {} };
        },
        scrollIntoView() {}
    };
    const manager = {
        form,
        formTitle: { textContent: '' },
        submitButton: { textContent: '' },
        removeReceiptField: { hidden: true },
        receiptCurrent: { hidden: true, textContent: '' },
        onlyReceipts: false
    };
    if (moduleId === 'financeiro') {
        manager.financeiroReceitaDialog = { open: false, showModal() { this.open = true; } };
    }
    const configuracao = {
        id: moduleId,
        defaults: () => ({ data: '2026-12-06', tipo: options.tipo || 'despesa' }),
        fillForm() {}
    };
    manager.openForm = new Function(
        'manager', 'configuracao', 'atribuirStatus',
        `return (${openFormImplementation});`
    )(manager, configuracao, () => {});
    return manager;
}

const semTipo = ['titulo', 'descricao', 'data', 'horario', 'local', 'concluido', 'prioritario'];
const camposFinanceiros = [
    'tipo', 'titulo', 'descricao', 'valor', 'data', 'pago', 'prioritaria',
    'arquivoComprovante', 'removerComprovante'
];

// Integration boundary: real Estudo module, core panel/form/navigation and CheckData.
// Only the DOM is represented by PanelNode; no study date rule is mocked.
function setupStudyCalendar(initialDate = '2026-12-06') {
    const environment = createCheckDataEnvironment();
    const data = environment.CheckData;
    const events = new PanelNode('window');
    let instant = Date.parse(initialDate + 'T12:00:00Z');
    let nextTimer = 0;
    const timers = new Map();
    // UTC getters model a fixed local test zone; no machine timezone or real clock is consulted.
    class LocalDate extends Date {
        getFullYear() { return this.getUTCFullYear(); }
        getMonth() { return this.getUTCMonth(); }
        getDate() { return this.getUTCDate(); }
        getHours() { return this.getUTCHours(); }
        getMinutes() { return this.getUTCMinutes(); }
        getTimezoneOffset() { return 0; }
    }
    const clockContext = {
        Date: LocalDate,
        CustomEvent: class { constructor(type, options) { this.type=type; this.detail=options.detail; } }
    };
    const clockStart = script.indexOf('function criarRelogioTemporal(deps) {');
    const clockEnd = script.indexOf('\nvar relogioTemporal =', clockStart);
    assert.ok(clockStart >= 0 && clockEnd > clockStart);
    vm.runInNewContext(script.slice(clockStart, clockEnd), clockContext);
    events.CheckClock = clockContext.criarRelogioTemporal({
        obterAgora: () => instant,
        agendar(fn, delay) { const id=++nextTimer; timers.set(id,{fn,delay}); return id; },
        cancelar(id) { timers.delete(id); },
        aoAtualizar(state) { assert.ok(Object.isFrozen(state)); },
        eventTarget: {dispatchEvent(event) { events.dispatch(event.type,event); }}
    });
    events.CheckClock.iniciar();
    const advance = (date, reason = 'visibilidade') => {
        instant = Date.parse(date.includes('T') ? date : date + 'T12:00:00Z');
        return events.CheckClock.atualizar(reason);
    };
    environment.events.push = function (event) {
        Array.prototype.push.call(this, event);
        events.dispatch(event.type, event);
        return this.length;
    };
    const load = file => {
        const context = {module:{exports:{}}};
        vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context);
        return context.module.exports;
    };
    let panel;
    let homeRenders = 0;
    const home = new PanelNode('section','card-estudo');
    const homeList = home.appendChild(new PanelNode('div'));
    const template = homeList.appendChild(new PanelNode('article','estudo-atividade-card'));
    const templateHeader = template.appendChild(new PanelNode('header','estudo-atividade-cabecalho'));
    for (const cls of ['estudo-atividade-icone','estudo-atividade-alfinete']) {
        const icon = templateHeader.appendChild(new PanelNode('span',cls));
        icon.setAttribute('aria-hidden','true');
        const svg = icon.appendChild(new PanelNode('svg'));
        svg.setAttribute('viewBox','0 0 36 36');
        svg.appendChild(new PanelNode('path')).setAttribute('d','M4 8 L18 10 L32 8');
    }
    const homeMonth = home.appendChild(new PanelNode('div','estudo-mes-card'));
    const homeQuery = home.querySelector.bind(home);
    home.querySelector = selector => selector === '#lista-estudo-atividades' ? homeList : homeQuery(selector);
    const app = {
        elemento: (tag, cls, text) => new PanelNode(tag, cls, text),
        criarBotao(text, cls, action) { const n=new PanelNode('button',cls,text); if(action)n.addEventListener('click',action); return n; },
        criarMetrica: (label,value) => new PanelNode('div','',label+value),
        dataISO: () => '2026-12-06', formatarData: value => value,
        limpar(n) { if(n===homeList)homeRenders++; while(n.firstChild)n.removeChild(n.firstChild); }, criarEstadoVazioMobile: () => new PanelNode('div'),
        adicionarEstadoVazioMobile() {}, criarMesSelect: () => new PanelNode('select'),
        abrirModulo() {}, abrirCadastroInicio() {}, criarPainel(config) { panel=createRealPanel(config,data,{criarMesSelect:app.criarMesSelect}); return panel.manager; }
    };
    app.criarMesSelect = productionMonthSelect(() => events.CheckClock.obterEstado().dataLocal);
    const study=load('estudo/painel.js');
    study.configurarDependencias({app,CheckData:data,document:{querySelector:()=>home},eventTarget:events});
    const manager=study.inicializar();
    const navigationDocument=Object.assign(new EventTarget(),{
        body:new PanelNode('body'),querySelector:()=>new PanelNode('button'),readyState:'complete'
    });
    const navigationWindow=Object.assign(new EventTarget(),{
        localStorage:{setItem(){}},
        matchMedia:query=>({matches:query==='(max-width: 652px)'}),
        AbortController,
        CustomEvent,
        CheckApp:{retornoInterface:{retornarInicio(){
            navigationDocument.body.classList.remove('pagina-meus-planos-ativa','meus-planos-prontos');
            navigationWindow.dispatchEvent(new Event('check:inicio-retornado'));
        }}}
    });
    // A geometria pertence ao mobile.js; este fixture representa sua navegação já instalada.
    navigationWindow.addEventListener('check:preparar-meus-planos',()=>{
        navigationDocument.body.classList.add('meus-planos-prontos');
    });
    const start=script.indexOf('function abrirPaginaMeusPlanos(');
    const scopeStart=script.lastIndexOf('var aberturaMeusPlanosPendente;',start);
    assert.ok(start>=0 && scopeStart>=0,'A função depende do estado de abertura do seu escopo');
    const navigationSource=script.slice(scopeStart,matchingBrace(script,script.indexOf('{',start))+1);
    const modulos={estudo:manager};
    app.abrirModulo=new Function('modulos','document','escopo','nomes','atribuirStatus','referenciaNavegacaoFinanceiro',`${navigationSource}\nreturn abrirPaginaMeusPlanos;`)(
        modulos,navigationDocument,navigationWindow,{estudo:'Estudo'},()=>{},'2026-12-06');
    const calendarPanel=new PanelNode('section');
    for(const cls of ['calendario-titulo','calendario-ano','calendario-dias-semana','calendario-dias','seta-anterior','seta-proxima'])calendarPanel.appendChild(new PanelNode('span',cls));
    const calendar=load('calendario/painel.js');
    calendar.configurarDependencias({document:{getElementById:()=>calendarPanel,createElement:tag=>new PanelNode(tag),querySelector:()=>calendarPanel.querySelector('.check-calendario-status')},
        eventTarget:events,obterApp:()=>app,obterCheckData:()=>data,calcularPascoa:()=>new Date(2026,3,5),ehFeriadoNacional:()=>false,salvarPaginaAtiva(){},avisar(){}});
    calendar.prepararGrade(new Date(2026,11,6)); calendar.inicializar();
    app.criarPlanoNaData=date=>calendar.criarPlanoNaData(date);
    const form=manager.form;
    const dates=()=>({inicio:form.elements.dataInicio.value,prazo:form.elements.dataPrazo.value});
    const type=value=>{form.elements.tipo.value=value;form.elements.tipo.dispatch('change');};
    const edit=(name,value,event='input')=>{form.elements[name].value=value;form.elements[name].dispatch(event);};
    const create=(date)=>{
        const grid=calendarPanel.querySelector('.calendario-dias');
        grid.dispatch('click',{target:grid.children.find(n=>n.dataset.date===date)});
        calendarPanel.querySelector('.check-calendario-status').querySelector('button').click();
        const status=calendarPanel.querySelector('.check-calendario-status');
        status.children.find(n=>n.tagName==='LABEL').children.find(n=>n.tagName==='SELECT').value='estudo';
        status.children.find(n=>n.tagName==='BUTTON').click();
    };
    return {app,data,manager,form,dates,type,edit,create,calendarPanel,events,modulos,config:panel.config,
        study,advance,timers,environment,homeList,homeMonth,get homeRenders(){return homeRenders;}};
}

test('Calendário–Estudo: Atividade recebe prazo passado, presente e futuro sem mudar início', () => {
    const h=setupStudyCalendar();
    for(const date of ['2026-12-02','2026-12-06','2026-12-20']) {
        h.create(date);
        assert.deepEqual(h.dates(),{inicio:'2026-12-06',prazo:date});
        assert.equal(h.form.elements.tipo.value,'atividade');
        assert.equal(h.form.hidden,false);
        h.manager.closeForm();
    }
});
test('Calendário–Estudo: abertura explícita como Disciplina recebe início e não inventa prazo', () => {
    const h=setupStudyCalendar();
    for(const date of ['2026-12-02','2026-12-06','2026-12-20']) {
        h.app.abrirModulo('estudo',{abrirFormulario:true,data:date,tipo:'assunto'});
        assert.deepEqual(h.dates(),{inicio:date,prazo:''});
    }
});
test('Calendário–Estudo: troca de tipo transfere apenas a data automática e restaura defaults', () => {
    const h=setupStudyCalendar();
    for(const date of ['2026-12-02','2026-12-06','2026-12-20']) {
        h.create(date);h.type('assunto');assert.deepEqual(h.dates(),{inicio:date,prazo:''});
        h.type('atividade');assert.deepEqual(h.dates(),{inicio:'2026-12-06',prazo:date});
        h.type('assunto');assert.deepEqual(h.dates(),{inicio:date,prazo:''});
        h.manager.closeForm();
    }
});
test('Calendário–Estudo: datas manuais, inclusive vazias ou iguais ao automático, nunca são sobrescritas', () => {
    for(const value of ['', '2026-12-20', '2026-11-01'])for(const event of ['input','change']) {
        const h=setupStudyCalendar();h.create('2026-12-20');
        h.edit('dataPrazo',value,event);h.type('assunto');h.edit('dataInicio',value,event);
        for(const type of ['atividade','assunto','atividade']) { h.type(type);assert.deepEqual(h.dates(),{inicio:value,prazo:value}); }
    }
    const h=setupStudyCalendar();h.create('2026-12-20');
    h.edit('dataInicio','');h.type('assunto');assert.deepEqual(h.dates(),{inicio:'',prazo:''});
    h.type('atividade');assert.deepEqual(h.dates(),{inicio:'',prazo:'2026-12-20'});
});
test('Calendário–Estudo: abertura normal e Cadastrar Assunto preservam os defaults e não ativam contexto', () => {
    const h=setupStudyCalendar();
    for(const options of [{abrirFormulario:true},{abrirFormulario:true,tipo:'assunto'}]) {
        h.app.abrirModulo('estudo',options);assert.deepEqual(h.dates(),{inicio:'2026-12-06',prazo:''});
        h.type('assunto');h.type('atividade');assert.deepEqual(h.dates(),{inicio:'2026-12-06',prazo:''});
    }
    h.manager.openForm(null,h.config.defaults());assert.deepEqual(h.dates(),{inicio:'2026-12-06',prazo:''});
});
test('Calendário–Estudo: edição de registro preserva datas e não herda contexto anterior', () => {
    const h=setupStudyCalendar();h.create('2026-12-20');
    const r=h.data.adicionar('estudo',{titulo:'editar',tipo:'atividade',assunto:'Matemática',dataInicio:'2026-11-01',dataPrazo:'2026-12-10',horasDiarias:1,concluida:false,prioritaria:false});
    h.manager.openForm(r,{dataCalendario:'2026-12-20'});
    h.type('assunto');h.type('atividade');assert.deepEqual(h.dates(),{inicio:r.dataInicio,prazo:r.dataPrazo});
});
test('Calendário–Estudo: cancelar/reabrir limpa contexto e mantém registro único de listeners', () => {
    const h=setupStudyCalendar();
    for(let i=0;i<4;i++) {
        h.create('2026-12-20');h.edit('dataPrazo','');h.manager.closeForm();
        h.app.abrirModulo('estudo',{abrirFormulario:true});h.type('assunto');
        assert.deepEqual(h.dates(),{inicio:'2026-12-06',prazo:''});
        h.manager.closeForm();
    }
    h.create('2026-12-21');assert.equal(h.dates().prazo,'2026-12-21');
    assert.equal(h.form.elements.tipo.listeners.change.length,1);
    assert.equal(h.form.listeners.reset.length,1);
    for(const name of ['dataInicio','dataPrazo'])for(const event of ['input','change'])assert.equal(h.form.elements[name].listeners[event].length,1);
    assert.equal(h.data.listar('estudo').length,0);
});
test('Calendário–Estudo: submit real persiste datas e calendário real reage na data correta', async () => {
    for(const date of ['2026-12-02','2026-12-06','2026-12-20'])for(const tipo of ['atividade','assunto']) {
        const h=setupStudyCalendar();h.create(date);h.type(tipo);
        h.form.elements.titulo.value='Teste '+tipo;h.form.elements.assunto.value='Matemática';
        await h.form.listeners.submit[0]({preventDefault(){}});
        const records=h.data.listar('estudo');assert.equal(records.length,1,h.manager.status.textContent);
        assert.equal(records[0][tipo==='atividade'?'dataPrazo':'dataInicio'],date);
        const cell=h.calendarPanel.querySelector('.calendario-dias').children.find(n=>n.dataset.date===date);
        assert.match(cell.getAttribute('aria-label'),/1 plano\(s\)/);
        assert.equal(h.form.hidden,true);
        assert.equal(Object.hasOwn(records[0],'dataCalendario'),false);
    }
    for (const value of ['', '2026-12-25']) {
        const h=setupStudyCalendar();h.create('2026-12-02');
        h.edit('dataInicio',value);h.edit('dataPrazo',value);h.type('assunto');h.type('atividade');
        h.form.elements.titulo.value='Datas manuais';h.form.elements.assunto.value='Matemática';
        await h.form.listeners.submit[0]({preventDefault(){}});
        const record=h.data.listar('estudo')[0];assert.ok(record,h.manager.status.textContent);
        assert.equal(record.dataInicio,value);assert.equal(record.dataPrazo,value);
    }
});
test('Calendário–Estudo: núcleo mantém opções dos outros módulos e só encaminha data explícita', () => {
    const h=setupStudyCalendar();
    for(const modulo of ['financeiro','rotina','compromisso','lembrete']) {
        let received;
        h.modulos[modulo]={render(){},openForm(r,o){received=o;}};
        h.app.abrirModulo(modulo,{abrirFormulario:true,data:'2026-12-20'});
        assert.deepEqual(received,{data:'2026-12-20'});
    }
    let received;
    h.modulos.estudo={render(){},openForm(r,o){received=o;}};
    h.app.abrirModulo('estudo',{abrirFormulario:true});assert.deepEqual(received,{data:'2026-12-06'});
    h.app.abrirModulo('estudo',{abrirFormulario:true,data:'2026-12-20',tipo:'assunto'});
    assert.deepEqual(received,{data:'2026-12-20',dataCalendario:'2026-12-20',tipo:'assunto'});
});

function setupCommitmentCalendar() {
    const shared=setupStudyCalendar();
    const context={module:{exports:{}}};
    vm.runInNewContext(fs.readFileSync(path.join(ROOT,'compromisso/painel.js'),'utf8'),context);
    const home=new PanelNode('section');
    const today=new PanelNode('div'), yesterday=new PanelNode('div'), pending=new PanelNode('div');
    const header=new PanelNode('header'), icon=header.appendChild(new PanelNode('span','compromisso-calendario-icone'));
    const homeNodes={'#lista-compromissos-hoje':today,'#lista-compromissos-ontem':yesterday,
        '#lista-compromissos-pendentes':pending,'#agenda-compromissos-hoje .compromisso-agenda-cabecalho':header};
    home.querySelector=selector=>homeNodes[selector] || null;
    let panel;
    const app={...shared.app,
        dataISO(date) { return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'); },
        obterFaixaVisualizacao:date=>({inicio:date,fim:date}),
        criarPainel(config) { panel=createRealPanel(config,shared.data);return panel.manager; }
    };
    // Production copies this helper into a local variable; it must not rely on `this`.
    app.dataMaisDias=(date,days)=>{
        const [y,m,d]=date.split('-').map(Number);
        return app.dataISO(new Date(y,m-1,d+days,12));
    };
    const commitment=context.module.exports;
        commitment.configurarDependencias({CheckAgenda:require("../compartilhado/agenda.js"),app,CheckData:shared.data,document:{querySelector:()=>home},eventTarget:shared.events});
    const manager=commitment.inicializar();
    shared.modulos.compromisso=manager;
    let focused=null;
    for(const control of Object.values(manager.form.elements))control.focus=()=>{focused=control;};
    return {...shared,app,manager,form:manager.form,config:panel.config,commitment,today,
        get focused(){return focused;},
        get picker() { return icon.children[0]; },
        createCommitment(date) {
            shared.app.criarPlanoNaData(date);
            const status=shared.calendarPanel.querySelector('.check-calendario-status');
            status.children.find(n=>n.tagName==='LABEL').children.find(n=>n.tagName==='SELECT').value='compromisso';
            status.children.find(n=>n.tagName==='BUTTON').click();
        }};
}

test('Compromisso integrado: abertura sem data após meia-noite não herda referência financeira antiga',()=>{
    const h=setupCommitmentCalendar();
    h.advance('2026-12-07T00:00:00Z');
    h.app.abrirModulo('compromisso',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-12-07');
    assert.equal(h.form.elements.horario.value,'09:00');
});

test('Compromisso integrado: fallback próprio usa data civil e ignora referência financeira antiga', () => {
    const h = setupCommitmentCalendar();

    assert.equal(h.picker, undefined);

    h.advance('2027-01-10');

    h.app.abrirModulo('compromisso', { abrirFormulario: true });

    assert.equal(h.form.elements.data.value, '2027-01-10');
    assert.equal(h.config.defaults().data, '2027-01-10');
    assert.equal(h.form.elements.horario.value, '09:00');
    assert.equal(h.form.elements.local.value, '');
    assert.equal(h.form.elements.concluido.checked, false);
    assert.equal(h.form.elements.prioritario.checked, false);
});
for(const date of ['2026-12-06','2026-12-07','2026-12-20'])
test(`Compromisso integrado: data explícita ${date} prevalece sobre o default e a referência financeira`,()=>{
    const h=setupCommitmentCalendar();h.advance('2026-12-07');
    h.app.abrirModulo('compromisso',{abrirFormulario:true,data:date});
    assert.equal(h.form.elements.data.value,date);
});

test('Compromisso integrado: Calendário real encaminha data explícita e cadastro persiste essa data',async()=>{
    const h=setupCommitmentCalendar();
    h.advance('2026-12-07');h.createCommitment('2026-12-20');
    assert.equal(h.form.elements.data.value,'2026-12-20');
    h.form.elements.titulo.value='Consulta pelo Calendário';
    h.advance('2026-12-08');
    assert.equal(h.form.elements.data.value,'2026-12-20');
    await h.form.listeners.submit[0]({preventDefault(){}});
    const saved=h.data.listar('compromisso');
    assert.equal(saved.length,1,h.manager.status.textContent);
    assert.equal(saved[0].data,'2026-12-20');assert.equal(h.form.hidden,true);
    const cell=h.calendarPanel.querySelector('.calendario-dias').children.find(n=>n.dataset.date==='2026-12-20');
    assert.match(cell.getAttribute('aria-label'),/1 plano\(s\)/);
});

function addCommitment(h, data='2026-12-06', horario='23:59') {
    return h.data.adicionar('compromisso',{titulo:'Consulta',descricao:'Anotação',data,horario,
        local:'Clínica',concluido:false,prioritario:true});
}

test('Compromisso integrado: cadastro aberto mantém campos, nós e foco apesar de renderização temporal',()=>{
    const h=setupCommitmentCalendar();addCommitment(h);
    h.app.abrirModulo('compromisso',{abrirFormulario:true});
    h.form.elements.data.value='2026-12-20';h.form.elements.data.dispatch('input');
    h.form.elements.titulo.value='Rascunho';h.form.elements.titulo.focus();
    const before=formState(h), node=h.form.elements.titulo, focused=h.focused;
    const writes=h.environment.operations.length, storage=h.environment.snapshotStorage();
    let renders=0;const render=h.manager.render;
    h.manager.render=()=>{renders++;return render();};
    h.advance('2026-12-07T00:00:00Z');
    assert.deepEqual(formState(h),before);
    assert.strictEqual(h.form.elements.titulo,node);assert.strictEqual(h.focused,focused);
    assert.equal(renders,1);assert.equal(h.timers.size,1);
    assert.equal(h.environment.operations.length,writes);assert.deepEqual(h.environment.snapshotStorage(),storage);
    h.advance('2026-12-07T00:01:00Z');h.advance('2026-12-07T00:01:00Z','pageshow');
    assert.equal(renders,1);assert.equal(h.timers.size,1);
    h.manager.closeForm();h.app.abrirModulo('compromisso',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-12-07');assert.equal(h.form.elements.titulo.value,'');
});

test('Compromisso integrado: edição aberta mantém contexto e persiste alterações somente no submit',async()=>{
    const h=setupCommitmentCalendar();const record=addCommitment(h,'2026-12-06','12:30');
    h.manager.openForm(record);h.form.elements.descricao.value='Edição em andamento';
    h.form.elements.data.value='2026-12-22';h.form.elements.descricao.focus();
    const before=formState(h), focus=h.focused, writes=h.environment.operations.length;
    h.advance('2026-12-06T12:31:00Z');
    assert.deepEqual(formState(h),before);assert.strictEqual(h.focused,focus);
    assert.equal(h.environment.operations.length,writes);
    assert.equal(h.manager.editingId,record.id);
    await h.form.listeners.submit[0]({preventDefault(){}});
    const saved=h.data.listar('compromisso');
    assert.equal(saved.length,1);assert.equal(saved[0].id,record.id);
    assert.equal(saved[0].data,'2026-12-22');assert.equal(saved[0].descricao,'Edição em andamento');
    h.manager.openForm(saved[0]);h.manager.closeForm();
    h.advance('2026-12-07');h.manager.openForm();
    assert.equal(h.manager.editingId,null);assert.equal(h.form.elements.data.value,'2026-12-07');
});

test('navegação compartilhada: Compromisso, Lembrete e Rotina usam defaults próprios sem alterar Financeiro ou Estudo',()=>{
    const h=setupStudyCalendar();h.advance('2026-12-07');
    for(const modulo of ['financeiro','estudo','rotina','lembrete','compromisso']) {
        let options, receiptState;
        const manager={render(){},openForm(record,value){options=value;receiptState=this.onlyReceipts;}};
        h.modulos[modulo]=manager;
        h.app.abrirModulo(modulo,{abrirFormulario:true});
        assert.deepEqual(options,['compromisso','lembrete','rotina'].includes(modulo)?{}:{data:'2026-12-06'});
        h.app.abrirModulo(modulo,{abrirFormulario:true,data:'2026-12-20'});
        assert.deepEqual(options,modulo==='estudo'?{data:'2026-12-20',dataCalendario:'2026-12-20'}:{data:'2026-12-20'});
        if(modulo==='financeiro') {
            h.app.abrirModulo(modulo,{abrirFormulario:true,tipo:'receita',comprovantes:true});
            assert.deepEqual(options,{data:'2026-12-06',tipo:'receita'});assert.equal(receiptState,true);
        }
    }
});

function setupReminderCalendar({ mobile = false } = {}) {
    const shared=setupStudyCalendar();
    const context={module:{exports:{}}};
    vm.runInNewContext(fs.readFileSync(path.join(ROOT,'lembrete/painel.js'),'utf8'),context);
        const home=new PanelNode('section');
    let panel, focused=null;
    const app={...shared.app,
        dataISO(date) {return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');},
        obterFaixaVisualizacao:date=>({inicio:date,fim:date}),
        criarPainel(config){panel=createRealPanel(config,shared.data);return panel.manager;}
    };
    app.dataMaisDias=(date,days)=>{const [y,m,d]=date.split('-').map(Number);return app.dataISO(new Date(y,m-1,d+days,12));};
    app.dataInicioSemana=date=>{const [y,m,d]=date.split('-').map(Number);return app.dataMaisDias(date,-new Date(y,m-1,d,12).getDay());};
        shared.events.matchMedia = query => ({
        matches: mobile && query === '(max-width: 999px)'
    });

    const reminder=context.module.exports;
        reminder.configurarDependencias({CheckAgenda:require("../compartilhado/agenda.js"),app,CheckData:shared.data,document:{querySelector:()=>home},eventTarget:shared.events});
    const manager=reminder.inicializar();shared.modulos.lembrete=manager;
    for(const control of Object.values(manager.form.elements))control.focus=()=>{focused=control;};
    return {...shared,app,manager,form:manager.form,config:panel.config,
                get focused(){return focused;},
        createReminder(date){
            shared.app.criarPlanoNaData(date);
            const status=shared.calendarPanel.querySelector('.check-calendario-status');
            status.children.find(n=>n.tagName==='LABEL').children.find(n=>n.tagName==='SELECT').value='lembrete';
            status.children.find(n=>n.tagName==='BUTTON').click();
        }};
}

test('Lembrete integrado: sem data explícita após virada não herda referência financeira antiga',()=>{
    const h=setupReminderCalendar();h.advance('2026-12-07T00:00:00Z');
    h.app.abrirModulo('lembrete',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-12-07');
});

test('Lembrete integrado: mobile preserva data atual e filtro mensal independente', () => {
    const h = setupReminderCalendar({ mobile: true });

    h.advance('2026-12-07');

    h.app.abrirModulo('lembrete', {
        abrirFormulario: true
    });

    assert.equal(h.form.elements.data.value, '2026-12-07');
    assert.equal(h.form.elements.horario.value, '09:00');
    assert.equal(h.form.elements.concluido.checked, false);

    h.manager.filterSelect.value = '2026-11';
    h.manager.filterSelect.dispatch('change');

    h.advance('2027-01-01');

    assert.equal(h.manager.filter, '2026-11');
    assert.equal(h.manager.filterSelect.value, '2026-11');

    assert.equal(h.form.elements.data.value, '2026-12-07');

    h.manager.closeForm();

    h.app.abrirModulo('lembrete', {
        abrirFormulario: true
    });

    assert.equal(h.form.elements.data.value, '2027-01-01');
    assert.equal(h.manager.filter, '2026-11');
});

for(const date of ['2026-12-06','2026-12-07','2026-12-20'])
test(`Lembrete integrado: data explícita ${date} é preservada`,()=>{
    const h=setupReminderCalendar();h.advance('2026-12-07');
    h.app.abrirModulo('lembrete',{abrirFormulario:true,data:date});
    assert.equal(h.form.elements.data.value,date);
});

function addReminder(h, horario='23:59') {
    return h.data.adicionar('lembrete',{titulo:'Lembrete',descricao:'Detalhes',data:'2026-12-06',horario,concluido:false});
}

test('Lembrete integrado: formulário de cadastro sobrevive à virada e cancelar/reabrir atualiza default',()=>{
    const h=setupReminderCalendar();addReminder(h);
    h.app.abrirModulo('lembrete',{abrirFormulario:true});
    h.form.elements.data.value='2026-12-20';h.form.elements.data.dispatch('input');
    h.form.elements.titulo.value='Rascunho';h.form.elements.titulo.focus();
    const before=formState(h), focused=h.focused, control=h.form.elements.titulo;
    const writes=h.environment.operations.length, storage=h.environment.snapshotStorage();
    let renders=0;const render=h.manager.render;
    h.manager.render=()=>{renders++;return render();};
    h.advance('2026-12-07T00:00:00Z','visibilidade');
    assert.deepEqual(formState(h),before);assert.strictEqual(h.focused,focused);assert.strictEqual(h.form.elements.titulo,control);
    assert.equal(renders,1);assert.equal(h.timers.size,1);
    h.advance('2026-12-07T00:01:00Z');h.advance('2026-12-07T00:01:00Z','pageshow');
    assert.equal(renders,1);assert.equal(h.timers.size,1);
    assert.equal(h.environment.operations.length,writes);assert.deepEqual(h.environment.snapshotStorage(),storage);
    h.manager.closeForm();h.app.abrirModulo('lembrete',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-12-07');assert.equal(h.form.elements.titulo.value,'');
});

test('Lembrete integrado: edição aberta durante a virada mantém identidade, foco e valores até salvar',async()=>{
    const h=setupReminderCalendar();const record=addReminder(h);
    h.manager.openForm(record);h.form.elements.descricao.value='Editando';
    h.form.elements.data.value='2026-12-22';h.form.elements.descricao.focus();
    const before=formState(h), focus=h.focused, writes=h.environment.operations.length;
    h.advance('2026-12-07T00:00:00Z');
    assert.deepEqual(formState(h),before);assert.strictEqual(h.focused,focus);assert.equal(h.environment.operations.length,writes);
    await h.form.listeners.submit[0]({preventDefault(){}});
    const saved=h.data.listar('lembrete');assert.equal(saved.length,1,h.manager.status.textContent);
    assert.equal(saved[0].id,record.id);assert.equal(saved[0].data,'2026-12-22');assert.equal(saved[0].descricao,'Editando');
    h.manager.openForm(saved[0]);h.manager.closeForm();h.manager.openForm();
    assert.equal(h.manager.editingId,null);assert.equal(h.form.elements.data.value,'2026-12-07');
});

test('Lembrete integrado: Calendário real preserva data explícita durante virada e cadastro',async()=>{
    const h=setupReminderCalendar();h.createReminder('2026-12-20');
    assert.equal(h.form.elements.data.value,'2026-12-20');h.form.elements.titulo.value='Calendário';
    h.advance('2026-12-07');assert.equal(h.form.elements.data.value,'2026-12-20');
    await h.form.listeners.submit[0]({preventDefault(){}});
    const saved=h.data.listar('lembrete');assert.equal(saved.length,1,h.manager.status.textContent);
    assert.equal(saved[0].data,'2026-12-20');assert.equal(h.form.hidden,true);
    const cell=h.calendarPanel.querySelector('.calendario-dias').children.find(n=>n.dataset.date==='2026-12-20');
    assert.match(cell.getAttribute('aria-label'),/1 plano\(s\)/);
});

function setupRoutineCalendar() {
    const shared=setupStudyCalendar();
    const context={module:{exports:{}}};
    vm.runInNewContext(fs.readFileSync(path.join(ROOT,'rotina/painel.js'),'utf8'),context);
    const home=new PanelNode('section');
    const header=new PanelNode('header','rotina-agenda-cabecalho');
    const tomorrowHeader=new PanelNode('header','rotina-agenda-cabecalho');
    const icon=header.appendChild(new PanelNode('span','rotina-agenda-icone'));
    const tomorrowIcon=tomorrowHeader.appendChild(new PanelNode('span','rotina-agenda-icone'));
    const title=header.appendChild(new PanelNode('h3'));
    const tomorrowTitle=tomorrowHeader.appendChild(new PanelNode('h3'));
    const today=new PanelNode('div'), tomorrow=new PanelNode('div'), pending=new PanelNode('div');
    today.id='lista-agenda-hoje';tomorrow.id='lista-agenda-ontem';pending.id='lista-pendencias-rotina';
    const nodes={'.rotina-agenda-hoje .rotina-agenda-cabecalho':header,
        '.rotina-agenda-ontem .rotina-agenda-cabecalho':tomorrowHeader,
        '.rotina-agenda-hoje .rotina-agenda-cabecalho h3':title,
        '.rotina-agenda-ontem .rotina-agenda-cabecalho h3':tomorrowTitle,
        '#lista-agenda-hoje':today,'#lista-agenda-ontem':tomorrow,'#lista-pendencias-rotina':pending};
    home.querySelector=selector=>nodes[selector] || null;
    const periods=['Manhã','Tarde','Noite'].map(text=>{
        const node=new PanelNode('div');node.appendChild(new PanelNode('h3','',text));return node;
    });
    home.querySelectorAll=selector=>selector==='.rotina-periodo-card'?periods:[];
    let panel,focused=null;
    const app={...shared.app,
        dataISO(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');},
        criarPainel(config){panel=createRealPanel(config,shared.data);return panel.manager;}
    };
    app.dataMaisDias=(date,days)=>{const [y,m,d]=date.split('-').map(Number);return app.dataISO(new Date(y,m-1,d+days,12));};
    const routine=context.module.exports;
    routine.configurarDependencias({app,CheckData:shared.data,document:{querySelector:()=>home},eventTarget:shared.events,
        confirm(){assert.fail('Tempo não pode pedir confirmação diária.');}});
    const manager=routine.inicializar();shared.modulos.rotina=manager;
    for(const control of Object.values(manager.form.elements))control.focus=()=>{focused=control;};
    return {...shared,app,manager,form:manager.form,config:panel.config,periods,today,tomorrow,pending,
        get focused(){return focused;},
        select(date){icon.children[0].value=date;icon.children[0].dispatch('change');},
        selectTomorrow(date){tomorrowIcon.children[0].value=date;tomorrowIcon.children[0].dispatch('change');},
        get todayDate(){return icon.children[0].value;},
        get tomorrowDate(){return tomorrowIcon.children[0].value;},
        todayReturn:header.querySelector('.rotina-agenda-retorno'),
        tomorrowReturn:tomorrowHeader.querySelector('.rotina-agenda-retorno'),
        createRoutine(date){
            shared.app.criarPlanoNaData(date);
            const status=shared.calendarPanel.querySelector('.check-calendario-status');
            status.children.find(n=>n.tagName==='LABEL').children.find(n=>n.tagName==='SELECT').value='rotina';
            status.children.find(n=>n.tagName==='BUTTON').click();
        }};
}

test('Rotina integrada: abertura sem data após virada não herda fallback financeiro antigo',()=>{
    const h=setupRoutineCalendar();h.advance('2026-12-07T00:00:00Z');
    h.app.abrirModulo('rotina',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-12-07');
});

test('Rotina integrada: abertura normal preserva consulta manual, mês e filtro, sem período no formulário',()=>{
    const h=setupRoutineCalendar();h.select('2026-11-15');h.periods[2].click();
    h.advance('2026-12-07T12:00:00Z');
    h.app.abrirModulo('rotina',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-11-15');assert.equal(h.form.elements.periodo,undefined);
    assert.equal(h.periods[2].getAttribute('aria-pressed'),'true');
    assert.equal(h.form.elements.horario.value,'09:00');assert.equal(h.form.elements.concluida.checked,false);
    assert.equal(h.manager.filter,'2026-11');assert.equal(h.manager.filterSelect.value,'2026-11');
    h.manager.closeForm();h.manager.filterSelect.value='2026-10';h.manager.filterSelect.dispatch('change');
    h.advance('2027-01-01');h.app.abrirModulo('rotina',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-10-01');assert.equal(h.form.elements.periodo,undefined);
    assert.equal(h.periods[2].getAttribute('aria-pressed'),'true');
    assert.equal(h.manager.filter,'2026-10');
});

for(const date of ['2026-12-06','2026-12-07','2026-12-20'])
test(`Rotina integrada: data explícita ${date} prevalece sobre default e fallback financeiro`,()=>{
    const h=setupRoutineCalendar();h.advance('2026-12-07');
    h.app.abrirModulo('rotina',{abrirFormulario:true,data:date});
    assert.equal(h.form.elements.data.value,date);
    h.advance('2026-12-08');assert.equal(h.form.elements.data.value,date);
});

function addRoutine(h, overrides={}) {
    return h.data.adicionar('rotina',{titulo:'Caminhada',descricao:'Histórico',data:'2026-12-06',
        horario:'23:59',concluida:false,...overrides});
}

test('Rotina integrada: confirmações, histórico e instâncias repetidas ficam intactos em notificações temporais',()=>{
    const h=setupRoutineCalendar();
    for(const [data,concluida] of [['2026-12-05',true],['2026-12-06',false],['2026-12-07',false]])
        addRoutine(h,{data,concluida});
    const confirmations={'2026-12-05':{concluida:true,pendencias:false},'2026-12-06':{concluida:true,pendencias:true}};
    h.data.definirMetadado('rotina','dias-concluidos',confirmations);
    const storage=h.environment.snapshotStorage(), operations=h.environment.operations.length;
    const records=JSON.stringify(h.data.listar('rotina'));
    for(const instant of ['2026-12-07T00:00:00Z','2027-01-01T00:00:00Z','2028-02-29T00:00:00Z','2026-12-06T12:00:00Z']) {
        h.advance(instant,'visibilidade');
        assert.deepEqual(h.environment.snapshotStorage(),storage);
        assert.equal(h.environment.operations.length,operations);
        assert.equal(JSON.stringify(h.data.listar('rotina')),records);
        assert.equal(JSON.stringify(h.data.obterMetadado('rotina','dias-concluidos')),JSON.stringify(confirmations));
        assert.equal(h.timers.size,1);
    }
});

test('Rotina integrada: cadastro aberto preserva campos, foco e filtro durante virada e retomadas',()=>{
    const h=setupRoutineCalendar();addRoutine(h);h.periods[2].click();
    h.app.abrirModulo('rotina',{abrirFormulario:true});
    h.form.elements.titulo.value='Rascunho';h.form.elements.data.value='2026-12-20';
    h.form.elements.horario.value='15:15';h.form.elements.data.dispatch('input');
    assert.equal(h.form.elements.periodo,undefined);
    h.form.elements.titulo.focus();
    const before=formState(h), node=h.form.elements.titulo, focus=h.focused;
    const storage=h.environment.snapshotStorage(), writes=h.environment.operations.length;
    const count=h.pending.children[0];
    assert.equal(h.pending.children.filter(n=>n.dataset.recordId).length,0,
        'Uma tarefa futura não é pendência.');
    assert.equal(count.getAttribute('data-rotina-modelo'),'true');
    let renders=0;const render=h.manager.render;
    h.manager.render=()=>{renders++;return render();};
    h.advance('2026-12-07T00:00:00Z','visibilidade');
    assert.deepEqual(formState(h),before);assert.strictEqual(h.form.elements.titulo,node);assert.strictEqual(h.focused,focus);
    assert.notStrictEqual(h.pending.children[0],count);
    const after=h.pending.children[0];
    assert.equal(after.dataset.recordId,h.data.listar('rotina')[0].id);
    assert.equal(h.periods[2].getAttribute('aria-pressed'),'true');
    h.advance('2026-12-07T00:01:00Z');h.advance('2026-12-07T00:01:00Z','pageshow');
    assert.strictEqual(h.pending.children[0],after);assert.equal(renders,0);
    assert.equal(h.timers.size,1);assert.equal(h.environment.operations.length,writes);assert.deepEqual(h.environment.snapshotStorage(),storage);
    h.manager.closeForm();h.app.abrirModulo('rotina',{abrirFormulario:true});
    assert.equal(h.form.elements.data.value,'2026-12-07');assert.equal(h.form.elements.periodo,undefined);
    assert.equal(h.periods[2].getAttribute('aria-pressed'),'true');
    assert.equal(h.form.elements.horario.value,'09:00');assert.equal(h.form.elements.titulo.value,'');
});

test('Rotina integrada: novas aberturas preservam horário padrão e classificação ocorre no submit',async()=>{
    const h=setupRoutineCalendar();
    h.advance('2026-12-06T11:59:00Z');h.app.abrirModulo('rotina',{abrirFormulario:true});
    assert.equal(h.form.elements.periodo,undefined);
    h.form.elements.horario.value='08:45';
    for(const instant of ['2026-12-06T12:00:00Z','2026-12-06T18:00:00Z']) {
        const before=formState(h);h.advance(instant);
        assert.deepEqual(formState(h),before);
        assert.equal(h.config.defaults().periodo,undefined);
        assert.equal(h.config.defaults().horario,'09:00');
        h.manager.closeForm();h.app.abrirModulo('rotina',{abrirFormulario:true});
        assert.equal(h.form.elements.periodo,undefined);
        assert.equal(h.form.elements.horario.value,'09:00');
    }
    h.periods[2].click();
    h.form.elements.titulo.value='Horário padrão';
    await h.form.listeners.submit[0]({preventDefault(){}});
    const first=h.data.listar('rotina')[0];
    assert.ok(first,h.manager.status.textContent);
    assert.equal(first.horario,'09:00');assert.equal(first.periodo,'manha');
    h.manager.openForm(null,{data:'2026-12-01',horario:'14:45'});
    h.form.elements.titulo.value='Horário explícito';
    h.advance('2026-12-07');
    assert.equal(h.form.elements.periodo,undefined);assert.equal(h.form.elements.data.value,'2026-12-01');
    assert.equal(h.form.elements.horario.value,'14:45');
    await h.form.listeners.submit[0]({preventDefault(){}});
    const records=h.data.listar('rotina');
    assert.equal(records.length,2,h.manager.status.textContent);
    assert.equal(records.find(r=>r.titulo==='Horário explícito').periodo,'tarde');
});

test('Rotina integrada: edição na virada mantém identidade e dados, e só salva por submit explícito',async()=>{
    const h=setupRoutineCalendar();const record=addRoutine(h,{horario:'09:00'});h.manager.openForm(record);
    assert.equal(record.periodo,'manha');assert.equal(h.form.elements.periodo,undefined);
    h.form.elements.descricao.value='Editando';h.form.elements.data.value='2026-12-22';
    h.form.elements.horario.value='20:00';h.form.elements.descricao.focus();
    const before=formState(h), focus=h.focused, writes=h.environment.operations.length;
    h.advance('2026-12-07T00:00:00Z');
    assert.deepEqual(formState(h),before);assert.strictEqual(h.focused,focus);assert.equal(h.environment.operations.length,writes);
    await h.form.listeners.submit[0]({preventDefault(){}});
    const saved=h.data.listar('rotina');assert.equal(saved.length,1,h.manager.status.textContent);
    assert.equal(saved[0].id,record.id);assert.equal(saved[0].data,'2026-12-22');
    assert.equal(saved[0].horario,'20:00');assert.equal(saved[0].periodo,'noite');assert.equal(saved[0].descricao,'Editando');
    h.manager.openForm(saved[0]);h.manager.closeForm();h.manager.openForm();
    assert.equal(h.manager.editingId,null);assert.equal(h.form.elements.data.value,'2026-12-07');
});

test('Rotina integrada: Calendário real encaminha data explícita, preservada até o cadastro',async()=>{
    const h=setupRoutineCalendar();h.periods[1].click();h.createRoutine('2026-12-20');
    assert.equal(h.form.elements.data.value,'2026-12-20');assert.equal(h.form.elements.periodo,undefined);
    assert.equal(h.periods[1].getAttribute('aria-pressed'),'true');
    h.form.elements.horario.value='14:00';
    h.form.elements.titulo.value='Calendário';h.advance('2026-12-07');
    assert.equal(h.form.elements.data.value,'2026-12-20');
    await h.form.listeners.submit[0]({preventDefault(){}});
    const saved=h.data.listar('rotina');assert.equal(saved.length,1,h.manager.status.textContent);
    assert.equal(saved[0].data,'2026-12-20');assert.equal(saved[0].periodo,'tarde');assert.equal(h.form.hidden,true);
    const cell=h.calendarPanel.querySelector('.calendario-dias').children.find(n=>n.dataset.date==='2026-12-20');
    assert.match(cell.getAttribute('aria-label'),/1 plano\(s\)/);
});

function addStudy(h, overrides = {}) {
    return h.data.adicionar('estudo', {titulo:'Atividade',tipo:'atividade',assunto:'Matemática',
        dataInicio:'2026-12-01',dataPrazo:'2026-12-06',horasDiarias:0,dias:[],concluida:false,prioritaria:false,...overrides});
}

for (const [name, setup] of [['Estudo', setupStudyCalendar], ['Lembrete', setupReminderCalendar], ['Rotina', setupRoutineCalendar]]) {
    test(`regressão AT-01.9: ${name} renova competências após salto longo e preserva consulta manual e edição`, () => {
        const h = setup();
        const select = h.manager.filterSelect;
        const record = name === 'Estudo' ? addStudy(h) : name === 'Lembrete' ? addReminder(h) : addRoutine(h);
        const before = h.environment.snapshotStorage(), writes = h.environment.operations.length;
        h.manager.openForm(record);
        h.form.elements.titulo.value = 'Rascunho preservado';
        const form = h.form, nodes = Array.from(form.children), state = formState(h);
        h.advance('2035-05-10');
        assert.equal(h.manager.filter, '2035-05');
        assert.equal(select.value, '2035-05');
        assert.equal(select.options.length, 73);
        assert.ok(select.options.some(n => n.value === '2035-05'));
        assert.equal(h.manager.filterSelect, select);
        assert.equal(h.form, form);
        assert.deepEqual(form.children, nodes);
        assert.deepEqual(formState(h), state);
        assert.equal(h.manager.editingId, record.id);
        select.value = '2035-05'; select.dispatch('change');
        assert.equal(h.manager.filter, '2035-05');
        h.advance('2045-06-11');
        assert.equal(h.manager.filter, '2035-05');
        assert.equal(select.value, '2035-05');
        assert.equal(select.options.length, 74);
        assert.equal(select.options.filter(n => n.value === '2035-05').length, 1);
        assert.equal(select.listeners.change.length, 1);
        assert.deepEqual(formState(h), state);
        assert.equal(h.environment.operations.length, writes);
        assert.deepEqual(h.environment.snapshotStorage(), before);
        assert.equal(h.timers.size, 1);
        if (name === 'Estudo') {
            const home = h.homeMonth.children[0];
            assert.equal(home.value, select.value);
            home.value = '2045-06'; home.dispatch('change');
            assert.equal(select.value, '2045-06');
            h.advance('2045-07-01');
            assert.equal(select.value, '2045-06');
        }
    });
}

for (const [name, setup] of [['Estudo', setupStudyCalendar], ['Lembrete', setupReminderCalendar]]) {
    test(`regressão AT-01.9: ${name} acompanha ano, bissexto e retrocesso somente enquanto automático`, () => {
        const h = setup();
        const select = h.manager.filterSelect;
        const before = h.environment.snapshotStorage(), writes = h.environment.operations.length;
        assert.equal(h.manager.intencaoConsultaMensal, 'automatica');
        for (const date of ['2026-12-31', '2027-01-01', '2028-02-28', '2028-02-29', '2028-03-01', '2026-11-03']) {
            h.advance(date);
            assert.equal(h.manager.filter, date.slice(0, 7));
            assert.equal(select.value, date.slice(0, 7));
            assert.ok(select.options.some(n => n.value === select.value));
        }
        select.value = '2026-11'; select.dispatch('change');
        assert.equal(h.manager.intencaoConsultaMensal, 'manual');
        h.advance('2027-01-01');
        assert.equal(select.value, '2026-11');
        assert.equal(h.manager.filter, '2026-11');
        assert.equal(h.environment.operations.length, writes);
        assert.deepEqual(h.environment.snapshotStorage(), before);
    });
}

function studyState(h, record) {
    return h.manager.list.children.find(node => node.dataset.recordId === record.id)
        .querySelector('.check-record-state').textContent;
}

function formState(h) {
    return {hidden:h.form.hidden,editingId:h.manager.editingId,
        fields:Object.fromEntries(Object.entries(h.form.elements).map(([name,node]) =>
            [name,{value:node.value,checked:node.checked,disabled:node.disabled}]))};
}

test('Estudo temporal: inicialização posterior lê o snapshot e não duplica assinaturas ao reinicializar', () => {
    const h=setupStudyCalendar('2027-01-02');
    assert.equal(h.config.defaults().dataInicio,'2027-01-02');
    h.manager.openForm();
    assert.equal(h.dates().inicio,'2027-01-02');
    const listeners=h.events.listeners['check:tempo-alterado'].length;
    const homeRenders=h.homeRenders;
    assert.strictEqual(h.study.inicializar(),h.manager);
    assert.equal(h.events.listeners['check:tempo-alterado'].length,listeners);
    assert.equal(h.homeRenders,homeRenders);
    assert.equal(h.timers.size,1);
});

test('Estudo temporal: meia-noite reclassifica prazos estritos, preserva concluídas, disciplinas e progresso', () => {
    const h=setupStudyCalendar();
    const records=[addStudy(h,{dataPrazo:'2026-12-05',dias:[0]}),addStudy(h,{dias:[0]}),
        addStudy(h,{dataPrazo:'2026-12-07',dias:[0]}),addStudy(h,{concluida:true,dias:[0]}),
        addStudy(h,{tipo:'assunto',dias:[0]})];
    h.manager.render();
    assert.deepEqual(records.map(r=>studyState(h,r)),['Atrasada','Pendente','Pendente','Concluída','Disciplina']);
    const summary=h.manager.summary.children.map(n=>n.textContent);
    const storage=h.environment.snapshotStorage();
    const writes=h.environment.operations.length;
    h.advance('2026-12-06T23:59:00Z');
    assert.equal(studyState(h,records[1]),'Pendente');
    h.advance('2026-12-07T00:00:00Z','minuto');
    assert.deepEqual(records.map(r=>studyState(h,r)),['Atrasada','Atrasada','Pendente','Concluída','Disciplina']);
    assert.deepEqual(h.manager.summary.children.map(n=>n.textContent),summary);
    const homeStates=h.homeList.children.map(node=>node.querySelector('.estudo-atividade-pendencias').querySelector('strong').textContent);
    assert.deepEqual(homeStates,['DOM','DOM','DOM','','']);
    assert.deepEqual(h.environment.snapshotStorage(),storage);
    assert.equal(h.environment.operations.length,writes);
});

for (const [name,initial,next] of [
    ['mês','2026-11-30','2026-12-01'],
    ['ano','2026-12-31','2027-01-01'],
    ['entrada no dia bissexto','2028-02-28','2028-02-29'],
    ['saída do dia bissexto','2028-02-29','2028-03-01'],
    ['salto de vários dias','2026-12-06','2027-02-10'],
    ['retrocesso do dispositivo','2026-12-06','2026-12-03']
]) test(`Estudo temporal: ${name} atualiza sem perder o filtro ou gravar dados`, () => {
    const h=setupStudyCalendar(initial);
    const record=addStudy(h,{dataInicio:initial,dataPrazo:initial});
    h.manager.filterSelect.value=initial.slice(0,7);h.manager.filterSelect.dispatch('change');
    const filter=h.manager.filter;
    const storage=h.environment.snapshotStorage(), writes=h.environment.operations.length;
    let renders=0;
    const render=h.manager.render;
    h.manager.render=()=>{renders++;return render();};
    const homes=h.homeRenders;
    h.advance(next);
    assert.equal(studyState(h,record),next > initial ? 'Atrasada' : 'Pendente');
    assert.equal(h.config.defaults().dataInicio,next);
    assert.equal(h.manager.filter,filter);
    assert.equal(h.manager.filterSelect.value,filter);
    assert.equal(renders,1);assert.equal(h.homeRenders,homes+1);
    assert.equal(h.timers.size,1);
    assert.equal(h.environment.operations.length,writes);
    assert.deepEqual(h.environment.snapshotStorage(),storage);
});

test('Estudo temporal: minutos e retomadas repetidas não renderizam; notificação diária duplicada é idempotente', () => {
    const h=setupStudyCalendar();
    let renders=0,notifications=0;
    const render=h.manager.render;
    h.manager.render=()=>{renders++;return render();};
    h.events.addEventListener('check:tempo-alterado',()=>notifications++);
    const homes=h.homeRenders, writes=h.environment.operations.length;
    h.advance('2026-12-06T12:01:00Z','minuto');
    for(let i=0;i<3;i++)h.advance('2026-12-06T12:01:00Z','pageshow');
    assert.equal(notifications,1);assert.equal(renders,0);assert.equal(h.homeRenders,homes);
    const state=h.advance('2026-12-09T09:00:00Z','visibilidade');
    assert.equal(notifications,2);assert.equal(renders,1);assert.equal(h.homeRenders,homes+1);
    h.events.dispatch('check:tempo-alterado',{detail:state});
    for(let i=0;i<3;i++)h.advance('2026-12-09T09:00:00Z','pageshow');
    assert.equal(notifications,3);assert.equal(renders,1);assert.equal(h.homeRenders,homes+1);
    assert.equal(h.environment.operations.length,writes);assert.equal(h.timers.size,1);
});

test('Estudo temporal: cadastro aberto e datas manuais são preservados; cancelar e reabrir usa o novo dia', () => {
    const h=setupStudyCalendar();
    h.app.abrirModulo('estudo',{abrirFormulario:true});
    h.edit('titulo','Rascunho');h.edit('dataPrazo','2026-12-20');
    const before=formState(h);
    h.advance('2026-12-07');
    assert.deepEqual(formState(h),before);
    h.manager.closeForm();h.app.abrirModulo('estudo',{abrirFormulario:true});
    assert.deepEqual(h.dates(),{inicio:'2026-12-07',prazo:''});
    assert.equal(h.form.elements.titulo.value,'');
    h.type('assunto');h.type('atividade');
    assert.deepEqual(h.dates(),{inicio:'2026-12-07',prazo:''});
});

test('Estudo temporal: edição aberta mantém identidade, campos e datas e persiste apenas no submit', async () => {
    const h=setupStudyCalendar();
    const record=addStudy(h);
    h.manager.openForm(record);
    h.edit('titulo','Edição em andamento');h.edit('dataInicio','2026-11-15');
    const before=formState(h), writes=h.environment.operations.length;
    h.advance('2026-12-07');
    assert.deepEqual(formState(h),before);
    assert.equal(h.environment.operations.length,writes);
    await h.form.listeners.submit[0]({preventDefault(){}});
    const saved=h.data.listar('estudo');
    assert.equal(saved.length,1);assert.equal(saved[0].id,record.id);
    assert.equal(saved[0].titulo,'Edição em andamento');
    assert.equal(saved[0].dataInicio,'2026-11-15');assert.equal(saved[0].dataPrazo,record.dataPrazo);
});

test('Estudo temporal: contexto do Calendário atravessa a virada, alternância e cadastro sem adotar o dia real', async () => {
    for(const tipo of ['atividade','assunto']) {
        const h=setupStudyCalendar();h.create('2026-12-20');
        const before=formState(h);
        h.advance('2026-12-07');assert.deepEqual(formState(h),before);
        h.type('assunto');assert.deepEqual(h.dates(),{inicio:'2026-12-20',prazo:''});
        h.type('atividade');assert.deepEqual(h.dates(),{inicio:'2026-12-06',prazo:'2026-12-20'});
        h.type(tipo);h.edit('titulo','Do Calendário');h.edit('assunto','Matemática');
        await h.form.listeners.submit[0]({preventDefault(){}});
        const saved=h.data.listar('estudo')[0];
        assert.equal(saved[tipo==='assunto'?'dataInicio':'dataPrazo'],'2026-12-20');
        assert.equal(Object.hasOwn(saved,'dataCalendario'),false);
        h.manager.closeForm();h.app.abrirModulo('estudo',{abrirFormulario:true});
        assert.deepEqual(h.dates(),{inicio:'2026-12-07',prazo:''});
    }
});

test('Estudo temporal: datas manuais vazias ou iguais ao contexto não são restauradas após a virada', () => {
    for(const value of ['', '2026-12-20', '2026-11-01']) {
        const h=setupStudyCalendar();h.create('2026-12-20');
        h.edit('dataPrazo',value);h.type('assunto');h.edit('dataInicio',value,'change');
        h.advance('2026-12-07');
        for(const tipo of ['atividade','assunto','atividade']) {
            h.type(tipo);assert.deepEqual(h.dates(),{inicio:value,prazo:value});
        }
    }
});

for (const modulo of ['compromisso', 'rotina', 'lembrete']) {
    test(`manager.openForm abre o formulário ${modulo} sem campo tipo`, () => {
        const manager = createManager(modulo, semTipo);
        assert.doesNotThrow(() => manager.openForm(null, {}));
        assert.equal(manager.form.hidden, false);
        assert.equal(manager.form.elements.tipo, undefined);
    });
}

test('manager.openForm não aplica a regra financeira ao campo tipo do Estudo', () => {
    const manager = createManager('estudo', ['tipo', 'titulo', 'descricao']);
    manager.form.elements.tipo.disabled = false;
    assert.doesNotThrow(() => manager.openForm(null, { tipo: 'atividade' }));
    assert.equal(manager.form.elements.tipo.disabled, false);
});

test('manager.openForm mantém o tipo desabilitado para receita extra financeira', () => {
    const manager = createManager('financeiro', camposFinanceiros);
    manager.openForm(null, { receitaExtra: true });
    assert.equal(manager.form.elements.tipo.disabled, true);
});

test('manager.openForm mantém o tipo habilitado no formulário financeiro normal', () => {
    const manager = createManager('financeiro', camposFinanceiros);
    manager.form.elements.tipo.disabled = true;
    manager.openForm(null, { receitaExtra: false });
    assert.equal(Boolean(manager.form.elements.tipo.disabled), false);
});

test('reabrir o formulário financeiro após receita extra reabilita o tipo', () => {
    const manager = createManager('financeiro', camposFinanceiros);
    manager.openForm(null, { receitaExtra: true });
    assert.equal(manager.form.elements.tipo.disabled, true);
    manager.openForm(null, { receitaExtra: false });
    assert.equal(Boolean(manager.form.elements.tipo.disabled), false);
});

const nonFinancialPanels = [
    {
        id: 'estudo',
        fields: [{ name: 'tipo', label: 'Tipo', type: 'select' }, { name: 'titulo', label: 'Título', type: 'text' }],
        defaults: { tipo: 'atividade', titulo: '' },
        fill(form, data) { form.elements.tipo.value = data.tipo; form.elements.titulo.value = data.titulo; },
        field: 'tipo', expected: 'atividade'
    },
    {
        id: 'compromisso',
        fields: [{ name: 'titulo', label: 'Título', type: 'text' }, { name: 'horario', label: 'Horário', type: 'time' }],
        defaults: { titulo: '', horario: '09:00' },
        fill(form, data) { form.elements.titulo.value = data.titulo; form.elements.horario.value = data.horario; },
        field: 'horario', expected: '09:00'
    },
    {
        id: 'rotina',
        fields: [{ name: 'titulo', label: 'Atividade', type: 'text' }, { name: 'horario', label: 'Horário', type: 'time' }],
        defaults: { titulo: '', horario: '09:00' },
        fill(form, data) { form.elements.titulo.value = data.titulo; form.elements.horario.value = data.horario; },
        field: 'horario', expected: '09:00'
    },
    {
        id: 'lembrete',
        fields: [{ name: 'titulo', label: 'Título', type: 'text' }, { name: 'concluido', label: 'Concluído', type: 'checkbox' }],
        defaults: { titulo: '', concluido: true },
        fill(form, data) { form.elements.titulo.value = data.titulo; form.elements.concluido.checked = data.concluido; },
        field: 'concluido', expected: true
    }
];

for (const panelConfig of nonFinancialPanels) {
    test(`criarPainel integra o formulário real de ${panelConfig.id} sem duplicação e mantém sua configuração`, () => {
        const config = makePanelConfig(
            panelConfig.id,
            panelConfig.fields,
            panelConfig.defaults,
            panelConfig.fill
        );
        const { manager } = createRealPanel(config);
        assert.equal(manager.config, config);
        assert.equal(manager.form.parentElement, manager.root);
        assert.equal(manager.root.children.indexOf(manager.form) < manager.root.children.indexOf(manager.list), true);
        assert.equal(manager.form.hidden, true);
        assert.equal(manager.root.querySelectorAll('.check-module-form').length, 1);

        manager.root.querySelector('.check-module-add').click();
        assert.equal(manager.form.hidden, false);
        if (panelConfig.field === 'concluido') {
            assert.equal(manager.form.elements[panelConfig.field].checked, panelConfig.expected);
        } else {
            assert.equal(manager.form.elements[panelConfig.field].value, panelConfig.expected);
        }
        assert.equal(manager.root.querySelectorAll('.check-module-form').length, 1);

        manager.form.querySelector('.check-module-cancel').click();
        assert.equal(manager.form.hidden, true);
    });
}

test('seletor mensal do cabeçalho financeiro filtra registros sem recriar seletor do cadastro', () => {
    const extract = marker => {
        const start = script.indexOf(marker);
        assert.notEqual(start, -1);
        const fn = script.indexOf('function', start);
        const opening = script.indexOf('{', fn);
        return script.slice(fn, matchingBrace(script, opening) + 1);
    };
    class FixedDate extends Date {
        constructor(...args) { super(...(args.length ? args : [2026, 11, 6, 12])); }
    }
    const environment = createCheckDataEnvironment({ Date: FixedDate });
    for (const data of ['2026-11-30', '2026-12-06']) {
        environment.CheckData.adicionar('financeiro', {
            titulo: data, tipo: 'despesa', data, valorCentavos: 100,
            pago: false, prioritaria: false
        });
    }
    const criarMesSelect = new Function('elemento', 'Date', 'competenciaInicialPaineis', `
        var financeiro = null;
        function obterDataCivilFinanceiro() { return '2026-12-06'; }
        ${extract('function dataISO(')}
        return (${extract('function criarMesSelect(')});
    `)((tag, css, text) => new PanelNode(tag, css, text), FixedDate, '2026-12');
    const config = makePanelConfig('financeiro', [
        { name: 'tipo', label: 'Tipo', type: 'select' },
        { name: 'prioritaria', label: 'Prioritária', type: 'checkbox' }
    ], {}, () => {});
    config.titulo = 'Financeiro';
    config.filtroMensal = true;
    config.renderItem = record => new PanelNode('article', '', record.titulo);
    config.filterRecords = new Function(`return (${extract('filterRecords:')});`)();
    const { manager } = createRealPanel(config, environment.CheckData, { criarMesSelect });
    const before = environment.snapshotStorage();
    assert.equal(manager.financeiroHeaderMonthSelect, undefined);
    assert.equal(manager.atualizarCalendarioMensal, undefined);
    assert.equal(manager.root.querySelector('.financeiro-calendario-mensal'), null);
    assert.equal(manager.root.querySelector('.check-finance-header-month'), null);
    assert.equal(manager.filterSelect, null);
    // O filtro interno continua exercitado, sem fabricar controle DOM removido.
    function consultar(mes) {
        manager.filter = mes;
        manager.intencaoConsultaMensal = 'manual';
        manager.render();
    }
    assert.equal(manager.intencaoConsultaMensal, 'automatica');
    consultar('2026-12');
    assert.equal(manager.intencaoConsultaMensal, 'manual');
    assert.equal(manager.filter, '2026-12');
    consultar('2026-11');
    assert.equal(manager.filter, '2026-11');
    assert.equal(manager.list.children.length, 1);
    assert.equal(manager.list.children[0].textContent, '2026-11-30');
    consultar('2027-01');
    assert.equal(manager.filter, '2027-01');
    assert.equal(manager.list.children.length, 0);
    assert.equal(manager.empty.hidden, false);
    consultar('2026-12');
    assert.equal(manager.list.children.length, 1);
    assert.equal(manager.list.children[0].textContent, '2026-12-06');
    assert.equal(manager.intencaoConsultaMensal, 'manual');
    assert.equal(manager.root.querySelector('h2').textContent, 'Financeiro');
    assert.deepEqual(environment.snapshotStorage(), before);
    // Home-selector synchronization and clock-driven renewal are exercised with
    // the production handlers in financeiro-formulario.test.cjs.
});

test('criarPainel preserva o formulário genérico e o formulário especializado do Financeiro', () => {
    const financialConfig = makePanelConfig('financeiro', [
        { name: 'tipo', label: 'Tipo', type: 'select' },
        { name: 'titulo', label: 'Título', type: 'text' },
        { name: 'descricao', label: 'Descrição', type: 'textarea' },
        { name: 'valor', label: 'Valor', type: 'number' },
        { name: 'data', label: 'Data', type: 'date' },
        { name: 'pago', label: 'Pago', type: 'checkbox' },
        { name: 'prioritaria', label: 'Prioritária', type: 'checkbox' },
        { name: 'arquivoComprovante', label: 'Comprovante', type: 'file' }
    ], { tipo: 'despesa', data: '2026-12-06' }, (form, data) => {
        form.elements.tipo.value = data.tipo;
        form.elements.data.value = data.data;
    });
    const { manager, financeiro, document } = createRealPanel(financialConfig);
    const dialog = financeiro.specializedDialog;
    const controles = [dialog.appendChild(new PanelNode('button')), dialog.appendChild(new PanelNode('button'))];
    for (const controle of controles) {
        controle.tabIndex = 0; controle.getClientRects = () => [{}];
        controle.focus = () => { document.activeElement = controle; };
    }
    dialog.showModal();
    let impedidos = 0;
    controles[0].focus();
    dialog.dispatch('keydown', { key: 'Tab', shiftKey: true, preventDefault: () => impedidos++ });
    assert.equal(document.activeElement, controles[1]);
    dialog.dispatch('keydown', { key: 'Tab', preventDefault: () => impedidos++ });
    assert.equal(document.activeElement, controles[0]);
    assert.equal(impedidos, 2);
    assert.equal(dialog.listeners.keydown.length, 1);
    dialog.close();
    assert.equal(financeiro.createCalls, 1);
    assert.equal(manager.form.parentElement, manager.financeiroReceitaDialog);
    assert.equal(manager.financeiroReceitaDialog.parentElement, manager.root);
    assert.equal(financeiro.specializedDialog.parentElement, manager.root);
    assert.notEqual(financeiro.specializedDialog, manager.financeiroReceitaDialog);
    assert.equal(manager.root.querySelectorAll('.check-module-form').length, 1);

    manager.openForm(null, { receitaExtra: true });
    assert.equal(manager.financeiroReceitaDialog.open, true);
    assert.equal(manager.form.hidden, false);
    manager.closeForm();
    assert.equal(manager.financeiroReceitaDialog.open, false);

    manager.botaoNovoFinanceiro.click();
    assert.equal(financeiro.specializedDialog.open, true);
    assert.equal(manager.financeiroReceitaDialog.open, false);
});


test('Estudo: resumo de cinco campos e tres modelos vazios nao criam registros', () => {
    const h = setupStudyCalendar();
    const cards = () => h.homeList.children.filter(n => n.className === 'estudo-atividade-card');
    const assertModels = () => {
        assert.equal(cards().length, 3);
        for (const card of cards()) {
            assert.equal(card.getAttribute('data-estudo-modelo'), 'true');
            assert.equal(card.getAttribute('aria-hidden'), 'true');
            const fields = card.querySelectorAll('.estudo-atividade-dado');
            assert.equal(fields.length, 5);
            assert.ok(fields.every(n => n.querySelector('strong').textContent === ''));
            assert.equal(card.querySelectorAll('button').length, 0);
        }
    };
    assertModels();
    assert.equal(h.data.listar('estudo').length, 0);
    const writes = h.environment.operations.length;
    h.advance('2026-12-07');
    assertModels();
    assert.equal(h.environment.operations.length, writes);
    const record = addStudy(h, {tipo:'assunto',titulo:'Assunto real',descricao:'Detalhe preservado',horasDiarias:2});
    assert.equal(cards().length, 1);
    assert.equal(cards()[0].getAttribute('data-estudo-modelo'), null);
    const fields = cards()[0].querySelectorAll('.estudo-atividade-dado');
    assert.deepEqual(fields.map(n => n.querySelector('span').textContent),
        ['Data de In\u00edcio','A Partir das','Horas Di\u00e1rias','Dias de Estudo','Pend\u00eancias']);
    assert.equal(fields[4].querySelector('strong').textContent, '');
    assert.equal(h.data.listar('estudo')[0].descricao, 'Detalhe preservado');
    assert.equal(h.data.listar('estudo')[0].dataPrazo, record.dataPrazo);
    h.data.remover('estudo', record.id);
    assertModels();
    assert.equal(h.data.listar('estudo').length, 0);
});


test('Estudo: icones e alfinetes sobrevivem ao vazio e a novas renderizacoes', () => {
    const h = setupStudyCalendar();
    const cards = () => h.homeList.children.filter(n => n.className === 'estudo-atividade-card');
    function assertIcons() {
        const icons = cards().map(card => card.querySelector('.estudo-atividade-icone'));
        assert.ok(icons.every(Boolean));
        assert.equal(new Set(icons).size, icons.length);
        for (const icon of [...icons, ...cards().map(card => card.querySelector('.estudo-atividade-alfinete')).filter(Boolean)]) {
            assert.equal(icon.getAttribute('aria-hidden'), 'true');
            assert.equal(icon.querySelector('svg').getAttribute('viewBox'), '0 0 36 36');
            assert.equal(icon.querySelector('path').getAttribute('d'), 'M4 8 L18 10 L32 8');
        }
    }
    assert.equal(cards().length, 3);
    assertIcons();
    assert.ok(cards().every(card => card.querySelector('.estudo-atividade-alfinete')));
    const oldIcon = cards()[0].querySelector('.estudo-atividade-icone');
    const first = addStudy(h, {tipo:'assunto',titulo:'Prioritario',prioritaria:true});
    addStudy(h, {tipo:'assunto',titulo:'Sem prioridade',prioritaria:false});
    assert.equal(cards().length, 2);
    assertIcons();
    assert.notEqual(cards()[0].querySelector('.estudo-atividade-icone'), oldIcon);
    assert.equal(cards()[0].querySelectorAll('.estudo-atividade-alfinete').length, 1);
    assert.equal(cards()[1].querySelectorAll('.estudo-atividade-alfinete').length, 0);
    const writes = h.environment.operations.length;
    const storage = h.environment.snapshotStorage();
    h.advance('2026-12-07');
    assertIcons();
    assert.equal(cards()[0].querySelectorAll('.estudo-atividade-alfinete').length, 1);
    assert.equal(h.environment.operations.length, writes);
    assert.deepEqual(h.environment.snapshotStorage(), storage);
    h.data.remover('estudo', first.id);
    h.data.remover('estudo', h.data.listar('estudo')[0].id);
    assert.equal(cards().length, 3);
    assertIcons();
    assert.ok(cards().every(card => card.getAttribute('data-estudo-modelo') === 'true'));
    assert.ok(cards().every(card => card.querySelector('.estudo-atividade-alfinete')));
});

test('Estudo: periodo vazio preserva registros de outro mes e nao grava ao navegar', () => {
    const h = setupStudyCalendar();
    const cards = () => h.homeList.children.filter(n => n.className === 'estudo-atividade-card');
    const record = addStudy(h, {tipo:'assunto',dataInicio:'2026-11-01',dataPrazo:'2026-11-10'});
    const writes = h.environment.operations.length;
    const storage = h.environment.snapshotStorage();
    assert.equal(h.data.listar('estudo').length, 1);
    assert.equal(cards().length, 3);
    assert.ok(cards().every(card => card.getAttribute('data-estudo-modelo') === 'true'));
    const month = h.homeMonth.children[0];
    month.value = '2026-11'; month.dispatch('change');
    assert.equal(cards().length, 1);
    assert.equal(cards()[0].getAttribute('data-estudo-modelo'), null);
    assert.equal(cards()[0].querySelector('h3').textContent, record.titulo);
    month.value = '2026-12'; month.dispatch('change');
    h.advance('2026-12-07');
    assert.equal(h.manager.filter, '2026-12');
    assert.equal(cards().length, 3);
    assert.ok(cards().every(card => card.getAttribute('aria-hidden') === 'true'));
    assert.deepEqual(h.data.listar('estudo').map(r => r.id), [record.id]);
    assert.equal(h.environment.operations.length, writes);
    assert.deepEqual(h.environment.snapshotStorage(), storage);
});

test('MOB-04.7.2: Receita abre dialogo compartilhado e Despesa conserva cadastro separado', () => {
    const config = makePanelConfig('financeiro', [
        { name: 'tipo', label: 'Tipo', type: 'select' },
        { name: 'titulo', label: 'Titulo', type: 'text' },
        { name: 'data', label: 'Data', type: 'date' }
    ], { tipo: 'despesa', data: '2026-12-06' }, () => {});
    const { manager, financeiro } = createRealPanel(config, undefined, { mobile: true });
    const novo = manager.botaoNovoFinanceiro;
    const despesa = manager.root.querySelector('.check-finance-expense');
    assert.ok(despesa);
    assert.ok(!novo.disabled);
    assert.notEqual(novo.getAttribute('aria-disabled'), 'true');
    assert.equal(novo.textContent, '+ Receita');
    assert.equal(novo.getAttribute('aria-label'), 'Receita: abrir opções de receitas extras');
    assert.ok(!despesa.disabled);
    assert.equal(despesa.textContent, '− Despesa');
    assert.equal(despesa.getAttribute('aria-label'), 'Adicionar nova despesa financeira');
    assert.equal(novo.parentElement, despesa.parentElement);
    assert.equal(novo.listeners.click.length, 1);
    assert.equal(manager.botaoEditarReceitaMensal, undefined);
    assert.equal(manager.root.querySelector('[aria-label="Adicionar receita extra"]'), null);
    assert.equal(despesa.listeners.click.length, 1);
    const abrirOriginal = manager.abrirNovoRegistroFinanceiro;
    const chamadas = [];
    manager.abrirNovoRegistroFinanceiro = (...args) => { chamadas.push(args); abrirOriginal(...args); };
    const receitas = [];
    manager.financeiroReceitasExtras.abrir = (...args) => receitas.push(args);
    novo.click();
    assert.deepEqual(receitas, [[]]);
    assert.equal(chamadas.length, 0);
    despesa.click();
    assert.deepEqual(chamadas, [[]]);
    assert.equal(financeiro.specializedDialog.open, true);
    assert.equal(manager.financeiroReceitaDialog.open, false);
    financeiro.specializedDialog.close(); despesa.click();
    assert.deepEqual(chamadas, [[], []]);
    assert.equal(financeiro.createCalls, 1);
});

for (const pago of [true, false]) {
    test('CPD-07.3: editar receita extra normaliza recebimento legado ' + pago, () => {
        const manager = createManager('financeiro', camposFinanceiros);
        manager.openForm({ id:'receita', receitaExtra:true, pago });
        assert.equal(manager.form.elements.pago.checked, true);
        assert.equal(manager.form.elements.tipo.disabled, true);
    });
}
test('CPD-07.1: nova receita extra continua recebida', () => {
    const manager = createManager('financeiro', camposFinanceiros);
    manager.openForm(null, {receitaExtra:true});
    assert.equal(manager.form.elements.pago.checked, true);
});

test('CPD-07.1: openForm nao reabre durante persistencia irreversivel', () => {
    const manager=createManager('financeiro',camposFinanceiros);
    manager.editingId='original'; manager.financeiroOperacao={fase:'persistencia'};
    manager.openForm({id:'outro',pago:false,receitaExtra:true});
    assert.equal(manager.editingId,'original');
    assert.equal(manager.form.hidden,true);
    assert.equal(manager.financeiroReceitaDialog.open,false);
});

test('CPD-07.2: filtro Comprovantes centralizado mantem estado e ARIA', () => {
 const config = makePanelConfig('financeiro', [
     { name: 'tipo', label: 'Tipo', type: 'select' },
     { name: 'titulo', label: 'Titulo', type: 'text' },
     { name: 'data', label: 'Data', type: 'date' }
 ], { tipo: 'despesa', data: '2026-12-06' }, () => {});
 const {manager,aberturasComprovantes}=createRealPanel(config,undefined,{mobile:true});

 assert.equal(manager.receiptsButton.textContent, 'Extrato');
 assert.equal(manager.statementButton.hidden, true);
 assert.equal(manager.statementButton.style.display, 'none');
 manager.definirFiltroComprovantes(true);
 assert.equal(manager.onlyReceipts,true); assert.equal(manager.receiptsButton.getAttribute('aria-pressed'),'true');
 manager.definirFiltroComprovantes(false);
 assert.equal(manager.onlyReceipts,false);
 assert.equal(manager.receiptsButton.getAttribute('aria-pressed'),'false');
 manager.receiptsButton.click();
 assert.equal(aberturasComprovantes.length,1);
 assert.equal(aberturasComprovantes[0].manager,manager);
 assert.equal(aberturasComprovantes[0].origem,'meus-planos');
 assert.equal(manager.onlyReceipts,false);
 assert.equal(manager.receiptsButton.getAttribute('aria-pressed'),'false');
 manager.definirFiltroComprovantes(true); manager.definirFiltroComprovantes(false);
 assert.equal(manager.onlyReceipts,false); assert.equal(manager.receiptsButton.getAttribute('aria-pressed'),'false');
});
