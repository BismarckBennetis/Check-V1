const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createCheckDataEnvironment } = require('./support/check-data-environment.cjs');
const FormularioFinanceiro = require('../financeiro/formulario.js');

const ROOT = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');

function matchingEnd(source, openIndex, opening, closing) {
    let depth = 0;
    let quote = null;
    let state = 'code';

    for (let i = openIndex; i < source.length; i += 1) {
        const current = source[i];
        const next = source[i + 1] || '';

        if (state === 'line-comment') {
            if (current === '\n') state = 'code';
            continue;
        }
        if (state === 'block-comment') {
            if (current === '*' && next === '/') {
                state = 'code';
                i += 1;
            }
            continue;
        }
        if (quote) {
            if (current === '\\') i += 1;
            else if (current === quote) quote = null;
            continue;
        }
        if (current === '/' && next === '/') {
            state = 'line-comment';
            i += 1;
        } else if (current === '/' && next === '*') {
            state = 'block-comment';
            i += 1;
        } else if (current === '"' || current === "'" || current === '`') {
            quote = current;
        } else if (current === opening) {
            depth += 1;
        } else if (current === closing) {
            depth -= 1;
            if (depth === 0) return i;
        }
    }
    throw new Error(`delimitador ${opening}${closing} não foi fechado`);
}

function extractFunctionAfter(marker, label = marker) {
    const markerIndex = script.indexOf(marker);
    assert.notEqual(markerIndex, -1, `trecho ${label} não encontrado em script.js`);
    let functionIndex = script.indexOf('function', markerIndex + marker.length);
    assert.notEqual(functionIndex, -1, `função de ${label} não encontrada`);
    if (script.slice(functionIndex - 6, functionIndex) === 'async ') functionIndex -= 6;
    const bodyStart = script.indexOf('{', functionIndex);
    const bodyEnd = matchingEnd(script, bodyStart, '{', '}');
    return script.slice(functionIndex, bodyEnd + 1);
}

function extractNamedFunction(name) {
    const declaration = new RegExp(`function\\s+${name}\\s*\\(`).exec(script);
    assert.ok(declaration, `função ${name} não encontrada em script.js`);
    const bodyStart = script.indexOf('{', declaration.index);
    const bodyEnd = matchingEnd(script, bodyStart, '{', '}');
    return script.slice(declaration.index, bodyEnd + 1);
}

function extractAssignedFunction(marker) {
    const start = script.indexOf(marker);
    assert.notEqual(start, -1, `atribuição ${marker} não encontrada`);
    const functionIndex = script.indexOf('function', start + marker.indexOf('function'));
    const bodyStart = script.indexOf('{', functionIndex);
    const bodyEnd = matchingEnd(script, bodyStart, '{', '}');
    return script.slice(functionIndex, bodyEnd + 1);
}

function inlineFunction(property) {
    const marker = `${property}:`;
    const start = script.indexOf(marker, script.indexOf('var financeiro = criarPainel({'));
    assert.notEqual(start, -1, `propriedade ${property} não encontrada`);
    let functionIndex = script.indexOf('function', start + marker.length);
    if (script.slice(functionIndex - 6, functionIndex) === 'async ') functionIndex -= 6;
    const bodyStart = script.indexOf('{', functionIndex);
    const bodyEnd = matchingEnd(script, bodyStart, '{', '}');
    return script.slice(functionIndex, bodyEnd + 1);
}

