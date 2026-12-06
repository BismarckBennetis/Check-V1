const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../rotina/painel.js'), 'utf8');
const clone = (value) => JSON.parse(JSON.stringify(value));

// Small DOM boundary: selectors map to observable nodes, not to business rules.
class Node {
    constructor(text = '') {
        this.textContent = text;
        this.children = [];
        this.dataset = {};
        this.attributes = {};
        this.style = {};
        this.listeners = {};
        this.selectors = {};
        this.groups = {};
        const classes = new Set();
        this.classList = {
            add: (...names) => names.forEach((n) => classes.add(n)),
            remove: (...names) => names.forEach((n) => classes.delete(n)),
            contains: (name) => classes.has(name)
        };
    }
    appendChild(child) { this.children.push(child); return child; }
    removeChild(child) { this.children.splice(this.children.indexOf(child), 1); }
    get firstChild() { return this.children[0]; }
    querySelector(selector) { return this.selectors[selector] || null; }
    querySelectorAll(selector) { return this.groups[selector] || []; }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    addEventListener(name, handler) { this.listeners[name] = handler; }
    fire(name, event = {}) { this.listeners[name]?.({ preventDefault() {}, ...event }); }
    contains() { return true; }
    cloneNode() { return new Node(this.textContent); }
}

function setup({ records = [], metadata = {}, answer = true, hour = 10 } = {}) {
    class Clock extends Date {
        constructor(...args) { super(...(args.length ? args : [2026, 11, 9, hour, 30])); }
    }
    const context = { module: { exports: {} }, Date: Clock };
    vm.runInNewContext(source, context);
    const api = context.module.exports;
    const panel = new Node();
    const today = panel.selectors['#lista-agenda-hoje'] = new Node();
    const yesterday = panel.selectors['#lista-agenda-ontem'] = new Node();
    const pending = panel.selectors['#lista-pendencias-rotina'] = new Node();
    const progress = panel.selectors['.rotina-progresso'] = new Node();
    progress.selectors.strong = new Node();
    progress.selectors['.rotina-progresso-preenchimento'] = new Node();
    const month = panel.selectors['.rotina-mes-card'] = new Node();
    const header = panel.selectors['.rotina-agenda-hoje .rotina-agenda-cabecalho'] = new Node();
    const add = panel.selectors['.rotina-botao-adicionar'] = new Node();
    const days = Array.from({ length: 7 }, () => {
        const day = new Node();
        day.selectors['.rotina-dia-status'] = new Node();
        return day;
    });
    panel.groups['#card-rotina-semanal .rotina-dia'] = days;
    const periods = ['Manhã', 'Tarde', 'Noite'].map((name) => {
        const card = new Node(); card.selectors.h3 = new Node(name); return card;
    });
    panel.groups['.rotina-periodo-card'] = periods;
    const previous = new Node(); previous.classList.add('rotina-agenda-seta-anterior');
    const next = new Node();
    panel.groups['.rotina-agenda-seta'] = [previous, next];
    const listeners = {}, updates = [], writes = [], prompts = [], navigation = [];
    let config, monthSelect, renders = 0, reads = 0;
    const manager = { filter: '2026-12', filterSelect: {}, render() { renders += 1; } };
    const app = {
        elemento(_tag, className, text) { const node = new Node(text); node.className = className; return node; },
        criarBotao(text) { return new Node(text); },
        criarMetrica(label, value) { return new Node(label + ':' + value); },
        dataISO(date) {
            return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
        },
        dataMaisDias(iso, count) { const date = new Date(iso + 'T12:00:00'); date.setDate(date.getDate() + count); return app.dataISO(date); },
        formatarData(iso) { return iso; },
        limpar(node) { node.children = []; },
        criarMesSelect() { monthSelect = new Node(); return monthSelect; },
        adicionarEstadoVazioMobile(node, options, message) { node.appendChild(new Node(message)); },
        abrirModulo(...args) { navigation.push(args); },
        criarPainel(value) { config = value; return manager; }
    };
    const deps = {
        app,
        CheckData: {
            listar() { reads += 1; return clone(records); },
            atualizar(...args) { updates.push(args); },
            obterMetadado() { return clone(metadata); },
            definirMetadado(...args) { writes.push(clone(args)); metadata = clone(args[2]); }
        },
        document: { querySelector() { return panel; } },
        eventTarget: { addEventListener(name, listener) { listeners[name] = listener; } },
        confirm(message) { prompts.push(message); return answer; }
    };
    api.configurarDependencias(deps).inicializar();
    function event(modulo = 'rotina') { listeners['check:dados-alterados']({ detail: { modulo } }); }
    function toggle(index, keyboard = false) {
        const day = days[index];
        const target = { closest(selector) { return selector.includes('.rotina-dia') ? day : null; } };
        panel.fire(keyboard ? 'keydown' : 'click', { target, key: 'Enter' });
    }
    return {
        api, deps, config, manager, today, yesterday, pending, progress, days, periods,
        monthSelect, dateInput: header.children[0], previous, next, add,
        prompts, updates, writes, navigation, event, toggle,
        setRecords(value) { records = value; },
        setMetadata(value) { metadata = value; },
        get renders() { return renders; }, get reads() { return reads; }
    };
}

