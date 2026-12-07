const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../script.js'), 'utf8');
const start = source.indexOf('function criarRelogioTemporal(deps) {');
const end = source.indexOf('\nvar relogioTemporal =', start);
assert.ok(start >= 0 && end > start);

function setup(initial = Date.UTC(2026, 11, 9, 10, 30, 12, 345)) {
    let instant = initial, offset = 0, reads = 0, nextId = 0;
    const active = new Map(), cancelled = [], events = [], updates = [], listeners = [];
    // Deterministic local civil time, independent of the machine running tests.
    class ClockDate extends Date {
        local() { return new Date(this.getTime() - offset * 60000); }
        getFullYear() { return this.local().getUTCFullYear(); }
        getMonth() { return this.local().getUTCMonth(); }
        getDate() { return this.local().getUTCDate(); }
        getHours() { return this.local().getUTCHours(); }
        getMinutes() { return this.local().getUTCMinutes(); }
        getSeconds() { return this.local().getUTCSeconds(); }
        getMilliseconds() { return this.local().getUTCMilliseconds(); }
        getTimezoneOffset() { return offset; }
    }
    const context = {
        Date: ClockDate,
        CustomEvent: class {
            constructor(type, options) { this.type = type; this.detail = options.detail; }
        }
    };
    vm.runInNewContext(source.slice(start, end), context);
    const clock = context.criarRelogioTemporal({
        obterAgora() { reads++; return instant; },
        agendar(fn, delay) { const id = ++nextId; active.set(id, {fn, delay}); return id; },
        cancelar(id) { cancelled.push(id); active.delete(id); },
        aoAtualizar(snapshot) { updates.push(snapshot); },
        eventTarget: {
            dispatchEvent(event) { events.push(event); listeners.forEach(fn => fn(event)); }
        }
    });
    return {
        clock, active, cancelled, events, updates, listeners,
        get reads() { return reads; },
        setTime(value) { instant = value; },
        setOffset(value) { offset = value; },
        tick() {
            assert.equal(active.size, 1);
            const [id, timer] = [...active][0]; active.delete(id); timer.fn();
        }
    };
}

test('relógio inicializa com uma leitura, snapshot imutável e assinatura temporal', () => {
    const h = setup();
    assert.equal(h.clock.obterEstado(), null);
    const state = h.clock.iniciar();
    assert.equal(h.reads, 1);
    assert.equal(state.instante, Date.UTC(2026, 11, 9, 10, 30, 12, 345));
    assert.equal(state.dataLocal, '2026-12-09');
    assert.equal(state.hora, 10); assert.equal(state.minuto, 30);
    assert.equal(state.mes, 12); assert.equal(state.ano, 2026);
    assert.equal(state.offsetFuso, 0); assert.equal(state.anterior, null);
    assert.equal(state.motivo, 'inicializacao');
    for (const key of ['mudouDia', 'mudouMes', 'mudouAno', 'mudouMinuto', 'mudouFuso']) {
        assert.equal(state[key], false);
    }
    assert.ok(Object.isFrozen(state)); assert.ok(Object.isFrozen(h.clock));
    assert.equal(h.events.length, 1);
    assert.equal(h.events[0].type, 'check:tempo-alterado');
    assert.strictEqual(h.events[0].detail, state);
    assert.strictEqual(h.clock.iniciar(), state);
    assert.equal(h.reads, 1); assert.equal(h.active.size, 1);
});

test('relógio cancela efetivamente, mantém um timer e ignora callback cancelado', () => {
    const h = setup(); h.clock.iniciar();
    const [oldId, oldTimer] = [...h.active][0];
    assert.equal(oldTimer.delay, 47655);
    h.clock.atualizar('visibilidade');
    assert.deepEqual(h.cancelled, [oldId]);
    assert.equal(h.active.has(oldId), false); assert.equal(h.active.size, 1);
    const reads = h.reads;
    oldTimer.fn();
    assert.equal(h.reads, reads); assert.equal(h.active.size, 1);
    h.setTime(Date.UTC(2026, 11, 9, 10, 31)); h.tick();
    assert.equal(h.clock.obterEstado().motivo, 'minuto');
    assert.equal([...h.active.values()][0].delay, 60000);
    assert.equal(h.active.size, 1);
});

test('mudança de minuto notifica uma vez; retomadas no mesmo minuto só atualizam o snapshot', () => {
    const h = setup(); h.clock.iniciar();
    const received = []; h.listeners.push(event => received.push(event.detail));
    h.setTime(Date.UTC(2026, 11, 9, 10, 31)); h.tick();
    const state = h.clock.obterEstado();
    assert.equal(state.mudouMinuto, true); assert.equal(state.mudouDia, false);
    assert.equal(state.anterior.minuto, 30); assert.ok(Object.isFrozen(state.anterior));
    assert.equal(state.anterior.anterior, undefined);
    assert.strictEqual(received[0], state);
    for (const reason of ['visibilidade', 'pageshow', 'visibilidade']) {
        h.setTime(Date.UTC(2026, 11, 9, 10, 31, 20));
        h.clock.atualizar(reason);
        assert.equal(h.clock.obterEstado().motivo, reason);
        assert.equal(h.active.size, 1);
    }
    assert.equal(h.events.length, 2); assert.equal(received.length, 1);
    assert.equal(h.clock.obterEstado().instante, Date.UTC(2026, 11, 9, 10, 31, 20));
});

