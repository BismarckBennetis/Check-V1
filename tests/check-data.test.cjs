const test = require('node:test');
const assert = require('node:assert/strict');
const { createCheckDataEnvironment } = require('./support/check-data-environment.cjs');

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
        const { CheckData, events } = createCheckDataEnvironment();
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
    const { CheckData } = createCheckDataEnvironment();
    assert.equal(CheckData.versaoEsquema, 1);
    assert.deepEqual(Array.from(CheckData.modulos), Object.keys(exemplos));
});

test('CheckData rejeita uma data inexistente e não persiste o registro', () => {
    const { CheckData } = createCheckDataEnvironment();
    assert.throws(
        () => CheckData.adicionar('rotina', { ...exemplos.rotina, data: '2026-02-30' }),
        /data válida/
    );
    assert.equal(CheckData.listar('rotina').length, 0);
});

test('CheckData preserva metadados ao salvar registros e devolve cópias isoladas', () => {
    const { CheckData } = createCheckDataEnvironment();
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
    const { CheckData, store } = createCheckDataEnvironment();
    store.set('check:dados:rotina', '{json-inválido');

    assert.throws(() => CheckData.listar('rotina'), /corrompidos/);
    assert.equal(store.get('check:dados:rotina'), '{json-inválido');
});

test('CheckData rejeita módulos e chaves de metadados desconhecidos', () => {
    const { CheckData } = createCheckDataEnvironment();
    assert.throws(() => CheckData.listar('desconhecido'), /não é reconhecido/);
    assert.throws(() => CheckData.obterMetadado('rotina', 'Chave Inválida'), /chave de metadados/);
});


test('aviso Compromisso: cadastro, edicao, recarga e limpeza persistem pelos contratos existentes',()=>{
 const env=createCheckDataEnvironment(),api=env.CheckData;
 const item=api.adicionar('compromisso',{...exemplos.compromisso,dataAviso:'2026-12-02',horarioAviso:'08:15'});
 assert.equal(api.listar('compromisso')[0].dataAviso,'2026-12-02');
 api.atualizar('compromisso',item.id,{local:'Outro local'});
 assert.equal(api.listar('compromisso')[0].horarioAviso,'08:15');
 api.atualizar('compromisso',item.id,{dataAviso:'2026-12-01',horarioAviso:'18:30'});
 const reload=createCheckDataEnvironment();for(const [key,value]of env.store)reload.store.set(key,value);
 const loaded=reload.CheckData.listar('compromisso')[0];
 assert.equal(loaded.dataAviso,'2026-12-01');assert.equal(loaded.horarioAviso,'18:30');
 reload.CheckData.atualizar('compromisso',item.id,{dataAviso:'',horarioAviso:''});
 assert.equal(reload.CheckData.listar('compromisso')[0].dataAviso,'');
 assert.equal(reload.CheckData.listar('compromisso')[0].horarioAviso,'');
});

test('aviso Compromisso: legado sem campos continua legivel sem gravacoes de migracao',()=>{
 const env=createCheckDataEnvironment();const old=env.CheckData.adicionar('compromisso',exemplos.compromisso);
 const before=env.snapshotStorage(),writes=env.operations.length;
 const item=env.CheckData.listar('compromisso')[0];
 assert.equal(item.dataAviso,undefined);assert.equal(item.horarioAviso,undefined);
 assert.equal(item.id,old.id);assert.deepEqual(env.snapshotStorage(),before);assert.equal(env.operations.length,writes);
 env.CheckData.atualizar('compromisso',item.id,{horarioAviso:'09:00'});
 assert.equal(env.CheckData.listar('compromisso')[0].horarioAviso,'09:00');
 assert.equal(env.CheckData.listar('compromisso')[0].dataAviso,undefined);
});

test('aviso Compromisso: rejeita data e horario invalidos sem alterar armazenamento',()=>{
 const env=createCheckDataEnvironment();const old=env.CheckData.adicionar('compromisso',exemplos.compromisso);
 const before=env.snapshotStorage();
 for(const aviso of [{dataAviso:'2026-02-30'},{horarioAviso:'24:00'}]){
 assert.throws(()=>env.CheckData.atualizar('compromisso',old.id,aviso));
 assert.deepEqual(env.snapshotStorage(),before);
 }
});

test('Rotina: classificação automática nos limites dos períodos', () => {
    const { CheckData } = createCheckDataEnvironment();
    const { periodo, ...dados } = exemplos.rotina;

    const casos = [
        ['00:00', 'noite'],
        ['05:59', 'noite'],
        ['06:00', 'manha'],
        ['11:59', 'manha'],
        ['12:00', 'tarde'],
        ['17:59', 'tarde'],
        ['18:00', 'noite'],
        ['23:59', 'noite']
    ];

    for (const [horario, esperado] of casos) {
        const tarefa = CheckData.adicionar('rotina', {
            ...dados,
            horario
        });

        assert.equal(tarefa.periodo, esperado);
    }
});

test('Rotina: edição do horário reclassifica automaticamente', () => {
    const { CheckData } = createCheckDataEnvironment();

    const tarefa = CheckData.adicionar('rotina', {
        ...exemplos.rotina,
        horario: '08:00',
        periodo: 'noite'
    });

    assert.equal(tarefa.periodo, 'manha');

    const atualizada = CheckData.atualizar(
        'rotina', tarefa.id, { horario: '14:00' }
    );

    assert.equal(atualizada.periodo, 'tarde');
    assert.equal(atualizada.id, tarefa.id);
    assert.equal(atualizada.criadoEm, tarefa.criadoEm);

    CheckData.atualizar('rotina', tarefa.id, {
        horario: '20:00'
    });

    assert.equal(CheckData.listar('rotina')[0].periodo, 'noite');
});

