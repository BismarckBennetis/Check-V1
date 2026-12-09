const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const CheckAgenda = require('../compartilhado/agenda.js');
const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const modulos = ['compromisso', 'lembrete'];
const sufixos = ['hoje-dialog', 'hoje-lista', 'hoje-data', 'hoje-titulo', 'semanal-dias', 'mensal-anterior', 'mensal-proximo'];

class Node {
    constructor(tag = '', className = '', text = '') {
        this.tagName = tag;
        this.className = className;
        this.textContent = text;
        this.children = [];
        this.attributes = {};
        this.listeners = {};
        this.open = false;
        this.aberturas = 0;
    }
    appendChild(child) { this.children.push(child); return child; }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    querySelector(selector) {
        return this.children.find(n => selector === `[data-dia="${n.attributes['data-dia']}"]`) || null;
    }
    click() { this.listeners.click?.(); this.onclick?.(); }
    focus(options) { this.foco = options; }
    showModal() { this.open = true; this.aberturas++; }
    close() { this.open = false; }
}

// Helpers reais do núcleo; somente DOM e leitura de dados são simulados.
const core = read('script.js');
const helpers = ['dataISO', 'formatarData'].map(name => {
    const inicio = core.indexOf('    function ' + name + '(');
    return core.slice(inicio, core.indexOf('\n    }', inicio) + 6);
}).join('\n');
const app = {
    ...vm.runInNewContext(helpers + '; ({dataISO, formatarData});'),
    elemento: (...args) => new Node(...args),
    limpar: node => { node.children = []; }
};
const registro = (titulo, data, horario) => ({titulo, data, horario});

function setup() {
    const nodes = new Map();
    for (const modulo of modulos) {
        for (const sufixo of sufixos) nodes.set(`#${modulo}-${sufixo}`, new Node());
    }
    const registros = {compromisso: [], lembrete: []};
    const leituras = [];
    const falhas = new Set();
    let hoje = '2027-01-01';
    const deps = {
        app,
        document: {querySelector: selector => nodes.get(selector) || null},
        CheckData: {listar(modulo) {
            leituras.push(modulo);
            if (falhas.has(modulo)) throw new Error('falha de leitura');
            return registros[modulo].map(r => ({...r}));
        }},
        obterDataHoje: () => hoje
    };
    return {
        deps, nodes, registros, leituras, falhas,
        abrir: Object.fromEntries(modulos.map(modulo => [modulo, CheckAgenda.criar({...deps, modulo})])),
        node: (modulo, sufixo) => nodes.get(`#${modulo}-${sufixo}`),
        setHoje: value => { hoje = value; }
    };
}
const grupos = (s, modulo) => s.node(modulo, 'hoje-lista').children;
const nomes = grupo => grupo.children.filter(n => n.tagName === 'ul')
    .flatMap(n => n.children.map(item => item.children[1].textContent));

test('Agenda compartilhada: contrato CommonJS e navegador; dependências obrigatórias', () => {
    const s = setup();
    const deps = {...s.deps, modulo: 'compromisso'};
    const browser = {window: {}};
    vm.runInNewContext(read('compartilhado/agenda.js'), browser);
    assert.equal(typeof browser.window.CheckAgenda.criar, 'function');
    assert.equal(typeof CheckAgenda.criar(deps), 'function');
    assert.deepEqual(s.leituras, []);
    assert.throws(() => CheckAgenda.criar(), TypeError);
    for (const key of ['app', 'document', 'CheckData', 'obterDataHoje', 'modulo']) {
        assert.throws(() => CheckAgenda.criar({...deps, [key]: null}), /Configure/);
    }
    for (const key of ['elemento', 'limpar', 'dataISO', 'formatarData']) {
        assert.throws(() => CheckAgenda.criar({...deps, app: {...app, [key]: null}}), /Configure/);
    }
    assert.throws(() => CheckAgenda.criar({...deps, modulo: 'financeiro'}), /Configure/);
    assert.throws(() => CheckAgenda.criar({...deps, CheckData: {}}), /Configure/);
    assert.throws(() => CheckAgenda.criar({...deps, document: {}}), /Configure/);
});

test('Agenda compartilhada: ausência de qualquer nó retorna false sem leitura ou abertura', () => {
    for (const modulo of modulos) {
        for (const sufixo of sufixos) {
            const s = setup();
            const dialog = s.node(modulo, 'hoje-dialog');
            s.nodes.delete(`#${modulo}-${sufixo}`);
            assert.equal(s.abrir[modulo]('hoje'), false);
            assert.equal(dialog.aberturas, 0);
            assert.deepEqual(s.leituras, []);
        }
    }
});

