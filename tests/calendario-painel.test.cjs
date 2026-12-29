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
        this.className = ''; this.value = ''; this.style = { setProperty(k, v) { this[k] = String(v); } };
        this.clientWidth = 290;
        this.inert = false; this.scrollTop = 0;
        this.classList = {
            contains: n => this.className.split(/\s+/).includes(n),
            add: (...ns) => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), ...ns])].join(' '); },
            remove: (...ns) => { this.className = this.className.split(/\s+/).filter(n => !ns.includes(n)).join(' '); },
            toggle: (n, on) => { if (on) this.classList.add(n); else this.classList.remove(n); }
        };
    }
    get textContent() { return this._text + this.children.map(n => n.textContent).join(''); }
    set textContent(s) { this._text = String(s); this.children.forEach(n => { n.parentNode = null; }); this.children = []; }
    set innerHTML(s) { assert.equal(s, ''); this.textContent = ''; }
    appendChild(n) { if (n.parentNode) n.parentNode.removeChild(n); this.children.push(n); n.parentNode = this; return n; }
    insertBefore(n, reference) { if (n.parentNode) n.parentNode.removeChild(n); this.children.splice(this.children.indexOf(reference), 0, n); n.parentNode = this; return n; }
    cloneNode(deep) { const n = new Element(this.tagName); n.className = this.className; n._text = this._text; n.attributes = {...this.attributes}; if (deep) this.children.forEach(c => n.appendChild(c.cloneNode(true))); return n; }
    removeChild(n) { this.children.splice(this.children.indexOf(n), 1); n.parentNode = null; }
    get firstChild() { return this.children[0] || null; }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    removeAttribute(k) { delete this.attributes[k]; }
    addEventListener(k, fn) { (this.listeners[k] ||= []).push(fn); }
    removeEventListener(k, fn) { this.listeners[k] = (this.listeners[k] || []).filter(listener => listener !== fn); }
    fire(k, extra = {}) {
        const event = { target: this, preventDefault() { this.prevented = true; }, ...extra };
        for (const fn of [...(this.listeners[k] || [])]) fn(event);
        return event;
    }
    dispatchEvent(event) { this.fire(event.type, event); return true; }
    click() { this.fire('click'); }
    focus() { this.focused = true; if (this.ownerDocument) this.ownerDocument.activeElement = this; }
    getBoundingClientRect() { return this.rect || {left:0,top:0,right:290,bottom:44,width:290,height:44}; }
    select() { this.selected = true; }
    contains(n) { return n === this || this.children.some(c => c.contains(n)); }
    matches(s) { return s[0] === '.' ? this.classList.contains(s.slice(1)) : s[0] === '#' ? this.id === s.slice(1) : this.tagName === s; }
    closest(s) { return this.matches(s) ? this : this.parentNode?.closest(s) || null; }
    querySelectorAll(s) { return this.children.flatMap(c => [...(s.split(',').some(x => c.matches(x.trim())) ? [c] : []), ...c.querySelectorAll(s)]); }
    querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
function setup({ records = {}, missing = false, partial = false, fallback = false, errorModule = '', storageError = false, earlyOnly = false, mobile = false, initialTime = [2026, 11, 9, 10, 30] } = {}) {
    let instant = initialTime, reads = 0, wallReads = 0;
    class Clock extends Date {
        constructor(...args) { if (!args.length) wallReads++; super(...(args.length ? args : instant)); }
    }
    const document = new Element('document'), body = document.appendChild(new Element('body'));
    document.body = body; document.createElement = tag => Object.assign(new Element(tag), {ownerDocument:document});
    document.createElementNS = (namespace, tag) => new Element(tag);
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
    const navigationButtons = [];
    for (const name of ['Financeiro', 'Estudo', 'Rotina', 'Compromisso', 'Lembrete']) {
        const n = new Element('button'); n.addEventListener('click', () => navigation.push(['fallback', name])); shortcuts[name] = n;
        const original = new Element('button'); original.textContent = name;
        const svg = original.appendChild(new Element('svg')); svg.setAttribute('data-original', name);
        navigationButtons.push(original);
    }
    document.querySelector = selector => {
        const m = /\.meus-planos-atalho\[aria-label="([^"]+)"\]/.exec(selector);
        return m ? shortcuts[m[1]] : originalQuery(selector);
    };
    const originalQueryAll = document.querySelectorAll.bind(document);
    document.querySelectorAll = selector => selector === '#navegacao-global .botao-menu' ? navigationButtons : originalQueryAll(selector);
    const win = new Element('window');
    win.innerWidth = 360; win.innerHeight = 800; win.scrollX = 0; win.scrollY = 0;
    win.getComputedStyle = () => ({paddingLeft:'8px',paddingRight:'8px',paddingTop:'8px',paddingBottom:'8px'});
    win.scrollTo = ({left,top}) => { win.scrollX = left; win.scrollY = top; };
    win.matchMedia = () => ({ matches: mobile });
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