for (const [name, from, to, expected, month, year] of [
    ['meia-noite', [2026, 11, 9], [2026, 11, 10], '2026-12-10', false, false],
    ['mês', [2026, 10, 30], [2026, 11, 1], '2026-12-01', true, false],
    ['ano', [2026, 11, 31], [2027, 0, 1], '2027-01-01', true, true],
    ['dia bissexto', [2028, 1, 28], [2028, 1, 29], '2028-02-29', false, false],
    ['saída de fevereiro bissexto', [2028, 1, 29], [2028, 2, 1], '2028-03-01', true, false]
]) {
    test(`relógio reconhece ${name}`, () => {
        const h = setup(Date.UTC(...from, 23, 59, 59, 999)); h.clock.iniciar();
        assert.equal([...h.active.values()][0].delay, 1);
        h.setTime(Date.UTC(...to)); h.tick();
        const state = h.clock.obterEstado();
        assert.equal(state.dataLocal, expected); assert.equal(state.mudouDia, true);
        assert.equal(state.mudouMes, month); assert.equal(state.mudouAno, year);
        assert.equal(state.mudouMinuto, true); assert.equal(state.hora, 0);
        assert.equal(h.events.length, 2); assert.equal(h.reads, 2);
    });
}

test('salto de vários dias e retrocesso publicam só o instante atual, sem replay', () => {
    const h = setup(); h.clock.iniciar();
    for (const instant of [Date.UTC(2027, 0, 8, 12), Date.UTC(2026, 11, 1, 9)]) {
        const before = h.events.length, reads = h.reads;
        h.setTime(instant); h.clock.atualizar('pageshow');
        const state = h.clock.obterEstado();
        assert.equal(state.instante, instant); assert.equal(state.mudouDia, true);
        assert.equal(state.mudouMes, true); assert.equal(state.mudouAno, true);
        assert.equal(h.events.length, before + 1); assert.equal(h.reads, reads + 1);
        assert.equal(h.active.size, 1);
    }
    h.setTime(Date.UTC(2026, 11, 1, 8, 59)); h.clock.atualizar('manual');
    assert.equal(h.clock.obterEstado().mudouMinuto, true);
    assert.equal(h.clock.obterEstado().mudouDia, false);
});

test('offset de fuso altera hora/data locais mesmo sem mudança do instante', () => {
    const h = setup(Date.UTC(2026, 0, 1, 1, 30)); h.clock.iniciar();
    h.setOffset(240); h.clock.atualizar('visibilidade');
    const state = h.clock.obterEstado();
    assert.equal(state.offsetFuso, 240); assert.equal(state.mudouFuso, true);
    assert.equal(state.dataLocal, '2025-12-31'); assert.equal(state.hora, 21);
    assert.equal(state.mudouDia, true); assert.equal(state.mudouAno, true);
    assert.equal(state.mudouMinuto, true); assert.equal(h.events.length, 2);
    assert.equal(state.instante, state.anterior.instante);
});

test('consumidor tardio lê o estado atual; snapshots não contêm Date nem histórico crescente', () => {
    const h = setup(); const first = h.clock.iniciar();
    h.setTime(Date.UTC(2026, 11, 10)); h.clock.atualizar('visibilidade');
    const state = h.clock.obterEstado();
    assert.equal(state.dataLocal, '2026-12-10');
    assert.equal(first.dataLocal, '2026-12-09');
    for (const value of Object.values(state)) {
        assert.ok(value === null || typeof value !== 'object' || value === state.anterior);
    }
    assert.ok(Object.values(state.anterior).every(value => typeof value !== 'object'));
    assert.equal(Reflect.set(state, 'dataLocal', '2000-01-01'), false);
    assert.equal(Reflect.set(state.anterior, 'hora', 99), false);
    assert.equal(h.events.length, 2);
});

test('relógio usa apenas evento temporal e não acessa persistência', () => {
    const h = setup(); h.clock.iniciar();
    for (let day = 10; day <= 12; day++) {
        h.setTime(Date.UTC(2026, 11, day)); h.tick();
    }
    // The factory receives no CheckData/storage; production must not reach globals either.
    assert.doesNotMatch(source.slice(start, end), /CheckData|localStorage|sessionStorage|check:dados-alterados/);
    assert.ok(h.events.every(event => event.type === 'check:tempo-alterado'));
    assert.equal(h.reads, 4); assert.equal(h.updates.length, 4);
});
