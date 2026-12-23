const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const renderizadoresSource = fs.readFileSync(
    path.join(ROOT, 'financeiro', 'renderizadores.js'),
    'utf8'
);
const financeiroRenderizadores = require(path.join(
    ROOT,
    'financeiro',
    'renderizadores.js'
));

function extractFunction(name) {
    const declaration = new RegExp(`function\\s+${name}\\s*\\(`).exec(script);
    assert.ok(declaration, `função ${name} não encontrada`);
    const opening = script.indexOf('{', declaration.index);
    let depth = 0;
    let quote = null;
    let state = 'code';

    for (let i = opening; i < script.length; i += 1) {
        const current = script[i];
        const next = script[i + 1] || '';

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
            if (current === '\\') {
                i += 1;
            } else if (current === quote) {
                quote = null;
            }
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
        } else if (current === '{') {
            depth += 1;
        } else if (current === '}') {
            depth -= 1;
            if (depth === 0) return script.slice(declaration.index, i + 1);
        }
    }

    throw new Error(`bloco da função ${name} não foi fechado`);
}

function functionFactory(name, dependencies = []) {
    const dependencyNames = dependencies.map(([dependencyName]) => dependencyName);
    const dependencyValues = dependencies.map(([, dependencyValue]) => dependencyValue);
    return new Function(
        ...dependencyNames,
        `return (${extractFunction(name)});`
    )(...dependencyValues);
}

const SVG_NS = 'http://www.w3.org/2000/svg';

class FakeText {
    constructor(text) {
        this.nodeType = 3;
        this.textContent = text;
        this.parentElement = null;
    }

    cloneNode() { return new FakeText(this.textContent); }
}

// Only the well-formed, double-quoted SVG fragments used by this renderer.
// Reject unsupported markup instead of silently pretending to parse HTML.
function parseSvgFragment(markup) {
    const root = new FakeElement('fragment');
    const stack = [root];
    const tokens = String(markup).match(/<[^>]*>|[^<]+/g) || [];
    assert.equal(tokens.join(''), String(markup));
    for (const token of tokens) {
        const parent = stack[stack.length - 1];
        if (!token.startsWith('<')) {
            parent.appendChild(new FakeText(token));
            continue;
        }
        const close = /^<\/([\w-]+)\s*>$/.exec(token);
        if (close) {
            assert.ok(stack.length > 1);
            assert.equal(parent.tagName, close[1]);
            stack.pop();
            continue;
        }
        const open = /^<(svg|g|path|circle|ellipse|rect|title)\b([^>]*?)(\/?)>$/.exec(token);
        assert.ok(open, `Unsupported SVG markup: ${token}`);
        assert.ok(parent === root ? open[1] === 'svg' : parent.namespaceURI === SVG_NS);
        const node = new FakeElement(open[1], '', '', SVG_NS);
        const remainder = open[2].replace(/\s+([\w:-]+)="([^"]*)"/g, (_, name, value) => {
            node.setAttribute(name, value);
            return '';
        });
        assert.equal(remainder.trim(), '', `Unsupported SVG attributes: ${token}`);
        parent.appendChild(node);
        if (!open[3]) stack.push(node);
    }
    assert.equal(stack.length, 1, 'Unclosed SVG element');
    return root.childNodes.slice();
}

class FakeElement {
    constructor(tagName, className = '', textContent = '', namespaceURI = 'http://www.w3.org/1999/xhtml') {
        this.nodeType = 1;
        this.tagName = tagName;
        this.namespaceURI = namespaceURI;
        this.className = className;
        this.childNodes = [];
        this.parentElement = null;
        this.attributes = Object.create(null);
        this.dataset = Object.create(null);
        this.textContent = textContent;
    }

    appendChild(child) {
        for (let ancestor = this; ancestor; ancestor = ancestor.parentElement) {
            if (ancestor === child) throw new DOMException('Ancestor insertion', 'HierarchyRequestError');
        }
        if (child.parentElement) {
            const siblings = child.parentElement.childNodes;
            siblings.splice(siblings.indexOf(child), 1);
        }
        this.childNodes.push(child);
        child.parentElement = this;
        return child;
    }

    get children() { return this.childNodes.filter(node => node.nodeType === 1); }
    querySelector(selector) {
        assert.ok(selector.startsWith('.'));
        return findByClass(this, selector.slice(1));
    }

    set innerHTML(markup) {
        const nodes = parseSvgFragment(markup);
        this.textContent = '';
        nodes.forEach(node => this.appendChild(node));
    }

    insertAdjacentHTML(position, markup) {
        // These are the only insertion positions supported by this test double.
        assert.ok(['afterbegin', 'beforeend'].includes(position));
        const nodes = parseSvgFragment(markup);
        const previous = this.childNodes.slice();
        nodes.forEach(node => this.appendChild(node));
        if (position === 'afterbegin') this.childNodes = [...nodes, ...previous];
    }

    setAttribute(name, value) {
        this.attributes[name] = String(value);
    }

