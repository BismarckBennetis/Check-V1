const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const core = fs.readFileSync(path.join(__dirname, '../script.js'), 'utf8');
const modulePath = path.join(__dirname, '../calendario/painel.js');
const modules = ['financeiro', 'estudo', 'rotina', 'compromisso', 'lembrete'];
function named(source, name) {
    const match = new RegExp('^( *)function ' + name + '\\(', 'm').exec(source);
    assert.ok(match, name);
    const start = match.index;
    return source.slice(start, source.indexOf('\n' + match[1] + '}', start) + match[1].length + 2);
}
// DOM boundary only. Business rules and handlers always execute from production code.
class Element {
    constructor(tag = 'div') {
        this.tagName = tag; this.children = []; this.parentNode = null;
        this.attributes = {}; this.dataset = {}; this.listeners = {}; this._text = '';
        this.className = ''; this.value = '';
        this.classList = {
            contains: n => this.className.split(/\s+/).includes(n),
            add: (...ns) => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), ...ns])].join(' '); },
            remove: (...ns) => { this.className = this.className.split(/\s+/).filter(n => !ns.includes(n)).join(' '); },
            toggle: (n, on) => { if (on) this.classList.add(n); else this.classList.remove(n); }
        };
    }
    get textContent() { return this._text + this.children.map(n => n.textContent).join(''); }
    set textContent(s) { this._text = String(s); this.children = []; }
    set innerHTML(s) { assert.equal(s, ''); this.textContent = ''; }
    appendChild(n) { this.children.push(n); n.parentNode = this; return n; }
    removeChild(n) { this.children.splice(this.children.indexOf(n), 1); n.parentNode = null; }
    get firstChild() { return this.children[0] || null; }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    removeAttribute(k) { delete this.attributes[k]; }
    addEventListener(k, fn) { (this.listeners[k] ||= []).push(fn); }
    fire(k, extra = {}) {
        const event = { target: this, preventDefault() { this.prevented = true; }, ...extra };
        for (const fn of [...(this.listeners[k] || [])]) fn(event);
        return event;
    }
    dispatchEvent(event) { this.fire(event.type, event); return true; }
    click() { this.fire('click'); }
    focus() { this.focused = true; }
    select() { this.selected = true; }
    contains(n) { return n === this || this.children.some(c => c.contains(n)); }
    matches(s) { return s[0] === '.' ? this.classList.contains(s.slice(1)) : s[0] === '#' ? this.id === s.slice(1) : this.tagName === s; }
    closest(s) { return this.matches(s) ? this : this.parentNode?.closest(s) || null; }
    querySelectorAll(s) { return this.children.flatMap(c => [...(s.split(',').some(x => c.matches(x.trim())) ? [c] : []), ...c.querySelectorAll(s)]); }
    querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
