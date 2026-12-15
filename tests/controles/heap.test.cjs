// Controles suplementares offline: node --test tests/controles/heap.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { avaliarHeap, decidirHeap, RUIDO_OCIOSO_BYTES } = require('../e2e/support/heap.cjs');

const base = 4_000_000;
const carga = 250_000;
function blocos(deltas, referencia = base) {
    return deltas.map((d, i) => ({
        etapa: String(i),
        leituras: (Array.isArray(d) ? d : [d, d, d]).map(v => ({ heapBytes: referencia + v }))
    }));
}
const fase = (deltas, referencia) => avaliarHeap(blocos(deltas, referencia));
const iguais = [[0, 4, 8, 10], [10, 14, 18, 20]];
const oficiais = [[0, 5, 9, 11], [11, 13, 17, 20]];
const sessao = (a, b) => decidirHeap([fase(a), fase(b)], iguais, carga);
const plana = [0, 0, 0, 0];

test('plano e deriva de um byte não reprovam; sinal anterior permanece observável', () => {
    const pequena = [0, 1, 2, 3];
    assert.equal(sessao(plana, plana).reprovar, false);
    assert.equal(sessao(pequena, pequena).alerta, true);
    assert.equal(sessao(pequena, pequena).reprovar, false);
});

test('aquecimento com patamar, oscilação e recuperação não equivalem a retenção crescente', () => {
    assert.equal(sessao([0, 90000, 90000, 90000], [0, 40000, 60000, 60000]).reprovar, false);
    assert.equal(sessao([0, 60000, -5000, 0], [0, 80000, 100000, 1000]).reprovar, false);
    assert.equal(sessao([0, 500000, 900000, 0], plana).reprovar, false);
    const salto = [0, 50000, 50000, 50001];
    assert.equal(sessao(salto, salto).reprovar, false);
});

test('mudança de dia e uma única leitura espúria não contaminam o ganho líquido', () => {
    const a = fase([0, 0, 0, [0, 0, 900000]]);
    const b = fase(plana, 9_000_000);
    assert.equal(a.faixas.at(-1).maximo, base + 900000);
    const resultado = decidirHeap([a, b], oficiais, carga);
    assert.equal(resultado.crescimentoBytes, 0);
    assert.equal(resultado.reprovar, false);
});

test('retenção de 2 KiB por ciclo reaparece nas duas fases mesmo com dispersão não nula', () => {
    const serie = ciclos => fase(ciclos.map(n => [2048*n - 80, 2048*n, 2048*n + 80]));
    const r = decidirHeap([serie([0,5,9,11]), serie([0,2,6,9])], oficiais, carga);
    assert.equal(r.crescimentoBytes, 40960);
    assert.equal(r.crescimentoComumBytes, (4096 - 160) / 2 * 20);
    assert.equal(r.material, false);
    assert.equal(r.acumulativo, true);
    assert.equal(r.reprovar, true);
});

test('resolução ociosa é fronteira estrita; crescimento abaixo dela continua sinalizado', () => {
    const a = RUIDO_OCIOSO_BYTES / 2;
    const serie = x => [0, 5000, 10000, x];
    const limite = sessao(serie(a), serie(a));
    assert.equal(limite.alerta, true);
    assert.equal(limite.reprovar, false);
    assert.equal(sessao(serie(a+1), serie(a+1)).reprovar, true);
});

test('ganho material em uma fase ou acumulado reprova mesmo estabilizado', () => {
    const degrau = n => [0, n, n, n];
    assert.equal(sessao(degrau(carga - 1), plana).reprovar, false);
    assert.equal(sessao(degrau(carga), plana).material, true);
    assert.equal(sessao(degrau(carga / 2), degrau(carga / 2)).material, true);
    assert.equal(sessao(degrau(carga), [0, -carga, -carga, -carga]).reprovar, true);
});

test('percurso curto: fronteira relativa e tendência repetida nas duas janelas', () => {
    const curto = valores => decidirHeap([fase(valores)], [[0, 2, 4, 6, 8, 10]]);
    assert.equal(curto([0,0,0,0,0,399999]).reprovar, false);
    assert.equal(curto([0,0,0,0,0,400000]).material, true);
    assert.equal(curto([0,8000,16000,24000,32000,40000]).acumulativo, true);
    // A mediana sobe, mas o último bloco ainda alcança a faixa anterior.
    assert.equal(curto([0,8000,16000,24000,32000,[31900,40000,40000]]).acumulativo, false);
});

test('amostras incompletas, valores inválidos e carga desconhecida não passam silenciosamente', () => {
    assert.throws(() => fase([0,1,2]));
    assert.throws(() => fase([0,1,2,[3,4]]));
    assert.throws(() => fase([0,1,2,[3,4,NaN]]));
    assert.throws(() => decidirHeap([fase(plana), fase(plana)], oficiais));
    assert.throws(() => decidirHeap([fase(plana)], [[0, 1, 1, 3]]));
});
