const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const fonte = fs.readFileSync(path.join(__dirname, '../mobile.js'), 'utf8').split('/* ==========================================================')[0];
function ambiente(altura = 844) {
    let tempo = 2000, margem = '', prioridade = '', interna = false, bloqueado = false, radialAberto = false;
    const eventos = {}, tarefas = new Map(), chamadas = [];
    const ouvir = (nome, fn) => { (eventos[nome] ||= []).push(fn); };
    const estilo = { getPropertyValue: () => margem, getPropertyPriority: () => prioridade,
        setProperty: (n, v, p = '') => { margem = v; prioridade = p; },
        removeProperty: () => { margem = ''; prioridade = ''; } };
    const raiz = { clientHeight: altura, get scrollHeight() { return 1210 + (parseFloat(margem) || 0); } };
    const alvo = { parentElement: null, scrollHeight: 600, clientHeight: 100, scrollTop: 0,
        closest: seletor => seletor === '.painel-calendarios' ? false : bloqueado };
    const faixa = { children: [{ getBoundingClientRect: () => ({ left: 50, right: 350, top: -1000, bottom: 2000 }) }], getBoundingClientRect: () => ({ top: 390 - contexto.scrollY }) };
    const cabecalho = { getBoundingClientRect: () => ({ bottom: 80 - contexto.scrollY }) };
    const rodape = { style: estilo, getBoundingClientRect: () => ({ height: 48 }) };
    const documento = { hidden: false, activeElement: null, body: { matches: () => false },
        scrollingElement: raiz, querySelector: s => s === '.grade-cards' ? faixa : s === '.rodape' ? rodape : s === 'header.cabecalho' ? cabecalho :
            s === 'dialog[open], .check-radial-overlay:not([hidden])' && radialAberto ? {} : null,
        querySelectorAll: () => [{ getBoundingClientRect: () => ({ top: 100 - contexto.scrollY, bottom: 140 - contexto.scrollY }) }, { getBoundingClientRect: () => ({ top: 150 - contexto.scrollY, bottom: 190 - contexto.scrollY }) }], addEventListener: ouvir };
    const contexto = { document: documento, innerWidth: 390, scrollY: 0, reduzido: false,
        performance: { now: () => tempo }, getComputedStyle: () => ({ paddingTop: '10',
            marginTop: margem || '0', overflowY: interna ? 'auto' : 'visible' }),
        setTimeout: (fn, ms) => { const id = {}; tarefas.set(id, { fn, prazo: tempo + ms }); return id; },
        clearTimeout: id => tarefas.delete(id), addEventListener: ouvir,
        matchMedia: () => ({ matches: contexto.reduzido }),
        scrollTo: op => { chamadas.push(op); contexto.scrollY = Math.max(0, Math.min(op.top, raiz.scrollHeight - raiz.clientHeight)); } };
    contexto.window = contexto; vm.runInNewContext(fonte, contexto);
    function emitir(n, e = { touches: [], changedTouches: [] }) { for (const fn of eventos[n] || []) fn(e); }
    function esperar(ms = 600) {
        const fim = tempo + ms;
        while (tarefas.size) {
            const [id, tarefa] = [...tarefas].sort((a, b) => a[1].prazo - b[1].prazo)[0];
            if (tarefa.prazo > fim) break;
            tempo = tarefa.prazo; tarefas.delete(id); tarefa.fn();
        }
        tempo = fim;
    }
    function gesto(dy, { dx = 0, deslocamento = dy / 2, duracao = 200, x = 100, esperaOculto = 0 } = {}) {
        emitir('touchstart', { target: alvo, touches: [{ clientX: x, clientY: 400 }] });
        tempo += duracao;
        contexto.scrollY = Math.max(0, Math.min(contexto.scrollY + deslocamento, raiz.scrollHeight - raiz.clientHeight));
        emitir('scroll');
        tempo += esperaOculto;
        emitir('touchend', { touches: [], changedTouches: [{ clientX: x + dx, clientY: 400 - dy }] });
    }
    return { contexto, documento, raiz, alvo, estilo, chamadas, emitir, esperar, gesto,
        interna: () => { interna = true; }, bloquear: () => { bloqueado = true; },
        radial: aberto => { radialAberto = aberto; } };
}
for (const altura of [800, 844]) {
    for (const origem of [0, 1]) {
        for (const porcentagem of [49, 50, 51]) {
            test(`MOB-03.6: ${porcentagem}% origem ${origem} viewport ${altura}`, () => {
                const a = ambiente(altura);
                if (origem) { a.gesto(110); a.esperar(); }
                const posicao = 390 * porcentagem / 100;
                a.gesto(origem ? -25 : 25, { duracao: 2500, deslocamento: posicao - a.contexto.scrollY });
                a.esperar();
                const destino = porcentagem === 50 ? origem : Number(porcentagem > 50);
                assert.equal(a.contexto.scrollY, destino * 390);
            });
        }
    }
}
test('MOB-03.6: abertura, toque e scroll isolado nao disparam', () => {
    const a = ambiente(); assert.equal(a.chamadas.length, 0); assert.equal(a.estilo.getPropertyValue(), '');
    a.gesto(2, { deslocamento: 0 }); a.esperar(); assert.equal(a.chamadas.length, 0);
    a.contexto.scrollY = 80; a.emitir('scroll'); a.esperar(); assert.equal(a.chamadas.length, 0);
    // CPD-06.1: gesto no backdrop nao prepara rodape nem agenda encaixe; fechar libera o snap.
    for (const altura of [800, 844]) {
        const b = ambiente(altura); b.contexto.innerWidth = altura === 800 ? 360 : 390;
        const alturaOriginal = b.raiz.scrollHeight;
        b.radial(true); b.gesto(80, {deslocamento:0}); b.esperar();
        assert.equal(b.chamadas.length, 0); assert.equal(b.contexto.scrollY, 0);
        assert.equal(b.raiz.scrollHeight, alturaOriginal); assert.equal(b.estilo.getPropertyValue(), '');
        b.radial(false); b.gesto(110); b.esperar(); assert.equal(b.contexto.scrollY, 390);
    }
});
test('MOB-03.6: rapido antecipa 50%, lento incompleto nao', () => {
    const a = ambiente(); a.gesto(60, { duracao: 100 }); a.esperar(); assert.equal(a.contexto.scrollY, 390);
    a.gesto(-60, { duracao: 100 }); a.esperar(); assert.equal(a.contexto.scrollY, 0);
    a.gesto(60, { duracao: 2200 }); a.esperar(); assert.equal(a.contexto.scrollY, 0);
    a.gesto(15, { duracao: 10 }); a.esperar(); assert.equal(a.contexto.scrollY, 0);
});
test('MOB-03.6: repeticao reforca destino e reversao invalida callback anterior', () => {
    const a = ambiente(); a.gesto(110); a.gesto(110); a.esperar(); assert.equal(a.contexto.scrollY, 390);
    const b = ambiente(); b.gesto(110); b.esperar(100); b.gesto(-110); b.esperar(1200);
    assert.equal(b.contexto.scrollY, 0);
});
test('MOB-03.6: eixo vertical fixo com pequeno desvio, horizontal sem snap', () => {
    const a = ambiente(); a.gesto(110, { dx: 15 }); a.esperar(); assert.equal(a.contexto.scrollY, 390);
    const b = ambiente(); b.gesto(15, { dx: 110, deslocamento: 0 }); b.esperar(); assert.equal(b.chamadas.length, 0);
});
test('MOB-03.6: diagonal ambiguo bloqueado nao muda de eixo no fim', () => {
    const a = ambiente(); let bloqueado = false;
    a.emitir('touchstart', { target: a.alvo, touches: [{ clientX: 100, clientY: 400 }] });
    a.emitir('touchmove', { cancelable: true, preventDefault: () => { bloqueado = true; },
        touches: [{ clientX: 115, clientY: 385 }] });
    a.emitir('touchend', { touches: [], changedTouches: [{ clientX: 115, clientY: 200 }] });
    a.esperar(); assert.equal(bloqueado, true); assert.equal(a.contexto.scrollY, 0);
});
test('MOB-03.6: cancelamento e inercia terminam por posicao', () => {
    const a = ambiente();
    a.emitir('touchstart', { target: a.alvo, touches: [{ clientX: 100, clientY: 400 }] });
    a.emitir('touchmove', { touches: [{ clientX: 100, clientY: 380 }] });
    a.emitir('touchcancel', { type: 'touchcancel', touches: [], changedTouches: [] });
    a.contexto.scrollY = 250;
    for (let i = 0; i < 8; i++) { a.emitir('scroll'); a.esperar(80); }
    a.esperar(); assert.equal(a.contexto.scrollY, 390);
});
test('MOB-03.6: listas internas e rodape externo permanecem independentes', () => {
    const a = ambiente(); a.gesto(110); a.esperar(); a.interna(); a.alvo.scrollTop = 40;
    a.gesto(-100, { deslocamento: 0 }); a.esperar(); assert.equal(a.contexto.scrollY, 390);
    const b = ambiente(); b.gesto(110); b.esperar(); const n = b.chamadas.length;
    b.gesto(100, { x: 2 }); b.esperar(); assert.equal(b.chamadas.length, n); assert.ok(b.contexto.scrollY > 390);
});
test('MOB-03.6: botoes, campos e reduced-motion preservados', () => {
    const a = ambiente(); a.bloquear(); a.gesto(110); a.esperar(); assert.equal(a.chamadas.length, 0);
    const b = ambiente(); b.documento.activeElement = { matches: () => true };
    b.gesto(110); b.esperar(); assert.equal(b.chamadas.length, 0);
    const c = ambiente(); c.contexto.reduzido = true; c.gesto(110); c.esperar();
    assert.equal(c.chamadas.at(-1).behavior, 'instant');
});
for (const durante of [false, true]) test(`MOB-03.6-T: multitoque ${durante ? 'durante' : 'inicio'}`, () => {
    const a = ambiente();
    a.emitir('touchstart', { target: a.alvo, touches: durante ? [{ clientX: 100, clientY: 400 }] : [{}, {}] });
    if (durante) a.emitir('touchmove', { touches: [{}, {}] });
    a.emitir('touchend', { touches: [], changedTouches: [] }); a.esperar();
    assert.equal(a.chamadas.length, 0);
});
for (const evento of ['pageshow', 'visibilitychange', 'blur']) test('MOB-03.6-T: interrupcao/retomada ' + evento, () => {
    const a = ambiente(); a.gesto(110); a.emitir(evento); a.esperar();
    assert.equal(a.chamadas.length, 0);
    a.gesto(110); a.esperar(); assert.equal(a.contexto.scrollY, 390);
});
test('MOB-03.6-T: cancelamento sem deslocamento nao muda origem', () => {
    const a = ambiente(); a.emitir('touchstart', { target: a.alvo, touches: [{ clientX: 100, clientY: 400 }] });
    a.emitir('touchcancel', { type: 'touchcancel', touches: [], changedTouches: [] });
    a.esperar(); assert.equal(a.contexto.scrollY, 0);
});
for (const operacional of [false, true]) test('MOB-03.6-T: resize ' + (operacional ? 'operacional' : 'abertura'), () => {
    const a = ambiente(); if (operacional) { a.gesto(110); a.esperar(); }
    a.raiz.clientHeight = 900; const n = a.chamadas.length;
    a.emitir('resize'); a.esperar(); assert.equal(a.contexto.scrollY, operacional ? 390 : 0);
    if (!operacional) assert.equal(a.chamadas.length, n);
    else assert.ok(a.raiz.scrollHeight - a.raiz.clientHeight >= 390);
});
