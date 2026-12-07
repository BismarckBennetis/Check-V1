const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const agendaFinanceira = require('../financeiro-agenda.js');
const financeiroRenderizadores = require('../financeiro/renderizadores.js');
const { createCheckDataEnvironment } = require('./support/check-data-environment.cjs');

const ROOT = path.resolve(__dirname, '..');
const mobile = fs.readFileSync(path.join(ROOT, 'mobile.css'), 'utf8');

function criarListaAdaptadora() {
    const lista = {
        children: [{ tipo: 'antigo' }],
        appendChild(no) {
            this.children.push(no);
            return no;
        },
        removeChild(no) {
            const indice = this.children.indexOf(no);
            if (indice === -1) throw new Error('nó não encontrado');
            this.children.splice(indice, 1);
            return no;
        }
    };

    Object.defineProperty(lista, 'firstChild', {
        get() {
            return this.children[0] || null;
        }
    });

    return lista;
}

const despesasTeste = [
    {
        titulo: 'Zeta',
        descricao: '',
        tipo: 'despesa',
        valorCentavos: 1000,
        data: '2026-12-02',
        pago: false,
        prioritaria: false,
        comprovante: null
    },
    {
        titulo: 'Beta',
        descricao: '',
        tipo: 'despesa',
        valorCentavos: 1100,
        data: '2026-12-01',
        pago: false,
        prioritaria: false,
        comprovante: null
    },
    {
        titulo: 'Alpha',
        descricao: '',
        tipo: 'despesa',
        valorCentavos: 1200,
        data: '2026-12-01',
        pago: false,
        prioritaria: true,
        comprovante: null
    },
    {
        titulo: 'Gamma',
        descricao: '',
        tipo: 'despesa',
        valorCentavos: 1300,
        data: '2026-12-01',
        pago: false,
        prioritaria: false,
        comprovante: null
    },
    {
        titulo: 'Epsilon',
        descricao: '',
        tipo: 'despesa',
        valorCentavos: 1400,
        data: '2026-12-03',
        pago: false,
        prioritaria: false,
        comprovante: null
    }
];

function criarReceitaTeste() {
    return {
        titulo: 'Salário',
        descricao: '',
        tipo: 'receita',
        valorCentavos: 90000,
        data: '2026-12-01',
        pago: false,
        prioritaria: true,
        comprovante: null
    };
}

function adicionarRegistros(ambiente, quantidade, incluirReceita) {
    const idsDespesas = despesasTeste.slice(0, quantidade).map((dados) =>
        ambiente.CheckData.adicionar('financeiro', dados).id
    );

    if (incluirReceita) {
        ambiente.CheckData.adicionar('financeiro', criarReceitaTeste());
    }

    return idsDespesas;
}

function renderizarComCheckData(ambiente, dataFiltro = '') {
    const snapshotAntes = ambiente.snapshotStorage();
    const operacoesAntes = ambiente.operations.map((operacao) => ({ ...operacao }));
    const registrosAntes = ambiente.CheckData.listar('financeiro');
    const registrosSerializadosAntes = JSON.stringify(registrosAntes);
    const lista = criarListaAdaptadora();
    const itens = agendaFinanceira.renderizar(
        lista,
        ambiente.CheckData,
        dataFiltro,
        (registro) => ({
            tipo: 'despesa',
            dataset: { recordId: registro.id }
        }),
        (slot) => ({
            tipo: 'vazio',
            slot,
            dataset: {}
        })
    );

    assert.deepEqual(ambiente.snapshotStorage(), snapshotAntes);
    assert.deepEqual(ambiente.operations, operacoesAntes);
    assert.equal(
        JSON.stringify(ambiente.CheckData.listar('financeiro')),
        registrosSerializadosAntes
    );

    return { itens, lista, registrosAntes };
}

for (const [quantidade, vaziosEsperados, totalEsperado] of [
    [0, 3, 3],
    [1, 2, 3],
    [2, 1, 3],
    [3, 0, 3],
    [5, 0, 5]
]) {
    test(`${quantidade} despesas reais produzem ${vaziosEsperados} espaços vazios`, () => {
        const ambiente = createCheckDataEnvironment();
        const idsInseridos = adicionarRegistros(ambiente, quantidade, false);
        const resultado = renderizarComCheckData(ambiente);
        const despesasExibidas = resultado.itens.filter((item) => item.tipo === 'despesa');
        const vaziosExibidos = resultado.itens.filter((item) => item.tipo === 'vazio');
        const idsExibidos = despesasExibidas.map((item) => item.registro.id);

        assert.equal(despesasExibidas.length, quantidade);
        assert.equal(vaziosExibidos.length, vaziosEsperados);
        assert.equal(resultado.itens.length, totalEsperado);
        assert.equal(resultado.lista.children.length, totalEsperado);
        assert.deepEqual([...idsExibidos].sort(), [...idsInseridos].sort());
        assert.ok(vaziosExibidos.every((item) =>
            item.slot >= 1 &&
            item.slot <= 3 &&
            !Object.prototype.hasOwnProperty.call(item, 'registro')
        ));
        assert.ok(resultado.lista.children
            .filter((item) => item.tipo === 'vazio')
            .every((item) => !Object.prototype.hasOwnProperty.call(item.dataset, 'recordId')));
    });
}