    getAttribute(name) {
        return Object.prototype.hasOwnProperty.call(this.attributes, name)
            ? this.attributes[name]
            : null;
    }

    get lastElementChild() {
        return this.children[this.children.length - 1] || null;
    }

    get textContent() {
        return this.childNodes.map(child => child.textContent).join('');
    }

    set textContent(value) {
        this.childNodes.forEach(child => { child.parentElement = null; });
        this.childNodes = [];
        if (String(value)) this.appendChild(new FakeText(String(value)));
    }

    cloneNode(deep = false) {
        const clone = new FakeElement(this.tagName, this.className, '', this.namespaceURI);
        clone.attributes = { ...this.attributes };
        clone.dataset = { ...this.dataset };
        if (deep) {
            this.childNodes.forEach((child) => clone.appendChild(child.cloneNode(true)));
        }
        return clone;
    }
}

function findByClass(root, className) {
    if (String(root.className).split(/\s+/).includes(className)) return root;
    for (const child of root.children) {
        const match = findByClass(child, className);
        if (match) return match;
    }
    return null;
}

function hasClass(element, className) {
    return String(element.className).split(/\s+/).includes(className);
}

function assertSvg(element, shapeNames) {
    assert.equal(element.tagName, 'svg');
    assert.equal(element.namespaceURI, SVG_NS);
    assert.equal(element.getAttribute('aria-hidden'), 'true');
    assert.ok(element.getAttribute('viewBox'));
    assert.ok(Number(element.getAttribute('width')) > 0);
    assert.ok(Number(element.getAttribute('height')) > 0);
    assert.deepEqual(element.children.map(child => child.tagName), shapeNames);
    element.children.forEach(child => {
        assert.equal(child.namespaceURI, SVG_NS);
        assert.equal(child.parentElement, element);
        if (child.tagName === 'path') assert.ok(child.getAttribute('d'));
    });
}

function assertReceiptActions(card, paid) {
    const actions = findByClass(card, 'check-record-actions');
    assert.deepEqual(actions.children.map(button => [
        button.getAttribute('aria-label') || button.textContent.trim(),
        button.dataset.checkAction
    ]), [
        ['Editar receita', 'editar'],
        ['Excluir receita', 'excluir']
    ]);
    const [edit, remove] = actions.children;
    for (const [button, name, shapes] of [
        [edit, 'Editar receita', ['path', 'path']],
        [remove, 'Excluir receita', ['path', 'path', 'path', 'path', 'path']]
    ]) {
        assert.equal(button.tagName, 'button');
        assert.equal(button.title, name);
        assert.equal(button.getAttribute('aria-label'), name);
        assert.equal(button.textContent.trim(), '');
        assert.equal(button.children.length, 1);
        assertSvg(button.children[0], shapes);
    }
}

function criarRegistro(overrides = {}) {
    return {
        id: 'financeiro-1',
        titulo: 'Conta de energia',
        tipo: 'despesa',
        data: '2026-03-14',
        valorCentavos: 12345,
        pago: false,
        prioritaria: false,
        descricao: 'Fatura de março',
        comprovante: null,
        ...overrides
    };
}

const documentFake = {
    createElement: (tagName) => new FakeElement(tagName)
};
const elemento = functionFactory('elemento', [['document', documentFake]]);
const criarBotao = functionFactory('criarBotao', [['elemento', elemento]]);
const formatarData = functionFactory('formatarData');
const formatarMoeda = functionFactory('formatarMoeda');
const dataISO = () => '2026-03-15';
const criarRegistroFinanceiro = financeiroRenderizadores.criarRegistroFinanceiro;
const criarLinhaConta = financeiroRenderizadores.criarLinhaConta;
const iconeDespesaHojeModelo = new FakeElement('svg', 'modelo-despesa');
const iconeFixarHojeModelo = new FakeElement('svg', 'modelo-fixar');
iconeDespesaHojeModelo.setAttribute('viewBox', '0 0 36 36');
const modeloCirculoDespesa = new FakeElement('circle');
modeloCirculoDespesa.setAttribute('cx', '18');
modeloCirculoDespesa.setAttribute('cy', '18');
iconeDespesaHojeModelo.appendChild(modeloCirculoDespesa);
iconeFixarHojeModelo.setAttribute('viewBox', '-4 -18 279 281');
const modeloPathFixar = new FakeElement('path');
modeloPathFixar.setAttribute('fill', 'currentColor');
iconeFixarHojeModelo.appendChild(modeloPathFixar);
const criarDespesaDoDia = financeiroRenderizadores.criarDespesaDoDia;
const criarDespesaVaziaDoDia = financeiroRenderizadores.criarDespesaVaziaDoDia;
const iconeContaModelo = new FakeElement('svg', 'icone-cifrao-modelo');

