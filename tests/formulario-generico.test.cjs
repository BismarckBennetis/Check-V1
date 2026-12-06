const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');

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
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    removeAttribute(name) { delete this.attributes[name]; }
    addEventListener(name, listener) { (this.listeners[name] ||= []).push(listener); }
    dispatch(name, event = {}) {
        for (const listener of this.listeners[name] || []) listener({ preventDefault() {}, target: this, ...event });
    }
    click() { this.dispatch('click'); }
    reset() {}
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
        if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
        const dataField = selector.match(/^\[data-field="([^"]+)"\]$/);
        if (dataField) return this.dataset.field === dataField[1];
        return false;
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

function createRealPanel(config) {
    const panel = new PanelNode('section', 'meus-planos-painel');
    const document = {
        querySelector(selector) {
            return selector.includes(`data-painel="${config.id}"`) ? panel : null;
        },
        createElement: (tag) => new PanelNode(tag),
        createElementNS: (_namespace, tag) => new PanelNode(tag)
    };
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
    const escopo = {
        CheckData: { listar: () => [] },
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
    const createPanel = new Function(
        'document', 'limpar', 'elemento', 'periodoFinanceiro', 'criarBotao',
        'criarMesSelect', 'criarCampo', 'atribuirStatus', 'modulos', 'escopo',
        'dataFinanceiroHoje', 'sincronizarMesFinanceiro', 'renderizarFinanceiroInicio',
        `return (${createPanelImplementation});`
    )(
        document,
        limpar,
        elemento,
        '2026-12',
        criarBotao,
        () => elemento('select'),
        criarCampo,
        (manager, message) => { manager.status.textContent = message; },
        modulos,
        escopo,
        '2026-12-06',
        () => {},
        () => {}
    );
    const manager = createPanel(config);
    return { config, manager, panel, financeiro };
}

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
        fields: [{ name: 'titulo', label: 'Atividade', type: 'text' }, { name: 'periodo', label: 'Período', type: 'select' }],
        defaults: { titulo: '', periodo: 'manha' },
        fill(form, data) { form.elements.titulo.value = data.titulo; form.elements.periodo.value = data.periodo; },
        field: 'periodo', expected: 'manha'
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
    const { manager, financeiro } = createRealPanel(financialConfig);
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