function setup({ records = {}, missing = false, partial = false, fallback = false, errorModule = '', storageError = false, earlyOnly = false, initialTime = [2026, 11, 9, 10, 30] } = {}) {
    let instant = initialTime, reads = 0, wallReads = 0;
    class Clock extends Date {
        constructor(...args) { if (!args.length) wallReads++; super(...(args.length ? args : instant)); }
    }
    const document = new Element('document'), body = document.appendChild(new Element('body'));
    document.body = body; document.createElement = tag => new Element(tag);
    document.getElementById = id => document.querySelector('#' + id);
    const panel = new Element(); panel.id = 'calendario-atual'; if (!missing) body.appendChild(panel);
    const add = cls => { const n = panel.appendChild(new Element()); n.className = cls; return n; };
    const title = add('calendario-titulo'), year = add('calendario-ano'), week = add('calendario-dias-semana');
    const grid = add(partial ? 'missing-grid' : 'calendario-dias'), prev = add('seta-anterior'), next = add('seta-proxima');
    const clock = body.appendChild(new Element()); clock.className = 'horario-valor';
    const dateHeader = body.appendChild(new Element()); dateHeader.className = 'data-valor';
    for (const part of ['dia', 'mes', 'ano']) {
        const node = dateHeader.appendChild(new Element()); node.className = 'data-' + part;
    }
    const shortcuts = {}, navigation = [], saved = [], warnings = [], timers = [];
    const originalQuery = document.querySelector.bind(document);
    for (const name of ['Financeiro', 'Estudo', 'Rotina', 'Compromisso', 'Lembrete']) {
        const n = new Element('button'); n.addEventListener('click', () => navigation.push(['fallback', name])); shortcuts[name] = n;
    }
    document.querySelector = selector => {
        const m = /\.meus-planos-atalho\[aria-label="([^"]+)"\]/.exec(selector);
        return m ? shortcuts[m[1]] : originalQuery(selector);
    };
    const win = new Element('window');
    win.localStorage = { setItem(k, v) { if (storageError) throw new Error('storage indisponível'); saved.push([k, v]); } };
    const activeTimers = new Map();
    const context = { window: win, document, Date: Clock, console: { warn: (...args) => warnings.push(args) },
        CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
        setTimeout(fn, delay) {
            timers.push({fn, delay}); activeTimers.set(timers.length, {fn, delay}); return timers.length;
        },
        clearTimeout(id) { activeTimers.delete(id); }, module: {exports:{}} };
    vm.createContext(context);
    vm.runInContext(['dataISO', 'formatarData', 'elemento', 'limpar', 'criarBotao'].map(n => named(core, n)).join('\n'), context);
    const app = { ...Object.fromEntries(['dataISO', 'formatarData', 'elemento', 'limpar', 'criarBotao'].map(n => [n, context[n]])),
        abrirModulo: (...args) => navigation.push(JSON.parse(JSON.stringify(args))) };
    const data = { modulos: modules, listar(m) { reads++; if (m === errorModule) throw new Error('leitura ' + m); return records[m] || []; } };
    vm.runInContext(fs.readFileSync(modulePath, 'utf8'), context);
    win.CheckCalendarioPainel = context.module.exports;
    vm.runInContext(core.slice(core.indexOf('function criarRelogioTemporal(deps) {'), core.indexOf('function limitarValor')), context);
    function initialize() {
        // Execute the actual compatibility bridge and late bootstrap from the core.
        context.app = app; context.escopo = win;
        const bridge = /app\.criarPlanoNaData = function \(chave\) \{[\s\S]*?\n    \};/.exec(core);
        assert.ok(bridge);
        vm.runInContext(bridge[0], context);
        win.CheckApp = fallback ? undefined : app; win.CheckData = data;
        vm.runInContext(core.slice(core.lastIndexOf('window.CheckCalendarioPainel.inicializar();')), context);
    }
    if (!earlyOnly) initialize();
    return { win, document, panel, title, year, week, grid, prev, next, clock, dateHeader, timers, activeTimers, app, navigation, saved, warnings,
        get reads() { return reads; }, get wallReads() { return wallReads; }, initialize,
        get status() { return panel.querySelector('.check-calendario-status'); },
        day(date) { return grid.children.find(n => n.dataset.date === date); },
        select(date, key) { const target = this.day(date); assert.ok(target, date); return grid.fire(key ? 'keydown' : 'click', {target, key}); },
        setClock(value) { instant = value; }, setError(value) { errorModule = value; }, setRecords(value) { records = value; },
        event() { win.fire('check:dados-alterados', {detail:{modulo:'estudo'}}); },
        tick() {
            const [id, timer] = [...activeTimers].at(-1);
            activeTimers.delete(id); timer.fn();
        },
        setYear(value, event = 'change', key) { year.click(); const input = year.querySelector('input'); input.value = String(value); input.fire(event, {key}); return input; }
    };
}
const record = (titulo, extra = {}) => ({titulo, data:'2026-12-09', horario:'09:00', ...extra});
const buttons = h => h.status.querySelectorAll('button');

test('regressão AT-01.9: reinicializar Calendário preserva seleção, nós, assinantes e timer', () => {
    const h = setup();
    h.select('2026-12-09');
    const status = h.status, nodes = [...h.grid.children], reads = h.reads;
    const clockListeners = h.win.listeners['check:tempo-alterado'].length;
    const dataListeners = h.win.listeners['check:dados-alterados'].length;
    h.initialize(); h.initialize();
    assert.equal(h.status, status);
    assert.deepEqual(h.grid.children, nodes);
    assert.equal(h.win.CheckCalendar.dataSelecionada(), '2026-12-09');
    assert.equal(h.win.listeners['check:tempo-alterado'].length, clockListeners);
    assert.equal(h.win.listeners['check:dados-alterados'].length, dataListeners);
    assert.equal(h.reads, reads);
    assert.equal(h.activeTimers.size, 1);
});