function configurarRenderizadoresFinanceiros(obterDataHoje = dataISO) {
    const modelos = {
        iconeContaModelo,
        iconeDespesaHojeModelo,
        iconeFixarHojeModelo
    };
    const solicitacoes = [];

    financeiroRenderizadores.configurarDependencias({
        elemento,
        criarBotao,
        obterDataHoje,
        formatarData,
        formatarMoeda,
        obterModeloSvg(nome) {
            solicitacoes.push(nome);
            assert.ok(
                Object.prototype.hasOwnProperty.call(modelos, nome),
                `modelo SVG desconhecido: ${nome}`
            );
            return modelos[nome];
        }
    });

    return solicitacoes;
}

configurarRenderizadoresFinanceiros();

test('tempo financeiro: atualização de estados preserva cartões, ações, comprovantes e SVGs de receitas', () => {
    let hoje = '2028-02-29';
    configurarRenderizadoresFinanceiros(() => hoje);
    try {
        const records = [
            criarRegistro({ id: 'pendente', data: '2028-02-29', pago: false }),
            criarRegistro({ id: 'paga', data: '2028-02-28', pago: true }),
            criarRegistro({ id: 'receita', tipo: 'receita', data: '2028-02-28', pago: true,
                comprovante: { nome: 'nota.pdf', tipo: 'application/pdf', dados: 'data:application/pdf;base64,QQ==' } })
        ];
        const list = new FakeElement('div');
        const cards = records.map(r => list.appendChild(criarRegistroFinanceiro(r, {})));
        const actions = cards.map(c => findByClass(c, 'check-record-actions'));
        const receita = findByClass(cards[2], 'check-record-state');
        assert.equal(receita, null);
        const receipt = findByClass(cards[2], 'check-receipt-link');
        hoje = '2028-03-01';
        financeiroRenderizadores.atualizarEstadosTemporais(list, records);
        assert.equal(findByClass(cards[0], 'check-record-state').textContent, 'Atrasada');
        const textNode = findByClass(cards[0], 'check-record-state').childNodes[0];
        financeiroRenderizadores.atualizarEstadosTemporais(list, records);
        assert.equal(findByClass(cards[0], 'check-record-state').childNodes[0], textNode);
        hoje = '2028-02-28';
        financeiroRenderizadores.atualizarEstadosTemporais(list, records);
        assert.equal(findByClass(cards[0], 'check-record-state').textContent, 'Pendente');
        assert.deepEqual(list.children, cards);
        assert.deepEqual(cards.map(c => findByClass(c, 'check-record-actions')), actions);
        assert.equal(findByClass(cards[2], 'check-record-state'), null);
        assert.equal(findByClass(cards[2], 'check-receipt-link'), receipt);
        assert.equal(findByClass(cards[1], 'check-record-state').textContent, 'Paga');
    } finally { configurarRenderizadoresFinanceiros(); }
});

test('fonte financeira: cartões usam a data injetada, incluindo hoje, futuro, pagos e receitas', () => {
    let hoje = '2028-02-29';
    configurarRenderizadoresFinanceiros(() => hoje);
    try {
        const records = [
            criarRegistro({ data: '2028-02-28', pago: false }),
            criarRegistro({ data: '2028-02-29', pago: false }),
            criarRegistro({ data: '2028-03-01', pago: false }),
            criarRegistro({ data: '2028-02-28', pago: true }),
            criarRegistro({ tipo: 'receita', data: '2028-02-28', pago: false })
        ];
        const states = () => records.map(r => findByClass(criarRegistroFinanceiro(r, {}), 'check-record-state')?.textContent);
        assert.deepEqual(states(), ['Atrasada', 'Pendente', 'Pendente', 'Paga', undefined]);
        hoje = '2028-03-01';
        assert.deepEqual(states(), ['Atrasada', 'Atrasada', 'Pendente', 'Paga', undefined]);
    } finally { configurarRenderizadoresFinanceiros(); }
});

function carregarRenderizadoresNaoConfigurados() {
    const isolatedModule = { exports: {} };
    vm.runInNewContext(
        renderizadoresSource,
        { module: isolatedModule },
        { timeout: 1000 }
    );
    return isolatedModule.exports;
}

test('DOM simulado move nós entre pais, reordena sem duplicar e rejeita ciclos', () => {
    const first = new FakeElement('div');
    const second = new FakeElement('div');
    const a = new FakeElement('span');
    const b = new FakeElement('span');
    first.appendChild(a);
    first.appendChild(b);
    assert.strictEqual(first.appendChild(a), a);
    assert.deepEqual(first.children, [b, a]);
    second.appendChild(a);
    assert.deepEqual(first.children, [b]);
    assert.deepEqual(second.children, [a]);
    assert.strictEqual(a.parentElement, second);
    assert.throws(() => a.appendChild(second), { name: 'HierarchyRequestError' });
    assert.throws(() => second.appendChild(second), { name: 'HierarchyRequestError' });
    assert.deepEqual(second.children, [a]);
});

