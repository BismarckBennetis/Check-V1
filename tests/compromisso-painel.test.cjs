const test = require('node:test');
const assert = require('node:assert/strict');

function configurar(initial = '2026-12-07', records = []) {
    delete require.cache[require.resolve('../compromisso/painel.js')];
    const painel = require('../compromisso/painel.js');
    let configuracaoPainel;
    const atualizacoes = [];
    const listeners = {};
    const registrations = {};
    let state = {dataLocal:initial,hora:10,minuto:30};
    let renders = 0;
    const openings = [];
    const clears = new Map();
    const elemento = (tag, className, textContent) => ({
        tag, className, textContent: textContent || '', dataset: {}, children: [],
        listeners: {}, attributes: {},
        addEventListener(type, fn) { this.listeners[type]=fn; },
        appendChild(child) { this.children.push(child); },
        setAttribute(key,value) { this.attributes[key]=value; },
        removeAttribute(key) { delete this.attributes[key]; },
        closest(selector) { return selector.includes(this.className) ? this : null; },
        querySelector() { return null; },
        classList: { add() {}, toggle() {} }
    });
    const today=elemento('div'), yesterday=elemento('div'), pending=elemento('div');
    const dateTitle=elemento('h3'), yesterdayTitle=elemento('h3');
    const icon=elemento('span','compromisso-calendario-icone');
    const header=elemento('header');header.querySelector=()=>icon;
    const categories=['Hoje','Semanal','Mensal'].map(text=>elemento('button','compromisso-categoria',text));
    const arrows=['‹','›'].map(text=>elemento('button','compromisso-agenda-seta',text));
    const home=elemento('section');home.contains=()=>true;
    const nodes={'#lista-compromissos-hoje':today,'#lista-compromissos-ontem':yesterday,
        '#lista-compromissos-pendentes':pending,'#agenda-compromissos-hoje .compromisso-agenda-cabecalho':header,
        '#agenda-compromissos-hoje .compromisso-agenda-cabecalho h3':dateTitle,
        '#agenda-compromissos-ontem .compromisso-agenda-cabecalho h3':yesterdayTitle};
    home.querySelector=selector=>nodes[selector] || null;
    home.querySelectorAll=selector=>selector.includes('categorias') ? categories : selector.includes('seta') ? arrows : [];
    const civil=date=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
    const local=date=>{const [y,m,d]=date.split('-').map(Number);return new Date(y,m-1,d,12);};
    const app = {
        elemento,
        criarBotao(text, className) { return elemento('button', className, text); },
        criarMetrica(label, value) {
            return {
                tag: 'div', className: 'metric', textContent: label + ':' + value,
                dataset: {}, children: [], appendChild(child) { this.children.push(child); }
            };
        },
        dataISO: civil,
        dataMaisDias(date, days) {
            const value = local(date);
            value.setDate(value.getDate() + days);
            return civil(value);
        },
        formatarData(date) { return date; },
        limpar(container) { clears.set(container,(clears.get(container)||0)+1); container.children = []; },
        obterFaixaVisualizacao(date, mode) {
            const value=local(date);
            if(mode==='mensal')return {inicio:civil(new Date(value.getFullYear(),value.getMonth(),1,12)),fim:civil(new Date(value.getFullYear(),value.getMonth()+1,0,12))};
            if(mode==='semanal') { const inicio=this.dataMaisDias(date,-value.getDay());return {inicio,fim:this.dataMaisDias(inicio,6)}; }
            return { inicio: date, fim: date };
        },
        criarEstadoVazioMobile() { return this.elemento('div'); },
        adicionarEstadoVazioMobile() {},
        abrirModulo(...args) { openings.push(args); },
        criarPainel(config) { configuracaoPainel = config; return { render() { renders++; } }; }
    };
    const CheckData = {
        listar() { return records.slice(); },
        atualizar(...args) { atualizacoes.push(args); }
    };
    painel.configurarDependencias({
        app,
        CheckData,
        document: { querySelector() { return home; } },
        eventTarget: { CheckClock:{obterEstado:()=>state},addEventListener(type, listener) { listeners[type] = listener; registrations[type]=(registrations[type]||0)+1; } }
    });
    const manager=painel.inicializar();
    return { config: configuracaoPainel, atualizacoes, listeners,registrations,manager,painel,records,today,yesterday,pending,dateTitle,yesterdayTitle,
        get renders(){return renders;},get picker(){return icon.children[0];},
        advance(date,hora=10,minuto=30){state={dataLocal:date,hora,minuto};listeners['check:tempo-alterado']({detail:state});},
        select(date){icon.children[0].value=date;icon.children[0].listeners.change();},
        mode(index){home.listeners.click({target:categories[index]});},
        move(index){home.listeners.click({target:arrows[index]});},openings,clears};
}

