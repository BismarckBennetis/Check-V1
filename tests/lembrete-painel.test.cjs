const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../lembrete/painel.js'), 'utf8');
const core = fs.readFileSync(path.join(__dirname, '../script.js'), 'utf8');
const clone = value => JSON.parse(JSON.stringify(value));
// Small DOM boundary: selectors map to observable nodes, not to business rules.
class Node {
    constructor(text = '') {
        this.textContent = text;
        this.children = [];
        this.dataset = {};
        this.attributes = {};
        this.style = {};
        this.listeners = {};
        this.selectors = {};
        this.groups = {};
        const classes = new Set();
        this.classList = {
            add: (...names) => names.forEach((n) => classes.add(n)),
            remove: (...names) => names.forEach((n) => classes.delete(n)),
            contains: (name) => classes.has(name)
        };
    }
    appendChild(child) { this.children.push(child); return child; }
    removeChild(child) { this.children.splice(this.children.indexOf(child), 1); }
    get firstChild() { return this.children[0]; }
    querySelector(selector) { return this.selectors[selector] || null; }
    querySelectorAll(selector) { return this.groups[selector] || []; }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    addEventListener(name, handler) { this.listeners[name] = handler; }
    fire(name, event = {}) { this.listeners[name]?.({ preventDefault() {}, ...event }); }
    contains() { return true; }
    cloneNode() { return new Node(this.textContent); }
}


// Use the real shared date helpers; the harness implements only DOM/service boundaries.
const helperSource = ['dataISO', 'dataMaisDias', 'dataInicioSemana', 'obterFaixaVisualizacao'].map(name => {
    const start = core.indexOf('    function ' + name + '(');
    return core.slice(start, core.indexOf('\n    }', start) + 6);
}).join('\n');
function setup({ records = [], missing = false, readError = false } = {}) {
    let instant = [2026, 11, 9, 10, 30];
    class Clock extends Date { constructor(...args) { super(...(args.length ? args : instant)); } }
    const context = { module: { exports: {} }, Date: Clock };
    vm.runInNewContext(source, context);
    vm.runInNewContext(helperSource + '; this.helpers = {dataISO,dataMaisDias,dataInicioSemana,obterFaixaVisualizacao};', context);
    const api = context.module.exports, panel = new Node(), listeners = {}, navigation = [], updates = [];
    const selectors = ['#lista-lembrete-pendencias-1', '#lista-lembrete-ontem-1', '#lista-lembrete-hoje-1', '#lista-proximos-lembretes', '.lembrete-mes-card', '#card-lembrete-hoje', '#card-lembrete-hoje > h3', '.lembrete-mes-texto', '.lembrete-semanal-adicionar', '.lembrete-cabecalho .botao-detalhes'];
    for (const key of selectors) panel.selectors[key] = new Node();
    const categories = ['Hoje', 'Semanal', 'Mensal'].map(text => new Node(text));
    panel.groups['.lembrete-categorias .lembrete-categoria'] = categories;
    const days = Array.from({length: 7}, () => { const day = new Node(); day.selectors['.compromisso-dia-status'] = new Node(); return day; });
    panel.groups['.lembrete-compromissos-semana .compromisso-dia'] = days;
    const modelSelectors = ['.lembrete-compromissos-semana .compromisso-dia-status .rotina-status-svg--check', '.lembrete-compromissos-semana .compromisso-dia-status .rotina-status-svg--alerta', '.lembrete-tarefa-icone svg', '.lembrete-proximo-icone svg'];
    for (const key of modelSelectors) panel.selectors[key] = new Node('svg');
    let config, reads = 0, writeError = false;
    const app = {
        ...context.helpers,
        elemento(tag, className, text) { const n = new Node(text); n.className = className; return n; },
        criarBotao(text, className, handler) { const n = new Node(text); n.className = className; if (handler) n.addEventListener('click', handler); return n; },
        criarMetrica(label, value) { return new Node(label + ':' + value); },
        limpar(n) { n.children = []; }, formatarData(value) { return value; },
        criarEstadoVazioMobile(options) { const n = new Node(options.title); n.options = options; return n; },
        adicionarEstadoVazioMobile(n, options, fallback) { const child = new Node(fallback); child.options = options; n.appendChild(child); },
        abrirModulo(...args) { navigation.push(args); },
        criarPainel(value) { config = value; return {}; }
    };
    const event = (modulo = 'lembrete') => listeners['check:dados-alterados']?.({detail:{modulo}});
    const deps = { app, document: { querySelector() { return missing ? null : panel; } },
        eventTarget: { addEventListener(name, fn) { listeners[name] = fn; } },
        CheckData: {
            listar() { reads++; if (readError) throw new Error('falha leitura'); return clone(records); },
            atualizar(modulo, id, data) { if (writeError) throw new Error('falha gravação'); updates.push([modulo,id,data]); records = records.map(r => r.id === id ? {...r,...data} : r); event(); }
        }
    };
    api.configurarDependencias(deps).inicializar();
    const list = index => panel.selectors[selectors[index]];
    const dateInput = panel.selectors['.lembrete-mes-card'].children[0];
    const category = index => panel.fire('click', {target:{closest(sel) { return sel.includes('categoria') ? categories[index] : null; }}});
    const toggle = id => panel.fire('click', {target:{closest(sel) { return sel.includes('categoria') ? null : {dataset:{checkAction:'alternar-conclusao'}, closest() { return {dataset:{recordId:id}}; }}; }}});
    return {api, deps, panel, config, days, categories, dateInput, navigation, updates, event, category, toggle, list,
        progress: panel.children.find(n => n.className === 'check-mobile-reminder-progress'),
        setRecords(value) { records = value; }, setReadError(value) { readError=value; }, setWriteError(value) { writeError=value; },
        setClock(value) { instant=value; }, get reads() { return reads; }
    };
}
const record = (id, data = '2026-12-09', horario = '09:00', concluido = false) => ({id, titulo:id, descricao:'', data, horario, concluido});
const ids = n => n.children.map(c => c.dataset.recordId).filter(Boolean);
const state = (config,r) => config.renderItem(r).children[0].children[1].textContent;