test('DOM simulado insere SVG antes do texto e innerHTML substitui nós e preserva namespaces', () => {
    const button = new FakeElement('button', '', 'Editar');
    const oldText = button.childNodes[0];
    button.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24"><path d="M1 2 L3 4"/></svg>');
    const icon = button.children[0];
    assert.deepEqual(button.childNodes, [icon, oldText]);
    assert.equal(button.textContent, 'Editar');
    assert.equal(icon.namespaceURI, SVG_NS);
    assert.equal(icon.children[0].namespaceURI, SVG_NS);
    assert.equal(icon.children[0].getAttribute('d'), 'M1 2 L3 4');
    button.innerHTML = '\n<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4"/></svg>\n';
    assert.equal(icon.parentElement, null);
    assert.equal(oldText.parentElement, null);
    assert.equal(button.textContent, '\n\n');
    assert.equal(button.children.length, 1);
    const replacement = button.children[0];
    assert.equal(replacement.children[0].getAttribute('cx'), '8');
    assert.equal(replacement.children[0].namespaceURI, SVG_NS);
    const clone = button.cloneNode(true);
    assert.notStrictEqual(clone.children[0], replacement);
    assert.equal(clone.children[0].namespaceURI, SVG_NS);
    assert.equal(clone.textContent, button.textContent);
    button.textContent = 'Restaurado';
    assert.equal(replacement.parentElement, null);
    assert.equal(button.children.length, 0);
    assert.equal(button.textContent, 'Restaurado');
    button.innerHTML = '';
    assert.equal(button.childNodes.length, 0);
    assert.throws(() => { button.innerHTML = '<svg><path></svg>'; });
    assert.throws(() => { button.innerHTML = '<unsupported/>'; });
});

for (const paid of [true, false]) for (const withReceipt of [true, false]) {
    test(`receita ${withReceipt ? 'com' : 'sem'} comprovante - registro legado pago=${paid} preserva estrutura, SVGs e acoes`, () => {
        const registro = criarRegistro({
            tipo: 'receita', pago: paid, descricao: '',
            comprovante: withReceipt ? {
                nome: 'receita:2026.pdf', dados: 'data:application/pdf;base64,AA=='
            } : null
        });
        const card = criarRegistroFinanceiro(registro, {});
        assert.equal(card.dataset.tipo, 'receita');
        assert.equal(card.dataset.recordId, registro.id);
        assert.deepEqual(card.children.map(child => child.className), [
            'check-record-header', 'check-record-amount', 'check-record-meta', 'check-record-actions'
        ]);
        const meta = findByClass(card, 'check-record-meta');
        const [type, date, receipt] = meta.children;
        assert.deepEqual(meta.children.map(child => child.className), [
            'check-receita-tipo', 'check-receita-data',
           withReceipt ? 'check-receipt-link' : 'check-record-receipt-empty'
        ]);
        assert.equal(type.textContent.trim(), 'Receita');
        assert.equal(date.textContent.trim(), formatarData(registro.data));
        assertSvg(type.children[0], ['ellipse', 'path', 'path']);
        assertSvg(date.children[0], ['rect', 'path', 'path', 'path']);
        assertSvg(receipt.children[0], ['path', 'path', 'path', 'path']);
        assert.strictEqual(receipt.parentElement, meta);
        assert.equal(card.children.includes(receipt), false);
        const allNodes = [];
        const visit = node => { allNodes.push(node); node.childNodes?.forEach(visit); };
        visit(card);
        assert.equal(allNodes.filter(node => node === receipt).length, 1);
        const state = findByClass(card, 'check-record-state');
        assert.equal(state, null);
                if (withReceipt) {
            assert.equal(receipt.tagName, 'a');
            assert.deepEqual(receipt.children.map(child => child.tagName), ['svg']);
            assert.equal(receipt.textContent.trim(), '1 COMPROVANTE');
            assert.equal(receipt.href, registro.comprovante.dados);
            assert.equal(receipt.download, 'receita_2026.pdf');
            assert.equal(receipt.rel, 'noopener');
            assert.equal(receipt.title, 'Baixar comprovante');
            assert.equal(allNodes.some(node => node.dataset?.checkAction === 'remover-comprovante'), false);
            assert.equal(findByClass(card, 'check-record-receipt'), null);
            assert.equal(findByClass(card, 'check-record-receipt-empty'), null);
        } else {
            assert.equal(receipt.textContent.trim(), 'Sem comprovante');
            assert.equal(findByClass(card, 'check-receipt-link'), null);
            assert.equal(findByClass(card, 'check-record-receipt'), null);
        }
        assert.equal(findByClass(card, 'check-record-amount').textContent, formatarMoeda(registro.valorCentavos));
        assert.equal(findByClass(card, 'check-record-priority'), null);
        assertReceiptActions(card, paid);
    });
}