test('configuração do formulário preserva defaults, campos, preenchimento e preparação', () => {
    const { config } = configurar();
    assert.equal(config.id, 'compromisso');
    assert.deepEqual(config.defaults(), {
        data: '2026-12-07',
        horario: '09:00', local: '', concluido: false, prioritario: false
    });
    const form = { elements: Object.fromEntries(
        ['titulo', 'descricao', 'data', 'horario', 'local', 'concluido', 'prioritario']
            .map((name) => [name, { value: '', checked: false }])
    ) };
    const record = {
        titulo: 'Consulta', descricao: 'Levar exames', data: '2026-12-07',
        horario: '10:30', local: 'Clínica', concluido: true, prioritario: true
    };
    config.fillForm(form, record);
    assert.deepEqual(config.prepareForm(form), record);
});

test('ordenação e detecção de duplicidade mantêm data, horário e título sem distinção de caixa', () => {
    const { config } = configurar();
    const records = [
        { data: '2026-12-08', horario: '09:00', titulo: 'B' },
        { data: '2026-12-07', horario: '11:00', titulo: 'A' },
        { data: '2026-12-07', horario: '09:00', titulo: 'Z' }
    ];
    assert.deepEqual(records.sort(config.sort).map((item) => item.titulo), ['Z', 'A', 'B']);
    assert.equal(config.isDuplicate(
        { data: '2026-12-07', horario: '09:00', titulo: 'Consulta' },
        { data: '2026-12-07', horario: '09:00', titulo: ' consulta ' }
    ), true);
    assert.equal(config.isDuplicate(
        { data: '2026-12-07', horario: '10:00', titulo: 'Consulta' },
        { data: '2026-12-07', horario: '09:00', titulo: 'Consulta' }
    ), false);
});

test('ação de alternar conclusão persiste a inversão pelo CheckData injetado', () => {
    const { config, atualizacoes } = configurar();
    config.handleAction('alternar-conclusao', { id: 'c-1', concluido: false });
    assert.deepEqual(atualizacoes, [['compromisso', 'c-1', { concluido: true }]]);
});

test('resumo e cartão classificam compromissos passados, futuros e concluídos', () => {
    const { config } = configurar();
    const registros = [
        { id: 'old', titulo: 'Antigo', data: '2000-01-01', horario: '09:00', concluido: false },
        { id: 'next', titulo: 'Futuro', data: '2999-01-01', horario: '09:00', concluido: false },
        { id: 'done', titulo: 'Feito', data: '2000-01-01', horario: '09:00', concluido: true }
    ];
    const container = { children: [], appendChild(child) { this.children.push(child); } };
    config.renderSummary(container, registros, '', null);
    assert.deepEqual(container.children.map((metric) => metric.textContent), [
        'Compromissos:3', 'Próximos:1', 'Passados:1', 'Concluídos:1'
    ]);
    assert.equal(config.renderItem(registros[0]).children[0].children[1].textContent, 'Passado');
    assert.equal(config.renderItem(registros[1]).children[0].children[1].textContent, 'Próximo');
    assert.equal(config.renderItem(registros[2]).children[0].children[1].textContent, 'Concluído');
});

test('o painel reage somente a alterações do módulo Compromisso', () => {
    const { listeners } = configurar();
    assert.equal(typeof listeners['check:dados-alterados'], 'function');
    listeners['check:dados-alterados']({ detail: { modulo: 'outro' } });
    listeners['check:dados-alterados']({ detail: { modulo: 'compromisso' } });
});

const compromisso = (id, data='2026-12-07', horario='10:30', concluido=false) =>
    ({id,titulo:id,data,horario,concluido});
const classificacao = (h,record) => h.config.renderItem(record).children[0].children[1].textContent;

test('tempo: inicialização tardia usa snapshot e repetição não duplica listeners nem renderizações', () => {
    const h=configurar('2028-02-29');
    assert.equal(h.config.defaults().data,'2028-02-29');assert.equal(h.picker.value,'2028-02-29');
    const count=h.clears.get(h.today);
    assert.strictEqual(h.painel.inicializar(),h.manager);
    assert.deepEqual(h.registrations,{'check:dados-alterados':1,'check:tempo-alterado':1});
    assert.equal(h.clears.get(h.today),count);
});

test('tempo: vencimento é estrito, coerente entre resumo e cartões, sem reconstrução no minuto exato', () => {
    const records=[compromisso('antes'),compromisso('concluído','2026-12-07','10:30',true)];
    const h=configurar('2026-12-07',records);
    h.advance('2026-12-07',10,29);assert.equal(classificacao(h,records[0]),'Próximo');
    const counts=[h.renders,h.clears.get(h.today)];
    const node=h.today.children[0];
    h.advance('2026-12-07',10,30);assert.equal(classificacao(h,records[0]),'Próximo');
    assert.deepEqual([h.renders,h.clears.get(h.today)],counts);assert.strictEqual(h.today.children[0],node);
    h.advance('2026-12-07',10,31);
    assert.equal(classificacao(h,records[0]),'Passado');assert.equal(classificacao(h,records[1]),'Concluído');
    assert.equal(h.renders,counts[0]+1);assert.equal(h.clears.get(h.today),counts[1]+1);
    const summary={children:[],appendChild(n){this.children.push(n);}};
    h.config.renderSummary(summary,records);
    assert.deepEqual(summary.children.map(n=>n.textContent),['Compromissos:2','Próximos:0','Passados:1','Concluídos:1']);
    h.advance('2026-12-07',10,32);assert.equal(h.renders,counts[0]+1);
    assert.deepEqual(h.atualizacoes,[]);
});