test('grade: início no domingo, dias, fevereiro bissexto e virada de ano', () => {
    const h = setup();
    assert.equal(h.title.textContent, 'Dezembro'); assert.equal(h.week.children.length, 7);
    assert.equal(h.grid.children.length, 33); assert.equal(h.grid.children[0].attributes['aria-hidden'], 'true');
    assert.ok(h.day('2026-12-09').classList.contains('hoje'));
    assert.ok(h.day('2026-12-08').classList.contains('dia-passado'));
    h.next.click(); assert.equal(h.panel.dataset.ano, '2027'); assert.equal(h.panel.dataset.mes, '0');
    h.prev.click(); assert.equal(h.panel.dataset.ano, '2026');
    h.setYear(2024); for (let i=0;i<10;i++) h.prev.click();
    assert.ok(h.day('2024-02-29')); h.setYear(2025); assert.equal(h.day('2025-02-29'), undefined);
});
test('feriados: nove fixos, Paixão de Cristo e ausência de expansão para Páscoa/Carnaval', () => {
    const h = setup();
    const dates = ['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25','04-03'];
    for (let month=11;month>=0;month--) {
        for (const date of dates.filter(d => Number(d.slice(0,2)) === month+1)) {
            const day = h.day('2026-' + date); assert.ok(day.classList.contains('feriado-nacional'), date); assert.ok(day.title);
        }
        if (month === 3) assert.equal(h.day('2026-04-05').classList.contains('feriado-nacional'), false);
        if (month === 1) assert.equal(h.day('2026-02-17').classList.contains('feriado-nacional'), false);
        if (month) h.prev.click();
    }
});
test('ano: limites, valor fracionário, confirmação única, Enter, Escape e blur', () => {
    const h = setup();
    for (const invalid of [1899,2101,2026.5,'']) { h.setYear(invalid); assert.equal(h.panel.dataset.ano,'2026'); assert.match(h.status.textContent,/1900 e 2100/); }
    const input=h.setYear(1900,'keydown','Enter'); assert.equal(h.panel.dataset.ano,'1900');
    input.value='2000'; input.fire('blur'); assert.equal(h.panel.dataset.ano,'1900');
    h.setYear(2100,'blur'); assert.equal(h.panel.dataset.ano,'2100');
    h.setYear(2024,'keydown','Escape'); assert.equal(h.panel.dataset.ano,'2100');
    h.next.click(); assert.equal(h.panel.dataset.ano,'2101'); // existing arrows have no year bound
});
test('ano: Enter do campo nao reabre o editor ao propagar para o conteiner', () => {
    for (const abertura of ['Enter', ' ']) {
        const h = setup();
        assert.equal(h.year.fire('keydown', { key: abertura }).prevented, true);
        const input = h.year.querySelector('input');
        assert.ok(input, 'o conteiner continua acessivel por teclado');
        input.value = '2027';
        const evento = input.fire('keydown', { key: 'Enter' });
        // O DOM simulado nao propaga eventos: reproduzir a chegada do mesmo evento ao pai.
        h.year.fire('keydown', evento);
        assert.equal(h.year.querySelector('input'), null, 'Enter deve encerrar, sem reabrir a edicao');
        assert.equal(h.year.textContent, '2027');
        assert.equal(h.panel.dataset.ano, '2027');
        assert.equal(h.year.attributes['aria-label'], 'Selecionar ano 2027');
        const dias = [...h.grid.children];
        input.fire('blur');
        assert.deepEqual(h.grid.children, dias, 'blur tardio nao deve reconstruir a grade');
        h.select('2027-12-12');
        assert.equal(h.win.CheckCalendar.dataSelecionada(), '2027-12-12');
        assert.equal(h.day('2027-12-12').attributes['aria-pressed'], 'true');
        assert.ok(h.day('2027-12-12').classList.contains('dia-selecionado'));
        assert.match(h.status.textContent, /2027/);
        assert.match(h.status.textContent, /Nenhum plano cadastrado para esta data/);
    }
});