const record = (id, data = '2026-12-09', periodo = 'manha', concluida = false) => ({
    id, titulo: id, descricao: '', data, horario: '09:00', periodo, concluida
});
const ids = (node) => node.children.map((child) => child.dataset.recordId).filter(Boolean);
const state = (day, name) => day.querySelector('.rotina-dia-status').classList.contains(name);

test('contrato exige serviços, metadados e confirmação explícita', () => {
    const s = setup();
    assert.throws(() => s.api.configurarDependencias({ ...s.deps, confirm: undefined }), /Configure/);
    assert.throws(() => s.api.configurarDependencias({ ...s.deps, CheckData: { listar() {}, atualizar() {} } }), /Configure/);
});

test('resumo diário respeita período; mensal conta todas as atividades do mês', () => {
    const s = setup({ records: [record('a', undefined, 'manha', true), record('b', undefined, 'tarde'), record('c', '2026-12-08'), record('d', '2026-11-30')] });
    assert.equal(s.progress.attributes['aria-valuenow'], '50');
    s.periods[0].fire('click');
    assert.equal(s.progress.attributes['aria-valuenow'], '100');
    assert.deepEqual(ids(s.today), ['a']);
    assert.deepEqual(ids(s.yesterday), ['c']);
    assert.deepEqual(ids(s.pending), ['d', 'c', 'b']);
    const container = new Node();
    s.config.renderSummary(container, [record('a', undefined, 'manha', true), record('b'), record('old', '2026-11-01')], '2026-12');
    assert.deepEqual(container.children.map((n) => n.textContent), ['Atividades:2', 'Pendentes:1', 'Concluídas:1', 'Progresso do mês:50%']);
    s.periods[0].fire('click');
    assert.deepEqual(ids(s.today), ['a', 'b']);
});

test('listas vazias produzem progresso zero diário e mensal', () => {
    const s = setup();
    assert.equal(s.progress.attributes['aria-valuenow'], '0');
    assert.equal(s.progress.querySelector('.rotina-progresso-preenchimento').style.width, '0%');
    const container = new Node(); s.config.renderSummary(container, [], '2026-12');
    assert.equal(container.children[3].textContent, 'Progresso do mês:0%');
});

test('defaults preservam horário, período selecionado e data exibida', () => {
    for (const [hour, expected] of [[11, 'manha'], [12, 'tarde'], [17, 'tarde'], [18, 'noite']]) {
        const s = setup({ hour });
        assert.equal(s.config.defaults().periodo, expected);
        assert.equal(s.config.defaults().horario, '09:00');
        assert.equal(s.config.defaults().concluida, false);
        s.periods[2].fire('keydown', { key: ' ' });
        s.dateInput.value = '2027-01-03'; s.dateInput.fire('change');
        assert.equal(s.config.defaults().periodo, 'noite');
        assert.equal(s.config.defaults().data, '2027-01-03');
    }
});

test('configuração real preserva campos, round-trip, filtro, ordenação e duplicidade', () => {
    const { config } = setup();
    assert.deepEqual(Array.from(config.fields, (f) => f.name), ['titulo', 'descricao', 'data', 'horario', 'periodo', 'concluida']);
    const form = { elements: Object.fromEntries(config.fields.map((f) => [f.name, {}])) };
    const data = { ...record('a'), titulo: 'Consulta', descricao: 'Detalhes', concluida: true }; delete data.id;
    config.fillForm(form, data); assert.deepEqual(clone(config.prepareForm(form)), data);
    assert.deepEqual(Array.from(config.filterRecords([record('a'), record('b', '2027-01-01')], '2026-12'), (r) => r.id), ['a']);
    const items = [record('z', '2026-12-10'), { ...record('a'), horario: '10:00' }, record('c'), record('b')];
    assert.deepEqual(items.sort(config.sort).map((r) => r.id), ['b', 'c', 'a', 'z']);
    assert.equal(config.isDuplicate(data, { ...data, titulo: ' consulta ', periodo: 'noite' }), true);
    assert.equal(config.isDuplicate(data, { ...data, horario: '11:00' }), false);
});

