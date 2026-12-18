const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = fs.readFileSync(path.join(__dirname, '../script.js'), 'utf8');
const inicio = script.indexOf('app.abrirCadastroInicio = function');
const fim = script.indexOf('    app.criarPlanoNaData', inicio);
assert.ok(inicio >= 0 && fim > inicio);
function preparar() {
    const chamadas = [], acionador = {}, app = {};
    const modulos = Object.fromEntries(['estudo', 'rotina', 'compromisso', 'lembrete'].map(id => [id, {
        formDialog: { open: false }, openForm: (...args) => chamadas.push({ id, args })
    }]));
    vm.runInNewContext(script.slice(inicio, fim), { app, modulos,
        escopo: { matchMedia: query => { assert.equal(query, '(max-width: 652px)'); return { matches: true }; } },
        referenciaNavegacaoFinanceiro: '2026-12-18',
        abrirPaginaMeusPlanos: () => { throw new Error('Cadastro inicial nao pode navegar'); } });
    return { app, chamadas, acionador, modulos };
}
for (const id of ['estudo', 'rotina', 'compromisso', 'lembrete']) {
    test(`MOB-04.9.1: ${id} usa openForm e conserva data/acionador sem navegacao`, () => {
        const h = preparar();
        const opcoes = { data: '2026-12-23', acionador: h.acionador };
        h.app.abrirCadastroInicio(id, opcoes);
        assert.equal(h.chamadas.length, 1);
        const { args } = h.chamadas[0];
        assert.equal(args[0], null); assert.equal(args[1].sobreInicio, true);
        assert.equal(args[1].data, opcoes.data); assert.equal(args[1].acionador, h.acionador);
        if (id === 'estudo') assert.equal(args[1].dataCalendario, opcoes.data);
        assert.equal(opcoes.sobreInicio, undefined);
        h.modulos[id].formDialog.open = true;
        h.app.abrirCadastroInicio(id, opcoes);
        assert.equal(h.chamadas.length, 1, 'nao duplicar formulario ja aberto');
    });
}
test('MOB-04.9.1: data implicita Estudo preserva referencia anterior, Financeiro nao e aceito', () => {
    const h = preparar(); h.app.abrirCadastroInicio('estudo', { acionador: h.acionador });
    assert.equal(h.chamadas[0].args[1].data, '2026-12-18');
    assert.equal(h.chamadas[0].args[1].dataCalendario, undefined);
    h.app.abrirCadastroInicio('financeiro'); assert.equal(h.chamadas.length, 1);
});