test('a agenda ordena despesas por prioridade, data e título sem perder IDs reais', () => {
    const ambiente = createCheckDataEnvironment();
    const idsInseridos = adicionarRegistros(ambiente, 5, false);
    const resultado = renderizarComCheckData(ambiente);
    const despesasExibidas = resultado.itens.filter((item) => item.tipo === 'despesa');

    assert.deepEqual(
        despesasExibidas.map((item) => item.registro.titulo),
        ['Alpha', 'Beta', 'Gamma', 'Zeta', 'Epsilon']
    );
    assert.deepEqual(
        [...despesasExibidas.map((item) => item.registro.id)].sort(),
        [...idsInseridos].sort()
    );
});

test('a agenda filtra pela data e não exibe receitas como despesas', () => {
    const ambiente = createCheckDataEnvironment();
    adicionarRegistros(ambiente, 5, true);
    const resultado = renderizarComCheckData(ambiente, '2026-12-01');
    const despesasExibidas = resultado.itens.filter((item) => item.tipo === 'despesa');

    assert.deepEqual(
        despesasExibidas.map((item) => item.registro.titulo),
        ['Alpha', 'Beta', 'Gamma']
    );
    assert.ok(despesasExibidas.every((item) =>
        item.registro.tipo === 'despesa' && item.registro.data === '2026-12-01'
    ));
    assert.equal(resultado.itens.filter((item) => item.tipo === 'vazio').length, 0);
});

test('a rolagem mobile financeira tem viewport limitado e barra independente habilitada', () => {
    assert.match(mobile, /#container-agenda-financeiro-hoje\s*\{[^}]*height:\s*238px/s);
    assert.match(mobile, /#container-agenda-financeiro-hoje #lista-financeiro-hoje\s*\{[^}]*overflow-y:\s*auto/s);
    assert.match(mobile, /#barra-vertical-financeiro-hoje\s*\{[^}]*display:\s*block/s);
    assert.match(mobile, /\[role="scrollbar"\]:not\(#barra-vertical-financeiro-hoje\)/);
    assert.doesNotMatch(mobile, /#lista-financeiro-hoje,\s*\.estudo-atividades-viewport[\s\S]{0,900}overflow:\s*visible\s*!important/);
});


test('cada cartão-modelo contém os quatro rótulos e reutiliza os dois ícones originais', () => {
    class FakeElement {
        constructor(tagName, className = '', textContent = '') {
            this.tagName = tagName;
            this.className = className;
            this.textContent = textContent;
            this.children = [];
            this.attributes = {};
            this.dataset = {};
        }
        appendChild(child) {
            this.children.push(child);
            return child;
        }
        setAttribute(name, value) {
            this.attributes[name] = String(value);
        }
        cloneNode(deep = false) {
            const copy = new FakeElement(this.tagName, this.className, this.textContent);
            copy.attributes = { ...this.attributes };
            copy.dataset = { ...this.dataset };
            if (deep) {
                this.children.forEach((child) => copy.appendChild(child.cloneNode(true)));
            }
            return copy;
        }
    }

    const modelos = {
        iconeDespesaHojeModelo: new FakeElement('svg', 'icone-despesa-modelo'),
        iconeFixarHojeModelo: new FakeElement('svg', 'icone-alfinete-modelo')
    };
    modelos.iconeDespesaHojeModelo.setAttribute('viewBox', '0 0 36 36');
    modelos.iconeFixarHojeModelo.setAttribute('viewBox', '-4 -18 279 281');
    const solicitacoes = [];

    financeiroRenderizadores.configurarDependencias({
        elemento: (tag, className, text) => new FakeElement(tag, className, text),
        criarBotao: (rotulo, classe) => new FakeElement('button', classe, rotulo),
        obterDataHoje: () => '2026-12-06',
        formatarData: (data) => data,
        formatarMoeda: (valor) => String(valor),
        obterModeloSvg(nome) {
            solicitacoes.push(nome);
            return modelos[nome] || null;
        }
    });

    const card = financeiroRenderizadores.criarDespesaVaziaDoDia(2);

    assert.match(card.className, /financeiro-despesa-vazia/);
    assert.equal(card.className, 'compromisso-evento financeiro-despesa-vazia');
    assert.equal(card.attributes['aria-hidden'], 'true');
    assert.equal(card.dataset.slot, '2');
    assert.equal(card.children[0].children[0].tagName, 'svg');
    assert.equal(card.children[0].children[1].children[0].tagName, 'svg');
    assert.equal(card.children[0].children[0].className, 'icone-despesa-modelo');
    assert.equal(card.children[0].children[0].attributes.viewBox, '0 0 36 36');
    assert.equal(card.children[0].children[1].children[0].className, 'icone-alfinete-modelo');
    assert.equal(
        card.children[0].children[1].children[0].attributes.viewBox,
        '-4 -18 279 281'
    );
    assert.notStrictEqual(card.children[0].children[0], modelos.iconeDespesaHojeModelo);
    assert.notStrictEqual(
        card.children[0].children[1].children[0],
        modelos.iconeFixarHojeModelo
    );

    const campos = card.children[1].children;
    assert.equal(campos.length, 4);
    assert.deepEqual(
        campos.map((campo) => campo.children[0].textContent),
        ['Despesa', 'Vencimento', 'Modo de Pagamento', 'Valor']
    );
    assert.ok(campos.every((campo) => campo.children[1].textContent === '\u00a0'));
    assert.equal(card.dataset.recordId, undefined, 'cartão vazio não pode ter ID de registro');
    assert.deepEqual(solicitacoes, [
        'iconeDespesaHojeModelo',
        'iconeFixarHojeModelo'
    ]);
});
