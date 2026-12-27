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
const reciboCpd085={nome:'nota.pdf',tipo:'application/pdf',dados:'data:application/pdf;base64,QUJD'};
test('CPD-08.5: invariante na inclusao e atualizacao e reversao atomica',()=>{
 const h=createCheckDataEnvironment();const {CheckData}=h;
 assert.throws(()=>CheckData.adicionar('financeiro',{...exemplos.financeiro,comprovante:reciboCpd085}),/pendente com comprovante/);
 const pendente=CheckData.adicionar('financeiro',exemplos.financeiro);
 const antes=h.snapshotStorage();
 assert.throws(()=>CheckData.atualizar('financeiro',pendente.id,{comprovante:reciboCpd085}),/pendente com comprovante/);
 assert.deepEqual(h.snapshotStorage(),antes);
 const paga=CheckData.atualizar('financeiro',pendente.id,{pago:true,comprovante:reciboCpd085});assert.equal(paga.pago,true);
 assert.throws(()=>CheckData.atualizar('financeiro',paga.id,{pago:false}),/pendente com comprovante/);
 const revertida=CheckData.atualizar('financeiro',paga.id,{pago:false,comprovante:null});
 assert.equal(revertida.pago,false);assert.equal(revertida.comprovante,null);
});
test('CPD-08.5: legado inconsistente e preservado e bloqueia regravacao',()=>{
 const h=createCheckDataEnvironment();const r=h.CheckData.adicionar('financeiro',exemplos.financeiro);
 const chave='check:dados:financeiro';const envelope=JSON.parse(h.store.get(chave));
 envelope.registros[0].comprovante=reciboCpd085;h.store.set(chave,JSON.stringify(envelope));
 const antes=h.snapshotStorage();assert.equal(h.CheckData.listar('financeiro')[0].comprovante.nome,'nota.pdf');
 assert.throws(()=>h.CheckData.atualizar('financeiro',r.id,{prioritaria:true}),/Decisao do proprietario/);
 assert.deepEqual(h.snapshotStorage(),antes);
});

test('CPD-08.5.1: legado intocado nao bloqueia outro registro ou metadados',()=>{
 const h=createCheckDataEnvironment();
 const legado=h.CheckData.adicionar('financeiro',exemplos.financeiro);
 const outro=h.CheckData.adicionar('financeiro',{...exemplos.financeiro,titulo:'Outra conta'});
 const chave='check:dados:financeiro';const envelope=JSON.parse(h.store.get(chave));
 envelope.registros.find(r=>r.id===legado.id).comprovante=reciboCpd085;
 h.store.set(chave,JSON.stringify(envelope));
 const original=h.CheckData.listar('financeiro').find(r=>r.id===legado.id);
 h.CheckData.atualizar('financeiro',outro.id,{pago:true});
 h.CheckData.definirMetadado('financeiro','cpd0851',{teste:true});
 assert.deepEqual(h.CheckData.listar('financeiro').find(r=>r.id===legado.id),original);
 assert.equal(h.CheckData.listar('financeiro').find(r=>r.id===outro.id).pago,true);
 assert.throws(()=>h.CheckData.atualizar('financeiro',legado.id,{titulo:'Alterado'}),/pendente com comprovante/);
});

