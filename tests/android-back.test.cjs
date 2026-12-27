const test = require('node:test');
const assert = require('node:assert/strict');
const instalar = require('../android-back.js');

function ambiente(platform = 'android', native = true) {
    let observar;
    const listeners = [];
    const acoes = [];
    const dialogs = [];
    function node(tagName = 'BUTTON') {
        const handlers = {};
        return {
            tagName, open: false, isConnected: true, disabled: false, hidden: false,
            controls: {}, className: '',
            setAttribute() {},
            matches(selector) { return this.className.split(' ').includes(selector.slice(1)); },
            addEventListener(name, callback) { (handlers[name] ||= []).push(callback); },
            dispatchEvent(event) {
                for (const callback of handlers[event.type] || []) callback(event);
                return !event.defaultPrevented;
            },
            querySelector(selector) { return this.controls[selector] ||= node(); },
            click() { if (!this.disabled) this.dispatchEvent(new Event('click')); },
            showModal() { this.open = true; observar([{target: this, oldValue: null}]); },
            close() { this.open = false; observar([{target: this, oldValue: ''}]); this.dispatchEvent(new Event('close')); }
        };
    }
    const classes = new Set();
    const root = {
        Event,
        console: {error() { acoes.push('erro'); }},
        MutationObserver: class {
            constructor(callback) { observar = callback; }
            observe() {}
        },
        Capacitor: {
            getPlatform: () => platform, isNativePlatform: () => native,
            Plugins: {App: {
                addListener(name, callback) { listeners.push({name, callback}); return {remove() {}}; },
                exitApp() { acoes.push('exit'); return Promise.resolve(); }
            }}
        },
        CheckApp: {
            modulos: {},
            retornoInterface: {
                menuAberto: () => classes.has('menu'),
                fecharMenu() { classes.delete('menu'); acoes.push('menu'); },
                retornarInicio() { classes.delete('pagina-meus-planos-ativa'); acoes.push('inicio'); }
            }
        },
        document: {
            querySelectorAll: () => dialogs.filter(d => d.open),
            head: {appendChild() {}},
            body: {classList: {contains: name => classes.has(name)}, appendChild() {}},
            createElement(tag) {
                const item = node(tag.toUpperCase());
                if (tag === 'dialog') dialogs.push(item);
                return item;
            }
        }
    };
    return {root, dialogs, node, acoes, classes, listeners, abrir(classe) {
        const d = root.document.createElement('dialog'); d.className = classe; d.showModal(); return d;
    }};
}

test('não registra eventos nem cria interface fora do Android nativo', () => {
    for (const [platform, native] of [['web', false], ['ios', true], ['android', false]]) {
        const h = ambiente(platform, native);
        assert.equal(instalar(h.root), null);
        assert.equal(h.listeners.length, 0);
        assert.equal(h.dialogs.length, 0);
    }
    assert.equal(instalar({}), null);
});

test('inicialização repetida mantém exatamente um listener backButton', async () => {
    const h = ambiente(); const estado = instalar(h.root);
    assert.equal(instalar(h.root), estado);
    await estado.pronto;
    assert.deepEqual(h.listeners.map(l => l.name), ['backButton']);
});

test('diálogo superior reaberto prevalece sobre ordem DOM, formulário e menu', () => {
    const h = ambiente(); instalar(h.root);
    const primeiro = h.abrir('primeiro'); const segundo = h.abrir('segundo');
    primeiro.close(); primeiro.showModal();
    h.classes.add('menu'); h.classes.add('pagina-meus-planos-ativa');
    h.listeners[0].callback({canGoBack: true});
    assert.equal(primeiro.open, false); assert.equal(segundo.open, true);
    assert.equal(h.classes.has('menu'), true); assert.deepEqual(h.acoes, []);
});

test('cancel respeita preventDefault e não fecha novamente o mesmo formulário', () => {
    const h = ambiente(); const estado = instalar(h.root); const d = h.abrir('check-module-dialog');
    let fechamentos = 0;
    d.addEventListener('cancel', e => { e.preventDefault(); d.close(); });
    d.addEventListener('close', () => fechamentos++);
    estado.voltar(); assert.equal(fechamentos, 1);
    const protegido = h.abrir('protegido');
    protegido.addEventListener('cancel', e => e.preventDefault());
    estado.voltar(); assert.equal(protegido.open, true);
});