for (const modulo of modules) {
    for (const estado of ['ausente', 'normal', 'atrasado', 'misto']) {
        test('NEO-AJUSTE-04: ' + modulo + ' / ' + estado, () => {
            const pendente = record('pendente', {
                tipo: modulo === 'estudo' ? 'atividade' : 'despesa',
                data: '2026-12-08', dataPrazo: '2026-12-08'
            });
            const concluido = {...pendente, pago:true, concluida:true, concluido:true};
            const registros = {
                ausente: [], normal: [concluido], atrasado: [pendente], misto: [pendente, concluido]
            }[estado];
            const h = setup({mobile:true, records:{[modulo]:registros}});
            h.select('2026-12-08');
            h.status.querySelector('.check-calendario-adicionar').click();
            const botoes = h.document.querySelectorAll('.check-radial-item');
            assert.equal(botoes[modules.indexOf(modulo)].dataset.estado, estado);
            assert.ok(botoes.filter(b => b.dataset.modulo !== modulo).every(b => b.dataset.estado === 'ausente'));
            assert.match(botoes[modules.indexOf(modulo)].attributes['aria-label'], new RegExp({
                ausente:'sem registros', normal:'sem atraso', atrasado:'todos atrasados', misto:'com e sem atraso'
            }[estado]));
            const original = JSON.stringify(registros);
            h.setRecords({[modulo]:[concluido]}); h.event();
            assert.equal(botoes[modules.indexOf(modulo)].dataset.estado, 'normal');
            assert.equal(JSON.stringify(registros), original);
            h.select('2026-12-09');
            h.status.querySelector('.check-calendario-adicionar').click();
            assert.ok(h.document.querySelectorAll('.check-radial-item').every(b => b.dataset.estado === 'ausente'));
        });
    }
    test('NEO-AJUSTE-04: virada civil e navegacao / ' + modulo, () => {
        const h = setup({mobile:true, initialTime:[2026,11,9,10,30], records:{[modulo]:[
            record('regular', {tipo:modulo === 'estudo' ? 'atividade' : 'despesa',
                dataPrazo:'2026-12-09', horario:'23:59'})
        ]}});
        h.select('2026-12-09');
        h.status.querySelector('.check-calendario-adicionar').click();
        const botao = h.document.querySelectorAll('.check-radial-item')[modules.indexOf(modulo)];
        assert.equal(botao.dataset.estado, 'normal');
        h.setClock([2026,11,10,0,1]); h.win.CheckClock.atualizar();
        assert.equal(botao.dataset.estado, 'atrasado');
        botao.click();
        assert.deepEqual(h.navigation, [[modulo]]);
    });
}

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
    const select=h.document.querySelector('select'); assert.equal(select.children.length,5);
    for (const m of modules) { select.value=m; buttons(h)[0].click(); }
    assert.deepEqual(h.navigation,modules.map(m=>[m,{abrirFormulario:true,data:'2026-12-10'}]));
    h.app.criarPlanoNaData('2026-12-11'); assert.match(h.status.textContent,/11\/12\/2026/);
});
test('CAL-03.1: consultas removidas, cadastro fallback e falha de armazenamento preservados', () => {
    const records=Object.fromEntries(modules.map(m=>[m,[record('a',{data:'2026-12-08',tipo:m==='estudo'?'atividade':'despesa',dataPrazo:'2026-12-08'}),record('b',{data:'2026-12-08',tipo:m==='estudo'?'atividade':'despesa',dataPrazo:'2026-12-08'})]]));
    const h=setup({records,mobile:true}); h.select('2026-12-08');
    assert.equal(buttons(h).length,1); assert.equal(buttons(h)[0].className,'check-calendario-adicionar');
    assert.doesNotMatch(h.status.textContent,/Ver pendências de/);
    assert.equal(h.status.querySelectorAll('li').length,10);
    assert.match(h.status.textContent,/Há 10 planos pendentes nesta data/);
    assert.deepEqual(h.navigation,[]);
    for (const storageError of [false,true]) {
        const f=setup({records,fallback:true,storageError,mobile:true}); f.select('2026-12-08');
        assert.doesNotMatch(f.status.textContent,/Ver pendências de/);
        // As tentativas de cadastro mantem as verificacoes de fallback/persistencia.
        modules.forEach(()=>buttons(f)[0].click());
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
    const select = h.document.querySelector('select'); select.value = 'estudo';
    h.setClock([2027,0,1,0,0]); h.tick();
    assert.strictEqual(h.document.querySelector('select'), select);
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

test('CAL-01.4: selecao explicita, ordem visual e fluxo original dos cinco modulos', () => {
    const h = setup({ mobile: true });
    const localizar = () => h.document.querySelectorAll('.check-calendario-adicionar');
    assert.equal(localizar().length, 0);
    for (const data of ['2026-12-01', '2026-12-09', '2026-12-31']) {
        const dia = h.day(data); const numero = dia.textContent;
        h.select(data);
        assert.equal(localizar().length, 1);
        const botao = localizar()[0];
        assert.equal(botao.tagName, 'button'); assert.equal(botao.type, 'button');
        assert.equal(h.status.children[0], botao);
        assert.equal(h.status.children[1].tagName, 'strong');
        assert.match(h.status.children[2].textContent, /Nenhum plano/);
        assert.ok(botao.attributes['aria-label'].includes(data.split('-').reverse().join('/')));
        assert.equal(dia.textContent, numero);
        assert.equal(h.win.CheckCalendar.dataSelecionada(), data);
        botao.click();
        assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 1);
        const seletor = h.document.querySelector('select');
        assert.equal(seletor.children.length, 5);
        for (const modulo of modules) {
            if (!h.document.querySelector('.check-radial-menu').classList.contains('is-open')) botao.click();
            h.document.querySelectorAll('.check-radial-item')[modules.indexOf(modulo)].click();
            assert.deepEqual(h.navigation.at(-1), [modulo]);
        }
    }
    h.next.click(); assert.equal(localizar().length, 0);
});
test('CAL-01.1: teclado seleciona e mudanca de ano remove acao circular', () => {
    const h = setup({ mobile: true }); const dia = h.day('2026-12-09');
    h.select('2026-12-09', 'Enter');
    assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 1);
    h.setYear(2027);
    assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 0);
});
test('CAL-01.5: tarefas salvas preservam botao e novo cadastro em qualquer data', () => {
    const h = setup({ mobile: true });
    for (const data of ['2026-12-01', '2026-12-09', '2026-12-31']) {
        const dia = h.day(data); h.select(data);
        assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 1);
        // Tarefa concluida tambem ocupa a data: nao filtrar apenas pendencias.
        h.setRecords({ compromisso: [record('Tarefa salva', { data, concluido: true })] }); h.event();
        assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 1);
        assert.equal(h.win.CheckCalendar.dataSelecionada(), data);
        h.panel.querySelector('.check-calendario-adicionar').click();
        const seletor = h.document.querySelector('select');
        assert.equal(seletor.children.length, 5);
        h.document.querySelectorAll('.check-radial-item')[3].click();
        assert.deepEqual(h.navigation.at(-1), ['compromisso']);
        h.setRecords({}); h.event();
        assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 1);
    }
});
test('CAL-01.2: erro de leitura nao significa ausencia de tarefas', () => {
    const h = setup({ mobile: true }); const dia = h.day('2026-12-09');
    h.select('2026-12-09');
    h.setError('estudo'); h.event();
    assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 0);
});
test('CAL-01.3: estados independentes, sem duplicacao e concluido preservado', () => {
    const casos = [
        [[], false, false],
        [[record('aberta', { horario: '11:00' })], true, false],
        [[record('vencida', { horario: '09:00' })], false, true],
        [[record('vencida A', { horario: '09:00' }), record('vencida B', { horario: '09:00' }),
          record('aberta A', { horario: '11:00' }), record('aberta B', { horario: '11:00' })], true, true],
        [[record('concluida', { horario: '09:00', concluido: true })], true, false]
    ];
    for (const [registros, verde, vermelho] of casos) {
        const h = setup({ mobile: true, records: { compromisso: registros } });
        const dia = h.day('2026-12-09'); h.select('2026-12-09');
        assert.equal(dia.classList.contains('tem-indicador-verde'), verde);
        assert.equal(dia.classList.contains('tem-pendencia'), vermelho);
        assert.equal(h.document.querySelectorAll('.check-calendario-adicionar').length, 1);
        if (verde && vermelho) {
            assert.match(dia.attributes['aria-label'], /2 pendência/);
            assert.match(dia.attributes['aria-label'], /2 tarefa\(s\) aberta\(s\) não vencida/);
        }
    }
});
test('CAL-01.3: transicao temporal conserva no da celula e recalcula os dois estados', () => {
    const h = setup({ records: { compromisso: [record('primeira', { horario: '10:30' }), record('segunda', { horario: '11:00' })] } });
    const dia = h.day('2026-12-09');
    assert.equal(dia.classList.contains('tem-indicador-verde'), true);
    assert.equal(dia.classList.contains('tem-pendencia'), false);
    h.setClock([2026,11,9,10,31]); h.tick();
    assert.equal(h.day('2026-12-09'), dia);
    assert.equal(dia.classList.contains('tem-indicador-verde'), true);
    assert.equal(dia.classList.contains('tem-pendencia'), true);
    h.setClock([2026,11,9,11,1]); h.tick();
    assert.equal(h.day('2026-12-09'), dia);
    assert.equal(dia.classList.contains('tem-indicador-verde'), false);
    assert.equal(dia.classList.contains('tem-pendencia'), true);
});