test('Cartoes financeiros preservam estrutura de receitas legadas independentemente de pago', () => {
    const recebida = criarRegistroFinanceiro(criarRegistro({
        tipo: 'receita',
        titulo: 'Salário',
        data: '2026-03-01',
        pago: true
    }), {});
    const prevista = criarRegistroFinanceiro(criarRegistro({
        id: 'receita-prevista',
        tipo: 'receita',
        titulo: 'Reembolso',
        data: '2026-03-20',
        pago: false
    }), {});

    assert.equal(findByClass(recebida, 'check-record-state'), null);
    assert.equal(findByClass(prevista, 'check-record-state'), null);
    assertReceiptActions(recebida, true);
    assertReceiptActions(prevista, false);
    assert.equal(findByClass(recebida, 'check-record-priority'), null);
});

test('cartões de despesas preservam estados, dados, prioridade e ações sem reversao direta', () => {
    const casos = [
        {
            registro: criarRegistro({ pago: true, prioritaria: true }),
            estado: 'Paga',
            acoes: ['Remover prioridade', 'Editar', 'Excluir'],
            prioridade: 'Conta Prioritária'
        },
        {
            registro: criarRegistro({ data: '2026-03-16' }),
            estado: 'Pendente',
            acoes: ['Marcar paga', 'Marcar prioritária', 'Editar', 'Excluir'],
            prioridade: null
        },
        {
            registro: criarRegistro({ data: '2026-03-14' }),
            estado: 'Atrasada',
            acoes: ['Marcar paga', 'Marcar prioritária', 'Editar', 'Excluir'],
            prioridade: null
        },
        {
            registro: criarRegistro({ data: '2026-03-15' }),
            estado: 'Pendente',
            acoes: ['Marcar paga', 'Marcar prioritária', 'Editar', 'Excluir'],
            prioridade: null
        }
    ];

    for (const caso of casos) {
        const card = criarRegistroFinanceiro(caso.registro, {});
        const cabecalho = findByClass(card, 'check-record-header');

        assert.ok(hasClass(card, 'check-record'));
        assert.ok(hasClass(card, 'check-financial-record'));
        assert.equal(card.dataset.recordId, caso.registro.id);
        assert.equal(card.dataset.tipo, 'despesa');
        assert.deepEqual(card.children.map(child => child.className), [
            'check-record-header', 'check-record-meta', 'check-record-amount',
            'check-record-description',
            ...(caso.registro.prioritaria ? ['check-record-priority'] : []),
            'check-record-receipt-empty', 'check-record-actions'
        ]);
        assert.equal(findByClass(card, 'check-record-meta').tagName, 'p');
        assert.equal(cabecalho.children[0].textContent, caso.registro.titulo);
        assert.equal(findByClass(card, 'check-record-state').textContent, caso.estado);
        assert.equal(
            findByClass(card, 'check-record-meta').textContent,
            `Despesa · ${formatarData(caso.registro.data)}`
        );
        assert.equal(
            findByClass(card, 'check-record-amount').textContent.replace(/\u00a0/g, ' '),
            'R$ 123,45'
        );
        assert.equal(
            findByClass(card, 'check-record-description').textContent,
            'Fatura de março'
        );
        assert.equal(
            findByClass(card, 'check-record-priority')?.textContent || null,
            caso.prioridade
        );
        assert.deepEqual(
            findByClass(card, 'check-record-actions').children.map((button) => [
                button.textContent,
                button.dataset.checkAction
            ]),
            caso.acoes.map((label, index) => [
                label,
                (caso.registro.pago ? ['alternar-prioridade', 'editar', 'excluir'] : ['alternar-pagamento', 'alternar-prioridade', 'editar', 'excluir'])[index]
            ])
        );
        assert.equal(
            findByClass(card, 'check-record-receipt-empty').textContent,
            'Sem comprovante'
        );
    }
});

test('comprovantes criam link de download e ação de remoção no cartão', () => {
    const card = criarRegistroFinanceiro(criarRegistro({
        comprovante: {
            nome: 'fatura: março/2026.pdf',
            dados: 'data:application/pdf;base64,AA=='
        }
    }), {});
    const link = findByClass(card, 'check-receipt-link');
    const recibo = findByClass(card, 'check-record-receipt');

    assert.ok(recibo);
    assert.equal(link.textContent, 'Baixar comprovante');
    assert.equal(link.href, 'data:application/pdf;base64,AA==');
    assert.equal(link.download, 'fatura_ março_2026.pdf');
    assert.equal(link.rel, 'noopener');
    assert.equal(recibo.children[1].dataset.checkAction, 'remover-comprovante');
    assert.equal(recibo.children[1].textContent, 'Remover comprovante');
});