test('contrato, ausência de painel e exportação sem efeitos de DOM', () => {
    const ctx = {}; vm.runInNewContext(source, ctx);
    assert.equal(typeof ctx.CheckLembretePainel.inicializar, 'function');
    assert.throws(() => ctx.CheckLembretePainel.inicializar(), /Configure/);
    const s = setup({missing:true});
    for (const key of ['app','CheckData','document','eventTarget']) assert.throws(() => s.api.configurarDependencias({...s.deps,[key]:null}), /Configure/);
    assert.throws(() => s.api.configurarDependencias({...s.deps,app:{...s.deps.app, obterFaixaVisualizacao:null}}), /Configure/);
    assert.equal(s.config.id, 'lembrete');
});

test('concluído prevalece; vencimento estrito antes, no minuto e depois', () => {
    const {config} = setup();
    for (const [r,expected] of [[record('a','2026-12-08','23:59'),'Atrasado'],[record('b',undefined,'10:29'),'Atrasado'],[record('c',undefined,'10:30'),'Pendente'],[record('d',undefined,'10:31'),'Pendente'],[record('e','2026-12-10','00:00'),'Pendente'],[record('f','2026-12-08','09:00',true),'Concluído']]) assert.equal(state(config,r),expected);
});

test('distribuição exclusiva, ordem, ontem por data e progresso global', () => {
    const records = [record('futuro','2027-01-01'),record('ontem','2026-12-08','09:00',true),record('atrasado','2026-12-07'),record('hoje'),record('feito',undefined,'11:00',true)];
    const s = setup({records});
    assert.deepEqual([0,1,2,3].map(i=>ids(s.list(i))), [['atrasado'],['ontem'],['hoje','feito'],['futuro']]);
    assert.equal(s.progress.attributes['aria-valuenow'],'40');
    s.category(1);
    assert.deepEqual(ids(s.list(2)),['atrasado','ontem','hoje','feito']);
    const all = [0,1,2,3].flatMap(i=>ids(s.list(i))); assert.equal(new Set(all).size,all.length);
    assert.equal(s.progress.attributes['aria-valuenow'],'40');
    assert.equal(s.days[0].dataset.date,'2026-12-06'); assert.equal(s.days[6].dataset.date,'2026-12-12');
});