test('CAL-02.1: radial reutiliza SVGs, resumo, selecao exclusiva e geometria responsiva', () => {
    const h = setup({ mobile: true }); h.select('2026-12-09');
    const titulo = h.status.querySelector('strong'), resumo = h.status.querySelector('p');
    const toggle = h.status.querySelector('.check-calendario-adicionar'); toggle.click();
    const menu = h.document.querySelector('.check-radial-menu');
    const opcoes = menu.querySelectorAll('.check-radial-item');
    assert.equal(opcoes.length, 5);
    assert.equal(h.status.querySelector('strong'), titulo); assert.equal(h.status.querySelector('p'), resumo);
    assert.equal(h.document.querySelectorAll('select').length, 1);
    assert.equal(menu.querySelector('.check-calendario-acao'), null);
    for (const largura of [290, 250, 220]) {
        menu.clientWidth = largura; h.win.fire('resize');
        const raio = Math.min(110, (largura - 78) / 2);
        assert.equal(menu.style['--radial-radius'], raio + 'px');
        const linhas = menu.querySelectorAll('.check-radial-ray');
        assert.equal(linhas.length, 5);
        linhas.forEach(linha => {
            const indice = Number(linha.style['--radial-index']);
            assert.equal(linha.style['--radial-angle'], (-90 + indice * 72) + 'deg');
            assert.equal(linha.style['--radial-ray-length'], Math.max(0, raio - 48) + 'px');
            assert.equal(linha.style['--radial-color'], opcoes[indice].style['--radial-color']);
            assert.equal(linha.attributes['aria-hidden'], 'true');
        });
        opcoes.forEach((botao, i) => {
            const angulo = (-90 + i * 72) * Math.PI / 180;
            assert.ok(Math.abs(parseFloat(botao.style['--radial-x']) - Math.cos(angulo) * raio) < 0.001);
            assert.ok(Math.abs(parseFloat(botao.style['--radial-y']) - Math.sin(angulo) * raio) < 0.001);
            const svg = botao.querySelector('svg');
            assert.equal(svg.attributes['data-original'], botao.attributes['aria-label'].split(' - ')[0]);
            assert.equal(botao.attributes['aria-checked'], 'false');
        });
    }
    toggle.click();
    assert.equal(toggle.attributes['aria-expanded'], 'false'); assert.equal(toggle.focused, true);
    assert.equal(h.document.querySelector('.check-radial-confirmacao'), null);
    opcoes.forEach(b => { assert.equal(b.disabled, true); assert.equal(b.tabIndex, -1); assert.equal(b.attributes['aria-hidden'], 'true'); });
    assert.equal(h.win.listeners.resize.length, 0);
    toggle.click(); assert.equal(menu.classList.contains('is-open'), true);
    assert.equal(menu.querySelectorAll('.check-radial-item').length, 5);
    assert.equal(menu.querySelectorAll('.check-radial-ray').length, 5);
    assert.equal(toggle.querySelectorAll('svg').length, 1);
    assert.equal(toggle.querySelector('svg').attributes.viewBox, '0 0 24 24');
    assert.equal(toggle.querySelector('path').attributes.d, 'M6 12H18M12 6V18');
    assert.equal(h.win.listeners.resize.length, 1);
});