for(const [initial,next] of [
    ['2026-12-07','2026-12-08'],['2026-11-30','2026-12-01'],['2026-12-31','2027-01-01'],
    ['2028-02-28','2028-02-29'],['2028-02-29','2028-03-01'],['2026-12-07','2027-02-10'],
    ['2026-12-07','2026-12-03']
])test(`tempo: acompanhamento automático ${initial} → ${next}, sem replay ou gravações`,()=>{
    const record=compromisso('limite',initial,'23:59');
    const h=configurar(initial,[record]);
    const count=h.clears.get(h.today);
    h.advance(next,0,0);
    assert.equal(h.picker.value,next);assert.equal(h.config.defaults().data,next);
    assert.equal(classificacao(h,record),next>initial?'Passado':'Próximo');
    assert.equal(h.clears.get(h.today),count+1);
    assert.equal(h.renders,next>initial?1:0);
    h.advance(next,0,0);assert.equal(h.clears.get(h.today),count+1);
    assert.deepEqual(h.atualizacoes,[]);
});

test('tempo: ontem é relativo à consulta manual, inclusive seleção igual a hoje',()=>{
    const records=[compromisso('ontem','2026-12-06'),compromisso('hoje')];
    const h=configurar('2026-12-07',records);
    h.select('2026-12-07');h.advance('2026-12-09');
    assert.equal(h.picker.value,'2026-12-07');assert.equal(h.yesterdayTitle.textContent,'2026-12-06');
    assert.deepEqual(h.yesterday.children.map(n=>n.dataset.recordId),['ontem']);
    h.select('2026-12-06');h.advance('2026-12-10');assert.equal(h.picker.value,'2026-12-06');
    assert.equal(h.yesterdayTitle.textContent,'2026-12-05');
});

for(const mode of [0,1,2])test(`tempo: consulta manual preserva modo ${mode} e período; setas fixam consulta`,()=>{
    const h=configurar('2026-12-07',[compromisso('no período'),compromisso('fora','2027-01-01')]);
    h.select('2026-12-07');h.mode(mode);
    const title=h.dateTitle.textContent;
    const ids=h.today.children.map(n=>n.dataset.recordId);
    h.advance('2027-01-01');
    assert.equal(h.dateTitle.textContent,title);assert.equal(h.picker.value,'2026-12-07');
    assert.deepEqual(h.today.children.map(n=>n.dataset.recordId),ids);
    h.move(1);const date=h.picker.value;
    h.advance('2027-01-02');assert.equal(h.picker.value,date);
});

test('tempo: modo semanal automático continua semanal na virada e preserva a regra de ontem',()=>{
    const h=configurar('2026-12-12');h.mode(1);
    h.advance('2026-12-13');
    assert.equal(h.dateTitle.textContent,'2026-12-13 - 2026-12-19');
    assert.equal(h.yesterdayTitle.textContent,'2026-12-12');
});

test('tempo: modo mensal automático acompanha a virada sem retornar à visualização diária',()=>{
    const h=configurar('2026-12-31',[compromisso('janeiro','2027-01-05')]);h.mode(2);
    h.advance('2027-01-01');
    assert.equal(h.picker.value,'2027-01-01');
    assert.deepEqual(h.today.children.map(n=>n.dataset.recordId),['janeiro']);
    assert.equal(h.yesterdayTitle.textContent,'2026-12-31');
    assert.equal(h.dateTitle.textContent,'2027-01-01'.slice(3));
});

test('tempo: navegar por setas de volta ao dia atual continua sendo seleção manual',()=>{
    const h=configurar();h.move(1);h.move(0);
    assert.equal(h.picker.value,'2026-12-07');
    h.advance('2026-12-08');assert.equal(h.picker.value,'2026-12-07');
});

test('tempo: retomadas e minutos sem mudanças relevantes mantêm nós, inclusive concluídos',()=>{
    const h=configurar('2026-12-07',[compromisso('feito','2026-12-07','10:30',true)]);
    const node=h.today.children[0], count=h.clears.get(h.today);
    for(const minute of [30,31,35,35])h.advance('2026-12-07',10,minute);
    assert.strictEqual(h.today.children[0],node);assert.equal(h.clears.get(h.today),count);assert.equal(h.renders,0);
    assert.deepEqual(h.atualizacoes,[]);
});