// CPD-08.5.3: API real e armazenamento simulado, sem execucao de browser.
const dadosSerieCpd0853={...exemplos.financeiro,tipoLancamento:'parcelado',quantidadeParcelas:3,data:'2026-01-31',valorCentavos:10000};
test('CPD-11.2: exclusao coletiva grava uma vez e preserva pagos, recibo, outros grupos e metadados',()=>{
 const h=createCheckDataEnvironment();h.CheckData.definirMetadado('financeiro','cpd11',{ok:true});
 const serie=h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05');
 const outro=h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05');
 h.CheckData.atualizar('financeiro',serie[1].id,{pago:true,comprovante:reciboCpd085});
 const antes=h.CheckData.listar('financeiro'), operacoes=h.operations.length, eventos=h.events.length;
 h.CheckData.removerParcelasPendentes(serie[0].id,serie[0].grupoParcelamentoId,[serie[0].id,serie[2].id],true);
 const restante=h.CheckData.listar('financeiro');
 assert.equal(JSON.stringify(restante),JSON.stringify(antes.filter(r=>r.id!==serie[0].id&&r.id!==serie[2].id)));
 assert.equal(restante.find(r=>r.id===serie[1].id).numeroParcela,2);
 assert.equal(restante.find(r=>r.id===serie[1].id).comprovante.dados,reciboCpd085.dados);
 assert.ok(outro.every(r=>restante.some(x=>x.id===r.id)));
 assert.equal(h.CheckData.obterMetadado('financeiro','cpd11').ok,true);
 assert.equal(h.operations.length-operacoes,1);assert.equal(h.events.length-eventos,1);
});
test('CPD-11.2: exclusao individual preserva numeracao original',()=>{
 const h=createCheckDataEnvironment(), serie=h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05');
 h.CheckData.removerParcelasPendentes(serie[1].id,serie[1].grupoParcelamentoId,[serie[1].id],false);
 assert.equal(h.CheckData.listar('financeiro').map(r=>r.numeroParcela).join(','),'1,3');
});
for(const mudanca of ['pagamento','remocao','inclusao','grupo']) test('CPD-11.2: concorrencia '+mudanca+' cancela sem gravar',()=>{
 const h=createCheckDataEnvironment(), serie=h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05');
 const ids=serie.map(r=>r.id), grupo=serie[0].grupoParcelamentoId;
 if(mudanca==='pagamento') h.CheckData.atualizar('financeiro',serie[1].id,{pago:true});
 if(mudanca==='remocao') h.CheckData.remover('financeiro',serie[1].id);
 if(mudanca==='inclusao'||mudanca==='grupo') {
  const chave=Array.from(h.store.keys()).find(k=>k.endsWith('financeiro')), envelope=JSON.parse(h.store.get(chave));
  if(mudanca==='inclusao') envelope.registros.push({...envelope.registros[1],id:'concorrente'});
  else envelope.registros[1].grupoParcelamentoId='outro';
  h.store.set(chave,JSON.stringify(envelope));
 }
 const antes=h.snapshotStorage(), operacoes=h.operations.length;
 assert.throws(()=>h.CheckData.removerParcelasPendentes(serie[0].id,grupo,ids,true),/confirm/i);
 assert.deepEqual(h.snapshotStorage(),antes);assert.equal(h.operations.length,operacoes);
});
for(const [nome,cadastro,dia,esperadas] of [
 ['antes','2026-08-05','2026-08-10',['2026-08-10','2026-09-10','2026-10-10']],
 ['no dia','2026-08-10','2026-08-10',['2026-08-10','2026-09-10','2026-10-10']],
 ['depois','2026-08-11','2026-08-10',['2026-09-10','2026-10-10','2026-11-10']],
 ['virada ano','2026-12-11','2026-12-10',['2027-01-10','2027-02-10','2027-03-10']],
 ['fevereiro comum','2026-01-05','2026-01-31',['2026-01-31','2026-02-28','2026-03-31']],
 ['fevereiro bissexto','2028-01-05','2028-01-31',['2028-01-31','2028-02-29','2028-03-31']],
 ['abril curto','2026-04-30','2026-01-31',['2026-04-30','2026-05-31','2026-06-30']],
 ['fevereiro no limite','2026-02-28','2026-01-31',['2026-02-28','2026-03-31','2026-04-30']]
])test('CPD-08.5.3: vencimentos '+nome,()=>{
 const h=createCheckDataEnvironment();const serie=h.CheckData.adicionarParcelamento({...dadosSerieCpd0853,data:dia},cadastro);
 assert.equal(serie.map(r=>r.data).join(','),esperadas.join(','));
 assert.ok(serie.every((r,i)=>r.numeroParcela===i+1&&r.diaVencimentoOriginal===Number(dia.slice(-2))));
});
test('CPD-08.5.3: valor individual IDs grupo normalizacao e uma unica escrita',()=>{
 const h=createCheckDataEnvironment();h.CheckData.definirMetadado('financeiro','teste-cpd0853',{manter:true});
 const inicio=h.operations.length,eventos=h.events.length;
 const serie=h.CheckData.adicionarParcelamento({...dadosSerieCpd0853,quantidadeParcelas:10,data:'2026-08-10'},'2026-08-05');
 assert.equal(serie.length,10);assert.equal(new Set(serie.map(r=>r.id)).size,10);assert.equal(new Set(serie.map(r=>r.grupoParcelamentoId)).size,1);
 assert.ok(serie.every(r=>r.valorCentavos===10000&&r.pago===false&&r.comprovante===null&&r.quantidadeParcelas===10));
 assert.equal(serie.reduce((n,r)=>n+r.valorCentavos,0),100000);
 assert.equal(h.operations.slice(inicio).filter(o=>o.type==='setItem').length,1);assert.equal(h.events.length-eventos,1);
 assert.equal(JSON.stringify(h.CheckData.listar('financeiro')),JSON.stringify(serie));
 assert.equal(h.CheckData.obterMetadado('financeiro','teste-cpd0853').manter,true);
});
for(const [nome,dados,cadastro] of [
 ['data invalida',{},'2026-02-30'],['data nao civil',{},'2026-08-05T12:00:00Z'],
 ['quantidade minima',{quantidadeParcelas:1},'2026-08-05'],['quantidade fracionaria',{quantidadeParcelas:2.5},'2026-08-05'],
 ['valor negativo',{valorCentavos:-1},'2026-08-05'],['centavos fracionarios',{valorCentavos:10.1},'2026-08-05'],
 ['arquivo coletivo',{comprovante:reciboCpd085},'2026-08-05']
])test('CPD-08.5.3: rejeicao integral '+nome,()=>{
 const h=createCheckDataEnvironment();const antes=h.snapshotStorage();
 assert.throws(()=>h.CheckData.adicionarParcelamento({...dadosSerieCpd0853,...dados},cadastro));
 assert.deepEqual(h.snapshotStorage(),antes);assert.equal(h.events.length,0);
});
test('CPD-08.5.3: quota nao deixa serie parcial e permite repetir',()=>{
 let falhar=false;const h=createCheckDataEnvironment({beforeSetItem(){if(falhar)throw new Error('QuotaExceededError');}});
 h.CheckData.adicionar('financeiro',exemplos.financeiro);const antes=h.snapshotStorage();const eventos=h.events.length;falhar=true;
 assert.throws(()=>h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05'),/salvar/);
 assert.deepEqual(h.snapshotStorage(),antes);assert.equal(h.events.length,eventos);
 falhar=false;h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05');assert.equal(h.CheckData.listar('financeiro').length,4);
});
test('CPD-08.5.3: edicao pagamento exclusao individual sem regenerar ou renumerar',()=>{
 const h=createCheckDataEnvironment();const serie=h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05');
 h.CheckData.atualizar('financeiro',serie[1].id,{pago:true,comprovante:reciboCpd085,data:'2027-12-15',prioritaria:true});
 let atuais=h.CheckData.listar('financeiro');assert.equal(atuais.length,3);assert.equal(atuais[1].numeroParcela,2);
 assert.equal(JSON.stringify(atuais[0]),JSON.stringify(serie[0]));assert.equal(JSON.stringify(atuais[2]),JSON.stringify(serie[2]));
 h.CheckData.atualizar('financeiro',serie[1].id,{pago:false,comprovante:null});h.CheckData.remover('financeiro',serie[0].id);
 atuais=h.CheckData.listar('financeiro');assert.equal(atuais.map(r=>r.numeroParcela).join(','),'2,3');assert.equal(atuais[0].quantidadeParcelas,3);
});
test('CPD-08.5.3: metadados originais nao podem ser alterados ou removidos',()=>{
 const h=createCheckDataEnvironment();const [r]=h.CheckData.adicionarParcelamento(dadosSerieCpd0853,'2026-01-05');const antes=h.snapshotStorage();
 for(const alteracoes of [{numeroParcela:2},{quantidadeParcelas:4},{grupoParcelamentoId:'outro'},{diaVencimentoOriginal:15},{tipoLancamento:'mensal'},{numeroParcela:undefined,grupoParcelamentoId:undefined,diaVencimentoOriginal:undefined}]) {
  assert.throws(()=>h.CheckData.atualizar('financeiro',r.id,alteracoes));assert.deepEqual(h.snapshotStorage(),antes);
 }
});
test('CPD-08.5.3: resumo contabiliza apenas valor individual por competencia',()=>{
 const h=createCheckDataEnvironment({Date:class extends Date{constructor(...args){super(...(args.length?args:[2026,9,5,12]));}}});const resumo=require('../financeiro/resumo.js');resumo.configurarDependencias({obterDataHoje:()=> '2028-12-31'});
 const serie=h.CheckData.adicionarParcelamento({...dadosSerieCpd0853,quantidadeParcelas:10,data:'2026-08-10'},'2026-08-05');
 for(const r of serie){const total=resumo.calcularResumoFinanceiro(h.CheckData.listar('financeiro'),r.data.slice(0,7));assert.equal(total.despesas,10000);assert.equal(total.saldo,0);assert.equal(total.pendentes,10000);assert.equal(total.pagas,0);}
 h.CheckData.atualizar('financeiro',serie[2].id,{pago:true});const pago=resumo.calcularResumoFinanceiro(h.CheckData.listar('financeiro'),'2026-10');assert.equal(pago.pagas,10000);assert.equal(pago.pendentes,0);assert.equal(pago.despesas,10000);assert.equal(pago.saldo,-10000);
});
test('CPD-08.5.3: legado parcelado preservado sem criar grupo ou ordinal',()=>{
 const h=createCheckDataEnvironment();const antigo=h.CheckData.adicionar('financeiro',dadosSerieCpd0853);
 h.CheckData.adicionarParcelamento({...dadosSerieCpd0853,titulo:'Nova serie'},'2026-01-05');
 const atual=h.CheckData.listar('financeiro').find(r=>r.id===antigo.id);assert.equal(JSON.stringify(atual),JSON.stringify(antigo));assert.equal(atual.numeroParcela,undefined);assert.equal(atual.grupoParcelamentoId,undefined);
});

test('CPD-08.5.5: data efetiva nao usa vencimento e e preservada ate reversao',()=>{
 let instante=new Date(2027,0,5,12).getTime();class DataTeste extends Date{constructor(...args){super(...(args.length?args:[instante]));}}
 const h=createCheckDataEnvironment({Date:DataTeste});const r=h.CheckData.adicionar('financeiro',{...exemplos.financeiro,data:'2026-12-10'});assert.equal(r.dataPagamento,null);
 let atual=h.CheckData.atualizar('financeiro',r.id,{pago:true});assert.equal(atual.dataPagamento,'2027-01-05');
 instante=new Date(2027,1,5,12).getTime();atual=h.CheckData.atualizar('financeiro',r.id,{valorCentavos:500,data:'2027-03-10',comprovante:reciboCpd085});assert.equal(atual.dataPagamento,'2027-01-05');
 atual=h.CheckData.atualizar('financeiro',r.id,{pago:false,comprovante:null});assert.equal(atual.dataPagamento,null);
 atual=h.CheckData.atualizar('financeiro',r.id,{pago:true});assert.equal(atual.dataPagamento,'2027-02-05');
});