test('CAL-02.1: teclado, foco, Voltar e acionamentos durante transicoes', async () => {
    const h = setup({ mobile: true }); h.select('2026-12-09');
    let lateral = true, fechamentos = 0;
    const retorno = { menuAberto: () => lateral, fecharMenu: () => { lateral = false; fechamentos++; }, retornarInicio() {} };
    h.app.retornoInterface = retorno;
    const toggle = h.status.querySelector('.check-calendario-adicionar'); toggle.click();
    const menu = h.document.querySelector('.check-radial-menu');
    const opcoes = menu.querySelectorAll('.check-radial-item');
    assert.equal(h.document.querySelector('.check-calendario-acao'), null);
    menu.getAnimations = () => [{ playState: 'running', transitionProperty: 'transform' }];
    opcoes[4].click();
    assert.equal(h.document.querySelector('select').value, ''); assert.equal(h.navigation.length, 0);
    toggle.click();
    assert.equal(menu.classList.contains('is-open'), false);
    assert.equal(toggle.attributes['aria-expanded'], 'false');
    opcoes[4].click();
    assert.equal(h.document.querySelector('select').value, ''); assert.equal(h.navigation.length, 0);
    toggle.click();
    assert.equal(menu.classList.contains('is-open'), true);
    assert.equal(toggle.attributes['aria-expanded'], 'true');
    opcoes[4].click();
    assert.equal(h.document.querySelector('select').value, ''); assert.equal(h.navigation.length, 0);
    let concluir;
    const finished = new Promise(resolve => { concluir = resolve; });
    menu.getAnimations = () => menu.classList.contains('is-open') ? [] : [{ playState: 'running', transitionProperty: 'transform', finished }];
    opcoes[0].click();
    assert.equal(menu.classList.contains('is-open'), false); assert.equal(h.navigation.length, 0);
    toggle.click();
    assert.equal(menu.classList.contains('is-open'), true);
    concluir();
    await Promise.all([finished]);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(menu.classList.contains('is-open'), true);
    assert.equal(h.document.querySelector('.check-radial-overlay').hidden, false);
    assert.equal(h.navigation.length, 0);
    menu.getAnimations = () => [];
    h.document.querySelector('select').value = '';
    h.document.querySelector('select').fire('change');
    h.document.querySelector('.check-radial-overlay').fire('keydown', {key:'End'}); assert.equal(opcoes[4].attributes['aria-checked'], 'false'); assert.equal(opcoes[4].focused, true);
    h.document.querySelector('.check-radial-overlay').fire('keydown', {key:'ArrowRight'}); assert.equal(h.document.activeElement, opcoes[0]);
    h.document.querySelector('.check-radial-overlay').fire('keydown', {key:'ArrowLeft'}); assert.equal(h.document.activeElement, opcoes[4]);
    h.document.querySelector('.check-radial-overlay').fire('keydown', {key:'Home'}); assert.equal(h.document.activeElement, opcoes[0]);
    assert.equal(h.navigation.length,0);
    h.app.retornoInterface.fecharMenu(); assert.equal(fechamentos, 0); assert.equal(menu.classList.contains('is-open'), false);
    assert.equal(h.app.retornoInterface, retorno); assert.equal(toggle.focused, true);
    toggle.click(); h.document.querySelector('.check-radial-overlay').fire('keydown', {key:'Escape'}); assert.equal(h.app.retornoInterface, retorno);
    toggle.click();
    menu.getAnimations = () => [{ playState: 'running', transitionProperty: 'transform' }];
    h.document.querySelector('.check-radial-overlay').fire('keydown', {key:'Escape'});
    assert.equal(h.document.querySelector('.check-radial-overlay').hidden, false);
    menu.getAnimations = () => [];
    menu.fire('transitioncancel', {propertyName:'transform'});
    assert.equal(h.document.querySelector('.check-radial-overlay').hidden, true);
    menu.getAnimations = () => [];
    toggle.click(); opcoes[0].click(); opcoes[0].click();
    assert.deepEqual(h.navigation, [['financeiro']]);
});