test('Rotina: registros antigos são reclassificados sem gravação na leitura', () => {
    const env = createCheckDataEnvironment();
    const { CheckData, store } = env;

    CheckData.adicionar('rotina', {
        ...exemplos.rotina,
        horario: '14:00'
    });

    CheckData.adicionar('rotina', {
        ...exemplos.rotina,
        horario: '20:00'
    });

    const chave = 'check:dados:rotina';
    const envelope = JSON.parse(store.get(chave));

    envelope.registros[0].periodo = 'manha';
    delete envelope.registros[1].periodo;

    store.set(chave, JSON.stringify(envelope));

    const antes = env.snapshotStorage();
    const operacoes = env.operations.length;
    const registros = CheckData.listar('rotina');

    assert.equal(registros[0].periodo, 'tarde');
    assert.equal(registros[1].periodo, 'noite');

    assert.deepEqual(env.snapshotStorage(), antes);
    assert.equal(env.operations.length, operacoes);
});

test('Rotina: horário inválido não altera os dados', () => {
    const env = createCheckDataEnvironment();

    const tarefa = env.CheckData.adicionar(
        'rotina', exemplos.rotina
    );

    const antes = env.snapshotStorage();

    for (const horario of ['24:00', '12:60', '']) {
        assert.throws(() =>
            env.CheckData.atualizar('rotina', tarefa.id, {
                horario
            })
        );

        assert.deepEqual(env.snapshotStorage(), antes);
    }
});

test('Lembrete: cadastro, edição, recarga e limpeza dos campos opcionais', () => {
    const env = createCheckDataEnvironment();
    const api = env.CheckData;

    const item = api.adicionar('lembrete', {
        ...exemplos.lembrete,
        local: 'Casa',
        dataAviso: '2026-12-02',
        horarioAviso: '08:15'
    });

    assert.equal(item.local, 'Casa');
    assert.equal(item.dataAviso, '2026-12-02');
    assert.equal(item.horarioAviso, '08:15');

    api.atualizar('lembrete', item.id, {
        local: 'Escritório'
    });

    const atualizado = api.listar('lembrete')[0];

    assert.equal(atualizado.local, 'Escritório');
    assert.equal(atualizado.dataAviso, '2026-12-02');
    assert.equal(atualizado.horarioAviso, '08:15');

    api.atualizar('lembrete', item.id, {
        dataAviso: '2026-12-01',
        horarioAviso: '18:30'
    });

    const reload = createCheckDataEnvironment();

    for (const [key, value] of env.store) {
        reload.store.set(key, value);
    }

    const loaded = reload.CheckData.listar('lembrete')[0];

    assert.equal(loaded.id, item.id);
    assert.equal(loaded.local, 'Escritório');
    assert.equal(loaded.dataAviso, '2026-12-01');
    assert.equal(loaded.horarioAviso, '18:30');

    reload.CheckData.atualizar('lembrete', item.id, {
        local: '',
        dataAviso: '',
        horarioAviso: ''
    });

    const limpo = reload.CheckData.listar('lembrete')[0];

    assert.equal(limpo.local, '');
    assert.equal(limpo.dataAviso, '');
    assert.equal(limpo.horarioAviso, '');
});

test('Lembrete: registros antigos permanecem compatíveis sem migração', () => {
    const env = createCheckDataEnvironment();
    const api = env.CheckData;

    const old = api.adicionar('lembrete', exemplos.lembrete);
    const before = env.snapshotStorage();
    const writes = env.operations.length;

    const item = api.listar('lembrete')[0];

    assert.equal(item.id, old.id);
    assert.equal(item.local, undefined);
    assert.equal(item.dataAviso, undefined);
    assert.equal(item.horarioAviso, undefined);

    assert.deepEqual(env.snapshotStorage(), before);
    assert.equal(env.operations.length, writes);

    api.atualizar('lembrete', item.id, {
        horarioAviso: '09:00'
    });

    const atualizado = api.listar('lembrete')[0];

    assert.equal(atualizado.local, undefined);
    assert.equal(atualizado.dataAviso, undefined);
    assert.equal(atualizado.horarioAviso, '09:00');
});

test('Lembrete: campos opcionais inválidos não alteram armazenamento', () => {
    const env = createCheckDataEnvironment();
    const api = env.CheckData;

    const item = api.adicionar('lembrete', exemplos.lembrete);
    const before = env.snapshotStorage();
    const writes = env.operations.length;
    const events = env.events.length;

        const invalidos = [
        { local: 'a'.repeat(241) },
        { dataAviso: '2026-02-30' },
        { horarioAviso: '24:00' },
        { horarioAviso: '12:60' }
    ];

    for (const campos of invalidos) {
        assert.throws(() => {
            api.atualizar('lembrete', item.id, campos);
        });

        assert.throws(() => {
            api.adicionar('lembrete', {
                ...exemplos.lembrete,
                ...campos
            });
        });

        assert.deepEqual(env.snapshotStorage(), before);
        assert.equal(env.operations.length, writes);
        assert.equal(env.events.length, events);
    }
});

test('Lembrete: local não textual segue a normalização do Compromisso', () => {
    const env = createCheckDataEnvironment();
    const api = env.CheckData;

    const item = api.adicionar('lembrete', {
        ...exemplos.lembrete,
        local: 123
    });

    assert.equal(item.local, '');

    api.atualizar('lembrete', item.id, {
        local: 'Casa'
    });

    assert.equal(api.listar('lembrete')[0].local, 'Casa');

    api.atualizar('lembrete', item.id, {
        local: 456
    });

    assert.equal(api.listar('lembrete')[0].local, '');
});