test('linha de conta contém título, vencimento, valor segmentado e clone do SVG', () => {
    const modelo = new FakeElement('svg', 'icone-cifrao-modelo');
    const linha = criarLinhaConta(criarRegistro({
        id: 'conta-atrasada-1',
        titulo: 'Internet',
        data: '2026-03-05',
        valorCentavos: 123456
    }), modelo);
    const icone = findByClass(linha, 'financeiro-conta-icone').children[0];
    const tempo = findByClass(linha, 'financeiro-conta-data');

    assert.equal(linha.tagName, 'li');
    assert.ok(hasClass(linha, 'financeiro-conta'));
    assert.equal(linha.dataset.recordId, 'conta-atrasada-1');
    assert.equal(findByClass(linha, 'financeiro-conta-nome-texto').textContent, 'Internet');
    assert.equal(findByClass(linha, 'financeiro-conta-vencimento-rotulo').textContent, 'Vencimento:');
    assert.equal(tempo.textContent, '05/03/26');
    assert.equal(tempo.dateTime, '2026-03-05');
    assert.notStrictEqual(icone, modelo);
    assert.equal(icone.className, 'icone-cifrao-modelo');
    assert.equal(findByClass(linha, 'financeiro-valor-prefixo').textContent, 'R$');
    assert.equal(findByClass(linha, 'financeiro-valor-inteiro').textContent, '1.234');
    assert.equal(findByClass(linha, 'financeiro-valor-decimal').textContent, ',56');
});

test('despesa preenchida conserva campos, tipo, identificador e ícones originais', () => {
    const tipos = [
        ['avista', 'À vista (único)'],
        ['mensal', 'Mensal (fixo)'],
        ['parcelado', 'Parcelado'],
        ['desconhecido', 'Não informado']
    ];

    for (const [tipoLancamento, esperado] of tipos) {
        const card = criarDespesaDoDia(criarRegistro({
            id: `agenda-${tipoLancamento}`,
            titulo: 'Água',
            data: '2026-03-10',
            valorCentavos: 7654,
            tipoLancamento
        }));
        const cabecalho = findByClass(card, 'compromisso-evento-cabecalho');
        const campos = findByClass(card, 'compromisso-evento-dados').children;
        const iconeDespesa = cabecalho.children[0];
        const iconeFixar = cabecalho.children[1].children[0];

        assert.ok(hasClass(card, 'compromisso-evento'));
        assert.ok(hasClass(card, 'financeiro-despesa-preenchida'));
        assert.equal(card.dataset.recordId, `agenda-${tipoLancamento}`);
        assert.notStrictEqual(iconeDespesa, iconeDespesaHojeModelo);
        assert.notStrictEqual(iconeFixar, iconeFixarHojeModelo);
        assert.deepEqual(
            campos.map((campo) => campo.children[0].textContent),
            ['Despesa', 'Vencimento', 'Modo de Pagamento', 'Valor']
        );
        assert.deepEqual(
            campos.map((campo) => campo.children[1].textContent),
            ['Água', '10/03/2026', esperado, 'R$\u00a076,54']
        );
    }
});

test('despesa vazia conserva slot, campos acessíveis e clones dos SVGs', () => {
    const card = criarDespesaVaziaDoDia(2);
    const cabecalho = findByClass(card, 'compromisso-evento-cabecalho');
    const campos = findByClass(card, 'compromisso-evento-dados').children;

    assert.ok(hasClass(card, 'compromisso-evento'));
    assert.ok(hasClass(card, 'financeiro-despesa-vazia'));
    assert.equal(card.dataset.slot, '2');
    assert.equal(card.getAttribute('aria-hidden'), 'true');
    assert.equal(card.dataset.recordId, undefined);
    assert.equal(cabecalho.children.length, 2);
    assert.notStrictEqual(cabecalho.children[0], iconeDespesaHojeModelo);
    assert.notStrictEqual(cabecalho.children[1].children[0], iconeFixarHojeModelo);
    assert.deepEqual(
        campos.map((campo) => campo.children[0].textContent),
        ['Despesa', 'Vencimento', 'Modo de Pagamento', 'Valor']
    );
    assert.ok(campos.every((campo) =>
        campo.children[1].textContent === '\u00a0' &&
        campo.children[1].getAttribute('aria-hidden') === 'true'
    ));
});

test('o novo módulo exige configuração antes de executar qualquer renderizador', () => {
    const renderizadores = carregarRenderizadoresNaoConfigurados();

    assert.throws(() =>
        renderizadores.criarRegistroFinanceiro(criarRegistro(), {})
    );
    assert.throws(() =>
        renderizadores.criarLinhaConta(criarRegistro(), null)
    );
    assert.throws(() =>
        renderizadores.criarDespesaDoDia(criarRegistro())
    );
    assert.throws(() =>
        renderizadores.criarDespesaVaziaDoDia(1)
    );
});

