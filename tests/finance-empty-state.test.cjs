const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
const mobile = fs.readFileSync(path.join(ROOT, 'mobile.css'), 'utf8');

test('a agenda financeira preenche até três posições sem criar registros fictícios', () => {
    assert.match(script, /function criarDespesaVaziaDoDia\(indice\)/);
    assert.match(script, /for \(var indiceVazio = doDia\.length; indiceVazio < 3;/);
    assert.match(script, /\["Despesa", "Vencimento", "Modo de Pagamento", "Valor"\]/);
    assert.match(script, /iconeDespesaHojeModelo\.cloneNode\(true\)/);
    assert.match(script, /iconeFixarHojeModelo\.cloneNode\(true\)/);
    assert.match(script, /financeiro-despesa-vazia/);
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
        cloneNode() {
            const copy = new FakeElement(this.tagName, this.className, this.textContent);
            copy.attributes = { ...this.attributes };
            return copy;
        }
    }

    const marker = '    function criarDespesaVaziaDoDia(indice) {';
    const start = script.indexOf(marker);
    const end = script.indexOf('    function nomeDiaFinanceiro(chave) {', start);
    assert.notEqual(start, -1, 'criador dos cartões vazios não encontrado');
    assert.notEqual(end, -1, 'fim do criador dos cartões vazios não encontrado');
    const functionSource = script.slice(start, end);

    const context = {
        elemento: (tag, className, text) => new FakeElement(tag, className, text),
        iconeDespesaHojeModelo: new FakeElement('svg', 'icone-despesa-modelo'),
        iconeFixarHojeModelo: new FakeElement('svg', 'icone-alfinete-modelo')
    };
    const criar = vm.runInNewContext(
        `(function () { ${functionSource}; return criarDespesaVaziaDoDia; })()`,
        context,
        { timeout: 1000 }
    );
    const card = criar(2);

    assert.match(card.className, /financeiro-despesa-vazia/);
    assert.equal(card.attributes['aria-hidden'], 'true');
    assert.equal(card.dataset.slot, '2');
    assert.equal(card.children[0].children[0].tagName, 'svg');
    assert.equal(card.children[0].children[1].children[0].tagName, 'svg');

    const campos = card.children[1].children;
    assert.equal(campos.length, 4);
    assert.deepEqual(
        campos.map((campo) => campo.children[0].textContent),
        ['Despesa', 'Vencimento', 'Modo de Pagamento', 'Valor']
    );
    assert.ok(campos.every((campo) => campo.children[1].textContent === '\u00a0'));
    assert.equal(card.dataset.recordId, undefined, 'cartão vazio não pode ter ID de registro');
});