test('seleção: clique, Enter/espaço, foco, ARIA e limpeza pelas setas', () => {
    const h=setup(); h.select('2026-12-09');
    assert.equal(h.win.CheckCalendar.dataSelecionada(),'2026-12-09');
    assert.equal(h.day('2026-12-09').attributes['aria-pressed'],'true');
    assert.equal(h.day('2026-12-09').attributes.tabindex,'0');
    assert.equal(h.select('2026-12-10','Enter').prevented,true);
    h.select('2026-12-11',' '); h.select('2026-12-12','ArrowRight');
    assert.equal(h.win.CheckCalendar.dataSelecionada(),'2026-12-11');
    h.next.click(); assert.equal(h.win.CheckCalendar.dataSelecionada(),''); assert.equal(h.status.textContent,'');
    assert.equal(h.status.attributes.role,'status'); assert.equal(h.status.attributes['aria-live'],'polite');
});
test('agregação: datas e regras individuais dos cinco módulos, incluindo limites de horário', () => {
    const cases = [
        ['financeiro',{tipo:'despesa',data:'2026-12-08'},'2026-12-08',true],
        ['financeiro',{tipo:'receita',data:'2026-12-08'},'2026-12-08',false],
        ['financeiro',{tipo:'conta',pago:true,data:'2026-12-08'},'2026-12-08',false],
        ['financeiro',{tipo:'despesa'},'2026-12-09',false],
        ['estudo',{tipo:'atividade',dataPrazo:'2026-12-08'},'2026-12-08',true],
        ['estudo',{tipo:'atividade',dataPrazo:'2026-12-08',concluida:true},'2026-12-08',false],
        ['estudo',{tipo:'disciplina',dataInicio:'2026-12-08'},'2026-12-08',false],
        ['estudo',{tipo:'disciplina',dataInicio:'2026-12-07',dataPrazo:'2026-12-08'},'2026-12-08',false],
        ['estudo',{tipo:'atividade',dataInicio:'2026-12-08'},null,false],
        ['estudo',{tipo:'atividade',dataPrazo:'2026-12-09'},'2026-12-09',false]
    ];
    for (const m of ['rotina','compromisso','lembrete']) {
        const field=m==='rotina'?'concluida':'concluido';
        cases.push([m,{horario:'10:29'},'2026-12-09',true],[m,{horario:'10:30'},'2026-12-09',false],
            [m,{horario:'10:31'},'2026-12-09',false],[m,{data:'2026-12-08',horario:'23:59'},'2026-12-08',true],
            [m,{[field]:true},'2026-12-09',false],[m,{data:'2026-12-10'},'2026-12-10',false]);
    }
    for (const [m,extra,date,pending] of cases) {
        const h=setup({records:{[m]:[record('item',extra)]}});
        if (!date) { assert.equal(h.grid.children.some(n=>n.classList.contains('tem-plano')),false); continue; }
        assert.equal(h.day(date).classList.contains('tem-plano'),true,JSON.stringify([m,extra]));
        assert.equal(h.day(date).classList.contains('tem-pendencia'),pending,JSON.stringify([m,extra]));
    }
    const h=setup({records:Object.fromEntries(modules.map(m=>[m,[record(m,{tipo:m==='estudo'?'atividade':'despesa',dataPrazo:'2026-12-09'})]]))});
    h.select('2026-12-09'); assert.equal(h.status.querySelectorAll('li').length,5);
    assert.match(h.day('2026-12-09').attributes['aria-label'],/5 plano\(s\), 3 pendência\(s\)/);
});
test('vazio/preenchido/erro: falha de uma coleção invalida agregado e recuperação restaura indicadores', () => {
    const h=setup(); h.select('2026-12-25'); assert.match(h.status.textContent,/Feriado: Natal/);
    assert.match(h.status.textContent,/Nenhum plano/); assert.equal(buttons(h)[0].textContent,'+ Criar Plano');
    h.setRecords({lembrete:[record('registro')]}); h.event(); h.select('2026-12-09'); assert.match(h.status.textContent,/registro/);
    h.setError('estudo'); h.event(); assert.match(h.status.textContent,/leitura estudo/);
    assert.equal(h.day('2026-12-09').classList.contains('tem-plano'),false);
    assert.equal(h.day('2026-12-09').attributes['aria-description'],'leitura estudo');
    assert.equal(buttons(h).length,0); h.setError(''); h.event();
    assert.equal(h.day('2026-12-09').attributes['aria-description'],undefined);
    assert.equal(h.day('2026-12-09').classList.contains('tem-plano'),true);
});
test('criar plano: compatibilidade CheckApp, cinco opções e data encaminhada ao formulário', () => {
    const h=setup(); h.select('2026-12-10'); buttons(h)[0].click();
    const select=h.status.querySelector('select'); assert.equal(select.children.length,5);
    for (const m of modules) { select.value=m; buttons(h)[0].click(); }
    assert.deepEqual(h.navigation,modules.map(m=>[m,{abrirFormulario:true,data:'2026-12-10'}]));
    h.app.criarPlanoNaData('2026-12-11'); assert.match(h.status.textContent,/11\/12\/2026/);
});
test('abrir pendências: opções, um botão por módulo, fallback e falha de armazenamento', () => {
    const records=Object.fromEntries(modules.map(m=>[m,[record('a',{data:'2026-12-08',tipo:m==='estudo'?'atividade':'despesa',dataPrazo:'2026-12-08'}),record('b',{data:'2026-12-08',tipo:m==='estudo'?'atividade':'despesa',dataPrazo:'2026-12-08'})]]));
    const h=setup({records}); h.select('2026-12-08'); assert.equal(buttons(h).length,5); buttons(h).forEach(b=>b.click());
    assert.deepEqual(h.navigation,modules.map(m=>[m,{data:'2026-12-08',abrirFormulario:false}]));
    for (const storageError of [false,true]) {
        const f=setup({records,fallback:true,storageError}); f.select('2026-12-08'); buttons(f).forEach(b=>b.click());
        assert.equal(f.navigation.length,5); assert.ok(f.document.body.classList.contains('pagina-meus-planos-ativa'));
        assert.equal(f.warnings.length,storageError?5:0); assert.equal(f.saved.length,storageError?0:5);
        f.select('2026-12-10'); buttons(f)[0].click(); assert.deepEqual(f.navigation.at(-1),['fallback','Financeiro']);
    }
});
test('eventos: duas fases, listeners separados e atualização pública/por dados preservam seleção', () => {
    const early=setup({earlyOnly:true}); assert.equal(early.grid.children.length,33); assert.equal(early.win.CheckCalendar,undefined);
    assert.equal(early.next.listeners.click.length,1);
    const h=setup(); assert.equal(h.next.listeners.click.length,2); assert.equal(h.grid.listeners.click.length,1);
    assert.equal(h.win.listeners['check:dados-alterados'].length,1);
    assert.deepEqual(Object.keys(h.win.CheckCalendar),['atualizar','dataSelecionada']); assert.ok(Object.isFrozen(h.win.CheckCalendar));
    h.select('2026-12-09'); const before=h.reads; h.event(); assert.equal(h.reads-before,5);
    h.win.CheckCalendar.atualizar(11,2026); assert.equal(h.win.CheckCalendar.dataSelecionada(),'2026-12-09');
    const reads=h.reads; h.next.click(); assert.equal(h.reads-reads,10); // preserve both original listeners
});
test('relógio: minuto recalcula pendências e virada preserva período manual', () => {
    const h=setup({records:{lembrete:[record('vence',{horario:'10:30'})]}}); const before=h.reads;
    assert.equal(h.day('2026-12-09').classList.contains('tem-pendencia'),false);
    h.setClock([2026,11,9,10,31]); h.tick(); assert.equal(h.clock.textContent,'10:31'); assert.equal(h.reads,before+5);
    assert.equal(h.day('2026-12-09').classList.contains('tem-pendencia'),true);
    h.select('2026-12-09'); assert.equal(h.day('2026-12-09').classList.contains('tem-pendencia'),true);
    h.setClock([2026,11,10,0,0]); h.document.hidden=false; h.document.fire('visibilitychange');
    assert.ok(h.day('2026-12-10').classList.contains('hoje')); assert.equal(h.win.CheckCalendar.dataSelecionada(),'2026-12-09');
    h.prev.click(); h.setClock([2027,0,1,0,0]); h.tick(); assert.equal(h.panel.dataset.mes,'10'); assert.equal(h.panel.dataset.ano,'2026');
    assert.equal(h.win.listeners.storage,undefined); assert.equal(h.timers.at(-1).delay,60000);
});
test('ausência do calendário ou grade: não instala integração, relógio continua', () => {
    for (const options of [{missing:true},{partial:true}]) { const h=setup(options); assert.equal(h.win.CheckCalendar,undefined); assert.equal(h.reads,0); assert.equal(h.clock.textContent,'10:30'); }
});