test('filtros reais diário/semanal/mensal e viradas de mês/ano', () => {
    const s = setup({records:[record('dez','2026-12-31'),record('jan','2027-01-01'),record('fora','2027-01-03')]});
    s.dateInput.value='2027-01-01';s.dateInput.fire('change'); assert.deepEqual(ids(s.list(2)),['jan']);
    s.category(1); assert.deepEqual(ids(s.list(2)),['dez','jan']);
    s.category(2); assert.deepEqual(ids(s.list(2)),['jan','fora']);
    s.config.onFilterChange({filter:'2026-12'}); assert.equal(s.dateInput.value,'2026-12-01'); assert.deepEqual(ids(s.list(2)),['dez']);
    s.dateInput.value='2027-01-01';s.dateInput.fire('change');
    s.panel.selectors['#card-lembrete-hoje'].children[0].fire('click');assert.equal(s.dateInput.value,'2026-12-31');
    s.panel.selectors['#card-lembrete-hoje'].children[1].fire('click');assert.equal(s.dateInput.value,'2027-01-01');
    s.setRecords([record('leap','2024-02-29'),record('march','2024-03-01')]);s.config.onFilterChange({filter:'2024-02'});assert.deepEqual(ids(s.list(2)),['leap']);
});

test('defaults, campos e round-trip dos callbacks reais', () => {
    const s=setup(), c=s.config;
    assert.deepEqual(clone(c.defaults()),{data:'2026-12-09',horario:'09:00',concluido:false});
    assert.deepEqual(Array.from(c.fields,f=>f.name),['titulo','descricao','data','horario','concluido']);
    const form={elements:Object.fromEntries(c.fields.map(f=>[f.name,{}]))};
    const data={titulo:'Texto',descricao:'Detalhes',data:'2027-01-01',horario:'15:20',concluido:true};
    c.fillForm(form,data);assert.deepEqual(clone(c.prepareForm(form)),data);
    c.fillForm(form,{});assert.equal(form.elements.horario.value,'09:00');assert.equal(form.elements.concluido.checked,false);
    s.dateInput.value='2027-01-01';s.dateInput.fire('change');assert.equal(c.defaults().data,'2027-01-01');
    s.panel.selectors['.lembrete-semanal-adicionar'].fire('click');assert.deepEqual(clone(s.navigation.pop()),['lembrete',{abrirFormulario:true,data:'2027-01-01'}]);
    s.panel.selectors['.lembrete-cabecalho .botao-detalhes'].fire('keydown',{key:'Enter'});assert.deepEqual(clone(s.navigation.pop()),['lembrete']);
});

test('ordenação, filtro mensal e duplicidade sem prioridade ou conclusão', () => {
    const {config:c}=setup();
    const a=record('A'), b=record('B');
    assert.deepEqual([record('z','2027-01-01'),record('hora',undefined,'10:00'),b,a].sort(c.sort).map(r=>r.id),['A','B','hora','z']);
    assert.deepEqual(Array.from(c.filterRecords([a,record('outro','2027-01-01')],'2026-12'),r=>r.id),['A']);
    assert.equal(c.isDuplicate(a,{...a,titulo:' a ',concluido:true,descricao:'outra'}),true);
    for (const change of [{titulo:'outro'},{horario:'10:00'},{data:'2027-01-01'}]) assert.equal(c.isDuplicate(a,{...a,...change}),false);
});

