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

class FakeElement {
    constructor(tagName, className = '', textContent = '') {
        this.tagName = tagName;
        this.className = className;
        this.children = [];
        this.attributes = Object.create(null);
        this.dataset = Object.create(null);
        this._textContent = String(textContent);
    }

    appendChild(child) {
        this.children.push(child);
        return child;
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
        return this._textContent +
            this.children.map((child) => child.textContent).join('');
    }

    set textContent(value) {
        this._textContent = String(value);
        this.children = [];
    }

    cloneNode(deep = false) {
        const clone = new FakeElement(this.tagName, this.className, this._textContent);
        clone.attributes = { ...this.attributes };
        clone.dataset = { ...this.dataset };
        if (deep) {
            this.children.forEach((child) => clone.appendChild(child.cloneNode(true)));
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

function configurarRenderizadoresFinanceiros() {
    const modelos = {
        iconeContaModelo,
        iconeDespesaHojeModelo,
        iconeFixarHojeModelo
    };
    const solicitacoes = [];

    financeiroRenderizadores.configurarDependencias({
        elemento,
        criarBotao,
        dataISO,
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

function carregarRenderizadoresNaoConfigurados() {
    const isolatedModule = { exports: {} };
    vm.runInNewContext(
        renderizadoresSource,
        { module: isolatedModule },
        { timeout: 1000 }
    );
    return isolatedModule.exports;
}

test('cartões financeiros distinguem receitas recebidas e previstas', () => {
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

    assert.equal(findByClass(recebida, 'check-record-state').textContent, 'Recebida');
    assert.equal(findByClass(prevista, 'check-record-state').textContent, 'Prevista');
    assert.deepEqual(
        findByClass(recebida, 'check-record-actions').children.map((button) => [
            button.textContent,
            button.dataset.checkAction
        ]),
        [
            ['Marcar não recebida', 'alternar-pagamento'],
            ['Editar', 'editar'],
            ['Excluir', 'excluir']
        ]
    );
    assert.equal(findByClass(recebida, 'check-record-priority'), null);
});

test('cartões de despesas preservam estados, dados, prioridade e ações', () => {
    const casos = [
        {
            registro: criarRegistro({ pago: true, prioritaria: true }),
            estado: 'Paga',
            acoes: ['Marcar pendente', 'Remover prioridade', 'Editar', 'Excluir'],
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
                ['alternar-pagamento', 'alternar-prioridade', 'editar', 'excluir'][index]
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

test('cartões do módulo reproduzem receitas recebidas e previstas', () => {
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
            findByClass(card, 'check-record-state').textContent,
            registro.pago ? 'Recebida' : 'Prevista'
        );
        assert.equal(
            findByClass(card, 'check-record-meta').textContent,
            `Receita · ${formatarData(registro.data)}`
        );
        assert.equal(
            findByClass(card, 'check-record-amount').textContent,
            formatarMoeda(registro.valorCentavos)
        );
        assert.deepEqual(
            findByClass(card, 'check-record-actions').children.map((button) => [
                button.textContent,
                button.dataset.checkAction
            ]),
            [
                [registro.pago ? 'Marcar não recebida' : 'Marcar recebida', 'alternar-pagamento'],
                ['Editar', 'editar'],
                ['Excluir', 'excluir']
            ]
        );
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