test('infraestrutura temporal preserva calendário e não duplica timer/notificação na retomada', () => {
    const h = setup();
    const events = [];
    h.win.addEventListener('check:tempo-alterado', event => events.push(event.detail));
    assert.equal(h.win.CheckClock.obterEstado().dataLocal, '2026-12-09');
    assert.equal(h.clock.textContent, '10:30');
    assert.equal(h.dateHeader.querySelector('.data-dia').textContent, '09');
    assert.equal(h.dateHeader.querySelector('.data-mes').textContent, '12');
    assert.equal(h.dateHeader.querySelector('.data-ano').textContent, '2026');
    assert.equal(h.activeTimers.size, 1);
    const reads = h.reads;
    h.document.hidden = true;
    h.document.fire('visibilitychange');
    assert.equal(events.length, 0);
    h.setClock([2026, 11, 10, 0, 1]);
    h.document.hidden = false;
    h.document.fire('visibilitychange');
    assert.equal(events.length, 1);
    assert.equal(events[0].motivo, 'visibilidade');
    assert.equal(events[0].mudouDia, true);
    assert.ok(h.day('2026-12-10').classList.contains('hoje'));
    assert.equal(h.clock.textContent, '00:01');
    assert.equal(h.dateHeader.querySelector('.data-dia').textContent, '10');
    const resumedReads = h.reads;
    assert.ok(resumedReads > reads);
    h.win.fire('pageshow');
    h.document.fire('visibilitychange');
    assert.equal(events.length, 1);
    assert.equal(h.activeTimers.size, 1);
    assert.equal(h.reads, resumedReads);
    assert.deepEqual(h.saved, []);
});

