const test = require('node:test');
const assert = require('node:assert/strict');
const ReceitasExtras = require('../financeiro/receitas-extras.js');

class MockElement {
    constructor(tagName, className = '', textContent = '') {
        this.tagName = tagName;
        this.className = className;
        this.textContent = textContent;
        this.children = [];
        this.attributes = Object.create(null);
        this.listeners = Object.create(null);
        this.open = false;
        this.showCount = 0;
    }

    appendChild(child) {
        this.children.push(child);
        child.parentElement = this;
        return child;
    }

    setAttribute(name, value) {
        this.attributes[name] = String(value);
    }

    addEventListener(name, callback) {
        this.listeners[name] = callback;
    }

    click() {
        if (this.listeners.click) this.listeners.click();
    }

    showModal() {
        this.open = true;
        this.showCount += 1;
    }

    close() {
        this.open = false;
    }
}

function createHarness(records, options = {}) {
    const raiz = new MockElement('section');
    const calls = [];
    const checkData = {
        listar(moduleName) {
            assert.equal(moduleName, 'financeiro');
            if (options.listError) throw new Error(options.listError);
            return records.slice();
        }
    };
    const manager = {
        filter: options.filter || '2026-12',
        openForm(registro, opcoes) {
            calls.push({ registro, opcoes, dialogOpen: manager.financeiroReceitaEscolhaDialog.open });
        }
    };

    ReceitasExtras.configurarDependencias({
        elemento: (tag, className, text) => new MockElement(tag, className, text),
        criarBotao(text, className, callback) {
            const button = new MockElement('button', className, text);
            button.addEventListener('click', callback);
            return button;
        },
        formatarMoeda: (centavos) => `R$ ${(centavos / 100).toFixed(2)}`,
        limpar(element) {
            element.children.forEach((child) => { child.parentElement = null; });
            element.children = [];
        },
        obterCheckData: () => checkData
    });

    manager.receitasExtras = ReceitasExtras.criarDialogo(manager, raiz);
    const findByText = (root, text) => {
        if (root.textContent === text) return root;
        for (const child of root.children) {
            const found = findByText(child, text);
            if (found) return found;
        }
        return null;
    };

    return {
        manager,
        raiz,
        calls,
        findByText,
        abrir: () => manager.receitasExtras.abrir(),
        click: (text) => {
            const button = findByText(manager.financeiroReceitaEscolhaDialog, text);
            assert.ok(button, `button "${text}" exists`);
            button.click();
        }
    };
}

function extra(overrides = {}) {
    return {
        id: 'extra-1',
        titulo: 'Freelance',
        valorCentavos: 12500,
        tipo: 'receita',
        receitaExtra: true,
        data: '2026-12-12',
        ...overrides
    };
}

test('creates and opens the choice dialog with its three actions', () => {
    const harness = createHarness([]);
    harness.abrir();

    const dialog = harness.manager.financeiroReceitaEscolhaDialog;
    assert.equal(harness.raiz.children.length, 1);
    assert.equal(dialog.className, 'financeiro-receita-dialog financeiro-receita-dialog--escolha');
    assert.equal(dialog.open, true);
    assert.equal(harness.findByText(dialog, 'Receita Mensal').tagName, 'h3');
    assert.ok(harness.findByText(dialog, 'Editar'));
    assert.ok(harness.findByText(dialog, 'Acrescentar'));
    assert.ok(harness.findByText(dialog, 'Cancelar'));
});

test('lists only extra revenues for the selected month, newest first', () => {
    const newer = extra({ id: 'newer', titulo: 'Dezembro', data: '2026-12-28' });
    const older = extra({ id: 'older', titulo: 'Início do mês', data: '2026-12-02' });
    const harness = createHarness([
        older,
        newer,
        extra({ id: 'regular', receitaExtra: false }),
        extra({ id: 'expense', tipo: 'despesa' }),
        extra({ id: 'other-month', data: '2027-01-01' })
    ]);
    harness.abrir();
    harness.click('Editar');

    const lista = harness.manager.financeiroReceitaEscolhaLista;
    assert.equal(harness.manager.financeiroReceitaEscolhaMensagem.textContent,
        'Selecione a receita que deseja corrigir:');
    assert.deepEqual(lista.children.map((item) => item.textContent), [
        'Dezembro — R$ 125.00',
        'Início do mês — R$ 125.00'
    ]);
});