test('CAL-02.1: invalidacao anual preserva resumo; mes e falha limpam menu e assinaturas', () => {
    for (const acao of ['ano', 'mes', 'erro']) {
        const h = setup({ mobile:true }); h.select('2026-12-09');
        const resumo = h.status.querySelector('p');
        const retorno = {menuAberto:() => false, fecharMenu() {}}; h.app.retornoInterface = retorno;
        h.status.querySelector('.check-calendario-adicionar').click();
        if (acao === 'ano') h.setYear(2027);
        if (acao === 'mes') h.next.click();
        if (acao === 'erro') { h.setError('estudo'); h.event(); }
        assert.equal(h.document.querySelectorAll('.check-radial-menu').length, 0);
        assert.equal(h.document.querySelectorAll('.check-radial-overlay').length, 0);
        assert.equal(h.status.querySelectorAll('.check-calendario-adicionar').length, 0);
        assert.equal(h.win.listeners.resize.length, 0); assert.equal(h.app.retornoInterface, retorno);
        if (acao === 'ano') { assert.equal(h.status.querySelector('p'), resumo); h.select('2027-12-09'); assert.equal(h.status.querySelectorAll('.check-calendario-adicionar').length, 1); }
    }
});

test('CAL-02.3: camada fora do painel, fundo inert, reserva e restauracao apos toque externo', () => {
    const h = setup({mobile:true}); h.select('2026-12-09');
    const filhos = [...h.status.children], titulo = h.status.querySelector('strong');
    const toggle = h.status.querySelector('.check-calendario-adicionar');
    h.win.scrollX = 2; h.win.scrollY = 120; h.status.scrollTop = 9;
    h.panel.inert = true;
    toggle.click();
    const camada = h.document.querySelector('.check-radial-overlay');
    assert.equal(camada.parentNode, h.document.body);
    assert.equal(camada.hidden, false); assert.equal(camada.attributes['aria-modal'], 'true');
    assert.equal(h.status.children.length, filhos.length);
    assert.equal(h.status.querySelector('strong'), titulo);
    assert.equal(h.status.querySelectorAll('.check-radial-reserva').length, 1);
    assert.equal(h.status.querySelector('.check-calendario-adicionar'), null);
    assert.equal(h.panel.inert, true);
    assert.equal(h.document.body.children.filter(el => el !== camada).every(el => el.inert), true);
    h.win.scrollY = 160; h.status.scrollTop = 12;
    camada.querySelector('.check-radial-backdrop').click();
    assert.equal(camada.hidden, true); assert.equal(toggle.focused, true);
    assert.equal(toggle.parentNode, h.status.querySelector('.check-radial-reserva'));
    assert.equal(h.win.scrollY, 120); assert.equal(h.win.scrollX, 2); assert.equal(h.status.scrollTop, 9);
    assert.equal(h.panel.inert, true); // Nunca remover um bloqueio anterior.
    toggle.click(); assert.equal(h.document.querySelectorAll('.check-radial-overlay').length, 1);
    assert.equal(camada.querySelectorAll('.check-radial-item').length, 5);
    assert.equal(camada.querySelectorAll('.check-radial-ray').length, 5);
    assert.equal(h.win.listeners.resize.length, 1);
    camada.fire('keydown', {key:'Tab',shiftKey:true});
    assert.match(h.document.activeElement.attributes['aria-label'], /^Lembrete - /);
});