test('resumo mensal e estados vazios com progresso zero', () => {
    const s=setup(), container=new Node();
    for (const i of [0,1,2,3]) assert.ok(s.list(i).children.length);
    assert.equal(s.progress.attributes['aria-valuenow'],'0');
    s.list(2).children[0].options.onAction();assert.equal(s.navigation[0][1].abrirFormulario,true);
    s.config.renderSummary(container,[record('vencido'),record('pendente',undefined,'10:30'),record('feito',undefined,'09:00',true),record('fora','2027-01-01')],'2026-12');
    assert.deepEqual(container.children.map(n=>n.textContent),['Lembretes:3','Pendentes:1','Atrasados:1','Concluídos:1']);
    s.config.renderSummary(container,[],'2026-12',new Error('erro'));assert.equal(container.children[0].textContent,'Resumo:Indisponível');
});

test('eventos atualizam efetivamente listas/progresso; concluir e reabrir nas duas interfaces', () => {
    const s=setup({records:[record('a')]});
    s.config.handleAction('alternar-conclusao',record('a'));assert.equal(s.progress.attributes['aria-valuenow'],'100');
    assert.equal(s.list(2).children[0].children[0].children.at(-1).textContent,'Concluído');
    s.toggle('a');assert.equal(s.progress.attributes['aria-valuenow'],'0');assert.deepEqual(clone(s.updates.at(-1)),['lembrete','a',{concluido:false}]);
    s.setRecords([record('novo',undefined,'12:00',true)]);const reads=s.reads;
    s.event('rotina');assert.equal(s.reads,reads);assert.deepEqual(ids(s.list(2)),['a']);
    s.event();assert.deepEqual(ids(s.list(2)),['novo']);assert.equal(s.progress.attributes['aria-valuenow'],'100');
    s.toggle('removido');assert.equal(s.updates.length,2);
});

test('indicadores semanais usam todos os registros e modelos SVG', () => {
    const s=setup({records:[record('feito','2026-12-07','09:00',true),record('pendente','2026-12-08'),record('outro','2026-12-08','11:00',true)]});
    for (const [i,css] of [[0,'futuro'],[1,'feito'],[2,'pendente']]) assert.equal(s.days[i].querySelector('.compromisso-dia-status').classList.contains(css),true);
    assert.equal(s.days[1].querySelector('.compromisso-dia-status').children[0].textContent,'svg');
    assert.match(s.days[2].attributes['aria-label'],/pendentes/);
    s.setRecords([]);s.event();assert.equal(s.days[1].querySelector('.compromisso-dia-status').children.length,0);
});

test('falhas de leitura/gravação preservam dados e exibem feedback', () => {
    const s=setup({records:[record('a',undefined,'09:00',true)]});
    s.setReadError(true);s.event();for (const i of [0,1,2,3]) assert.match(s.list(i).children[0].textContent,/falha leitura/);
    assert.equal(s.progress.attributes['aria-valuenow'],'100');
    s.setReadError(false);s.setWriteError(true);s.toggle('a');assert.deepEqual(s.updates,[]);
    assert.match(s.panel.children.at(-1).textContent,/falha gravação/);
    assert.throws(()=>s.config.handleAction('alternar-conclusao',record('a')),/falha gravação/);
    s.setWriteError(false);s.event();assert.deepEqual(ids(s.list(2)),['a']);
    const initial=setup({readError:true});assert.match(initial.list(2).children[0].textContent,/falha leitura/);
});

test('limitação preservada: hoje permanece fixo após a meia-noite', () => {
    const s=setup();s.setClock([2026,11,10,0,1]);
    assert.equal(state(s.config,record('a','2026-12-09','23:59')),'Pendente');
});