test('UMD/CommonJS: contrato explícito e erro antes de configurar dependências', () => {
    const source = fs.readFileSync(modulePath, 'utf8');
    const cjs = {module:{exports:{}}}; vm.runInNewContext(source, cjs);
    const api = cjs.module.exports;
    assert.equal(typeof api.inicializar, 'function');
    assert.throws(() => api.inicializar(), /Configure/);
    assert.throws(() => api.prepararGrade(new Date()), /Configure/);
    assert.throws(() => api.configurarDependencias({}), /dependencias/);
    const browser = {window:{}}; vm.runInNewContext(source, browser);
    assert.equal(typeof browser.window.CheckCalendarioPainel.configurarDependencias, 'function');
    assert.ok(Object.isFrozen(browser.window.CheckCalendarioPainel));
});

test('fallback da criação sem criarPlanoNaData usa abrirModulo; erro do serviço continua propagando', () => {
    const h=setup(); h.select('2026-12-10');
    delete h.app.criarPlanoNaData;
    buttons(h)[0].click();
    assert.deepEqual(h.navigation,[['financeiro',{data:'2026-12-10',abrirFormulario:true}]]);
    h.app.abrirModulo=()=>{throw new Error('módulo indisponível');};
    assert.throws(()=>buttons(h)[0].click(),/módulo indisponível/);
});

test('seleção de ano preserva resumo anterior; ocultar aba não antecipa sincronização', () => {
    const h=setup(); h.select('2026-12-09'); const summary=h.status.textContent;
    h.setYear(2025); assert.equal(h.win.CheckCalendar.dataSelecionada(),'');
    assert.equal(h.status.textContent,summary); // existing stale summary is not fixed by extraction
    h.document.hidden=true; h.setClock([2027,0,1,0,0]); h.document.fire('visibilitychange');
    assert.equal(h.panel.dataset.ano,'2025');
    h.document.hidden=false; h.document.fire('visibilitychange'); assert.equal(h.panel.dataset.ano,'2025');
});