test('CAL-03.1: consultas ausentes nos cinco modulos, tempo, ano e ciclo radial', () => {
    const registros = Object.fromEntries(modules.map(m => [m, [record('Pendente ' + m, {
        data:'2026-12-08', dataPrazo:'2026-12-08', tipo:m === 'estudo' ? 'atividade' : 'despesa'
    })]]));
    const semConsultas = h => {
        const consultas = h.document.querySelectorAll('button').filter(b => /^Ver pendências de /.test(b.textContent));
        assert.equal(consultas.length,0);
    };
    for (const modulo of modules) {
        const h = setup({mobile:true,records:{[modulo]:registros[modulo]}});
        h.select('2026-12-08'); semConsultas(h);
        assert.match(h.status.textContent,/Há 1 plano pendente nesta data/);
        assert.equal(h.status.querySelectorAll('li').length,1);
    }
    const h = setup({mobile:true,records:registros}); h.select('2026-12-08'); semConsultas(h);
    assert.match(h.status.textContent,/Há 5 planos pendentes nesta data/);
    assert.equal(h.day('2026-12-08').classList.contains('tem-pendencia'),true);
    h.setClock([2026,11,9,11,30]); h.tick(); semConsultas(h);
    assert.match(h.status.textContent,/Há 5 planos pendentes nesta data/);
    const titulo = h.status.querySelector('strong'), resumo = h.status.querySelector('p');
    h.status.querySelector('.check-calendario-adicionar').click(); semConsultas(h);
    assert.equal(h.document.querySelectorAll('.check-radial-item').length,5);
    assert.equal(h.document.querySelectorAll('.check-radial-ray').length,5);
    assert.equal(h.document.querySelectorAll('.check-calendario-acao').length,0);
    assert.equal(h.document.querySelectorAll('.check-radial-confirmacao').length,0);
    h.document.querySelector('.check-radial-backdrop').click(); semConsultas(h);
    assert.equal(h.status.querySelector('strong'),titulo);
    assert.equal(h.status.querySelector('p'),resumo);
    h.setYear(2027); semConsultas(h);
    assert.equal(h.status.querySelector('strong'),titulo);
    assert.match(h.status.textContent,/Há 5 planos pendentes nesta data/);
    assert.equal(h.document.querySelectorAll('.check-radial-overlay').length,0);
    assert.deepEqual(h.navigation,[]);
});