test('Agenda compartilhada: dia, horários limite, ordenação e isolamento dos módulos', () => {
    const s = setup();
    s.registros.compromisso = [registro('noite', '2027-01-01', '18:00'), registro('fim manhã', '2027-01-01', '11:59'), registro('início manhã', '2027-01-01', '00:00'), registro('tarde', '2027-01-01', '12:00'), registro('outro dia', '2026-12-31', '09:00')];
    s.registros.lembrete = [registro('só lembrete', '2027-01-01', '09:00')];
    assert.equal(s.abrir.compromisso('hoje'), true);
    const antes = grupos(s, 'compromisso').slice();
    assert.deepEqual(antes.map(nomes), [['início manhã', 'fim manhã'], ['tarde'], ['noite']]);
    assert.equal(s.node('lembrete', 'hoje-dialog').open, false);
    assert.equal(s.abrir.lembrete('hoje'), true);
    assert.deepEqual(grupos(s, 'lembrete').map(nomes), [['só lembrete'], [], []]);
    assert.deepEqual(grupos(s, 'compromisso'), antes);
    assert.deepEqual(s.leituras, modulos);
    s.setHoje('2027-01-02');
    s.abrir.compromisso('hoje');
    assert.deepEqual(grupos(s, 'compromisso').map(nomes), [[], [], []]);
    assert.equal(s.node('compromisso', 'hoje-dialog').aberturas, 1);
});

test('Agenda compartilhada: semana começa domingo, seleção e foco independentes', () => {
    const s = setup();
    for (const modulo of modulos) {
        s.registros[modulo] = [registro(modulo, '2026-12-31', '09:00')];
        s.abrir[modulo]('semanal');
        const dias = s.node(modulo, 'semanal-dias');
        assert.equal(dias.children.length, 7);
        assert.equal(dias.children[0].attributes['data-dia'], '2026-12-27');
        assert.equal(dias.children[6].attributes['data-dia'], '2027-01-02');
        assert.equal(dias.children[5].attributes['aria-pressed'], 'true');
        dias.children[4].click();
        assert.equal(dias.children[4].attributes['aria-pressed'], 'true');
        assert.deepEqual(dias.children[4].foco, {preventScroll: true});
        assert.deepEqual(grupos(s, modulo).flatMap(nomes), [modulo]);
        assert.equal(s.node(modulo, 'mensal-anterior').hidden, true);
    }
});

test('Agenda compartilhada: meses, virada de ano, bissexto e retorno ao dia atual', () => {
    const s = setup();
    for (const modulo of modulos) {
        s.registros[modulo] = [registro('fim', '2026-12-31', '11:00'), registro('início', '2026-12-31', '09:00'), registro('janeiro', '2027-01-01', '09:00'), registro('bissexto', '2028-02-29', '09:00'), registro('março', '2028-03-01', '09:00')];
        s.abrir[modulo]('mensal');
        const anterior = s.node(modulo, 'mensal-anterior');
        const proximo = s.node(modulo, 'mensal-proximo');
        assert.equal(anterior.hidden, false);
        anterior.click();
        assert.deepEqual(grupos(s, modulo).map(nomes), [['início', 'fim']]);
        proximo.click();
        assert.deepEqual(grupos(s, modulo).map(nomes), [['janeiro']]);
        s.abrir[modulo]('mensal', '2028-03-01');
        anterior.click();
        assert.deepEqual(grupos(s, modulo).map(nomes), [['bissexto']]);
        s.abrir[modulo]('hoje');
        assert.deepEqual(grupos(s, modulo).flatMap(nomes), ['janeiro']);
        assert.equal(anterior.onclick, null);
        assert.equal(proximo.onclick, null);
        assert.equal(s.node(modulo, 'hoje-lista').scrollTop, 0);
    }
});

test('Agenda compartilhada: vazio, erro de leitura e recuperação isolados por módulo', () => {
    const s = setup();
    for (const modulo of modulos) {
        s.abrir[modulo]('mensal');
        assert.equal(grupos(s, modulo)[0].textContent, `Nenhum ${modulo} neste mês.`);
        s.falhas.add(modulo);
        s.abrir[modulo]('hoje');
        assert.equal(grupos(s, modulo)[0].textContent, `Não foi possível carregar os ${modulo}s.`);
        s.falhas.delete(modulo);
        s.registros[modulo] = [registro('recuperado', '2027-01-01', '09:00')];
        s.abrir[modulo]('hoje');
        assert.deepEqual(grupos(s, modulo).flatMap(nomes), ['recuperado']);
    }
});

test('Agenda compartilhada: HTML carrega dependência antes dos consumidores e núcleo injeta o serviço', () => {
    const html = read('index.html');
    const pos = html.indexOf('src="compartilhado/agenda.js"');
    assert.ok(pos >= 0);
    for (const modulo of modulos) {
        const consumidor = html.indexOf(`src="${modulo}/painel.js"`);
        assert.ok(consumidor > pos);
        assert.match(read(`${modulo}/painel.js`), /configuracao\.CheckAgenda\.criar\(/);
        assert.doesNotMatch(read(`${modulo}/painel.js`), /function abrirAgendaHoje\(/);
        const nome = modulo === 'compromisso' ? 'Compromisso' : 'Lembrete';
        assert.match(core, new RegExp(`Check${nome}Painel\\.configurarDependencias\\(\\{\\s*CheckAgenda:\\s*escopo\\.CheckAgenda`));
    }
    assert.ok(html.indexOf('src="script.js"') > pos);
});