for (const modulo of ['rotina', 'compromisso', 'lembrete']) {
    test(`tempo: ${modulo} vence somente após o minuto e preserva concluídos sem remontar grade`, () => {
        const concluido = modulo === 'rotina' ? 'concluida' : 'concluido';
        const h = setup({initialTime:[2026,11,9,10,29], records:{[modulo]:[
            record('vence', {horario:'10:30'}),
            record('já concluído', {horario:'10:30', [concluido]:true})
        ]}});
        h.select('2026-12-09');
        const cells = h.grid.children.slice(), day = h.day('2026-12-09');
        assert.equal(day.classList.contains('tem-pendencia'), false, 'antes do vencimento');
        day.focus();
        for (const minute of [30, 31]) {
            const reads = h.reads, wallReads = h.wallReads;
            h.setClock([2026,11,9,10,minute]); h.tick();
            assert.equal(h.reads - reads, 5, 'uma leitura por coleção por notificação');
            assert.equal(h.wallReads - wallReads, 1, 'só o relógio lê o instante real');
            assert.deepEqual(h.grid.children, cells);
            assert.strictEqual(h.day('2026-12-09'), day);
            assert.equal(day.focused, true);
            assert.equal(day.classList.contains('tem-pendencia'), minute === 31);
            const rows = h.status.querySelectorAll('li');
            assert.equal(rows.length, 2);
            assert.equal(rows[0].querySelectorAll('.check-calendario-pendente').length, minute === 31 ? 1 : 0);
            assert.equal(rows[1].querySelectorAll('.check-calendario-pendente').length, 0);
            assert.equal(h.activeTimers.size, 1);
        }
        assert.deepEqual(h.saved, []);
    });
}

test('tempo: automático acompanha ano/mês; salto e retrocesso não reproduzem dias perdidos', () => {
    const h = setup({initialTime:[2026,11,31,23,59]});
    for (const [instant, month, year] of [
        [[2027,0,1,0,0], '0', '2027'],
        [[2028,1,29,12,0], '1', '2028'],
        [[2026,10,9,10,0], '10', '2026']
    ]) {
        const reads = h.reads;
        h.setClock(instant); h.tick();
        assert.equal(h.panel.dataset.mes, month); assert.equal(h.panel.dataset.ano, year);
        assert.equal(h.reads - reads, 5, 'reconstrução e agregação únicas');
        const iso = h.win.CheckClock.obterEstado().dataLocal;
        assert.ok(h.day(iso).classList.contains('hoje'));
        assert.equal(h.grid.querySelectorAll('.hoje').length, 1);
        assert.equal(h.activeTimers.size, 1);
    }
    assert.deepEqual(h.saved, []);
});

test('tempo: dia bissexto atualiza classes no mesmo mês sem reconstrução', () => {
    const h = setup({initialTime:[2028,1,28,23,59]});
    const day = h.day('2028-02-29'), cells = h.grid.children.slice();
    h.setClock([2028,1,29,0,0]); h.tick();
    assert.deepEqual(h.grid.children, cells);
    assert.strictEqual(h.day('2028-02-29'), day);
    assert.ok(day.classList.contains('hoje'));
    assert.ok(h.day('2028-02-28').classList.contains('dia-passado'));
    h.setClock([2028,1,28,23,58]); h.tick();
    assert.ok(h.day('2028-02-28').classList.contains('hoje'));
    assert.equal(day.classList.contains('dia-passado'), false);
});

test('tempo: mês manual permanece fixado mesmo após navegar de volta ao mês atual', () => {
    const h = setup({initialTime:[2026,11,31,23,59]});
    h.next.click(); h.prev.click();
    h.select('2026-12-25');
    const cells = h.grid.children.slice();
    h.setClock([2027,0,1,0,0]); h.tick();
    assert.equal(h.panel.dataset.mes, '11'); assert.equal(h.panel.dataset.ano, '2026');
    assert.deepEqual(h.grid.children, cells);
    assert.equal(h.win.CheckCalendar.dataSelecionada(), '2026-12-25');
    assert.equal(h.day('2026-12-25').attributes['aria-pressed'], 'true');
    assert.match(h.status.textContent, /25 de dezembro de 2026/);
});