test('CAL-03.3: cinco icones usam Ver detalhes uma vez apos fechar e liberar o fundo', async () => {
    for (const [indice, modulo] of modules.entries()) {
        const h = setup({mobile:true}); h.select('2026-12-09');
        const toggle = h.status.querySelector('.check-calendario-adicionar'); toggle.click();
        const camada = h.document.querySelector('.check-radial-overlay'), menu = camada.querySelector('.check-radial-menu');
        const opcoes = menu.querySelectorAll('.check-radial-item');
        assert.equal(camada.querySelector('.check-radial-confirmacao'),null);
        assert.equal(camada.querySelector('.check-calendario-acao'),null);
        assert.equal(h.document.querySelector('select').value,'');
        assert.equal(opcoes.every(b => b.attributes['aria-checked'] === 'false'),true);
        let concluir;
        const finished = new Promise(resolve => { concluir = resolve; });
        menu.getAnimations = () => menu.classList.contains('is-open') ? [] : [{playState:'running',transitionProperty:'transform',finished}];
        const abrir = h.app.abrirModulo;
        h.app.abrirModulo = (...args) => {
            assert.equal(camada.hidden,true); assert.equal(h.panel.inert,false); assert.equal(toggle.focused,true);
            abrir(...args);
        };
        opcoes[indice].click(); opcoes[indice].click(); opcoes[(indice + 1) % 5].click();
        assert.equal(opcoes[indice].attributes['aria-checked'],'true');
        assert.equal(opcoes.filter(b => b.attributes['aria-checked'] === 'true').length,1);
        assert.equal(camada.hidden,false); assert.equal(h.panel.inert,true); assert.deepEqual(h.navigation,[]);
        concluir();
        await finished;
        // Aguarda catch -> Promise.all -> then da VM, nao um numero fixo de microtasks.
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(h.navigation,[[modulo]]);
    }
});

test('CAL-03.2: cancelamento externo, Escape e Voltar anulam navegacao pendente', async () => {
    for (const cancelar of ['externo','Escape','Voltar']) {
        const h = setup({mobile:true}); h.select('2026-12-09');
        h.app.retornoInterface = {menuAberto:() => false,fecharMenu(){}};
        h.status.querySelector('.check-calendario-adicionar').click();
        const camada = h.document.querySelector('.check-radial-overlay'), menu = camada.querySelector('.check-radial-menu');
        const opcoes = menu.querySelectorAll('.check-radial-item');
        camada.fire('keydown',{key:'End'}); camada.fire('keydown',{key:'ArrowLeft'});
        assert.equal(h.document.activeElement,opcoes[3]);
        assert.equal(opcoes.every(b => b.attributes['aria-checked'] === 'false'),true);
        assert.deepEqual(h.navigation,[]);
        let concluir;
        const finished = new Promise(resolve => { concluir = resolve; });
        menu.getAnimations = () => menu.classList.contains('is-open') ? [] : [{playState:'running',transitionProperty:'transform',finished}];
        opcoes[3].click();
        if (cancelar === 'externo') camada.querySelector('.check-radial-backdrop').click();
        if (cancelar === 'Escape') camada.fire('keydown',{key:'Escape'});
        if (cancelar === 'Voltar') h.app.retornoInterface.fecharMenu();
        concluir();
        await finished;
        // Inclui a finalizacao da versao vigente apos o cancelamento.
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(camada.hidden,true); assert.equal(h.panel.inert,false); assert.deepEqual(h.navigation,[]);
    }
});