test('confirmação com pendências grava metadado sem alterar tarefas; remoção não confirma', () => {
    const tasks = [record('pendente')]; const s = setup({ records: tasks });
    s.toggle(3);
    assert.equal(s.prompts.length, 1);
    assert.deepEqual(s.writes[0], ['rotina', 'dias-concluidos', { '2026-12-09': { concluida: true, pendencias: true } }]);
    assert.deepEqual(s.updates, []); assert.equal(tasks[0].concluida, false);
    s.event(); assert.equal(s.days[3].attributes['aria-pressed'], 'true');
    s.toggle(3, true);
    assert.equal(s.prompts.length, 1); assert.deepEqual(s.writes[1][2], {});
});

test('cancelar confirmação não persiste e dia sem pendências dispensa confirmação', () => {
    const cancelled = setup({ records: [record('p')], answer: false });
    cancelled.toggle(3); assert.equal(cancelled.prompts.length, 1); assert.deepEqual(cancelled.writes, []);
    const empty = setup(); empty.toggle(0);
    assert.equal(empty.prompts.length, 0);
    assert.deepEqual(empty.writes[0][2], { '2026-12-06': { concluida: true, pendencias: false } });
});

test('semana começa domingo; estados distinguem tarefas, confirmação e pendências anteriores', () => {
    const s = setup({ records: [record('feito', '2026-12-07', 'manha', true), record('p', '2026-12-08')], metadata: {
        '2026-12-08': { concluida: true, pendencias: true },
        '2026-12-09': { concluida: true, pendencias: true }
    } });
    assert.equal(s.days[0].dataset.date, '2026-12-06');
    assert.equal(s.days[6].dataset.date, '2026-12-12');
    assert.equal(state(s.days[0], 'neutro'), true);
    assert.equal(state(s.days[1], 'concluido'), true);
    assert.equal(state(s.days[2], 'pendente'), true);
    assert.equal(state(s.days[3], 'concluido'), true);
    assert.match(s.days[2].attributes['aria-label'], /manualmente com atividades pendentes/);
});

test('metadados inválidos mostram erro nas listas e impedem gravação', () => {
    const s = setup(); s.setMetadata([]); s.event();
    for (const node of [s.today, s.yesterday, s.pending]) assert.match(node.children[0].textContent, /conclusão semanal estão inválidos/);
    s.toggle(0); assert.deepEqual(s.writes, []);
});

test('mês, calendário próprio, setas e manager mantêm datas sincronizadas', () => {
    const s = setup();
    s.monthSelect.value = '2027-01'; s.monthSelect.fire('change');
    assert.equal(s.dateInput.value, '2027-01-01'); assert.equal(s.manager.filter, '2027-01');
    assert.equal(s.manager.filterSelect.value, '2027-01');
    s.previous.fire('click'); assert.equal(s.dateInput.value, '2026-12-31'); assert.equal(s.monthSelect.value, '2026-12');
    s.next.fire('click'); assert.equal(s.dateInput.value, '2027-01-01');
    s.manager.filter = '2027-02'; s.config.onFilterChange(s.manager);
    assert.equal(s.dateInput.value, '2027-02-01'); assert.equal(s.monthSelect.value, '2027-02');
    s.add.fire('click'); assert.deepEqual(clone(s.navigation.at(-1)), ['rotina', { abrirFormulario: true, data: '2027-02-01' }]);
    assert.ok(s.renders >= 3);
});

test('evento Rotina efetivamente atualiza lista e progresso; outro módulo não interfere', () => {
    const s = setup(); const reads = s.reads;
    s.setRecords([record('nova', undefined, 'manha', true)]);
    s.event('compromisso'); assert.equal(s.reads, reads); assert.deepEqual(ids(s.today), []);
    s.event(); assert.deepEqual(ids(s.today), ['nova']);
    assert.equal(s.progress.attributes['aria-valuenow'], '100');
    s.config.handleAction('alternar-conclusao', record('nova', undefined, 'manha', true));
    assert.deepEqual(clone(s.updates), [['rotina', 'nova', { concluida: false }]]);
});