test('tempo: seleção manual igual a hoje fixa período e data durante a virada', () => {
    const h = setup({initialTime:[2026,11,31,23,59]});
    h.select('2026-12-31');
    const day = h.day('2026-12-31');
    h.setClock([2027,0,1,0,0]); h.tick();
    assert.equal(h.panel.dataset.mes, '11'); assert.equal(h.panel.dataset.ano, '2026');
    assert.strictEqual(h.day('2026-12-31'), day);
    assert.equal(h.win.CheckCalendar.dataSelecionada(), '2026-12-31');
    assert.equal(day.attributes['aria-pressed'], 'true');
    assert.equal(day.classList.contains('hoje'), false);
    assert.equal(day.classList.contains('dia-passado'), true);
});

test('tempo: editor de ano aberto permanece intacto e confirmação do mesmo ano fixa consulta', () => {
    const h = setup({initialTime:[2026,11,31,23,59]});
    h.year.click();
    const input = h.year.querySelector('input'); input.value = '2030';
    h.setClock([2027,0,1,0,0]); h.tick();
    assert.strictEqual(h.year.querySelector('input'), input);
    assert.equal(input.value, '2030');
    input.value = '2026'; input.fire('change');
    h.setClock([2028,0,1,0,0]); h.tick();
    assert.equal(h.panel.dataset.ano, '2026');
});

test('tempo: inicialização tardia consome snapshot atual e instala um único assinante', () => {
    const h = setup({earlyOnly:true});
    h.setClock([2027,0,5,8,0]); h.tick();
    const reads = h.reads;
    h.initialize();
    assert.equal(h.panel.dataset.mes, '0'); assert.equal(h.panel.dataset.ano, '2027');
    assert.ok(h.day('2027-01-05').classList.contains('hoje'));
    assert.equal(h.reads - reads, 5);
    assert.equal(h.win.listeners['check:tempo-alterado'].length, 1);
    assert.equal(h.activeTimers.size, 1);
});

test('tempo: criação de plano preserva seletor e data; abrir Estudo não é repetido pelo relógio', () => {
    const h = setup({initialTime:[2026,11,31,23,59]});
    h.select('2026-12-31'); buttons(h)[0].click();
    const select = h.status.querySelector('select'); select.value = 'estudo';
    h.setClock([2027,0,1,0,0]); h.tick();
    assert.strictEqual(h.status.querySelector('select'), select);
    assert.equal(select.value, 'estudo');
    buttons(h)[0].click();
    assert.deepEqual(h.navigation, [['estudo', {abrirFormulario:true, data:'2026-12-31'}]]);
    const form = h.document.body.appendChild(new Element('form'));
    const data = form.appendChild(new Element('input')); data.value = '2026-12-31';
    const title = form.appendChild(new Element('input')); title.value = 'Rascunho manual';
    const blank = form.appendChild(new Element('input')); blank.value = '';
    title.focus();
    h.setClock([2027,0,2,0,0]); h.tick();
    assert.equal(h.navigation.length, 1, 'não reabre nem preenche formulário aberto');
    assert.deepEqual(form.children, [data, title, blank]);
    assert.equal(data.value, '2026-12-31'); assert.equal(title.value, 'Rascunho manual');
    assert.equal(blank.value, ''); assert.equal(title.focused, true);
    assert.deepEqual(h.saved, []);
});

test('tempo: atualiza só por evento central, sem ponte legada ou leitura de relógio independente', () => {
    const h = setup({records:{lembrete:[record('vence', {horario:'10:30'})]}});
    const reads = h.reads;
    h.setClock([2026,11,9,10,31]);
    assert.equal(h.day('2026-12-09').classList.contains('tem-pendencia'), false);
    assert.equal(h.reads, reads);
    h.win.fire('pageshow');
    assert.equal(h.reads - reads, 5);
    assert.equal(h.day('2026-12-09').classList.contains('tem-pendencia'), true);
    assert.equal(h.win.CheckCalendarioPainel.sincronizarData, undefined);
    assert.doesNotMatch(core, /CheckCalendarioPainel\.sincronizarData/);
    const source = fs.readFileSync(modulePath, 'utf8');
    assert.doesNotMatch(source, /new Date\(\)|setTimeout\(|setInterval\(/);
    assert.equal(h.activeTimers.size, 1);
});