test('Cartoes do modulo preservam receitas legadas independentemente de pago', () => {
    configurarRenderizadoresFinanceiros();

    const registros = [
        criarRegistro({
            id: 'receita-recebida',
            tipo: 'receita',
            titulo: 'Salário',
            data: '2026-03-01',
            pago: true
        }),
        criarRegistro({
            id: 'receita-prevista',
            tipo: 'receita',
            titulo: 'Reembolso',
            data: '2026-03-20',
            pago: false
        })
    ];

    registros.forEach((registro) => {
        const card = financeiroRenderizadores.criarRegistroFinanceiro(registro, {});
        assert.equal(card.tagName, 'article');
        assert.equal(card.className, 'check-record check-financial-record');
        assert.equal(card.dataset.recordId, registro.id);
        assert.equal(findByClass(card, 'check-record-header').children[0].textContent, registro.titulo);
        assert.equal(
            findByClass(card, 'check-record-state'),
            null
        );
        const meta = findByClass(card, 'check-record-meta');
        assert.equal(meta.tagName, 'div');
        assert.deepEqual(meta.children.map(child => child.className), [
            'check-receita-tipo', 'check-receita-data', 'check-record-receipt-empty'
        ]);
        assert.equal(meta.children[0].textContent.trim(), 'Receita');
        assert.equal(meta.children[1].textContent.trim(), formatarData(registro.data));
        assert.equal(meta.children[2].textContent.trim(), 'Sem comprovante');
        assert.equal(
            findByClass(card, 'check-record-amount').textContent,
            formatarMoeda(registro.valorCentavos)
        );
        assertReceiptActions(card, registro.pago);
    });
});

test('cartões do módulo reproduzem estados, prioridade, descrição e comprovante', () => {
    configurarRenderizadoresFinanceiros();

    const registros = [
        criarRegistro({
            id: 'despesa-paga-prioritaria',
            pago: true,
            prioritaria: true,
            comprovante: {
                nome: 'fatura: março/2026.pdf',
                dados: 'data:application/pdf;base64,AA=='
            }
        }),
        criarRegistro({
            id: 'despesa-pendente',
            data: '2026-03-16',
            descricao: ''
        }),
        criarRegistro({
            id: 'despesa-atrasada',
            data: '2026-03-14'
        })
    ];

    registros.forEach((registro) => {
        const card = financeiroRenderizadores.criarRegistroFinanceiro(registro, {});
        assert.equal(card.dataset.recordId, registro.id);
        assert.equal(
            findByClass(card, 'check-record-state').textContent,
            registro.pago ? 'Paga' :
                (registro.data < dataISO() ? 'Atrasada' : 'Pendente')
        );
        assert.equal(
            findByClass(card, 'check-record-description')?.textContent || null,
            registro.descricao || null
        );
        assert.equal(
            findByClass(card, 'check-record-priority')?.textContent || null,
            registro.prioritaria ? 'Conta Prioritária' : null
        );
        assert.ok(findByClass(card, 'check-record-actions'));
        if (registro.comprovante) {
            const link = findByClass(card, 'check-receipt-link');
            assert.equal(link.href, registro.comprovante.dados);
            assert.equal(link.download, 'fatura_ março_2026.pdf');
            assert.equal(link.rel, 'noopener');
            assert.equal(
                findByClass(card, 'check-record-receipt').children[1].dataset.checkAction,
                'remover-comprovante'
            );
        } else {
            assert.equal(
                findByClass(card, 'check-record-receipt-empty').textContent,
                'Sem comprovante'
            );
        }
    });
});

test('linha de conta do módulo reproduz estrutura, dados, propriedades e SVG', () => {
    configurarRenderizadoresFinanceiros();
    iconeContaModelo.setAttribute('viewBox', '0 0 300 460');
    iconeContaModelo.appendChild(new FakeElement('use'));

    const registro = criarRegistro({
        id: 'conta-atrasada-equivalente',
        titulo: 'Internet',
        data: '2026-03-05',
        valorCentavos: 123456
    });
    const linha = financeiroRenderizadores.criarLinhaConta(registro, iconeContaModelo);
    assert.equal(linha.tagName, 'li');
    assert.equal(linha.className, 'financeiro-conta');
    assert.equal(linha.dataset.recordId, registro.id);
    assert.equal(findByClass(linha, 'financeiro-conta-nome-texto').textContent, 'Internet');
    assert.equal(findByClass(linha, 'financeiro-conta-vencimento-rotulo').textContent, 'Vencimento:');
    assert.equal(findByClass(linha, 'financeiro-conta-data').textContent, '05/03/26');
    assert.equal(findByClass(linha, 'financeiro-conta-data').dateTime, registro.data);
    assert.equal(findByClass(linha, 'financeiro-valor-inteiro').textContent, '1.234');
    assert.equal(findByClass(linha, 'financeiro-valor-decimal').textContent, ',56');
    const iconeNovo = findByClass(linha, 'financeiro-conta-icone').children[0];
    assert.notStrictEqual(iconeNovo, iconeContaModelo);
    assert.notStrictEqual(iconeNovo.children[0], iconeContaModelo.children[0]);
});

