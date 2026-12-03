const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const START_MARKER = '(function configurarArmazenamentoCheck(escopo) {';
const END_MARKER = '})(window);';
const start = SOURCE.indexOf(START_MARKER);
const end = SOURCE.indexOf(END_MARKER, start);

assert.notEqual(start, -1, 'bloco CheckData não encontrado em script.js');
assert.notEqual(end, -1, 'fim do bloco CheckData não encontrado em script.js');

const CHECK_DATA_SOURCE = SOURCE.slice(start, end + END_MARKER.length);

class TestCustomEvent {
    constructor(type, options = {}) {
        this.type = type;
        this.detail = options.detail;
    }
}

function criarAmbiente() {
    const store = new Map();
    const events = [];
    let id = 0;

    const windowMock = {
        localStorage: {
            getItem(key) {
                return store.has(key) ? store.get(key) : null;
            },
            setItem(key, value) {
                store.set(key, String(value));
            },
            removeItem(key) {
                store.delete(key);
            }
        },
        crypto: {
            randomUUID() {
                id += 1;
                return `check-test-${id}`;
            }
        },
        dispatchEvent(event) {
            events.push(event);
            return true;
        }
    };

    const context = {
        window: windowMock,
        CustomEvent: TestCustomEvent,
        console,
        Date,
        Math,
        JSON,
        Object,
        Array,
        Number,
        String,
        RegExp,
        Error
    };

    vm.runInNewContext(CHECK_DATA_SOURCE, context, {
        filename: 'script.js — CheckData',
        timeout: 1000
    });

    return {
        CheckData: windowMock.CheckData,
        store,
        events
    };
}

const exemplos = {
    financeiro: {
        titulo: 'Conta de teste',
        descricao: 'Registro criado pelo teste automatizado',
        tipo: 'despesa',
        valorCentavos: 12345,
        data: '2026-12-03',
        pago: false,
        prioritaria: false,
        comprovante: null
    },
    estudo: {
        titulo: 'Atividade de estudo',
        descricao: '',
        tipo: 'atividade',
        assunto: 'Matemática',
        dataInicio: '2026-12-03',
        dataPrazo: '2026-12-10',
        horario: '10:30',
        horasDiarias: 1.5,
        dias: [1, 3, 5],
        concluida: false,
        prioritaria: false
    },
    rotina: {
        titulo: 'Treino',
        descricao: '',
        data: '2026-12-03',
        horario: '07:00',
        periodo: 'manha',
        concluida: false
    },
    compromisso: {
        titulo: 'Consulta',
        descricao: '',
        data: '2026-12-03',
        horario: '14:00',
        local: 'Local de teste',
        concluido: false,
        prioritario: false
    },
    lembrete: {
        titulo: 'Enviar documento',
        descricao: '',
        data: '2026-12-03',
        horario: '16:00',
        concluido: false
    }
};

for (const [modulo, exemplo] of Object.entries(exemplos)) {
    test(`CheckData: CRUD completo no módulo ${modulo}`, () => {
        const { CheckData, events } = criarAmbiente();
        const criado = CheckData.adicionar(modulo, exemplo);

        assert.ok(criado.id);
        assert.equal(criado.titulo, exemplo.titulo);
        assert.equal(CheckData.listar(modulo).length, 1);
        assert.equal(events.at(-1).type, 'check:dados-alterados');
        assert.equal(events.at(-1).detail.modulo, modulo);

        const atualizado = CheckData.atualizar(modulo, criado.id, {
            descricao: 'Descrição atualizada'
        });
        assert.equal(atualizado.id, criado.id);
        assert.equal(atualizado.criadoEm, criado.criadoEm);
        assert.equal(atualizado.descricao, 'Descrição atualizada');
        assert.equal(CheckData.listar(modulo)[0].descricao, 'Descrição atualizada');

        CheckData.remover(modulo, criado.id);
        assert.equal(CheckData.listar(modulo).length, 0);
        assert.equal(events.length, 3);
    });
}

test('CheckData expõe os cinco módulos e o esquema versão 1', () => {
    const { CheckData } = criarAmbiente();
    assert.equal(CheckData.versaoEsquema, 1);
    assert.deepEqual(Array.from(CheckData.modulos), Object.keys(exemplos));
});

test('CheckData rejeita uma data inexistente e não persiste o registro', () => {
    const { CheckData } = criarAmbiente();
    assert.throws(
        () => CheckData.adicionar('rotina', { ...exemplos.rotina, data: '2026-02-30' }),
        /data válida/
    );
    assert.equal(CheckData.listar('rotina').length, 0);
});

test('CheckData preserva metadados ao salvar registros e devolve cópias isoladas', () => {
    const { CheckData } = criarAmbiente();
    CheckData.adicionar('rotina', exemplos.rotina);
    CheckData.definirMetadado('rotina', 'dias-manual', ['2026-12-03', '2026-12-04']);

    const primeiroAcesso = CheckData.obterMetadado('rotina', 'dias-manual');
    primeiroAcesso.push('alteração-local');

    assert.deepEqual(
        Array.from(CheckData.obterMetadado('rotina', 'dias-manual')),
        ['2026-12-03', '2026-12-04']
    );

    CheckData.atualizar('rotina', CheckData.listar('rotina')[0].id, {
        descricao: 'Mantém metadados'
    });

    assert.deepEqual(
        Array.from(CheckData.obterMetadado('rotina', 'dias-manual')),
        ['2026-12-03', '2026-12-04']
    );
});

test('CheckData não sobrescreve dados quando o JSON armazenado está corrompido', () => {
    const { CheckData, store } = criarAmbiente();
    store.set('check:dados:rotina', '{json-inválido');

    assert.throws(() => CheckData.listar('rotina'), /corrompidos/);
    assert.equal(store.get('check:dados:rotina'), '{json-inválido');
});

test('CheckData rejeita módulos e chaves de metadados desconhecidos', () => {
    const { CheckData } = criarAmbiente();
    assert.throws(() => CheckData.listar('desconhecido'), /não é reconhecido/);
    assert.throws(() => CheckData.obterMetadado('rotina', 'Chave Inválida'), /chave de metadados/);
});