test('shows the existing empty-state message when the month has no extras', () => {
    const harness = createHarness([extra({ data: '2026-11-30' })]);
    harness.abrir();
    harness.click('Editar');

    assert.equal(harness.manager.financeiroReceitaEscolhaMensagem.textContent,
        'Nenhuma receita extra cadastrada neste mês.');
    assert.equal(harness.manager.financeiroReceitaEscolhaLista.children.length, 0);
});

test('editing closes the dialog before opening the generic form with the existing record', () => {
    const record = extra();
    const harness = createHarness([record]);
    harness.abrir();
    harness.click('Editar');
    harness.manager.financeiroReceitaEscolhaLista.children[0].click();

    assert.deepEqual(harness.calls, [{
        registro: record,
        opcoes: { receitaExtra: true },
        dialogOpen: false
    }]);
});

test('adding closes the dialog and opens the generic form with the current month defaults', () => {
    const harness = createHarness([], { filter: '2025-04' });
    harness.abrir();
    harness.click('Acrescentar');

    assert.deepEqual(harness.calls, [{
        registro: null,
        opcoes: {
            tipo: 'receita',
            data: '2025-04-01',
            pago: true,
            prioritaria: false,
            receitaExtra: true
        },
        dialogOpen: false
    }]);
});

test('cancel closes the dialog without opening the generic form', () => {
    const harness = createHarness([]);
    harness.abrir();
    harness.click('Cancelar');

    assert.equal(harness.manager.financeiroReceitaEscolhaDialog.open, false);
    assert.deepEqual(harness.calls, []);
});

test('receita extra usa o primeiro dia da consulta vigente ao confirmar, inclusive após reabrir', () => {
    const harness = createHarness([], { filter: '2026-12' });
    harness.abrir();
    harness.manager.filter = '2027-01';
    harness.click('Acrescentar');
    assert.equal(harness.calls[0].opcoes.data, '2027-01-01');
    assert.equal(harness.calls[0].opcoes.pago, true);
    harness.manager.filter = '2028-02';
    harness.abrir();
    harness.click('Acrescentar');
    assert.equal(harness.calls[1].opcoes.data, '2028-02-01');
    assert.equal(harness.manager.financeiroReceitaEscolhaDialog.open, false);
});

test('reopening reuses the dialog, clears the list and restores the initial message', () => {
    const harness = createHarness([extra()]);
    harness.abrir();
    harness.click('Editar');
    assert.equal(harness.manager.financeiroReceitaEscolhaLista.children.length, 1);
    harness.manager.financeiroReceitaEscolhaMensagem.textContent = 'mensagem anterior';

    harness.abrir();

    assert.equal(harness.raiz.children.length, 1);
    assert.equal(harness.manager.financeiroReceitaEscolhaDialog.showCount, 2);
    assert.equal(harness.manager.financeiroReceitaEscolhaDialog.open, true);
    assert.equal(harness.manager.financeiroReceitaEscolhaLista.children.length, 0);
    assert.equal(harness.manager.financeiroReceitaEscolhaMensagem.textContent,
        'O que deseja fazer?');
});

test('shows the CheckData error message when listing extras fails', () => {
    const harness = createHarness([], { listError: 'Falha ao consultar receitas.' });
    harness.abrir();
    harness.click('Editar');

    assert.equal(harness.manager.financeiroReceitaEscolhaMensagem.textContent,
        'Falha ao consultar receitas.');
    assert.equal(harness.manager.financeiroReceitaEscolhaLista.children.length, 0);
});