test('cartões preenchidos e vazios do módulo reproduzem agenda e SVGs', () => {
    const solicitacoes = configurarRenderizadoresFinanceiros();
    const tipos = ['avista', 'mensal', 'parcelado', 'desconhecido'];

    tipos.forEach((tipoLancamento) => {
        const registro = criarRegistro({
            id: `agenda-${tipoLancamento}`,
            titulo: 'Água',
            data: '2026-03-10',
            valorCentavos: 7654,
            tipoLancamento
        });
        const novo = financeiroRenderizadores.criarDespesaDoDia(registro);
        const cabecalhoNovo = findByClass(novo, 'compromisso-evento-cabecalho');
        const campos = findByClass(novo, 'compromisso-evento-dados').children;
        const esperado = {
            avista: 'À vista (único)',
            mensal: 'Mensal (fixo)',
            parcelado: 'Parcelado',
            desconhecido: 'Não informado'
        }[tipoLancamento];

        assert.equal(novo.tagName, 'article');
        assert.equal(novo.className, 'compromisso-evento financeiro-despesa-preenchida');
        assert.equal(novo.dataset.recordId, registro.id);
        assert.deepEqual(
            campos.map((campo) => [
                campo.children[0].textContent,
                campo.children[1].textContent
            ]),
            [
                ['Despesa', 'Água'],
                ['Vencimento', '10/03/2026'],
                ['Modo de Pagamento', esperado],
                ['Valor', 'R$\u00a076,54']
            ]
        );
        assert.notStrictEqual(cabecalhoNovo.children[0], iconeDespesaHojeModelo);
        assert.notStrictEqual(
            cabecalhoNovo.children[0].children[0],
            iconeDespesaHojeModelo.children[0]
        );
        assert.notStrictEqual(
            cabecalhoNovo.children[1].children[0],
            iconeFixarHojeModelo
        );
        assert.notStrictEqual(
            cabecalhoNovo.children[1].children[0].children[0],
            iconeFixarHojeModelo.children[0]
        );
    });

    const novoVazio = financeiroRenderizadores.criarDespesaVaziaDoDia(2);
    assert.equal(novoVazio.tagName, 'article');
    assert.equal(novoVazio.className, 'compromisso-evento financeiro-despesa-vazia');
    assert.equal(novoVazio.dataset.slot, '2');
    assert.equal(novoVazio.getAttribute('aria-hidden'), 'true');
    assert.equal(novoVazio.dataset.recordId, undefined);
    const cabecalhoVazio = findByClass(novoVazio, 'compromisso-evento-cabecalho');
    assert.notStrictEqual(cabecalhoVazio.children[0], iconeDespesaHojeModelo);
    assert.notStrictEqual(
        cabecalhoVazio.children[0].children[0],
        iconeDespesaHojeModelo.children[0]
    );
    assert.notStrictEqual(
        cabecalhoVazio.children[1].children[0],
        iconeFixarHojeModelo
    );
    assert.notStrictEqual(
        cabecalhoVazio.children[1].children[0].children[0],
        iconeFixarHojeModelo.children[0]
    );
    assert.deepEqual(solicitacoes, [
        ...tipos.flatMap(() => ['iconeDespesaHojeModelo', 'iconeFixarHojeModelo']),
        'iconeDespesaHojeModelo',
        'iconeFixarHojeModelo'
    ]);
});

test('modelos SVG são consultados sob demanda e a assinatura opcional funciona', () => {
    const solicitacoes = configurarRenderizadoresFinanceiros();
    assert.deepEqual(solicitacoes, []);

    const registro = criarRegistro();
    financeiroRenderizadores.criarRegistroFinanceiro(registro, {});
    assert.deepEqual(solicitacoes, []);

    const contaComModelo = financeiroRenderizadores.criarLinhaConta(
        registro,
        iconeContaModelo
    );
    assert.ok(findByClass(contaComModelo, 'financeiro-conta-icone').children[0]);
    assert.deepEqual(solicitacoes, []);

    const contaComModeloPreguicoso = financeiroRenderizadores.criarLinhaConta(registro);
    assert.ok(findByClass(contaComModeloPreguicoso, 'financeiro-conta-icone').children[0]);
    assert.deepEqual(solicitacoes, ['iconeContaModelo']);
});

test('CPD-08.5.2: total conhecido nao inventa ordinal nem depende da data atual',()=>{
 const api=require('../financeiro/renderizadores.js');
 const antiga=api.descreverParcela({tipoLancamento:'parcelado',quantidadeParcelas:5,data:'2026-10-31'});
 const futura=api.descreverParcela({tipoLancamento:'parcelado',quantidadeParcelas:5,data:'2027-02-28'});
 assert.equal(antiga,futura);assert.match(antiga,/total 5/);assert.doesNotMatch(antiga,/1 de 5|5 de 5/);
 assert.equal(api.descreverParcela({tipoLancamento:'mensal'}),'');
});

test('CPD-08.5.3: ordinal usa metadados estaveis e nao depende de vencimento ou relogio',()=>{
 const api=require('../financeiro/renderizadores.js');
 const parcela={tipoLancamento:'parcelado',numeroParcela:3,quantidadeParcelas:10,grupoParcelamentoId:'serie-teste',diaVencimentoOriginal:31,data:'2026-10-31'};
 assert.equal(api.descreverParcela(parcela),'Parcela: 3 de 10');assert.equal(api.descreverParcela({...parcela,data:'2027-01-10'}),'Parcela: 3 de 10');
 assert.doesNotMatch(api.descreverParcela({...parcela,numeroParcela:11}),/11 de 10/);
});