test('CAL-04.3: estados radiais isolam modulo/data sem reconstruir botoes', () => {
 const h=setup({mobile:true}); h.select('2026-12-08');
 const abrir=()=>h.document.querySelector('.check-calendario-adicionar').click(); abrir();
 const opcoes=()=>h.document.querySelectorAll('.check-radial-item');
 assert.equal(opcoes().length,5); assert.ok(opcoes().every(b=>b.dataset.estado==='ausente'));
 assert.equal(h.document.querySelector('.check-calendario-indicador'),null);
 for(const modulo of modules){
  const aberto=record('atrasado',{tipo:modulo==='estudo'?'atividade':'despesa',data:'2026-12-08',dataPrazo:'2026-12-08'});
  const concluido={...aberto,titulo:'sem atraso',pago:true,concluida:true,concluido:true};
  const botao=opcoes()[modules.indexOf(modulo)];const listeners=botao.listeners.click.length;
  for(const [registros,esperado] of [[[concluido],'normal'],[[aberto],'atrasado'],[[aberto,concluido],'misto']]){
   h.setRecords({[modulo]:registros});h.event();assert.equal(opcoes()[modules.indexOf(modulo)],botao);assert.equal(botao.dataset.estado,esperado);
  }
  assert.equal(botao.listeners.click.length,listeners);assert.equal(botao.tagName,'button');assert.notEqual(botao.disabled,true);
  h.select('2026-12-09');abrir();assert.ok(opcoes().every(b=>b.dataset.estado==='ausente'));h.select('2026-12-08');abrir();
 }
 h.setRecords(Object.fromEntries(modules.map(m=>[m,[record(m,{tipo:m==='estudo'?'atividade':'receita',data:'2026-12-08',dataPrazo:'2026-12-08',pago:false})]])));h.event();
 assert.deepEqual(opcoes().map(b=>b.dataset.modulo),modules);assert.equal(opcoes()[0].dataset.estado,'normal');
 h.setError('financeiro');h.event();
 assert.equal(opcoes().length,0);
 assert.equal(h.document.querySelectorAll('.check-radial-overlay').length,0);
 assert.equal(h.status.querySelectorAll('.check-calendario-adicionar').length,0);
 assert.ok(h.status.querySelector('.check-calendario-erro'));
 h.setError('');h.event();abrir();
 assert.equal(opcoes().length,5);
 assert.deepEqual(opcoes().map(b=>b.dataset.modulo),modules);
 assert.deepEqual(opcoes().map(b=>b.dataset.estado),['normal','atrasado','atrasado','atrasado','atrasado']);
 assert.ok(opcoes().every(b=>b.dataset.estado!=='indisponivel'));
 h.setRecords({});h.event();assert.ok(opcoes().every(b=>b.dataset.estado==='ausente'));
});
test('CAL-04.3: vencimento temporal atualiza radial sem novas assinaturas', () => {
 const h=setup({mobile:true,initialTime:[2026,11,9,10,29],records:{lembrete:[record('tempo',{horario:'10:30'})]}});
 h.select('2026-12-09');h.document.querySelector('.check-calendario-adicionar').click();
 const botao=h.document.querySelectorAll('.check-radial-item')[4],listeners=h.win.listeners['check:tempo-alterado'].length;
 assert.equal(botao.dataset.estado,'normal');h.setClock([2026,11,9,10,31]);h.win.CheckClock.atualizar();
 assert.equal(botao.dataset.estado,'atrasado');assert.equal(h.document.querySelectorAll('.check-radial-item')[4],botao);
 assert.equal(h.win.listeners['check:tempo-alterado'].length,listeners);
});
