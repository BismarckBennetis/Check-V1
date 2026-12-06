const test = require('node:test');
const assert = require('node:assert/strict');
const painel = require('../compromisso/painel.js');

function configurar() {
    let configuracaoPainel;
    const atualizacoes = [];
    const listeners = {};
    const elemento = (tag, className, textContent) => ({
        tag, className, textContent: textContent || '', dataset: {}, children: [],
        appendChild(child) { this.children.push(child); },
        setAttribute() {},
        classList: { add() {}, toggle() {} }
    });
    const app = {
        elemento,
        criarBotao(text, className) { return elemento('button', className, text); },
        criarMetrica(label, value) {
            return {
                tag: 'div', className: 'metric', textContent: label + ':' + value,
                dataset: {}, children: [], appendChild(child) { this.children.push(child); }
            };
        },
        dataISO() { return new Date().toISOString().slice(0, 10); },
        dataMaisDias(date, days) {
            const value = new Date(date + 'T12:00:00');
            value.setDate(value.getDate() + days);
            return value.toISOString().slice(0, 10);
        },
        formatarData(date) { return date; },
        limpar(container) { container.children = []; },
        obterFaixaVisualizacao(date) { return { inicio: date, fim: date }; },
        criarEstadoVazioMobile() { return this.elemento('div'); },
        adicionarEstadoVazioMobile() {},
        abrirModulo() {},
        criarPainel(config) { configuracaoPainel = config; return { render() {} }; }
    };
    const CheckData = {
        listar() { return []; },
        atualizar(...args) { atualizacoes.push(args); }
    };
    painel.configurarDependencias({
        app,
        CheckData,
        document: { querySelector() { return null; } },
        eventTarget: { addEventListener(type, listener) { listeners[type] = listener; } }
    });
    painel.inicializar();
    return { config: configuracaoPainel, atualizacoes, listeners };
}

test('configuração do formulário preserva defaults, campos, preenchimento e preparação', () => {
    const { config } = configurar();
    assert.equal(config.id, 'compromisso');
    assert.deepEqual(config.defaults(), {
        data: new Date().toISOString().slice(0, 10),
        horario: '09:00', local: '', concluido: false, prioritario: false
    });
    const form = { elements: Object.fromEntries(
        ['titulo', 'descricao', 'data', 'horario', 'local', 'concluido', 'prioritario']
            .map((name) => [name, { value: '', checked: false }])
    ) };
    const record = {
        titulo: 'Consulta', descricao: 'Levar exames', data: '2026-12-07',
        horario: '10:30', local: 'Clínica', concluido: true, prioritario: true
    };
    config.fillForm(form, record);
    assert.deepEqual(config.prepareForm(form), record);
});

test('ordenação e detecção de duplicidade mantêm data, horário e título sem distinção de caixa', () => {
    const { config } = configurar();
    const records = [
        { data: '2026-12-08', horario: '09:00', titulo: 'B' },
        { data: '2026-12-07', horario: '11:00', titulo: 'A' },
        { data: '2026-12-07', horario: '09:00', titulo: 'Z' }
    ];
    assert.deepEqual(records.sort(config.sort).map((item) => item.titulo), ['Z', 'A', 'B']);
    assert.equal(config.isDuplicate(
        { data: '2026-12-07', horario: '09:00', titulo: 'Consulta' },
        { data: '2026-12-07', horario: '09:00', titulo: ' consulta ' }
    ), true);
    assert.equal(config.isDuplicate(
        { data: '2026-12-07', horario: '10:00', titulo: 'Consulta' },
        { data: '2026-12-07', horario: '09:00', titulo: 'Consulta' }
    ), false);
});

test('ação de alternar conclusão persiste a inversão pelo CheckData injetado', () => {
    const { config, atualizacoes } = configurar();
    config.handleAction('alternar-conclusao', { id: 'c-1', concluido: false });
    assert.deepEqual(atualizacoes, [['compromisso', 'c-1', { concluido: true }]]);
});

test('resumo e cartão classificam compromissos passados, futuros e concluídos', () => {
    const { config } = configurar();
    const registros = [
        { id: 'old', titulo: 'Antigo', data: '2000-01-01', horario: '09:00', concluido: false },
        { id: 'next', titulo: 'Futuro', data: '2999-01-01', horario: '09:00', concluido: false },
        { id: 'done', titulo: 'Feito', data: '2000-01-01', horario: '09:00', concluido: true }
    ];
    const container = { children: [], appendChild(child) { this.children.push(child); } };
    config.renderSummary(container, registros, '', null);
    assert.deepEqual(container.children.map((metric) => metric.textContent), [
        'Compromissos:3', 'Próximos:1', 'Passados:1', 'Concluídos:1'
    ]);
    assert.equal(config.renderItem(registros[0]).children[0].children[1].textContent, 'Passado');
    assert.equal(config.renderItem(registros[1]).children[0].children[1].textContent, 'Próximo');
    assert.equal(config.renderItem(registros[2]).children[0].children[1].textContent, 'Concluído');
});

test('o painel reage somente a alterações do módulo Compromisso', () => {
    const { listeners } = configurar();
    assert.equal(typeof listeners['check:dados-alterados'], 'function');
    listeners['check:dados-alterados']({ detail: { modulo: 'outro' } });
    listeners['check:dados-alterados']({ detail: { modulo: 'compromisso' } });
});
