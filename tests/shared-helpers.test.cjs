const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const script = read('script.js');
const estudo = read('estudo/painel.js');
const compromisso = read('compromisso/painel.js');
const rotina = read('rotina/painel.js');
const lembrete = read('lembrete/painel.js');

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
    const dependencyNames = dependencies.map((item) => item[0]);
    const dependencyValues = dependencies.map((item) => item[1]);
    return new Function(...dependencyNames, `return (${extractFunction(name)});`)(...dependencyValues);
}

test('os quatro módulos usam o construtor compartilhado de métricas', () => {
    assert.equal((script.match(/function criarMetrica\s*\(/g) || []).length, 1);
    assert.match(script, /app\.criarMetrica\s*=\s*criarMetrica/);
    const aliasCompartilhado = /var criarMetrica = app\.criarMetrica;/g;
    assert.equal((lembrete.match(aliasCompartilhado) || []).length, 1,
        'Lembrete deve usar o helper compartilhado');
    assert.equal((script.match(aliasCompartilhado) || []).length, 0);
    assert.match(lembrete, /"criarMetrica"/);
    assert.match(lembrete, /app\.obterFaixaVisualizacao\(/);
    assert.equal((estudo.match(aliasCompartilhado) || []).length, 1,
        'o painel Estudo deve receber criarMetrica pelo CheckApp injetado');
    assert.match(estudo, /"criarMetrica"/,
        'criarMetrica deve fazer parte do contrato de dependências do módulo Estudo');
    assert.match(script,
        /CheckEstudoPainel\.configurarDependencias\(\{[\s\S]*?app:\s*escopo\.CheckApp/,
        'script.js deve injetar o CheckApp no módulo Estudo');
    assert.equal((compromisso.match(aliasCompartilhado) || []).length, 1,
        'o painel Compromisso deve receber criarMetrica pelo CheckApp injetado');
    assert.match(compromisso, /"criarMetrica"/,
        'criarMetrica deve fazer parte do contrato de dependências do módulo Compromisso');
    assert.match(script,
        /CheckCompromissoPainel\.configurarDependencias\(\{[\s\S]*?app:\s*escopo\.CheckApp/,
        'script.js deve injetar o CheckApp no módulo Compromisso');
});

test('Rotina utiliza os helpers pelo CheckApp injetado', () => {
    assert.equal((rotina.match(/var criarMetrica = app\.criarMetrica;/g) || []).length, 1);
    assert.equal((rotina.match(/app\.dataMaisDias;/g) || []).length, 1);
    assert.match(rotina, /"criarMetrica"/);
    assert.match(script, /CheckRotinaPainel\.configurarDependencias\(\{[\s\S]*?app:\s*escopo\.CheckApp/);
});

test('os helpers de data e faixa de visualização foram centralizados', () => {
    assert.equal((script.match(/function dataMaisDias\s*\(/g) || []).length, 1);
    assert.equal((script.match(/function dataInicioSemana\s*\(/g) || []).length, 1);
    assert.equal((script.match(/function obterFaixaVisualizacao\s*\(/g) || []).length, 1);
    assert.match(script, /app\.obterFaixaVisualizacao\s*=\s*obterFaixaVisualizacao/);
    assert.equal((lembrete.match(/app\.dataMaisDias;/g) || []).length, 1);
    assert.equal((compromisso.match(/app\.dataMaisDias;/g) || []).length, 1);
});

test('o cálculo compartilhado de datas preserva virada de mês, ano e ano bissexto', () => {
    const dataISO = functionFactory('dataISO');
    const dataMaisDias = functionFactory('dataMaisDias', [['dataISO', dataISO]]);

    assert.equal(dataMaisDias('2026-03-01', -1), '2026-02-28');
    assert.equal(dataMaisDias('2024-02-28', 1), '2024-02-29');
    assert.equal(dataMaisDias('2026-12-31', 1), '2027-01-01');
});

test('a faixa compartilhada mantém o domingo como início da semana e respeita o mês', () => {
    const dataISO = functionFactory('dataISO');
    const dataMaisDias = functionFactory('dataMaisDias', [['dataISO', dataISO]]);
    const dataInicioSemana = functionFactory('dataInicioSemana', [['dataMaisDias', dataMaisDias]]);
    const faixa = functionFactory('obterFaixaVisualizacao', [
        ['dataMaisDias', dataMaisDias],
        ['dataInicioSemana', dataInicioSemana]
    ]);

    assert.deepEqual(faixa('2026-12-04', 'hoje'), {
        inicio: '2026-12-04', fim: '2026-12-04'
    });
    assert.deepEqual(faixa('2026-12-04', 'semanal'), {
        inicio: '2026-11-29', fim: '2026-12-05'
    });
    assert.deepEqual(faixa('2026-02-14', 'mensal'), {
        inicio: '2026-02-01', fim: '2026-02-28'
    });
    assert.deepEqual(faixa('2024-02-14', 'mensal'), {
        inicio: '2024-02-01', fim: '2024-02-29'
    });
});

test('o componente métrica compartilhado mantém sua classe opcional do Financeiro', () => {
    const elemento = (tag, className, textContent) => ({
        tag,
        className,
        textContent,
        children: [],
        appendChild(child) { this.children.push(child); }
    });
    const criarMetrica = functionFactory('criarMetrica', [['elemento', elemento]]);

    const normal = criarMetrica('Pendentes', '3');
    assert.equal(normal.className, 'check-module-metric');
    assert.deepEqual(normal.children.map((child) => child.textContent), ['Pendentes', '3']);

    const erro = criarMetrica('Resumo', 'Indisponível', 'check-metric-error');
    assert.equal(erro.className, 'check-module-metric check-metric-error');
});

test('nenhuma declaração CSS ativa depende de !important', () => {
    const css = read('mobile.css');
    assert.equal((css.match(/!important\s*;/g) || []).length, 0);
});

test('a posição do botão de prioridade não contém declarações left conflitantes', () => {
    const css = read('mobile.css');
    const rule = css.match(/#painel-compromisso \.compromisso-prioridade-adicionar\s*\{([^}]*)\}/);
    assert.ok(rule, 'regra do botão de prioridade não encontrada');
    assert.equal((rule[1].match(/^\s*left\s*:/gm) || []).length, 1);
});

test('os botões Salvar e Excluir vencem o estilo genérico sem !important', () => {
    const css = read('mobile.css');
    assert.match(css, /\.check-module-panel button\.check-module-save\s*\{/);
    assert.match(css, /\.check-module-panel button\.check-record-delete\s*\{/);
});

test('os identificadores dos comentários são padronizados e únicos por arquivo', () => {
    const sources = [
        ['index.html', 'HT', /<!--[\s\S]*?-->/g],
        ['style.css', 'STY', /\/[\*][\s\S]*?\*\//g],
        ['tema-dark.css', 'DARK', /\/[\*][\s\S]*?\*\//g],
        ['mobile.css', 'MOB', /\/[\*][\s\S]*?\*\//g],
        ['script.js', 'JAS', /\/[\*][\s\S]*?\*\//g],
        ['mobile.js', 'JAM', /\/[\*][\s\S]*?\*\//g]
    ];
    for (const [file, prefix, commentPattern] of sources) {
        const comments = [...read(file).matchAll(commentPattern)].map((match) => match[0]);
        const ids = comments.flatMap((comment) =>
            [...comment.matchAll(new RegExp(`\\bID:\\s*(${prefix}-[\\w-]+)`, 'g'))]
                .map((match) => match[1])
        );
        assert.ok(ids.length > 0, `${file} não contém identificadores padronizados`);
        assert.equal(new Set(ids).size, ids.length, `${file} contém IDs de comentário repetidos`);
    }
});
