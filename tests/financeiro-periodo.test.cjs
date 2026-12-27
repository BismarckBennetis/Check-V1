const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('consulta mensal: navegar e cancelar não aplicam; selecionar aplica uma vez', () => {
    const source = fs.readFileSync(require.resolve('../script.js'), 'utf8');
    const start = source.indexOf('function criarConsultaFinanceiraMobile(manager, raiz)');
    const end = source.indexOf('\n        function protegerCicloFoco', start);
    assert.ok(start >= 0 && end > start);
    function node(tag, cls = '', text = '') {
        const n = { tag, className: cls, textContent: text, children: [], attrs: {}, handlers: {},
            classList: { add() {}, remove() {} },
            appendChild(child) { this.children.push(child); return child; },
            append(...children) { children.forEach(child => this.appendChild(child)); },
            setAttribute(key, value) { this.attrs[key] = value; },
            addEventListener(type, fn) { this.handlers[type] = fn; },
            focus() {}, showModal() { this.open = true; },
            close() { this.open = false; if (this.handlers.close) this.handlers.close(); },
            get firstElementChild() { return this.children[0]; } };
        return n;
    }
    const janelaComprovantes = {};
    vm.runInNewContext(
        fs.readFileSync(require.resolve('../financeiro/comprovantes.js'), 'utf8'),
        { window: janelaComprovantes }
    );
    const context = { elemento: node, document: {}, escopo: janelaComprovantes,
        limpar(n) { n.children = []; },
        criarBotao(text, cls, fn) { const n = node('button', cls, text); n.click = fn; return n; } };
    const create = vm.runInNewContext('(' + source.slice(start, end).trim() + ')', context);
    const applied = [];
    const manager = { filter: '2026-05', selecionarCompetenciaFinanceira: value => applied.push(value), render() {} };
    const root = node('div');
    const dialog = create(manager, root);
    const calendar = root.children[0].children[0];
    calendar.click();
    let options = dialog.children[1];
    assert.equal(options.children[1].children.length, 12);
    assert.equal(options.children[1].children[4].attrs['aria-pressed'], 'true');
    options.children[0].children[2].click();
    assert.deepEqual(applied, []);
    dialog.close();
    calendar.click();
    options = dialog.children[1];
    options.children[1].children[1].click();
    assert.deepEqual(applied, ['2026-02']);
    assert.equal(dialog.open, false);
});