class FormElement {
    get value() { return this._value || ''; }
    set value(value) {
        this._value = value;
        if (this.type === 'file' && value === '') this.files = [];
    }
    constructor(tagName) {
        this.tagName = tagName; this.children = []; this.listeners = Object.create(null);
        this.attributes = Object.create(null); this.dataset = Object.create(null); this.style = {};
        this.files = []; this.className = ''; this.value = ''; this.textContent = ''; this.checked = false; this.hidden = false; this.open = false;
        this.classList = {
            add: (...names) => { this.className = `${this.className} ${names.join(' ')}`.trim(); },
            toggle: (name, enabled) => { this[name] = enabled; }
        };
    }
    appendChild(child) { if (child.parentElement) child.parentElement.removeChild(child); this.children.push(child); child.parentElement = this; return child; }
    removeChild(child) { this.children.splice(this.children.indexOf(child), 1); child.parentElement = null; return child; }
    insertBefore(child, before) {
        if (child.parentElement) child.parentElement.removeChild(child);
        this.children.splice(this.children.indexOf(before), 0, child);
        child.parentElement = this;
        return child;
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    addEventListener(name, callback) { (this.listeners[name] ||= []).push(callback); }
    dispatch(name, event = {}) { for (const callback of this.listeners[name] || []) callback({ preventDefault() {}, ...event }); }
    focus() { FormElement.focused = this; }
    scrollIntoView(options) { this.scrollOptions = options; }
    select() {} reportValidity() { return true; }
    showModal() { this.open = true; }
    close() { this.open = false; this.dispatch('close'); }
    get firstChild() { return this.children[0] || null; }
    get lastElementChild() { return this.children.at(-1) || null; }
    // SVG presentation is covered by financeiro-renderizadores; no SVG layout here.
    insertAdjacentHTML(_position, markup) { this.insertedMarkup = markup; }
    querySelector(selector) {
        return findElement({ children: this.children }, node => selector.startsWith('.')
            ? (node.className || '').split(/\s+/).includes(selector.slice(1))
            : node.tagName === selector);
    }
    querySelectorAll(selector) {
        const result = [];
        const visit = node => {
            for (const child of node.children || []) {
                if (selector.startsWith('.') && (child.className || '').split(/\s+/).includes(selector.slice(1))) result.push(child);
                visit(child);
            }
        };
        visit(this);
        return result;
    }
    insertAdjacentElement(_position, node) { this.after = node; }
}
function findElement(root, predicate) {
    if (predicate(root)) return root;
    for (const child of root.children || []) { const match = findElement(child, predicate); if (match) return match; }
    return null;
}
function createSpecificSubmit(CheckData, options = {}) {
    const document = {
        body: new FormElement('body'), head: new FormElement('head'),
        createElement: (tag) => new FormElement(tag), createElementNS: (_ns, tag) => new FormElement(tag)
    };
    const manager = { filter: '2026-12', filterSelect: new FormElement('select'), status: new FormElement('output'), onlyReceipts: false, financeiroEditingId: null };
    const root = new FormElement('section'), status = [], confirms = [];
    const sharedElement = new Function('document', `return (${extractNamedFunction('elemento')});`)(document);
    const sharedButton = new Function('elemento', `return (${extractNamedFunction('criarBotao')});`)(sharedElement);
    const sharedMoney = new Function(`return (${extractNamedFunction('converterMoeda')});`)();
    const sharedStatus = new Function(`return (${extractNamedFunction('atribuirStatus')});`)();
    FormularioFinanceiro.configurarDependencias({
        elemento: sharedElement, criarBotao: sharedButton, converterMoeda: sharedMoney,
        criarCampo: new Function('elemento', `return (${extractNamedFunction('criarCampo')});`)(sharedElement),
        lerArquivoComprovante: options.reader || createReaderEnvironment(),
        descreverParcela: require("../financeiro/renderizadores.js").descreverParcela,
        atribuirStatus: (target, message, type) => { status.push({ message, type }); sharedStatus(target, message, type); },
        obterCheckData: () => CheckData,
        confirmar: (message) => { confirms.push(message); return options.confirm ?? true; },
        obterDataReferenciaFormulario: options.obterDataReferenciaFormulario || (() => '2026-12-06'),
        obterDataCadastro: options.obterDataCadastro || (() => '2026-12-06'), document
    });
    FormularioFinanceiro.criarFormulario(manager, root);
    manager.status.className = 'check-module-feedback';
    manager.status.setAttribute('role', 'status');
    manager.status.setAttribute('aria-live', 'polite');
    root.appendChild(manager.status);
    const byId = (id) => findElement(root, (node) => node.id === id) || findElement(document.body, (node) => node.id === id);
    const byClass = (name) => findElement(root, (node) => (node.className || '').split(/\s+/).includes(name)) || findElement(document.body, (node) => (node.className || '').split(/\s+/).includes(name));
    const fields = {
        inputDespesaVisual: byId('financeiro-despesa-visual'), inputValorVisual: byId('financeiro-valor-visual'),
        seletorTipo: byClass('financeiro-layout-novo__select'), inputVencimento: byId('financeiro-vencimento-visual'),
        inputQuantidadeParcelas: byId('financeiro-quantidade-parcelas'), inputQuantidadeParcelasVisual: byId('financeiro-quantidade-parcelas-visual'),
        textareaDescricao: byId('financeiro-descricao-visual'), checkboxPrioridade: byId('financeiro-prioridade-visual'),
        displayData: byClass('financeiro-layout-novo__date-display'), dialogoParcelas: byClass('financeiro-parcelas-dialog'),
        formParcelas: byClass('financeiro-parcelas-dialog__form')
    };
    const save = byClass('financeiro-layout-novo__save'), cancel = byClass('financeiro-layout-novo__cancel');
    if (options.editingId) {
        const record = CheckData.listar('financeiro').find((item) => item.id === options.editingId);
        if (record) manager.financeiroFormulario.editar(record);
    }
    fields.inputDespesaVisual.value = options.titulo || fields.inputDespesaVisual.value || 'Aluguel';
    fields.inputValorVisual.value = options.valor || fields.inputValorVisual.value || '125,90';
    fields.inputVencimento.value = options.data || fields.inputVencimento.value || '2026-12-20';
    fields.textareaDescricao.value = options.descricao || fields.textareaDescricao.value || 'Referente ao m\u00eas';
    fields.checkboxPrioridade.checked = options.prioritaria ?? fields.checkboxPrioridade.checked;
    if (options.tipoLancamento && options.tipoLancamento !== fields.seletorTipo.value) {
        fields.seletorTipo.value = options.tipoLancamento;
        fields.seletorTipo.dispatch('change');
        if (options.tipoLancamento === 'parcelado' && options.quantidadeParcelas != null) {
            fields.inputQuantidadeParcelas.value = String(options.quantidadeParcelas);
            fields.formParcelas.dispatch('submit');
        }
    }
    return { submit: () => save.dispatch('click'), cancel: () => cancel.dispatch('click'), chooseType: (type) => { fields.seletorTipo.value = type; fields.seletorTipo.dispatch('change'); }, setQuantity: (value) => { fields.inputQuantidadeParcelas.value = value; fields.formParcelas.dispatch('submit'); }, manager, status, confirms, fields, document, root, byId, byClass };
}
function financialRecord(overrides = {}) {
    return {
        titulo: 'Conta existente', descricao: 'Descrição preservada',
        tipo: 'despesa', valorCentavos: 12590, data: '2026-12-20',
        tipoLancamento: 'mensal', quantidadeParcelas: null,
        pago: false, prioritaria: false, comprovante: null,
        receitaExtra: false, ...overrides
    };
}

function createGenericForm(CheckData, options = {}) {
    const manager = {
        editingId: options.editingId || null,
        submitButton: { disabled: false },
        form: { reportValidity: () => true, reset() {} },
        closeForm() { this.closed = true; },
        render() { this.rendered = true; }
    };
    const status = [];
    const confirms = [];
    manager.closeForm = new Function('manager', 'configuracao', 'atribuirStatus', 'document',
        `return (${extractFunctionAfter('manager.closeForm =', 'fechar formulário')});`)(
        manager, { id: 'financeiro' },
        (_manager, message, type) => status.push({ message, type }), { activeElement: null }
    );
    const callback = new Function(
        'manager', 'escopo', 'configuracao', 'atribuirStatus',
        `return (${extractFunctionAfter('manager.form.addEventListener("submit",', 'submit genérico')});`
    )(
        manager,
        { CheckData, confirm(message) { confirms.push(message); return options.confirm ?? true; } },
        {
            id: 'financeiro',
            async prepareForm(form, existing) {
                return typeof options.prepare === 'function'
                    ? options.prepare(form, existing)
                    : financialRecord(options.data || {});
            },
            isDuplicate: new Function(`return (${inlineFunction('isDuplicate')});`)(),
            defaults: () => ({})
        },
        (_manager, message, type) => status.push({ message, type })
    );
    return { callback, manager, status, confirms };
}

function createReaderEnvironment(outcome = 'success') {
    class MockFileReader {
        constructor() { this.listeners = Object.create(null); }
        addEventListener(name, listener) { this.listeners[name] = listener; }
        readAsDataURL(file) {
            if (outcome === 'error') this.listeners.error();
            else {
                this.result = `data:${file.type};base64,QUJD`;
                this.listeners.load();
            }
        }
    }
const reader = new Function('FileReader', `return (${extractNamedFunction('lerArquivoComprovante')});`)(MockFileReader);
    return reader;
}

const fillGenericForm = new Function('obterDataReferenciaFormularioFinanceiro',
    `return (${inlineFunction('fillForm')});`)(() => '2026-12-06');
const prepareGenericForm = new Function(
    'converterMoeda', 'lerArquivoComprovante',
    `return (${inlineFunction('prepareForm')});`
)(
    (value) => Math.round(Number(String(value).replace(',', '.')) * 100),
    createReaderEnvironment()
);
const genericDuplicate = new Function(`return (${inlineFunction('isDuplicate')});`)();

// AT-01.7.A: civil dates are local, not parsed as UTC or read from the host clock.
// Coverage reused instead of duplicated:
// - finance-empty-state: priority/date/title ordering and exclusion of revenues;
// - financeiro-resumo: strict overdue boundary, paid items and cross-month totals;
// - existing tests below: edit/cancel preserve date, flags, receipt and identity;
// - receitas-extras: first day of the selected month, not today's date.
// C/D/E also exercise the real clock factory and temporal handlers below.
// The DOM boundary does not simulate a complete browser page or native pickers.
// The optional home month control is exercised with a DOM fixture; current
// index.html has no .financeiro-mes-card. Synchronization is covered in both
// directions, without stale-value contracts.
class FinancialDate extends Date {
    constructor(...args) { super(...(args.length ? args : [2026, 11, 6, 12])); }
    static now() { return new FinancialDate().getTime(); }
}

function createAgendaNavigation(options = {}) {
    const date = options.Date || FinancialDate;
    const environment = createCheckDataEnvironment({ Date: date });
    for (const [titulo, data, tipo] of [
        ['Novembro', '2026-11-30', 'despesa'],
        ['Dezembro', '2026-12-06', 'despesa'],
        ['Receita', '2026-12-06', 'receita']
    ]) environment.CheckData.adicionar('financeiro', financialRecord({ titulo, data, tipo }));
    const header = new FormElement('header');
    header.appendChild(new FormElement('h3'));
    const list = new FormElement('div');
    const element = (tag, className = '', text = '') => {
        const node = new FormElement(tag);
        if (tag === 'select') node.tagName = 'SELECT';
        node.className = className; node.textContent = text;
        return node;
    };
    // Execute production navigation, filtering and render orchestration together.
    // Only DOM boundaries and individual row presentation are adapted here.
    return new Function('environment', 'elemento', 'headerDia', 'listaDia', 'Date', 'agenda', 'clock', 'options', 'renderizadores', 'resumo', `
        var counts = { panel: 0, agenda: 0, home: 0, summary: 0 };
        var escopo = { CheckData: environment.CheckData, CheckFinanceiroAgenda: agenda,
            CheckFinanceiroRenderizadores: renderizadores, CheckFinanceiroResumo: resumo,
            addEventListener: function (type, listener) { options.eventTarget.addEventListener(type, listener); },
            CheckClock: clock || { obterEstado: function () { return { dataLocal: dataISO(new Date()) }; } } };
        escopo.CheckFinanceiroAgenda = { renderizar: function () {
            counts.agenda++; return agenda.renderizar.apply(agenda, arguments);
        } };
        var document = { createElementNS: function (_ns, tag) { return elemento(tag); } };
        var calendarioDiaInput = null;
        ${script.slice(script.indexOf('    var dataCivilInicialFinanceiro ='),
            script.indexOf('    function elemento(', script.indexOf('    var dataCivilInicialFinanceiro =')))}
        var seletorMesInicio = elemento('div');
        var financeiro = { filter: competenciaInicialPaineis, intencaoConsultaMensal: 'automatica' };
        financeiro.list = elemento('div');
        financeiro.summary = elemento('div');
        elemento('section').appendChild(financeiro.summary);
        var filterRecords = (${inlineFunction('filterRecords')});
        financeiro.render = function () {
            counts.panel++;
            financeiro.visible = filterRecords(escopo.CheckData.listar('financeiro'), financeiro.filter, false);
            limpar(financeiro.list);
            financeiro.visible.forEach(function (registro) {
                financeiro.list.appendChild(renderizadores.criarRegistroFinanceiro(registro, financeiro));
            });
            renderizarResumoFinanceiro(financeiro.summary, escopo.CheckData.listar('financeiro'), financeiro.filter, null);
        };
        function renderizarFinanceiroInicio(preservarAgenda) {
            counts.home++; if (!preservarAgenda) renderizarListaDiaFinanceiro();
        }
        function criarDespesaDoDia(registro) { var row = elemento('article'); row.record = registro; return row; }
        function criarDespesaVaziaDoDia() { return elemento('article'); }
        function limpar(node) { while (node.firstChild) node.removeChild(node.firstChild); }
        ${extractNamedFunction('criarBotao')}
        ${extractNamedFunction('dataISO')}
        ${extractNamedFunction('formatarData')}
        ${extractNamedFunction('formatarMoeda')}
        ${extractNamedFunction('criarMetrica')}
        ${extractNamedFunction('calcularResumoFinanceiro')}
        var resumoReal = (${extractNamedFunction('renderizarResumoFinanceiro')});
        function renderizarResumoFinanceiro() { counts.summary++; return resumoReal.apply(null, arguments); }
        ${extractNamedFunction('nomeDiaFinanceiro')}
        ${extractNamedFunction('atualizarRotuloDiaFinanceiro')}
        ${extractNamedFunction('atualizarTempoFinanceiro')}
        ${extractNamedFunction('instalarAtualizacaoTemporalFinanceiro')}
        ${extractNamedFunction('criarEstadoVazio')}
        ${extractNamedFunction('renderizarListaDiaFinanceiro')}
        ${extractNamedFunction('mudarDiaFinanceiro')}
        ${extractNamedFunction('instalarNavegacaoDia')}
        ${extractNamedFunction('criarMesSelect')}
        ${extractNamedFunction('sincronizarMesFinanceiro')}
        ${extractNamedFunction('instalarMesInicio')}
        resumo.configurarDependencias({ obterDataHoje: obterDataCivilFinanceiro });
        renderizadores.configurarDependencias({ elemento: elemento, criarBotao: criarBotao,
            obterDataHoje: obterDataCivilFinanceiro, formatarData: formatarData,
            formatarMoeda: formatarMoeda, obterModeloSvg: function () { return null; } });
        instalarNavegacaoDia();
        instalarMesInicio();
        renderizarListaDiaFinanceiro();
        financeiro.render();
        if (options.temporal) instalarAtualizacaoTemporalFinanceiro();
        return { environment: environment, input: calendarioDiaInput, list: listaDia,
            header: headerDia, monthly: seletorMesInicio, financeiro: financeiro,
            reference: obterDataReferenciaFormularioFinanceiro,
            today: obterDataCivilFinanceiro,
            relative: nomeDiaFinanceiro,
            counts: counts,
            install: instalarAtualizacaoTemporalFinanceiro,
            summary: function () { return resumo.calcularResumoFinanceiro(escopo.CheckData.listar('financeiro'), financeiro.filter); },
            consulted: function () { return dataConsultadaAgendaFinanceiro; },
            move: mudarDiaFinanceiro,
            render: renderizarListaDiaFinanceiro };
    `)(environment, element, header, list, date, require('../financeiro-agenda.js'), options.CheckClock, options,
        require('../financeiro/renderizadores.js'), require('../financeiro/resumo.js'));
}

function createTemporalNavigation(initial = '2026-12-06T23:59', options = {}) {
    const instant = civil => {
        const [y, m, d, hour = 12, minute = 0] = civil.split(/[-T:]/).map(Number);
        return new Date(y, m - 1, d, hour, minute).getTime();
    };
    let now = instant(initial), offset = 0, id = 0;
    const active = new Map(), listeners = [];
    class ClockDate extends Date { getTimezoneOffset() { return offset; } }
    class ClockEvent { constructor(type, options) { this.type = type; this.detail = options.detail; } }
    const eventTarget = {
        addEventListener(type, fn) { assert.equal(type, 'check:tempo-alterado'); listeners.push(fn); },
        dispatchEvent(event) { for (const fn of listeners) fn(event); }
    };
    const factory = new Function('Date', 'CustomEvent', `return (${extractNamedFunction('criarRelogioTemporal')});`)(ClockDate, ClockEvent);
    const clock = factory({
        obterAgora: () => now,
        agendar(fn, delay) { const timer = ++id; active.set(timer, { fn, delay }); return timer; },
        cancelar(timer) { active.delete(timer); },
        aoAtualizar() {}, eventTarget
    });
    clock.iniciar();
    const h = createAgendaNavigation({ temporal: !options.deferInstall, CheckClock: clock, eventTarget });
    return { ...h, clock, active, listeners,
        advance(civil, nextOffset = offset) { now = instant(civil); offset = nextOffset; clock.atualizar('visibilidade'); },
        repeat() { eventTarget.dispatchEvent(new ClockEvent('check:tempo-alterado', { detail: clock.obterEstado() })); }
    };
}

test('tempo financeiro: instalação tardia consome snapshot atual sem perder virada ou duplicar assinatura', () => {
    const h = createTemporalNavigation('2026-12-31T23:59', { deferInstall: true });
    const before = h.environment.snapshotStorage();
    assert.equal(h.listeners.length, 0);
    h.advance('2027-02-10T10:00');
    assert.equal(h.financeiro.filter, '2026-12');
    h.install();
    assert.equal(h.financeiro.filter, '2027-02');
    assert.equal(h.reference(), '2027-02-10');
    const counts = { ...h.counts };
    h.install(); h.repeat();
    assert.deepEqual(h.counts, counts);
    assert.equal(h.listeners.length, 1);
    assert.equal(h.active.size, 1);
    assert.deepEqual(h.environment.snapshotStorage(), before);
});

test('controles financeiros: seletor principal sincroniza filtros internos sem eventos artificiais ou duplicação', () => {
    const h = createTemporalNavigation();
    const home = h.monthly;
    const before = h.environment.snapshotStorage();
    const counts = { ...h.counts };
    home.value = '2026-11'; home.dispatch('change');
    assert.equal(home.value, '2026-11');
    assert.equal(h.financeiro.filter, '2026-11');
    assert.equal(h.counts.panel, counts.panel + 1);
    assert.equal(h.counts.home, counts.home + 1);
    assert.equal(h.counts.agenda, counts.agenda + 1);
    home.value = '2026-12'; home.dispatch('change');
    assert.equal(home.value, '2026-12');
    assert.equal(h.financeiro.filter, '2026-12');
    assert.equal(h.financeiro.intencaoConsultaMensal, 'manual');
    assert.equal(h.counts.panel, counts.panel + 2);
    assert.equal(h.counts.home, counts.home + 2);
    assert.equal(home.listeners.change.length, 1);
    assert.deepEqual(h.environment.snapshotStorage(), before);
});

test('controles financeiros: janela mensal renova opções sem trocar seletores, listeners ou consulta manual', () => {
    const h = createTemporalNavigation('2026-12-31T23:59');
    const home = h.monthly;
    const oldOption = home.children[0];
    h.advance('2027-01-01T00:00');
    assert.equal(h.monthly, home);
    assert.equal(home.value, '2027-01');
    assert.equal(home.children.length, 73);
    assert.equal(home.children[0].value, '2024-01');
    assert.notEqual(home.children[0], oldOption);
    assert.equal(home.children.at(-1).value, '2030-01');
    const currentOption = home.children[0];
    h.advance('2027-01-02T00:00');
    assert.equal(home.children[0], currentOption);
    home.value = '2027-01'; home.dispatch('change');
    const before = h.environment.snapshotStorage();
    h.advance('2035-05-10T10:00');
    for (const select of [home]) {
        assert.equal(select.value, '2027-01');
        assert.equal(select.children.length, 74);
        assert.equal(select.children[0].value, '2027-01');
        assert.equal(select.children.filter(n => n.value === '2027-01').length, 1);
        assert.equal(select.listeners.change.length, 1);
    }
    assert.equal(h.financeiro.filter, '2027-01');
    assert.equal(h.financeiro.intencaoConsultaMensal, 'manual');
    assert.equal(h.listeners.length, 1);
    assert.equal(h.active.size, 1);
    assert.deepEqual(h.environment.snapshotStorage(), before);
});

test('tempo financeiro: meia-noite atualiza atrasos sem reconstruir cartões nem agenda TODAS', () => {
    const h = createTemporalNavigation();
    const before = h.environment.snapshotStorage(), writes = h.environment.operations.length;
    const counts = { ...h.counts }, cards = [...h.financeiro.list.children], rows = [...h.list.children];
    const current = () => h.financeiro.list.children.find(n => n.dataset.recordId === h.financeiro.visible.find(r => r.titulo === 'Dezembro').id);
    assert.equal(current().querySelector('.check-record-state').textContent, 'Pendente');
    h.advance('2026-12-07T00:00');
    assert.equal(current().querySelector('.check-record-state').textContent, 'Atrasada');
    assert.deepEqual(h.financeiro.list.children, cards);
    assert.deepEqual(h.list.children, rows);
    assert.equal(h.consulted(), '');
    assert.equal(h.reference(), '2026-12-07');
    assert.equal(h.counts.panel, counts.panel);
    assert.equal(h.counts.agenda, counts.agenda);
    assert.equal(h.counts.home, counts.home + 1);
    assert.equal(h.counts.summary, counts.summary + 1);
    assert.equal(h.summary().atrasadas.length, 2);
    const after = { ...h.counts };
    h.advance('2026-12-07T00:01'); h.repeat(); h.install(); h.install();
    assert.deepEqual(h.counts, after);
    assert.equal(h.listeners.length, 1);
    assert.equal(h.active.size, 1);
    assert.equal(h.environment.operations.length, writes);
    assert.deepEqual(h.environment.snapshotStorage(), before);
});

for (const [from, to] of [
    ['2026-12-31T23:59', '2027-01-01T00:00'],
    ['2028-02-28T23:59', '2028-02-29T00:00'],
    ['2028-02-29T23:59', '2028-03-01T00:00'],
    ['2026-12-06T23:59', '2028-05-10T10:00'],
    ['2026-12-06T23:59', '2026-11-03T10:00']
]) test(`tempo financeiro: competência automática acompanha ${from} → ${to} sem replay`, () => {
    const h = createTemporalNavigation(from);
    const before = h.environment.snapshotStorage(), counts = { ...h.counts };
    h.advance(to);
    assert.equal(h.today(), to.slice(0, 10));
    assert.equal(h.financeiro.filter, to.slice(0, 7));
    assert.equal(h.financeiro.intencaoConsultaMensal, 'automatica');
    assert.equal(h.reference(), to.slice(0, 10));
    assert.equal(h.consulted(), '');
    assert.equal(h.counts.panel - counts.panel, Number(from.slice(0, 7) !== to.slice(0, 7)));
    assert.equal(h.counts.agenda, counts.agenda);
    assert.equal(h.counts.home, counts.home + 1);
    assert.equal(h.counts.summary, counts.summary + 1);
    h.repeat(); assert.equal(h.counts.home, counts.home + 1);
    assert.equal(h.active.size, 1);
    assert.deepEqual(h.environment.snapshotStorage(), before);
});

test('tempo financeiro: mês e dia explicitamente iguais ao atual continuam manuais após virada e fuso', () => {
    const h = createTemporalNavigation('2026-12-31T23:59');
    h.monthly.value = '2026-12'; h.monthly.dispatch('change');
    h.input.value = '2026-12-31'; h.input.dispatch('change');
    const before = h.environment.snapshotStorage(), rows = [...h.list.children];
    h.advance('2027-01-01T00:00', -840);
    assert.equal(h.financeiro.filter, '2026-12');
    assert.equal(h.financeiro.intencaoConsultaMensal, 'manual');
    assert.equal(h.consulted(), '2026-12-31');
    assert.equal(h.reference(), '2026-12-31');
    assert.equal(h.relative('2026-12-31'), 'ONTEM');
    assert.deepEqual(h.list.children, rows);
    const counts = { ...h.counts };
    h.advance('2027-01-01T00:01', 120);
    assert.deepEqual(h.counts, counts);
    h.advance('2026-12-30T23:00', 120);
    assert.equal(h.relative('2026-12-31'), 'AMANHÃ');
    assert.equal(h.consulted(), '2026-12-31');
    assert.equal(h.active.size, 1);
    assert.deepEqual(h.environment.snapshotStorage(), before);
});

test('tempo financeiro: formulário parcelado e edição com comprovante sobrevivem a eventos sem gravações', () => {
    const h = createTemporalNavigation('2026-12-31T23:59');
    const form = createSpecificSubmit(h.environment.CheckData, { obterDataReferenciaFormulario: h.reference });
    form.manager.abrirNovoRegistroFinanceiro();
    form.fields.inputDespesaVisual.value = 'Rascunho temporal';
    form.fields.inputValorVisual.value = '12,34';
    form.chooseType('parcelado'); form.setQuantity('3');
    const dateNode = form.fields.inputVencimento;
    const before = h.environment.snapshotStorage();
    dateNode.focus();
    h.advance('2027-01-01T00:00'); h.advance('2027-02-01T00:00'); h.repeat();
    assert.equal(form.manager.financeiroNovoDialog.open, true);
    assert.equal(form.fields.inputVencimento, dateNode);
    assert.equal(FormElement.focused, dateNode);
    assert.equal(dateNode.value, '2026-12-31');
    assert.equal(form.fields.inputQuantidadeParcelasVisual.value, '3x');
    assert.equal(form.fields.inputDespesaVisual.value, 'Rascunho temporal');
    assert.deepEqual(h.environment.snapshotStorage(), before);
    form.cancel();
    const original = h.environment.CheckData.adicionar('financeiro', financialRecord({
        pago: true, comprovante: { nome: 'nota.pdf', tipo: 'application/pdf', dados: 'data:application/pdf;base64,QQ==' }
    }));
    form.manager.financeiroFormulario.editar(original);
    form.fields.textareaDescricao.value = 'Editar sem perder';
    const editingStorage = h.environment.snapshotStorage();
    h.advance('2025-02-01T00:00');
    assert.equal(form.manager.financeiroEditingId, original.id);
    assert.equal(dateNode.value, original.data);
    assert.equal(form.fields.textareaDescricao.value, 'Editar sem perder');
    assert.deepEqual(h.environment.snapshotStorage(), editingStorage);
    form.submit();
    const saved = h.environment.CheckData.listar('financeiro').find(r => r.id === original.id);
    assert.deepEqual(saved.comprovante, original.comprovante);
    assert.equal(saved.data, original.data);
    assert.equal(saved.descricao, 'Editar sem perder');
});

test('fonte financeira: inicialização tardia, rótulos e resumo usam a data civil do CheckClock', () => {
    const clock = { obterEstado: () => ({ dataLocal: '2028-02-29' }) };
    const h = createAgendaNavigation({ CheckClock: clock });
    assert.equal(h.today(), '2028-02-29');
    assert.equal(h.reference(), '2028-02-29');
    assert.equal(h.financeiro.filter, '2028-02');
    assert.equal(h.relative('2028-02-29'), 'HOJE');
    assert.equal(h.relative('2028-02-28'), 'ONTEM');
    assert.equal(h.relative('2028-03-01'), 'AMANHÃ');
    const resumo = require('../financeiro/resumo.js');
    resumo.configurarDependencias({ obterDataHoje: h.today });
    const registros = ['2028-02-28', '2028-02-29', '2028-03-01'].map(data => financialRecord({ data }));
    assert.deepEqual(resumo.calcularResumoFinanceiro(registros, '2028-03').atrasadas.map(r => r.data), ['2028-02-28']);
    assert.throws(() => createAgendaNavigation({ CheckClock: { obterEstado: () => null } }), /Inicialize CheckClock/);
});

test('agenda financeira inicia em TODAS, consulta data e retorna a TODAS pelo handler real', () => {
    const h = createAgendaNavigation();
    const titles = () => h.list.children.filter(n => n.record).map(n => n.record.titulo);
    const before = h.environment.snapshotStorage();
    const writes = h.environment.operations.length;
    assert.equal(h.input.value, '');
    assert.deepEqual(titles(), ['Novembro', 'Dezembro']);
    h.input.value = '2026-12-06'; h.input.dispatch('change');
    assert.deepEqual(titles(), ['Dezembro']);
    const clear = h.header.querySelector('.check-finance-day-calendar');
    assert.equal(clear.attributes['aria-label'], 'Limpar filtro e mostrar todas as despesas');
    clear.dispatch('click');
    assert.equal(h.input.value, '');
    assert.equal(h.reference(), '2026-12-06');
    assert.deepEqual(titles(), ['Novembro', 'Dezembro']);
    assert.deepEqual(h.environment.snapshotStorage(), before);
    assert.equal(h.environment.operations.length, writes);
});

test('consulta mensal pelo seletor opcional não substitui a data específica nem TODAS', () => {
    const h = createAgendaNavigation();
    const before = h.environment.snapshotStorage();
    h.input.value = '2026-12-06'; h.input.dispatch('change');
    h.monthly.value = '2026-11'; h.monthly.dispatch('change');
    assert.equal(h.financeiro.filter, '2026-11');
    assert.deepEqual(Array.from(h.financeiro.visible, r => r.titulo), ['Novembro']);
    assert.equal(h.input.value, '2026-12-06');
    assert.deepEqual(h.list.children.filter(n => n.record).map(n => n.record.titulo), ['Dezembro']);
    h.header.querySelector('.check-finance-day-calendar').dispatch('click');
    assert.equal(h.financeiro.filter, '2026-11');
    assert.equal(h.list.children.filter(n => n.record).length, 2);
    h.monthly.value = '2026-12'; h.monthly.dispatch('change');
    assert.equal(h.input.value, '');
    assert.deepEqual(Array.from(h.financeiro.visible, r => r.titulo), ['Dezembro', 'Receita']);
    assert.deepEqual(h.environment.snapshotStorage(), before);
});

test('cadastro financeiro usa data explícita ou referência e mantém título sem seletor mensal', () => {
    const { CheckData } = createCheckDataEnvironment({ Date: FinancialDate });
    const h = createSpecificSubmit(CheckData);
    h.manager.abrirNovoRegistroFinanceiro('2027-01-31');
    assert.equal(h.fields.inputVencimento.value, '2027-01-31');
    h.cancel();
    h.manager.abrirNovoRegistroFinanceiro();
    assert.equal(h.fields.inputVencimento.value, '2026-12-06');
    assert.equal(h.byClass('financeiro-layout-novo__title').textContent, 'Cadastrar conta');
    for (const name of ['actions', 'month', 'month-label', 'month-chevron', 'month-select']) {
        assert.equal(h.byClass('financeiro-layout-novo__' + name), null);
    }
    h.cancel();
    assert.equal(CheckData.listar('financeiro').length, 0);
});

test('estados financeiros: hoje civil independe da consulta e da referência, sem atualização automática', () => {
    let now = [2026, 11, 6, 12];
    class ControlledDate extends Date {
        constructor(...args) { super(...(args.length ? args : now)); }
    }
    const h = createAgendaNavigation({ Date: ControlledDate });
    const before = h.environment.snapshotStorage();
    const writes = h.environment.operations.length;
    h.input.value = '2025-02-28'; h.input.dispatch('change');
    assert.equal(h.today(), '2026-12-06');
    assert.equal(h.consulted(), '2025-02-28');
    assert.equal(h.reference(), '2025-02-28');
    h.move(1);
    assert.equal(h.reference(), '2025-03-01');
    assert.equal(h.consulted(), '2025-03-01');
    assert.equal(h.input.value, '2025-03-01');
    assert.equal(h.financeiro.filter, '2026-12');
    now = [2027, 0, 2, 12];
    assert.equal(h.today(), '2027-01-02');
    assert.equal(h.reference(), '2025-03-01');
    assert.equal(h.consulted(), '2025-03-01');
    assert.equal(h.financeiro.filter, '2026-12');
    h.header.querySelector('.check-finance-day-calendar').dispatch('click');
    assert.equal(h.reference(), '2027-01-02');
    assert.equal(h.consulted(), '');
    h.render(); h.render();
    assert.equal(h.input.value, '');
    assert.equal(h.consulted(), '');
    assert.equal(h.list.children.filter(n => n.record).length, 2);
    assert.deepEqual(h.environment.snapshotStorage(), before);
    assert.equal(h.environment.operations.length, writes);
});

test('estados financeiros: seleção explícita do mês atual é manual e não muda TODAS', () => {
    const h = createAgendaNavigation();
    const before = h.environment.snapshotStorage();
    const writes = h.environment.operations.length;
    assert.equal(h.financeiro.intencaoConsultaMensal, 'automatica');
    h.monthly.value = h.today().slice(0, 7); h.monthly.dispatch('change');
    assert.equal(h.financeiro.intencaoConsultaMensal, 'manual');
    assert.equal(h.financeiro.filter, '2026-12');
    assert.equal(h.consulted(), '');
    h.move(-1);
    assert.equal(h.financeiro.intencaoConsultaMensal, 'manual');
    assert.equal(h.financeiro.filter, '2026-12');
    h.monthly.value = '2026-11'; h.monthly.dispatch('change');
    h.monthly.value = '2026-12'; h.monthly.dispatch('change');
    assert.equal(h.financeiro.intencaoConsultaMensal, 'manual');
    assert.equal(h.consulted(), '2026-12-05');
    assert.deepEqual(h.environment.snapshotStorage(), before);
    assert.equal(h.environment.operations.length, writes);
});

test('estados financeiros: cadastro e edição abertos preservam data e dados após navegação e troca mensal', () => {
    const h = createAgendaNavigation();
    const form = createSpecificSubmit(h.environment.CheckData, {
        obterDataReferenciaFormulario: h.reference
    });
    const before = h.environment.snapshotStorage();
    const writes = h.environment.operations.length;
    form.manager.abrirNovoRegistroFinanceiro();
    const dateNode = form.fields.inputVencimento;
    assert.equal(dateNode.value, '2026-12-06');
    form.fields.inputDespesaVisual.value = 'Cadastro independente';
    form.fields.inputValorVisual.value = '45,67';
    form.fields.textareaDescricao.value = 'Rascunho';
    form.chooseType('parcelado'); form.setQuantity('4');
    h.input.value = '2027-01-31'; h.input.dispatch('change');
    h.monthly.value = '2026-11'; h.monthly.dispatch('change');
    h.move(1);
    assert.equal(h.reference(), '2027-02-01');
    assert.equal(form.manager.financeiroNovoDialog.open, true);
    assert.equal(form.fields.inputVencimento, dateNode);
    assert.equal(dateNode.value, '2026-12-06');
    assert.equal(form.fields.inputDespesaVisual.value, 'Cadastro independente');
    assert.equal(form.fields.textareaDescricao.value, 'Rascunho');
    assert.equal(form.fields.inputQuantidadeParcelasVisual.value, '4x');
    assert.deepEqual(h.environment.snapshotStorage(), before);
    assert.equal(h.environment.operations.length, writes);
    form.submit();
    const record = h.environment.CheckData.listar('financeiro').find(r => r.titulo === 'Cadastro independente');
    assert.equal(record.data, '2026-12-06');
    assert.equal(record.tipoLancamento, 'parcelado');
    assert.equal(record.quantidadeParcelas, 4);
    assert.equal(record.valorCentavos, 4567);
    const saved = h.environment.snapshotStorage();
    form.manager.financeiroFormulario.editar(record);
    form.fields.textareaDescricao.value = 'Não salvar';
    h.header.querySelector('.check-finance-day-calendar').dispatch('click');
    assert.equal(dateNode.value, record.data);
    assert.equal(form.manager.financeiroEditingId, record.id);
    form.cancel();
    assert.deepEqual(h.environment.snapshotStorage(), saved);
    form.manager.abrirNovoRegistroFinanceiro();
    assert.equal(dateNode.value, h.reference());
    form.cancel();
    assert.deepEqual(h.environment.snapshotStorage(), saved);
});

for (const tipoLancamento of ['avista', 'mensal', 'parcelado']) {
    test(`lançamento ${tipoLancamento} preserva recorrencia fixa e gera somente parcelas autorizadas`, () => {
        const environment = createCheckDataEnvironment({ Date: FinancialDate });
        const h = createSpecificSubmit(environment.CheckData, {
            tipoLancamento, quantidadeParcelas: 3, data: '2027-01-31'
        });
        h.submit();
        const [record] = environment.CheckData.listar('financeiro');
        assert.equal(environment.CheckData.listar('financeiro').length, tipoLancamento === 'parcelado' ? 3 : 1);
        assert.equal(record.data, tipoLancamento === 'parcelado' ? '2026-12-31' : '2027-01-31');
        assert.equal(record.valorCentavos, 12590);
        assert.equal(record.tipoLancamento, tipoLancamento);
        assert.equal(record.quantidadeParcelas, tipoLancamento === 'parcelado' ? 3 : null);
        const before = environment.snapshotStorage();
        h.manager.financeiroFormulario.editar(record);
        h.cancel();
        h.manager.abrirNovoRegistroFinanceiro('2027-03-01');
        h.cancel();
        assert.deepEqual(environment.snapshotStorage(), before);
        assert.equal(environment.events.filter(e => e.type === 'check:dados-alterados').length, 1);
    });
}

test('formulário específico cadastra despesa no CheckData real', () => {
    const { CheckData } = createCheckDataEnvironment();
    const form = createSpecificSubmit(CheckData, { titulo: 'Aluguel', valor: '125,90' });
    form.submit();

    const [saved] = CheckData.listar('financeiro');
    assert.equal(saved.titulo, 'Aluguel');
    assert.equal(saved.valorCentavos, 12590);
    assert.equal(saved.tipo, 'despesa');
    assert.equal(saved.data, '2026-12-20');
    assert.equal(saved.tipoLancamento, 'mensal');
    assert.equal(saved.pago, false);
    assert.equal(saved.prioritaria, false);
    assert.equal(form.manager.financeiroNovoDialog.open, false);
    assert.equal(form.status.at(-1).message, 'Registro salvo.');
});

test('edição específica atualiza o registro existente e preserva seus demais campos', () => {
    const { CheckData } = createCheckDataEnvironment();
    const original = CheckData.adicionar('financeiro', financialRecord({
        tipoLancamento: 'parcelado', quantidadeParcelas: 3,
        pago: true, comprovante: { nome: 'nota.pdf', tipo: 'application/pdf', dados: 'data:application/pdf;base64,QQ==' }
    }));
    const form = createSpecificSubmit(CheckData, {
        editingId: original.id, titulo: 'Aluguel atualizado',
        tipoLancamento: 'parcelado', quantidadeParcelas: 3
    });
    form.submit();

    const [updated] = CheckData.listar('financeiro');
    assert.equal(CheckData.listar('financeiro').length, 1);
    assert.equal(updated.id, original.id);
    assert.equal(updated.titulo, 'Aluguel atualizado');
    assert.equal(updated.tipoLancamento, 'parcelado');
    assert.equal(updated.quantidadeParcelas, 3);
    assert.equal(updated.pago, true);
    assert.deepEqual(updated.comprovante, original.comprovante);
    assert.equal(updated.descricao, original.descricao);
});

test('edição específica preserva prioridade, descrição e data informadas no formulário', () => {
    const { CheckData } = createCheckDataEnvironment();
    const original = CheckData.adicionar('financeiro', financialRecord());
    createSpecificSubmit(CheckData, {
        editingId: original.id, descricao: 'Nova descrição', data: '2027-01-05', prioritaria: true
    }).submit();
    const saved = CheckData.listar('financeiro')[0];
    assert.equal(saved.descricao, 'Nova descrição');
    assert.equal(saved.data, '2027-01-05');
    assert.equal(saved.prioritaria, true);
});

test('bot\u00e3o Cancelar fecha a edi\u00e7\u00e3o sem persistir os campos alterados', () => {
    const { CheckData } = createCheckDataEnvironment(); const original = CheckData.adicionar('financeiro', financialRecord());
    const form = createSpecificSubmit(CheckData, { editingId: original.id, titulo: 'N\u00e3o salvar' }); form.cancel();
    assert.equal(CheckData.listar('financeiro')[0].titulo, original.titulo); assert.equal(form.confirms.length, 0);
    assert.equal(form.manager.financeiroEditingId, null); assert.equal(form.manager.financeiroNovoDialog.open, false);
});

test('registro removido depois da abertura da edi\u00e7\u00e3o n\u00e3o \u00e9 recriado', () => {
    const { CheckData } = createCheckDataEnvironment();
    const original = CheckData.adicionar('financeiro', financialRecord());
    const form = createSpecificSubmit(CheckData, { editingId: original.id });
    CheckData.remover('financeiro', original.id);
    form.submit();
    assert.equal(CheckData.listar('financeiro').length, 0);
    assert.equal(form.status.at(-1).type, 'erro');
    assert.match(form.status.at(-1).message, /n\u00e3o existe mais/);
});

test('parcelamento real aceita quantidade inteira e persiste o valor escolhido', () => {
    const { CheckData } = createCheckDataEnvironment(); const form = createSpecificSubmit(CheckData);
    form.chooseType('parcelado'); form.setQuantity('12');
    assert.equal(form.fields.inputQuantidadeParcelasVisual.value, '12x'); form.submit();
    assert.equal(CheckData.listar('financeiro')[0].quantidadeParcelas, 12);
    assert.equal(CheckData.listar('financeiro').length, 12);
});

for (const valor of ['', '1', '1.5']) {
    test(`parcelamento real rejeita quantidade ${JSON.stringify(valor)}`, () => {
        const { CheckData } = createCheckDataEnvironment(); const form = createSpecificSubmit(CheckData);
        form.chooseType('parcelado'); form.fields.inputQuantidadeParcelas.value = valor; form.fields.formParcelas.dispatch('submit');
        assert.equal(form.byClass('financeiro-parcelas-dialog__error').hidden, false);
        assert.equal(form.fields.inputQuantidadeParcelasVisual.value, '');
        assert.equal(form.fields.dialogoParcelas.open, true); assert.equal(CheckData.listar('financeiro').length, 0);
    });
}

test('cancelar escolha de parcelas restaura o tipo anterior no handler real', () => {
    const { CheckData } = createCheckDataEnvironment(); const form = createSpecificSubmit(CheckData);
    form.chooseType('parcelado'); assert.equal(form.fields.dialogoParcelas.open, true);
    form.byClass('financeiro-parcelas-dialog__cancel').dispatch('click');
    assert.equal(form.fields.seletorTipo.value, 'mensal'); assert.equal(form.fields.dialogoParcelas.open, false);
});

test('reabrir formul\u00e1rio n\u00e3o reutiliza quantidade anterior', () => {
    const { CheckData } = createCheckDataEnvironment(); const form = createSpecificSubmit(CheckData);
    form.chooseType('parcelado'); form.setQuantity('8');
    assert.equal(form.fields.inputQuantidadeParcelasVisual.value, '8x'); form.cancel();
    form.manager.abrirNovoRegistroFinanceiro(); form.chooseType('parcelado');
    assert.equal(form.fields.inputQuantidadeParcelas.value, ''); assert.equal(form.fields.inputQuantidadeParcelasVisual.value, '');
});

test('duplicidade específica considera tipo de lançamento e exclui o id em edição', () => {
    const { CheckData } = createCheckDataEnvironment();
    const duplicate = CheckData.adicionar('financeiro', financialRecord({ titulo: 'Aluguel' }));
    const form = createSpecificSubmit(CheckData, { titulo: 'Aluguel', confirm: false });
    form.submit();
    assert.equal(CheckData.listar('financeiro').length, 1);
    assert.equal(form.confirms.length, 1);

    const edit = createSpecificSubmit(CheckData, {
        editingId: duplicate.id, titulo: 'Aluguel', tipoLancamento: 'mensal'
    });
    edit.submit();
    assert.equal(edit.confirms.length, 0);
});

test('duplicidade específica diferencia tipo de lançamento', () => {
    const { CheckData } = createCheckDataEnvironment();
    CheckData.adicionar('financeiro', financialRecord({ titulo: 'Internet', tipoLancamento: 'mensal' }));
    const form = createSpecificSubmit(CheckData, {
        titulo: 'Internet', tipoLancamento: 'avista', confirm: false
    });
    form.submit();
    assert.equal(form.confirms.length, 0);
    assert.equal(CheckData.listar('financeiro').length, 2);
});

test('comparador específico considera tipo, data, valor e título', () => {
    const variants = [
        { tipo: 'receita' },
        { data: '2026-12-21' },
        { valorCentavos: 100 },
        { titulo: 'Outra despesa' }
    ];
    for (const variant of variants) {
        const { CheckData } = createCheckDataEnvironment();
        CheckData.adicionar('financeiro', financialRecord({ titulo: 'Internet' }));
        const form = createSpecificSubmit(CheckData, {
            titulo: 'Internet', valor: '125,90', confirm: false
        });
        // Configurar cada desvio diretamente na coleção persistida real, mantendo o registro válido.
        const [existing] = CheckData.listar('financeiro');
        CheckData.atualizar('financeiro', existing.id, variant);
        form.submit();
        assert.equal(form.confirms.length, 0, JSON.stringify(variant));
    }
});

test('comparador genérico preserva seus critérios distintos do específico', () => {
    const original = financialRecord({ titulo: 'Internet', tipoLancamento: 'mensal' });
    assert.equal(genericDuplicate(original, { ...original, titulo: 'internet ' }), true);
    assert.equal(genericDuplicate(original, { ...original, tipoLancamento: 'avista' }), true);
    assert.equal(genericDuplicate(original, { ...original, data: '2026-12-21' }), false);
    assert.equal(genericDuplicate(original, { ...original, tipo: 'receita' }), false);
});

test('submit genérico confirma duplicidade e cancelamento não grava', async () => {
    const { CheckData } = createCheckDataEnvironment();
    CheckData.adicionar('financeiro', financialRecord({ titulo: 'Internet' }));
    const form = createGenericForm(CheckData, { data: { titulo: 'internet' }, confirm: false });
    await form.callback({ preventDefault() {} });
    assert.equal(CheckData.listar('financeiro').length, 1);
    assert.equal(form.confirms.length, 1);
    assert.equal(form.manager.submitButton.disabled, false);
    assert.equal(form.status.at(-1).message, 'Cadastro duplicado cancelado.');
});

test('submit genérico não testa registro editado contra si mesmo', async () => {
    const { CheckData } = createCheckDataEnvironment();
    const original = CheckData.adicionar('financeiro', financialRecord());
    const form = createGenericForm(CheckData, {
        editingId: original.id,
        data: { titulo: 'Editado' }
    });
    await form.callback({ preventDefault() {} });
    assert.equal(form.confirms.length, 0);
    assert.equal(CheckData.listar('financeiro').length, 1);
    assert.equal(CheckData.listar('financeiro')[0].titulo, 'Editado');
});

test('formulário genérico preenche os campos reais de edição e usa CheckData para salvar', async () => {
    const fields = {
        tipo: { value: '' }, titulo: { value: '' }, descricao: { value: '' },
        valor: { value: '' }, data: { value: '' }, pago: { checked: false },
        prioritaria: { checked: false }
    };
    fillGenericForm({ elements: fields }, financialRecord({ tipo: 'receita', pago: true }));
    assert.equal(fields.tipo.value, 'receita');
    assert.equal(fields.valor.value, '125,90');
    assert.equal(fields.data.value, '2026-12-20');
    assert.equal(fields.pago.checked, true);

    const { CheckData } = createCheckDataEnvironment();
    const form = createGenericForm(CheckData, { data: { tipo: 'receita', pago: true } });
    await form.callback({ preventDefault() {} });
    assert.equal(CheckData.listar('financeiro')[0].tipo, 'receita');
    assert.equal(CheckData.listar('financeiro')[0].pago, true);
});

test('CheckData real rejeita atualização de registro que deixou de existir', async () => {
    const { CheckData } = createCheckDataEnvironment();
    const original = CheckData.adicionar('financeiro', financialRecord());
    CheckData.remover('financeiro', original.id);
    const form = createGenericForm(CheckData, { editingId: original.id });
    await form.callback({ preventDefault() {} });
    assert.equal(CheckData.listar('financeiro').length, 0);
    assert.match(form.status.at(-1).message, /removido em outra sess/);
});

test('handler change real atualiza o r\u00f3tulo visual da data', () => {
    const { CheckData } = createCheckDataEnvironment();
    const form = createSpecificSubmit(CheckData);
    form.fields.inputVencimento.value = '2026-12-09';
    form.fields.inputVencimento.dispatch('change');
    assert.equal(form.fields.displayData.textContent, '09/12/26');
    form.fields.inputVencimento.value = '';
    form.fields.inputVencimento.dispatch('change');
    assert.equal(form.fields.displayData.textContent, 'dd/mm/aa');
});

test('abertura e edi\u00e7\u00e3o sincronizam o r\u00f3tulo sem alterar o input real', () => {
    const { CheckData } = createCheckDataEnvironment();
    const form = createSpecificSubmit(CheckData);
    form.manager.abrirNovoRegistroFinanceiro('2026-12-11');
    assert.equal(form.fields.inputVencimento.value, '2026-12-11');
    assert.equal(form.fields.displayData.textContent, '11/12/26');
    const record = CheckData.adicionar('financeiro', financialRecord({ data: '2027-01-05' }));
    form.manager.financeiroFormulario.editar(record);
    assert.equal(form.fields.inputVencimento.value, '2027-01-05');
    assert.equal(form.fields.displayData.textContent, '05/01/27');
    assert.equal(CheckData.listar('financeiro')[0].data, '2027-01-05');
});

test('rótulo acompanha abertura, edição, alteração, cancelamento e limpeza', () => {
    const { CheckData } = createCheckDataEnvironment();
    const form = createSpecificSubmit(CheckData);
    const assertDate = (real, visual) => {
        assert.equal(form.fields.inputVencimento.value, real);
        assert.equal(form.fields.displayData.textContent, visual);
    };
    form.manager.abrirNovoRegistroFinanceiro();
    assertDate('2026-12-06', '06/12/26');
    assert.equal(form.manager.financeiroNovoDialog.open, true);
    form.fields.inputVencimento.value = '2026-12-31';
    form.fields.inputVencimento.dispatch('change');
    assertDate('2026-12-31', '31/12/26');
    form.fields.inputVencimento.value = '';
    form.fields.inputVencimento.dispatch('change');
    assertDate('', 'dd/mm/aa');
    form.fields.inputVencimento.value = '2027-01-01';
    form.fields.inputVencimento.dispatch('change');
    form.cancel();
    assertDate('', 'dd/mm/aa');
    assert.equal(form.manager.financeiroNovoDialog.open, false);
    assert.equal(CheckData.listar('financeiro').length, 0);

    form.manager.abrirNovoRegistroFinanceiro('2027-02-28');
    assertDate('2027-02-28', '28/02/27');
    form.fields.inputDespesaVisual.value = 'Data preservada';
    form.fields.inputValorVisual.value = '125,90';
    form.submit();
    const [saved] = CheckData.listar('financeiro');
    assert.ok(saved, form.manager.status.textContent);
    assert.equal(saved.data, '2027-02-28');
    assertDate('', 'dd/mm/aa');
    assert.equal(form.manager.financeiroNovoDialog.open, false);

    form.manager.financeiroFormulario.editar(saved);
    assertDate('2027-02-28', '28/02/27');
    form.fields.inputVencimento.value = '2028-02-29';
    form.fields.inputVencimento.dispatch('change');
    assertDate('2028-02-29', '29/02/28');
    form.submit();
    assertDate('', 'dd/mm/aa');
    assert.equal(CheckData.listar('financeiro').length, 1);
    const [edited] = CheckData.listar('financeiro');
    assert.equal(edited.id, saved.id);
    assert.equal(edited.data, '2028-02-29');

    form.manager.financeiroFormulario.editar(edited);
    assertDate('2028-02-29', '29/02/28');
    form.fields.inputVencimento.value = '2029-01-01';
    form.fields.inputVencimento.dispatch('change');
    form.cancel();
    assertDate('', 'dd/mm/aa');
    assert.equal(CheckData.listar('financeiro')[0].data, '2028-02-29');
    form.manager.abrirNovoRegistroFinanceiro();
    assertDate('2026-12-06', '06/12/26');
    form.cancel();
});

test('leitor real aceita PDF/JPEG/PNG/WebP e mantém o formato { nome, tipo, dados }', async () => {
    const reader = createReaderEnvironment();
    for (const type of ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']) {
        const receipt = await reader({ name: 'arquivo'.repeat(30) + '.pdf', type, size: 1024 * 1024 });
        assert.deepEqual(Object.keys(receipt), ['nome', 'tipo', 'dados']);
        assert.equal(receipt.nome.length <= 180, true);
        assert.equal(receipt.tipo, type);
        assert.equal(receipt.dados, `data:${type};base64,QUJD`);
    }
});

for (const type of ['text/plain', 'image/gif', '']) {
    test(`leitor real rejeita comprovante do tipo ${JSON.stringify(type)}`, async () => {
        await assert.rejects(
            createReaderEnvironment()({ name: 'arquivo', type, size: 10 }),
            /Use um comprovante/
        );
    });
}

test('leitor real rejeita arquivo acima de 1 MB e propaga erro de leitura', async () => {
    const reader = createReaderEnvironment();
    await assert.rejects(
        reader({ name: 'grande.pdf', type: 'application/pdf', size: 1024 * 1024 + 1 }),
        /1 MB/
    );
    await assert.rejects(
        createReaderEnvironment('error')({ name: 'falha.pdf', type: 'application/pdf', size: 10 }),
        /comprovante selecionado/
    );
});

test('prepareForm genérico preserva, remove e substitui comprovante sem mudar o esquema', async () => {
    const existingReceipt = {
        nome: 'antigo.pdf', tipo: 'application/pdf', dados: 'data:application/pdf;base64,QQ=='
    };
    const form = (file = null, remove = false) => ({
        dataset: { receitaExtra: 'false' },
        elements: {
            valor: { value: '19,99' }, removerComprovante: { checked: remove },
            arquivoComprovante: { files: file ? [file] : [] }, tipo: { value: 'despesa' },
            titulo: { value: 'Conta' }, descricao: { value: 'Descrição' },
            data: { value: '2026-12-12' }, pago: { checked: true },
            prioritaria: { checked: true }
        }
    });

    const preserved = await prepareGenericForm(form(), { pago: true, comprovante: existingReceipt });
    assert.deepEqual(preserved.comprovante, existingReceipt);
    assert.deepEqual(await prepareGenericForm(form(null, true), { pago: true, comprovante: existingReceipt }).then((data) => data.comprovante), null);

    const replacement = await prepareGenericForm(
        form({ name: 'novo.png', type: 'image/png', size: 10 }),
        { pago: true, comprovante: existingReceipt }
    );
    assert.deepEqual(replacement.comprovante, {
        nome: 'novo.png', tipo: 'image/png', dados: 'data:image/png;base64,QUJD'
    });
    assert.deepEqual(Object.keys(replacement.comprovante), ['nome', 'tipo', 'dados']);
});

test('CheckData real continua dono da validação, esquema e persistência do comprovante', () => {
    const { CheckData, store, operations } = createCheckDataEnvironment();
    const receipt = { nome: 'recibo.pdf', tipo: 'application/pdf', dados: 'data:application/pdf;base64,QQ==' };
    const saved = CheckData.adicionar('financeiro', financialRecord({ pago: true, comprovante: receipt }));
    assert.deepEqual(JSON.parse(JSON.stringify(saved.comprovante)), receipt);
    assert.equal(operations.filter((operation) => operation.type === 'setItem').length, 1);
    assert.match(store.get('check:dados:financeiro'), /"versaoEsquema":1/);
    assert.throws(() => CheckData.adicionar('financeiro', financialRecord({
        comprovante: { ...receipt, dados: 'não é Data URL' }
    })), /formato/);
    assert.equal(CheckData.listar('financeiro').length, 1);
});

test('feedback financeiro: erro fica no modal, preserva campos e retorna sem duplicacao ao fechar', () => {
    const ambiente = createCheckDataEnvironment();
    const form = createSpecificSubmit(ambiente.CheckData);
    const { manager, fields, root, document } = form;
    const feedback = manager.status;
    manager.abrirNovoRegistroFinanceiro();
    fields.inputDespesaVisual.value = 'Despesa de regressao';
    fields.inputValorVisual.value = '125,90';
    fields.textareaDescricao.value = 'Preservar apos falha';
    const valores = [fields.inputDespesaVisual.value, fields.inputValorVisual.value,
        fields.inputVencimento.value, fields.textareaDescricao.value];
    assert.equal(feedback.parentElement, manager.financeiroNovoDialog);
    const armazenamento = ambiente.snapshotStorage();
    const setOriginal = ambiente.store.set;
    ambiente.store.set = () => { throw new Error('Falha sintetica de armazenamento'); };
    try {
        for (let tentativa = 0; tentativa < 2; tentativa++) {
            form.submit();
            assert.equal(manager.financeiroNovoDialog.open, true);
            assert.equal(feedback.parentElement, manager.financeiroNovoDialog);
            assert.equal(feedback.attributes.role, 'status');
            assert.equal(feedback.attributes['aria-live'], 'polite');
            assert.equal(form.status.at(-1).type, 'erro');
            assert.match(feedback.textContent, /salvar.*financeiro|armazenamento/);
            assert.equal(feedback.scrollOptions.block, 'nearest');
            assert.deepEqual([fields.inputDespesaVisual.value, fields.inputValorVisual.value,
                fields.inputVencimento.value, fields.textareaDescricao.value], valores);
            assert.equal(ambiente.CheckData.listar('financeiro').length, 0);
            assert.deepEqual(ambiente.snapshotStorage(), armazenamento);
            assert.equal(manager.financeiroNovoDialog.children.filter(n => n === feedback).length, 1);
        }
    } finally { ambiente.store.set = setOriginal; }
    form.cancel();
    assert.equal(feedback.parentElement, root);
    manager.abrirNovoRegistroFinanceiro();
    assert.equal(feedback.textContent, '');
    assert.equal(feedback.erro, false);
    assert.equal(feedback.parentElement, manager.financeiroNovoDialog);
    manager.financeiroNovoDialog.dispatch('close'); // close antigo nao deve retirar feedback de modal reaberto.
    assert.equal(feedback.parentElement, manager.financeiroNovoDialog);
    manager.financeiroNovoDialog.close(); // Mesmo evento close emitido pelo fechamento nativo com Escape.
    assert.equal(feedback.parentElement, root);
    const registro = ambiente.CheckData.adicionar('financeiro', financialRecord());
    manager.financeiroFormulario.editar(registro);
    assert.equal(feedback.parentElement, manager.financeiroNovoDialog);
    assert.equal(feedback.erro, false);
    form.submit();
    assert.equal(manager.financeiroNovoDialog.open, false);
    assert.equal(feedback.parentElement, root);
    assert.equal(form.status.at(-1).type, 'sucesso');
    const contar = node => (node === feedback ? 1 : 0) + node.children.reduce((s, filho) => s + contar(filho), 0);
    assert.equal(contar(root) + contar(document.body), 1);
});

test('formulario especializado reutiliza comprovante opcional e preserva contrato declarado', () => {
    const { CheckData } = createCheckDataEnvironment();
    const form = createSpecificSubmit(CheckData);
    const arquivo = findElement(form.root, (node) => node.tagName === 'input' && node.type === 'file');
    assert.ok(arquivo);
    assert.equal(Boolean(arquivo.required), false);
    assert.equal(arquivo.name, 'arquivoComprovante');
    assert.equal(arquivo.accept, 'application/pdf,image/jpeg,image/png,image/webp');
    assert.equal(CheckData.listar('financeiro').length, 0);
    assert.equal(form.byClass('financeiro-comprovante-compartilhado').querySelector('input'), arquivo);
    assert.match(script, /name:\s*["']arquivoComprovante["'][\s\S]*?type:\s*["']file["']/);
});

// CPD-07.1: promises controladas; nenhuma espera temporal arbitraria.
function promessaControlada() {
    let resolver, rejeitar;
    const promise = new Promise((resolve, reject) => { resolver = resolve; rejeitar = reject; });
    return { promise, resolver, rejeitar };
}
const eventoSubmitCpd071 = () => ({ preventDefault() {} });
test('CPD-07.1: dois submits em preparacao produzem uma unica gravacao', async () => {
    const { CheckData } = createCheckDataEnvironment();
    const espera = promessaControlada();
    const h = createGenericForm(CheckData, { prepare: () => espera.promise });
    const primeira = h.callback(eventoSubmitCpd071());
    await h.callback(eventoSubmitCpd071());
    espera.resolver(financialRecord()); await primeira;
    assert.equal(CheckData.listar('financeiro').length, 1);
    assert.equal(h.manager.submitButton.disabled, false);
});
test('CPD-07.1: cancelar preparacao impede persistencia e erro tardio', async () => {
    for (const falha of [false, true]) {
        const { CheckData } = createCheckDataEnvironment();
        const espera = promessaControlada();
        const h = createGenericForm(CheckData, { prepare: () => espera.promise });
        const pendente = h.callback(eventoSubmitCpd071());
        h.manager.closeForm(); const status = h.status.slice();
        if (falha) espera.rejeitar(new Error('leitura antiga')); else espera.resolver(financialRecord());
        await pendente;
        assert.equal(CheckData.listar('financeiro').length, 0);
        assert.deepEqual(h.status, status);
        assert.equal(h.manager.editingId, null);
    }
});
test('CPD-07.1: operacao antiga nao fecha nem reabilita nova operacao', async () => {
    const { CheckData } = createCheckDataEnvironment();
    const antiga = promessaControlada(), nova = promessaControlada(); let chamadas = 0;
    const h = createGenericForm(CheckData, { prepare: () => (++chamadas === 1 ? antiga : nova).promise });
    const a = h.callback(eventoSubmitCpd071()); h.manager.closeForm();
    h.manager.form.hidden = false;
    const b = h.callback(eventoSubmitCpd071()); const identidade = h.manager.financeiroOperacao;
    antiga.resolver(financialRecord({ titulo: 'Antiga' })); await a;
    assert.equal(h.manager.financeiroOperacao, identidade);
    assert.equal(h.manager.submitButton.disabled, true);
    assert.equal(h.manager.form.hidden, false);
    nova.resolver(financialRecord({ titulo: 'Nova' })); await b;
    assert.deepEqual(CheckData.listar('financeiro').map(r => r.titulo), ['Nova']);
});
test('CPD-07.1: destino da edicao e capturado antes do await', async () => {
    const { CheckData } = createCheckDataEnvironment();
    const a = CheckData.adicionar('financeiro', financialRecord({ titulo: 'A' }));
    const b = CheckData.adicionar('financeiro', financialRecord({ titulo: 'B' }));
    const espera = promessaControlada();
    const h = createGenericForm(CheckData, { editingId: a.id, prepare: () => espera.promise });
    const pendente = h.callback(eventoSubmitCpd071()); h.manager.editingId = b.id;
    espera.resolver(financialRecord({ titulo: 'A corrigida' })); await pendente;
    assert.equal(CheckData.listar('financeiro').find(r => r.id === a.id).titulo, 'A corrigida');
    assert.equal(CheckData.listar('financeiro').find(r => r.id === b.id).titulo, 'B');
});
test('CPD-07.1: falha de leitura legitima preserva formulario e libera nova tentativa', async () => {
    const { CheckData } = createCheckDataEnvironment(); const espera = promessaControlada();
    const h = createGenericForm(CheckData, { prepare: () => espera.promise });
    h.manager.form.hidden = false;
    const pendente = h.callback(eventoSubmitCpd071()); espera.rejeitar(new Error('Falha no comprovante')); await pendente;
    assert.match(h.status.at(-1).message, /Falha no comprovante/);
    assert.equal(h.manager.form.hidden, false);
    assert.equal(h.manager.submitButton.disabled, false);
    assert.equal(CheckData.listar('financeiro').length, 0);
});
test('CPD-07.1: persistencia iniciada bloqueia cancelamento e submit ate concluir', async () => {
    const espera = promessaControlada(); let gravacoes = 0;
    const h = createGenericForm({ listar: () => [], adicionar() { gravacoes++; return espera.promise; } });
    const pendente = h.callback(eventoSubmitCpd071()); await Promise.resolve();
    assert.equal(h.manager.financeiroOperacao.fase, 'persistencia');
    h.manager.closeForm(); await h.callback(eventoSubmitCpd071());
    assert.equal(h.manager.submitButton.disabled, true); assert.equal(gravacoes, 1);
    assert.match(h.status.at(-1).message, /Aguarde/);
    espera.resolver(); await pendente;
    assert.equal(h.manager.form.hidden, true); assert.equal(h.manager.financeiroOperacao, null);
});
test('CPD-07.1: prepareForm captura todos os campos antes da leitura do anexo', async () => {
    const espera = promessaControlada();
    const arquivo = {name:'capturado.pdf'};
    let arquivoLido;
    const preparar = new Function('converterMoeda', 'lerArquivoComprovante', 'return (' + inlineFunction('prepareForm') + ');')(() => 1999, file => { arquivoLido = file; return espera.promise; });
    const elements = Object.fromEntries(['tipo','titulo','descricao','data'].map(n => [n, {value: n}]));
    Object.assign(elements, { valor: {value:'19,99'}, pago:{checked:false}, prioritaria:{checked:true}, removerComprovante:{checked:false}, arquivoComprovante:{files:[{}]} });
    const form = {dataset:{receitaExtra:'true'}, elements};
    elements.tipo.value = 'receita';
    elements.arquivoComprovante.files = [arquivo];
    const pendente = preparar(form, null);
    for (const campo of Object.values(elements)) { campo.value = 'alterado'; campo.checked = true; }
    elements.arquivoComprovante.files = [{name:'outro.pdf'}];
    form.dataset.receitaExtra = 'false'; espera.resolver({nome:'capturado.pdf'});
    const dados = await pendente;
    assert.equal(dados.titulo, 'titulo'); assert.equal(dados.data, 'data');
    assert.equal(dados.tipo, 'receita'); assert.equal(dados.descricao, 'descricao');
    assert.equal(dados.pago, true); assert.equal(dados.receitaExtra, true);
    assert.equal(dados.prioritaria, false); assert.equal(arquivoLido, arquivo);
    assert.equal(dados.valorCentavos, 1999); assert.equal(dados.comprovante.nome, 'capturado.pdf');
});
test('CPD-07.1: Escape e Cancelar despesa limpam os mesmos estados sem gravar', () => {
    for (const nativo of [false, true]) {
        const { CheckData } = createCheckDataEnvironment(); const h = createSpecificSubmit(CheckData);
        h.manager.abrirNovoRegistroFinanceiro(); h.chooseType('parcelado'); h.setQuantity('4');
        h.manager.financeiroEditingId = 'temporario';
        if (nativo) h.manager.financeiroNovoDialog.dispatch('cancel', {preventDefault(){}}); else h.cancel();
        assert.equal(h.manager.financeiroEditingId, null);
        assert.equal(h.fields.inputQuantidadeParcelasVisual.value, '');
        assert.equal(h.manager.financeiroNovoDialog.open, false);
        assert.equal(CheckData.listar('financeiro').length, 0);
    }
});

test('CPD-07.1: cancel nativo receita invalida preparacao pelo closeForm real', async () => {
    const {CheckData}=createCheckDataEnvironment(); const espera=promessaControlada();
    const h=createGenericForm(CheckData,{prepare:()=>espera.promise}); let fechamentos=0, impedidos=0;
    h.manager.financeiroReceitaDialog={open:true,close(){this.open=false;fechamentos++;}};
    const cancelar=new Function('manager','return ('+extractFunctionAfter('manager.financeiroReceitaDialog.addEventListener("cancel",')+');')(h.manager);
    const pendente=h.callback(eventoSubmitCpd071());
    cancelar({preventDefault(){impedidos++;}}); espera.resolver(financialRecord()); await pendente;
    assert.equal(impedidos,1); assert.equal(fechamentos,1);
    assert.equal(h.manager.editingId,null); assert.equal(h.manager.form.hidden,true);
    assert.equal(CheckData.listar('financeiro').length,0);
});

test('CPD-07.1.1: remocao temporaria respeita prepareForm e substituicao', async () => {
 const original={nome:'original.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'};
 const elements={valor:{value:'10'},tipo:{value:'receita'},titulo:{value:'Receita'},descricao:{value:''},data:{value:'2026-12-01'},pago:{checked:false},prioritaria:{checked:false},removerComprovante:{checked:true},arquivoComprovante:{files:[]}};
 const form={elements,dataset:{receitaExtra:'true'}};
 assert.equal((await prepareGenericForm(form,{comprovante:original})).comprovante,null);
 assert.equal(original.nome,'original.pdf');
 elements.arquivoComprovante.files=[{name:'novo.pdf',type:'application/pdf',size:3}];
 assert.equal((await prepareGenericForm(form,{comprovante:original})).comprovante.nome,'novo.pdf');
 elements.removerComprovante.checked=false; elements.arquivoComprovante.files=[];
 assert.deepEqual((await prepareGenericForm(form,{comprovante:original})).comprovante,original);
});

test('CPD-07.2: parcelas na edicao, cancelamento e troca de tipo seguem estado interno', () => {
 const {CheckData}=createCheckDataEnvironment(); const h=createSpecificSubmit(CheckData);
 h.manager.financeiroFormulario.editar(financialRecord({id:'p',tipoLancamento:'parcelado',quantidadeParcelas:7}));
 assert.equal(h.fields.inputQuantidadeParcelasVisual.value,'7x');
 h.chooseType('parcelado'); h.fields.inputQuantidadeParcelas.value='99';
 h.fields.dialogoParcelas.dispatch('cancel');
 assert.equal(h.fields.inputQuantidadeParcelasVisual.value,'7x');
 h.chooseType('avista'); assert.equal(h.fields.inputQuantidadeParcelasVisual.value,'');
 h.cancel(); h.manager.abrirNovoRegistroFinanceiro();
 assert.equal(h.fields.inputQuantidadeParcelasVisual.value,'');
});
test('CPD-07.2: erro invalida valores/progresso e recuperacao restaura sem persistencia', () => {
 const node=()=>({textContent:'anterior',style:{},attrs:{},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];}});
 const valores=Array.from({length:4},node), barra=node(),fill=node(),pct=node();
 barra.querySelector=s=>s.includes('preenchimento')?fill:pct;
 const campos={querySelector:s=>valores[Number(s.match(/campo-(\d)/)[1])-1]};
 const container={parentElement:{querySelector:s=>s.includes('campos')?campos:barra},appendChild(){}};
 const render=new Function('limpar','criarMetrica','calcularResumoFinanceiro','formatarMoeda','return ('+extractNamedFunction('renderizarResumoFinanceiro')+');')(()=>{},()=>({}),()=>({saldo:10,despesas:20,pagas:5,pendentes:15,progresso:25}),String);
 render(container,[], '2026-12',null); assert.equal(valores[0].textContent,'10');
 render(container,[], '2026-12',new Error('leitura'));
 assert.ok(valores.every(v=>v.textContent==='\u2014')); assert.equal(barra.attrs['aria-valuenow'],undefined); assert.equal(fill.style.width,'0%');
 render(container,[], '2026-12',null); assert.equal(valores[3].textContent,'15'); assert.equal(barra.attrs['aria-valuenow'],'25'); assert.equal(barra.attrs['aria-valuetext'],undefined);
});

test('CPD-07.2.2: clique no campo visual reabre parcelas na edicao sem gravacao antecipada', () => {
 const {CheckData}=createCheckDataEnvironment();
 const original=CheckData.adicionar('financeiro',financialRecord({tipoLancamento:'parcelado',quantidadeParcelas:6}));
 const h=createSpecificSubmit(CheckData);
 h.manager.financeiroFormulario.editar(original);
 h.fields.inputQuantidadeParcelasVisual.dispatch('click');
 assert.equal(h.fields.dialogoParcelas.open,true);
 assert.equal(h.fields.inputQuantidadeParcelas.value,'6');
 h.fields.inputQuantidadeParcelas.value='9'; h.fields.dialogoParcelas.dispatch('cancel'); h.fields.dialogoParcelas.close();
 assert.equal(h.fields.inputQuantidadeParcelasVisual.value,'6x');
 h.fields.inputQuantidadeParcelasVisual.dispatch('click'); h.setQuantity('8');
 assert.equal(h.fields.inputQuantidadeParcelasVisual.value,'8x');
 assert.equal(CheckData.listar('financeiro')[0].quantidadeParcelas,6);
 h.cancel(); assert.equal(CheckData.listar('financeiro')[0].quantidadeParcelas,6);
 h.manager.financeiroFormulario.editar(original);
 h.fields.inputQuantidadeParcelasVisual.dispatch('keydown',{key:'Enter'}); h.setQuantity('8'); h.submit();
 assert.equal(CheckData.listar('financeiro').length,1);
 assert.equal(CheckData.listar('financeiro')[0].quantidadeParcelas,8);
});

test('CPD-07.3: comprovante receita legada independe de pago e despesa mantem regra', () => {
 const filtrar=new Function('return ('+inlineFunction('filterRecords')+');')();
 const comprovante={nome:'nota.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'};
 const registros=[financialRecord({id:'r',tipo:'receita',pago:false,comprovante}),financialRecord({id:'d',pago:false,comprovante}),financialRecord({id:'p',pago:true,comprovante})];
 assert.deepEqual(filtrar(registros,'2026-12',true).map(r=>r.id),['r','p']);
});

// CPD-08.4: reaproveita builder, leitor e CheckData reais; sem Playwright.
test('CPD-08.4: despesa mensal persiste pagamento e anexo juntos', async () => {
 const {CheckData}=createCheckDataEnvironment(); const h=createSpecificSubmit(CheckData);
 const input=h.byClass('financeiro-comprovante-compartilhado').querySelector('input');
 input.files=[{name:'nota.pdf',type:'application/pdf',size:3}]; h.submit();
 await new Promise(resolve=>setImmediate(resolve));
 const [r]=CheckData.listar('financeiro');
 assert.equal(r.comprovante.nome,'nota.pdf'); assert.equal(r.pago,true);
 assert.equal(r.valorCentavos,12590); assert.equal(h.manager.financeiroOperacao,null);
});
for (const arquivo of [{name:'ruim.txt',type:'text/plain',size:3},{name:'grande.pdf',type:'application/pdf',size:1048577}]) {
 test('CPD-08.4: rejeita '+arquivo.name+' e libera nova tentativa',async()=>{
  const {CheckData}=createCheckDataEnvironment();const h=createSpecificSubmit(CheckData);
  const input=h.byClass('financeiro-comprovante-compartilhado').querySelector('input');
  input.files=[arquivo];h.submit();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(CheckData.listar('financeiro').length,0);assert.equal(h.manager.financeiroOperacao,null);
  input.files=[];h.submit();assert.equal(CheckData.listar('financeiro').length,1);
 });
}
test('CPD-08.4: cadastro parcelado rejeita associacao coletiva',()=>{
 const {CheckData}=createCheckDataEnvironment(); const h=createSpecificSubmit(CheckData,{tipoLancamento:'parcelado',quantidadeParcelas:3});
 h.byClass('financeiro-comprovante-compartilhado').querySelector('input').files=[{name:'nota.pdf',type:'application/pdf',size:3}];
 h.submit();assert.equal(CheckData.listar('financeiro').length,0);assert.match(h.status.at(-1).message,/individualmente/);
});

test('CPD-08.4: cancelar invalida leitura tardia e falha permite tentar novamente',async()=>{
 const {CheckData}=createCheckDataEnvironment(); let resolver;
 const h=createSpecificSubmit(CheckData,{reader:()=>new Promise(resolve=>{resolver=resolve;})});
 h.byClass('financeiro-comprovante-compartilhado').querySelector('input').files=[{name:'nota.pdf',type:'application/pdf',size:3}];
 h.submit();h.submit();h.cancel();resolver({nome:'nota.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(CheckData.listar('financeiro').length,0);
 const retry=createSpecificSubmit(CheckData,{reader:()=>Promise.reject(new Error('Falha de leitura'))});
 const input=retry.byClass('financeiro-comprovante-compartilhado').querySelector('input');input.files=[{name:'nota.pdf'}];
 retry.submit();await new Promise(resolve=>setImmediate(resolve));assert.equal(retry.manager.financeiroOperacao,null);
 input.files=[];retry.submit();assert.equal(CheckData.listar('financeiro').length,1);
});

test('CPD-08.5: edicao pendente rejeita anexo e paga permite remover sem desfazer pagamento',async()=>{
 const {CheckData}=createCheckDataEnvironment();const r=CheckData.adicionar('financeiro',financialRecord());
 const h=createSpecificSubmit(CheckData,{editingId:r.id});h.byClass('financeiro-comprovante-compartilhado').querySelector('input').files=[{name:'a.pdf',type:'application/pdf',size:3}];
 h.submit();await new Promise(resolve=>setImmediate(resolve));assert.match(h.status.at(-1).message,/conta pendente de pagamento/);
 assert.equal(CheckData.listar('financeiro')[0].comprovante,null);
 CheckData.atualizar('financeiro',r.id,{pago:true,comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}});
 const paga=createSpecificSubmit(CheckData,{editingId:r.id});paga.byClass('fin13-anexo-remover').dispatch('click',{stopPropagation(){}});paga.submit();
 assert.equal(CheckData.listar('financeiro')[0].pago,true);assert.equal(CheckData.listar('financeiro')[0].comprovante,null);
});

// CPD-08.5.1: controlador real e formulario existente, sem browser.
function prepararPagamentoCpd0851(options={}) {
 const env=createCheckDataEnvironment();
 const conta=env.CheckData.adicionar('financeiro',financialRecord({titulo:'Parcela alvo',tipoLancamento:'parcelado',quantidadeParcelas:3}));
 const outra=env.CheckData.adicionar('financeiro',financialRecord({titulo:'Outra parcela',tipoLancamento:'parcelado',quantidadeParcelas:3}));
 const h=createSpecificSubmit(options.api ? options.api(env.CheckData) : env.CheckData,{reader:options.reader});
 h.manager.financeiroFormulario.alternarPagamento(conta);
 return {...h,env,conta,outra,escolher:()=>h.byClass('financeiro-pagamento-dialog').querySelector('.financeiro-parcelas-dialog__confirm').dispatch('click'),
 pagarDireto:()=>h.byClass('financeiro-pagamento-dialog').querySelector('.financeiro-parcelas-dialog__cancel').dispatch('click')};
}
test('CPD-08.5.1: popup nao grava e Pagar paga somente a parcela selecionada',()=>{
 const h=prepararPagamentoCpd0851();const antes=h.env.CheckData.listar('financeiro');
 assert.equal(antes[0].pago,false);h.pagarDireto();
 const depois=h.env.CheckData.listar('financeiro');assert.equal(depois[0].pago,true);assert.equal(depois[0].comprovante,null);
 assert.deepEqual(depois[1],antes[1]);assert.equal(depois.length,2);
});
function assertCampoEfetivamenteHabilitado(campo) {
 assert.equal(Boolean(campo.disabled),false);
 for(let atual=campo;atual;atual=atual.parentElement){
  assert.equal(Boolean(atual.inert),false);
  assert.notEqual(atual.attributes && atual.attributes['aria-disabled'],'true');
  if(String(atual.tagName).toLowerCase()==='fieldset')assert.equal(Boolean(atual.disabled),false);
 }
}
test('CPD-08.5.1: contexto sem arquivo avisa e com arquivo paga sem alterar estrutura',async()=>{
 const h=prepararPagamentoCpd0851();h.escolher();
 assert.equal(h.manager.financeiroContextoPagamento.registroId,h.conta.id);
 assertCampoEfetivamenteHabilitado(h.fields.inputValorVisual);
 h.submit();assert.equal(h.byClass('financeiro-pagamento-dialog').open,true);
 h.byClass('financeiro-pagamento-dialog').dispatch('cancel');assert.equal(h.env.CheckData.listar('financeiro')[0].pago,false);
 const input=h.byClass('financeiro-comprovante-compartilhado').querySelector('input');
 input.files=[{name:'parcela.pdf',type:'application/pdf',size:3}];
 const antes=h.env.CheckData.listar('financeiro');h.submit();h.submit();await new Promise(resolve=>setImmediate(resolve));
 const depois=h.env.CheckData.listar('financeiro');assert.equal(depois.length,2);
 assert.equal(depois[0].pago,true);assert.equal(depois[0].comprovante.nome,'parcela.pdf');
 for(const chave of ['valorCentavos','data','tipoLancamento','quantidadeParcelas','prioritaria','titulo']) assert.equal(depois[0][chave],antes[0][chave]);
 assert.deepEqual(depois[1],antes[1]);assert.equal(h.manager.financeiroContextoPagamento,null);
 assert.equal(h.byClass('financeiro-layout-novo__save-label').textContent,'Salvar');
});
for(const modo of ['cancel','cancelar leitura','falha leitura','falha persistencia']) {
 test('CPD-08.5.1: '+modo+' preserva pagamento e permite nova tentativa',async()=>{
  let resolver;let falhar=true;
  const h=prepararPagamentoCpd0851({reader:modo==='cancelar leitura'?()=>new Promise(r=>resolver=r):modo==='falha leitura'?()=>Promise.reject(new Error('Falha leitura')):undefined,
   api:modo==='falha persistencia'?api=>({...api,atualizar(...args){if(falhar)throw new Error('Falha persistencia');return api.atualizar(...args);}}):undefined});
  const antes=h.env.snapshotStorage();h.escolher();
  const input=h.byClass('financeiro-comprovante-compartilhado').querySelector('input');input.files=[{name:'a.pdf',type:'application/pdf',size:3}];
  if(modo==='cancel')h.manager.financeiroNovoDialog.dispatch('cancel');
  else {h.submit();if(modo==='cancelar leitura'){h.cancel();resolver({nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'});}}
  await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(h.env.snapshotStorage(),antes);assert.equal(h.manager.financeiroOperacao,null);
  if(modo==='falha persistencia'){falhar=false;h.submit();await new Promise(resolve=>setImmediate(resolve));assert.equal(h.env.CheckData.listar('financeiro')[0].pago,true);}
 });
}
test('CPD-08.5.1: reversao personalizada cancelar confirma e nao replica',()=>{
 const h=prepararPagamentoCpd0851();h.pagarDireto();
 h.env.CheckData.atualizar('financeiro',h.conta.id,{comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}});
 const antes=h.env.snapshotStorage();abrirReversaoCpd0852(h);
 h.byClass('financeiro-pagamento-dialog').dispatch('cancel');assert.deepEqual(h.env.snapshotStorage(),antes);
 abrirReversaoCpd0852(h);h.escolher();
 const [alvo,outra]=h.env.CheckData.listar('financeiro');assert.equal(alvo.pago,false);assert.equal(alvo.comprovante,null);assert.deepEqual(outra,h.outra);
});

test('CPD-08.5.1: reversao com falha de escrita preserva arquivo e permite repetir',()=>{
 let falhar=false;const h=prepararPagamentoCpd0851({api:api=>({...api,atualizar(...args){if(falhar)throw new Error('Falha escrita');return api.atualizar(...args);}})});
 h.pagarDireto();h.env.CheckData.atualizar('financeiro',h.conta.id,{comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}});
 const antes=h.env.snapshotStorage();falhar=true;abrirReversaoCpd0852(h);h.escolher();
 assert.deepEqual(h.env.snapshotStorage(),antes);assert.equal(h.manager.financeiroOperacao,null);
 falhar=false;h.escolher();assert.equal(h.env.CheckData.listar('financeiro')[0].pago,false);
});
test('CPD-08.5.1: callback obsoleto nao paga outra parcela',async()=>{
 let resolver;const h=prepararPagamentoCpd0851({reader:()=>new Promise(r=>resolver=r)});h.escolher();
 h.byClass('financeiro-comprovante-compartilhado').querySelector('input').files=[{name:'a.pdf',type:'application/pdf',size:3}];h.submit();h.cancel();
 h.manager.financeiroFormulario.alternarPagamento(h.outra);h.escolher();
 resolver({nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'});await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.manager.financeiroContextoPagamento.registroId,h.outra.id);
 assert.ok(h.env.CheckData.listar('financeiro').every(r=>!r.pago&&!r.comprovante));
});
for(const modo of ['cancel','cancelar','invalido']) {
 test('CPD-08.5.1: edicao paga '+modo+' preserva original',async()=>{
  const {CheckData}=createCheckDataEnvironment();const r=CheckData.adicionar('financeiro',financialRecord({pago:true,comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}}));
  const h=createSpecificSubmit(CheckData,{editingId:r.id});
  if(modo==='invalido'){h.byClass('financeiro-comprovante-compartilhado').querySelector('input').files=[{name:'ruim.txt',type:'text/plain',size:3}];h.submit();await new Promise(resolve=>setImmediate(resolve));}
  else {h.byClass('fin13-anexo-remover').dispatch('click',{stopPropagation(){}});if(modo==='cancel')h.manager.financeiroNovoDialog.dispatch('cancel');else h.cancel();}
  assert.deepEqual(CheckData.listar('financeiro')[0],r);
 });
}

test('CPD-08.5.1: edicao paga preserva original e substitui sem alterar pagamento',async()=>{
 const {CheckData}=createCheckDataEnvironment();const r=CheckData.adicionar('financeiro',financialRecord({pago:true,tipoLancamento:'parcelado',quantidadeParcelas:3,comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}}));
 const h=createSpecificSubmit(CheckData,{editingId:r.id});h.submit();assert.deepEqual(CheckData.listar('financeiro')[0].comprovante,r.comprovante);
 h.manager.financeiroFormulario.editar(CheckData.listar('financeiro')[0]);
 h.byClass('financeiro-comprovante-compartilhado').querySelector('input').files=[{name:'novo.pdf',type:'application/pdf',size:3}];h.submit();await new Promise(resolve=>setImmediate(resolve));
 const atual=CheckData.listar('financeiro')[0];assert.equal(atual.pago,true);assert.equal(atual.comprovante.nome,'novo.pdf');assert.equal(atual.quantidadeParcelas,3);
});

function abrirReversaoCpd0852(h) {
 h.manager.financeiroFormulario.editar(h.env.CheckData.listar('financeiro').find(r=>r.id===h.conta.id));
 const situacao=h.byId('financeiro-situacao-visual');situacao.value='pendente';situacao.dispatch('change');h.submit();
}
test('CPD-08.5.2: novo cadastro alterna rotulo e selecao nao grava',()=>{
 const env=createCheckDataEnvironment();const h=createSpecificSubmit(env.CheckData);
 const input=h.byClass('financeiro-comprovante-compartilhado').querySelector('input');
 assert.equal(h.byClass('financeiro-layout-novo__save-label').textContent,'Salvar');
 input.files=[{name:'a.pdf',type:'application/pdf',size:3}];input.dispatch('change');
 assert.equal(h.byClass('financeiro-layout-novo__save-label').textContent,'Pagar');assert.equal(env.CheckData.listar('financeiro').length,0);
 input.files=[];h.byClass('fin13-anexo-remover').dispatch('click',{stopPropagation(){}});
 assert.equal(h.byClass('financeiro-layout-novo__save-label').textContent,'Salvar');
});
test('CPD-08.5.2: contexto sem arquivo confirma por OK e preserva outra parcela',()=>{
 const h=prepararPagamentoCpd0851();const antes=h.env.CheckData.listar('financeiro');h.escolher();h.submit();
 assert.equal(h.env.CheckData.listar('financeiro')[0].pago,false);h.escolher();
 const depois=h.env.CheckData.listar('financeiro');assert.equal(depois[0].pago,true);assert.equal(depois[0].comprovante,null);assert.deepEqual(depois[1],antes[1]);
 assert.equal(h.manager.financeiroNovoDialog.open,false);
});
for(const modo of ['cancel','cancelar'])test('CPD-08.5.2: reversao X e '+modo+' preserva ficha e original',()=>{
 const h=prepararPagamentoCpd0851();h.pagarDireto();h.env.CheckData.atualizar('financeiro',h.conta.id,{comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}});
 h.manager.financeiroFormulario.editar(h.env.CheckData.listar('financeiro')[0]);const antes=h.env.snapshotStorage();
 h.byClass('fin13-anexo-remover').dispatch('click',{stopPropagation(){}});h.byId('financeiro-situacao-visual').value='pendente';h.byId('financeiro-situacao-visual').dispatch('change');h.submit();
 assert.equal(h.byClass('financeiro-pagamento-dialog').open,true);
 if(modo==='cancel')h.byClass('financeiro-pagamento-dialog').dispatch('cancel');else h.byClass('financeiro-pagamento-dialog').querySelector('.financeiro-parcelas-dialog__cancel').dispatch('click');
 assert.deepEqual(h.env.snapshotStorage(),antes);assert.equal(h.manager.financeiroNovoDialog.open,true);assert.equal(h.byId('financeiro-situacao-visual').value,'pendente');
 h.cancel();assert.deepEqual(h.env.snapshotStorage(),antes);
});
test('CPD-08.5.2: situacao pendente sem original salva sem aviso e retorno para paga preserva arquivo',()=>{
 const h=prepararPagamentoCpd0851();h.pagarDireto();h.manager.financeiroFormulario.editar(h.env.CheckData.listar('financeiro')[0]);
 h.byId('financeiro-situacao-visual').value='pendente';h.submit();assert.equal(h.env.CheckData.listar('financeiro')[0].pago,false);
 const recibo={nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'};
 h.env.CheckData.atualizar('financeiro',h.conta.id,{pago:true,comprovante:recibo});h.manager.financeiroFormulario.editar(h.env.CheckData.listar('financeiro')[0]);
 const select=h.byId('financeiro-situacao-visual');select.value='pendente';select.dispatch('change');assert.equal(h.byClass('financeiro-comprovante-compartilhado').querySelector('input').disabled,true);
 select.value='paga';select.dispatch('change');h.submit();assert.deepEqual(JSON.parse(JSON.stringify(h.env.CheckData.listar('financeiro')[0].comprovante)),recibo);
});
test('CPD-08.5.2: reversao confirma edicao conjunta e detecta alteracao externa',()=>{
 const h=prepararPagamentoCpd0851();h.pagarDireto();h.env.CheckData.atualizar('financeiro',h.conta.id,{comprovante:{nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'}});
 h.manager.financeiroFormulario.editar(h.env.CheckData.listar('financeiro')[0]);h.fields.textareaDescricao.value='Nova descricao';h.byId('financeiro-situacao-visual').value='pendente';h.submit();
 h.env.CheckData.atualizar('financeiro',h.conta.id,{prioritaria:true});h.escolher();assert.equal(h.env.CheckData.listar('financeiro')[0].pago,true);h.byClass('financeiro-pagamento-dialog').dispatch('cancel');h.cancel();
 abrirReversaoCpd0852(h);h.escolher();assert.equal(h.env.CheckData.listar('financeiro')[0].pago,false);assert.equal(h.env.CheckData.listar('financeiro')[0].comprovante,null);
});
test('CPD-08.5.2: controles e auxiliares bloqueiam parcela e restauram estado anterior',()=>{
 const h=prepararPagamentoCpd0851();const antes=h.env.snapshotStorage();h.escolher();
 for(const key of ['seletorTipo','inputQuantidadeParcelasVisual','inputQuantidadeParcelas'])assert.equal(h.fields[key].disabled,true);
 for(const key of ['inputDespesaVisual','inputValorVisual','inputVencimento','textareaDescricao','checkboxPrioridade'])assertCampoEfetivamenteHabilitado(h.fields[key]);
 assertCampoEfetivamenteHabilitado(h.byClass('financeiro-comprovante-compartilhado').querySelector('input'));
 h.fields.inputQuantidadeParcelasVisual.dispatch('click');assert.equal(h.fields.dialogoParcelas.open,false);h.fields.inputQuantidadeParcelasVisual.dispatch('keydown',{key:'Enter'});assert.equal(h.fields.dialogoParcelas.open,false);
 h.cancel();assertCampoEfetivamenteHabilitado(h.fields.inputValorVisual);
 h.manager.abrirNovoRegistroFinanceiro();
 assertCampoEfetivamenteHabilitado(h.fields.seletorTipo);
 assertCampoEfetivamenteHabilitado(h.fields.inputQuantidadeParcelasVisual);
 h.chooseType('parcelado');h.setQuantity('4');
 assert.equal(h.fields.inputQuantidadeParcelasVisual.value,'4x');h.cancel();
 assert.deepEqual(h.env.snapshotStorage(),antes);
});

test('CPD-08.5.3: formulario gera serie uma vez e edita somente a parcela alvo',()=>{
 const env=createCheckDataEnvironment();const h=createSpecificSubmit(env.CheckData,{obterDataCadastro:()=> '2026-12-11',data:'2026-12-10',tipoLancamento:'parcelado',quantidadeParcelas:3});
 h.submit();h.submit();let serie=env.CheckData.listar('financeiro');assert.equal(serie.length,3);assert.equal(serie[0].data,'2027-01-10');
 assert.equal(env.operations.filter(o=>o.type==='setItem').length,1);
 const antes=JSON.parse(JSON.stringify(serie));h.manager.financeiroFormulario.editar(serie[1]);
 assert.equal(h.byId('financeiro-parcela-identificacao').textContent,'Parcela: 2 de 3');assert.equal(h.fields.seletorTipo.disabled,true);assert.equal(h.fields.inputQuantidadeParcelasVisual.disabled,true);
 h.fields.inputQuantidadeParcelasVisual.dispatch('click');assert.equal(h.fields.dialogoParcelas.open,false);
 h.fields.inputValorVisual.value='99,00';h.fields.inputVencimento.value='2027-03-15';h.submit();serie=env.CheckData.listar('financeiro');
 assert.equal(serie.length,3);assert.equal(serie[1].valorCentavos,9900);assert.equal(serie[1].numeroParcela,2);assert.equal(serie[1].quantidadeParcelas,3);
 assert.equal(JSON.stringify(serie[0]),JSON.stringify(antes[0]));assert.equal(JSON.stringify(serie[2]),JSON.stringify(antes[2]));
 h.manager.abrirNovoRegistroFinanceiro();assert.equal(h.fields.seletorTipo.disabled,false);h.cancel();
});

test('CPD-08.5.5: cadastro20/12 com dia10 gera janeiro a marco pelo formulario real',()=>{
 const h=createCheckDataEnvironment();const form=createSpecificSubmit(h.CheckData,{obterDataCadastro:()=> '2026-12-20',data:'2026-12-10',tipoLancamento:'parcelado',quantidadeParcelas:3});form.submit();
 assert.equal(h.CheckData.listar('financeiro').map(r=>r.data).join(','),'2027-01-10,2027-02-10,2027-03-10');assert.equal(h.operations.filter(o=>o.type==='setItem').length,1);
});
test('CPD-08.5.5: pagamento captura campos individuais antes da leitura sem propagar parcela',async()=>{
 let resolver;const h=prepararPagamentoCpd0851({reader:()=>new Promise(r=>resolver=r)});h.escolher();h.fields.inputValorVisual.value='99,00';h.fields.inputDespesaVisual.value='Editada no pagamento';h.fields.inputVencimento.value='2027-01-10';
 h.byClass('financeiro-comprovante-compartilhado').querySelector('input').files=[{name:'a.pdf',type:'application/pdf',size:3}];h.submit();h.fields.inputValorVisual.value='500,00';
 resolver({nome:'a.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'});await new Promise(r=>setImmediate(r));
 const [alvo,outra]=h.env.CheckData.listar('financeiro');assert.equal(alvo.valorCentavos,9900);assert.equal(alvo.titulo,'Editada no pagamento');assert.equal(alvo.data,'2027-01-10');assert.equal(alvo.pago,true);assert.ok(alvo.dataPagamento);assert.deepEqual(outra,h.outra);
});

// BUG-AND04-01: eventos DOM somente; não representa picker/Back físico Android.
// O dispatch simples da infraestrutura não propaga: esta simulação local preserva
// target e sobe pelos proprietários reais, respeitando stopPropagation.
function propagarCancelPicker(input) {
    let interrompido = false;
    const evento = { target: input, preventDefault() {}, stopPropagation() { interrompido = true; } };
    for (let atual = input; atual; atual = atual.parentElement) {
        atual.dispatch('cancel', evento);
        if (interrompido) break;
    }
}

for (const caso of ['despesa sem comprovante', 'despesa com comprovante', 'receita sem comprovante']) {
    test('BUG-AND04-01: cancel isolado, campos e seleção posterior — ' + caso, () => {
        const env = createCheckDataEnvironment();
        const CheckData = { ...env.CheckData };
        let dialogo, campo, campos, fechar;
        if (caso.startsWith('despesa')) {
            const registro = caso === 'despesa com comprovante'
                ? CheckData.adicionar('financeiro', financialRecord({ pago: true, comprovante: {
                    nome: 'anterior.pdf', tipo: 'application/pdf', dados: 'data:application/pdf;base64,QUJD'
                } })) : null;
            const h = createSpecificSubmit(CheckData, registro ? { editingId: registro.id } : {});
            if (!registro) h.manager.abrirNovoRegistroFinanceiro();
            dialogo = h.manager.financeiroNovoDialog;
            campo = h.byClass('financeiro-comprovante-compartilhado').querySelector('input').parentElement;
            campos = Object.values(h.fields).filter(item => item && ['input', 'textarea', 'select'].includes(item.tagName));
            h.fields.inputDespesaVisual.value = 'Rascunho preservado';
            h.fields.inputValorVisual.value = '42,35';
            h.fields.textareaDescricao.value = 'Não gravar ao cancelar picker';
            fechar = () => dialogo.dispatch('cancel'); // mesmo cancel emitido pela hierarquia existente
        } else {
            const elementoReal = new Function('document', `return (${extractNamedFunction('elemento')});`)({
                createElement: tag => new FormElement(tag)
            });
            const criarCampoReal = new Function('elemento', `return (${extractNamedFunction('criarCampo')});`)(elementoReal);
            campo = criarCampoReal({ name: 'arquivoComprovante', type: 'file', label: 'Comprovante' });
            dialogo = new FormElement('dialog'); dialogo.showModal();
            const form = new FormElement('form'); dialogo.appendChild(form); form.appendChild(campo);
            const titulo = new FormElement('input'); titulo.value = 'Receita rascunho'; form.appendChild(titulo);
            campos = [titulo];
            const manager = { closeForm() { dialogo.close(); } };
            dialogo.addEventListener('cancel', new Function('manager',
                'return (' + extractFunctionAfter('manager.financeiroReceitaDialog.addEventListener("cancel",') + ');')(manager));
            fechar = () => dialogo.dispatch('cancel');
        }
        const input = campo.querySelector('input');
        const original = campo.comprovanteOriginal;
        const antes = env.snapshotStorage();
        const valores = campos.map(item => [item.value, item.checked]);
        let persistencias = 0;
        for (const nome of ['adicionar', 'atualizar', 'excluir']) {
            CheckData[nome] = () => { persistencias++; throw new Error('Persistência indevida: ' + nome); };
        }
        for (let rodada = 0; rodada < 3; rodada++) {
            propagarCancelPicker(input);
            assert.equal(dialogo.open, true);
            assert.deepEqual(campos.map(item => [item.value, item.checked]), valores);
            assert.equal(campo.comprovanteOriginal, original);
            assert.equal(persistencias, 0);
            assert.deepEqual(env.snapshotStorage(), antes);
        }
        const arquivo = { name: 'novo.png', type: 'image/png', size: 3 };
        input.files = [arquivo]; input.dispatch('change');
        assert.equal(campo.querySelector('.fin13-anexo-nome').textContent, 'novo.png');
        propagarCancelPicker(input); // cancelar substituição mantém seleção anterior
        assert.equal(input.files[0], arquivo);
        input.files = [{ name: 'substituto.pdf', type: 'application/pdf', size: 3 }]; input.dispatch('change');
        assert.equal(campo.querySelector('.fin13-anexo-nome').textContent, 'substituto.pdf');
        assert.equal((input.listeners.cancel || []).length, 1);
        assert.equal(dialogo.open, true);
        assert.equal(persistencias, 0);
        assert.deepEqual(env.snapshotStorage(), antes);
        campo.querySelector('.fin13-anexo-remover').dispatch('click', { stopPropagation() {} });
        assert.equal(input.files.length, 0);
        assert.equal(campo.querySelector('.fin13-anexo-remover').hidden, true);
        assert.equal(persistencias, 0);
        assert.deepEqual(env.snapshotStorage(), antes);
        fechar();
        assert.equal(dialogo.open, false); // próximo cancel legítimo não é consumido
    });
}

test('BUG-AND04-01: cancel do arquivo não interfere em outro formulário nem acumula estado', () => {
    const elementoReal = new Function('document', `return (${extractNamedFunction('elemento')});`)({
        createElement: tag => new FormElement(tag)
    });
    const criarCampoReal = new Function('elemento', `return (${extractNamedFunction('criarCampo')});`)(elementoReal);
    const dialogs = [new FormElement('dialog'), new FormElement('dialog')];
    const inputs = dialogs.map(dialogo => {
        dialogo.showModal(); dialogo.addEventListener('cancel', () => dialogo.close());
        const campo = criarCampoReal({ name: 'arquivoComprovante', type: 'file', label: 'Comprovante' });
        dialogo.appendChild(campo); return campo.querySelector('input');
    });
    propagarCancelPicker(inputs[0]);
    dialogs[1].dispatch('cancel');
    assert.equal(dialogs[0].open, true); assert.equal(dialogs[1].open, false);
    dialogs[1].showModal(); propagarCancelPicker(inputs[1]); dialogs[0].dispatch('cancel');
    assert.equal(dialogs[0].open, false); assert.equal(dialogs[1].open, true);
    dialogs[1].dispatch('cancel'); assert.equal(dialogs[1].open, false);
});