test('parcelas cancelam pelo handler existente sem fechar a despesa inferior', () => {
    const h = ambiente(); const estado = instalar(h.root);
    const despesa = h.abrir('financeiro-novo-dialog');
    const parcelas = h.abrir('financeiro-parcelas-dialog');
    parcelas.querySelector('.financeiro-parcelas-dialog__cancel').addEventListener('click', () => {
        h.acoes.push('restaurar-tipo'); parcelas.close();
    });
    estado.voltar();
    assert.deepEqual(h.acoes, ['restaurar-tipo']); assert.equal(despesa.open, true);
});

test('CPD-11.2: Voltar cancela diálogo de exclusão sem confirmar', () => {
    const h = ambiente(); const estado = instalar(h.root);
    const dialogo = h.abrir('financeiro-pagamento-dialog financeiro-exclusao-dialog');
    let cancelamentos = 0;
    dialogo.addEventListener('cancel', e => { e.preventDefault(); cancelamentos++; dialogo.close(); });
    estado.voltar();
    assert.equal(cancelamentos, 1); assert.equal(dialogo.open, false); assert.deepEqual(h.acoes, []);
});

test('despesa e receita reutilizam cancelamento e closeForm, sem persistir', () => {
    const h = ambiente(); const estado = instalar(h.root);
    const despesa = h.abrir('financeiro-novo-dialog');
    despesa.querySelector('.financeiro-layout-novo__cancel').addEventListener('click', () => {
        h.acoes.push('limpar-despesa'); despesa.close();
    });
    estado.voltar();
    const receita = h.abrir('financeiro-receita-dialog');
    h.root.CheckApp.modulos.financeiro = {
        financeiroReceitaDialog: receita, closeForm() { h.acoes.push('limpar-receita'); receita.close(); }
    };
    estado.voltar(); assert.deepEqual(h.acoes, ['limpar-despesa', 'limpar-receita']);
});

test('formulário visível, menu e Meus Planos retornam um estado por acionamento', () => {
    const h = ambiente(); const estado = instalar(h.root);
    const form = {hidden: false, getClientRects: () => [1]};
    h.root.CheckApp.modulos.estudo = {form, closeForm() { form.hidden = true; h.acoes.push('form'); }};
    h.classes.add('menu'); h.classes.add('pagina-meus-planos-ativa');
    estado.voltar(); assert.deepEqual(h.acoes, ['form']);
    estado.voltar(); assert.deepEqual(h.acoes, ['form', 'menu']);
    estado.voltar(); assert.deepEqual(h.acoes, ['form', 'menu', 'inicio']);
    assert.equal(h.dialogs[0].open, false);
});

test('raiz abre confirmação; Voltar e Cancelar nunca executam exitApp', () => {
    const h = ambiente(); const estado = instalar(h.root); const saida = h.dialogs[0];
    estado.voltar(); assert.equal(saida.open, true); assert.deepEqual(h.acoes, []);
    estado.voltar(); assert.equal(saida.open, false); assert.deepEqual(h.acoes, []);
    estado.voltar(); saida.querySelector('[data-saida-cancelar]').click();
    assert.equal(saida.open, false); assert.deepEqual(h.acoes, []);
    assert.match(saida.innerHTML, /Fechar o aplicativo\?/);
    assert.match(saida.innerHTML, /Deseja encerrar o Check.ing agora\?/);
});

test('somente Fechar executa saída; toques duplicados não duplicam exitApp', async () => {
    const h = ambiente(); const estado = instalar(h.root); estado.voltar();
    const botao = h.dialogs[0].querySelector('[data-saida-confirmar]');
    botao.click(); botao.click();
    estado.voltar(); estado.voltar(); botao.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(h.acoes, ['exit']);
});

test('falha de saída mantém confirmação disponível para cancelar ou tentar novamente', async () => {
    const h = ambiente();
    h.root.Capacitor.Plugins.App.exitApp = () => Promise.reject(new Error('falha'));
    const estado = instalar(h.root); estado.voltar();
    const saida = h.dialogs[0]; const botao = saida.querySelector('[data-saida-confirmar]');
    botao.click(); await new Promise(resolve => setImmediate(resolve));
    assert.equal(botao.disabled, false);
    assert.equal(saida.querySelector('.android-saida-erro').hidden, false);
    estado.voltar(); assert.equal(saida.open, false);
});
