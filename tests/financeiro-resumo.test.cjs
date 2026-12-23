const test = require('node:test');
const assert = require('node:assert/strict');
const financeiroResumo = require('../financeiro/resumo.js');

function registro(id, tipo, data, valorCentavos, pago, prioritaria = false) {
    return {
        id,
        titulo: id,
        tipo,
        data,
        valorCentavos,
        pago,
        prioritaria, dataPagamento: pago && tipo !== "receita" ? data : null
    };
}

function assertResumo(resumo, esperado) {
    for (const campo of [
        'receitas',
        'rendaDisponivel',
        'despesas',
        'pagas',
        'pendentes',
        'saldo',
        'totalSaidas',
        'valorAtrasado',
        'progresso'
    ]) {
        if (Object.prototype.hasOwnProperty.call(esperado, campo)) {
            assert.equal(resumo[campo], esperado[campo], campo);
        }
    }

    if (Object.prototype.hasOwnProperty.call(esperado, 'atrasadas')) {
        assert.deepEqual(
            Array.from(resumo.atrasadas, (item) => item.id),
            esperado.atrasadas,
            'atrasadas'
        );
    }

    if (Object.prototype.hasOwnProperty.call(esperado, 'saidas')) {
        assert.deepEqual(
            Array.from(resumo.saidas, (item) => item.id),
            esperado.saidas,
            'saidas'
        );
    }

    if (Object.prototype.hasOwnProperty.call(esperado, 'prioridadeId')) {
        assert.equal(
            resumo.prioridade && resumo.prioridade.id,
            esperado.prioridadeId,
            'prioridade'
        );
    }
}

test('financeiro/resumo.js exige obterDataHoje e mantém os cenários de caracterização', async (t) => {
    await t.test('rejeita o cálculo antes da configuração', () => {
        assert.throws(
            () => financeiroResumo.calcularResumoFinanceiro([], '2026-03'),
            /Configure/
        );
    });

    financeiroResumo.configurarDependencias({
        obterDataHoje: () => '2026-03-15'
    });

    await t.test('mês vazio retorna totais e progresso zerados', () => {
        const resumo = financeiroResumo.calcularResumoFinanceiro([], '2026-03');

        assertResumo(resumo, {
            receitas: 0,
            rendaDisponivel: 0,
            despesas: 0,
            pagas: 0,
            pendentes: 0,
            saldo: 0,
            atrasadas: [],
            totalSaidas: 0,
            valorAtrasado: 0,
            saidas: [],
            prioridadeId: null,
            progresso: 0
        });
    });

    await t.test('mês sem movimentação ainda informa despesas antigas atrasadas', () => {
        const registros = [
            registro('fevereiro-atrasada', 'despesa', '2026-02-28', 730, false)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assertResumo(resumo, {
            receitas: 0,
            rendaDisponivel: 0,
            despesas: 0,
            pagas: 0,
            pendentes: 0,
            saldo: 0,
            atrasadas: ['fevereiro-atrasada'],
            totalSaidas: 1,
            valorAtrasado: 730,
            saidas: [],
            prioridadeId: null,
            progresso: 0
        });
    });

    await t.test('receitas, despesas e filtro mensal respeitam o limite entre meses', () => {
        const registros = [
            registro('receita-paga', 'receita', '2026-03-05', 10001, true),
            registro('receita-pendente', 'receita', '2026-03-31', 20002, false),
            registro('receita-fevereiro', 'receita', '2026-02-28', 90000, true),
            registro('despesa-paga', 'despesa', '2026-03-02', 1001, true),
            registro('despesa-atrasada', 'despesa', '2026-03-14', 2500, false),
            registro('despesa-fevereiro', 'despesa', '2026-02-28', 3000, false),
            registro('despesa-abril', 'despesa', '2026-04-01', 5000, false)
        ];

        assert.deepEqual(
            Array.from(financeiroResumo.registrosDoMes(registros, '2026-03'),
                (item) => item.id),
            [
                'receita-paga',
                'receita-pendente',
                'despesa-paga',
                'despesa-atrasada'
            ]
        );

        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );
        assertResumo(resumo, {
            receitas: 30003,
            rendaDisponivel: 30003,
            despesas: 3501,
            pagas: 1001,
            pendentes: 2500,
            saldo: 99000,
            atrasadas: ['despesa-atrasada', 'despesa-fevereiro'],
            totalSaidas: 4,
            valorAtrasado: 5500,
            saidas: ['despesa-paga', 'despesa-atrasada'],
            prioridadeId: null,
            progresso: 50
        });
    });

    await t.test('todas as saídas pagas produzem progresso de 100 por cento', () => {
        const registros = [
            registro('paga-vencida', 'despesa', '2026-03-14', 123, true),
            registro('paga-futura', 'despesa', '2026-03-20', 77, true)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assertResumo(resumo, {
            despesas: 200,
            pagas: 200,
            pendentes: 0,
            atrasadas: [],
            totalSaidas: 2,
            valorAtrasado: 0,
            progresso: 100
        });
    });

    await t.test('saídas pendentes passadas, de hoje e futuras usam atraso estrito', () => {
        const registros = [
            registro('ontem', 'despesa', '2026-03-14', 301, false),
            registro('hoje', 'despesa', '2026-03-15', 302, false),
            registro('amanha', 'despesa', '2026-03-16', 303, false)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assertResumo(resumo, {
            despesas: 906,
            pagas: 0,
            pendentes: 906,
            atrasadas: ['ontem'],
            totalSaidas: 3,
            valorAtrasado: 301,
            progresso: 0
        });
    });

    await t.test('a prioridade é a saída mais antiga do mês, mesmo se já estiver paga', () => {
        const registros = [
            registro('prioritaria-paga', 'despesa', '2026-03-04', 1000, true, true),
            registro('prioritaria-pendente', 'despesa', '2026-03-09', 2000, false, true),
            registro('nao-prioritaria', 'despesa', '2026-03-01', 3000, false),
            registro('prioritaria-fevereiro', 'despesa', '2026-02-01', 4000, false, true)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assert.equal(resumo.prioridade && resumo.prioridade.id, 'prioritaria-paga');
    });

    await t.test('o saldo pode ser negativo', () => {
        const registros = [
            registro('receita', 'receita', '2026-03-10', 99, false),
            registro('despesa', 'despesa', '2026-03-11', 100, true)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assertResumo(resumo, {
            receitas: 99,
            rendaDisponivel: 99,
            despesas: 100,
            pagas: 100,
            pendentes: 0,
            saldo: -1
        });
    });

    await t.test('as somas mantêm precisão em centavos', () => {
        const registros = [
            registro('receita-um-centavo', 'receita', '2026-03-01', 1, true),
            registro('receita-dois-centavos', 'receita', '2026-03-02', 2, false),
            registro('despesa-sete-centavos', 'despesa', '2026-03-03', 7, true),
            registro('despesa-onze-centavos', 'despesa', '2026-03-04', 11, false)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assertResumo(resumo, {
            receitas: 3,
            rendaDisponivel: 3,
            despesas: 18,
            pagas: 7,
            pendentes: 11,
            saldo: -4,
            progresso: 50
        });
    });

    await t.test('registros do tipo conta também são contabilizados como saídas', () => {
        const registros = [
            registro('conta-pendente', 'conta', '2026-03-10', 500, false)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assertResumo(resumo, {
            despesas: 500,
            pagas: 0,
            pendentes: 500,
            saidas: ['conta-pendente'],
            totalSaidas: 1,
            progresso: 0
        });
    });

    await t.test('atrasos e total de saídas consideram todos os meses', () => {
        const registros = [
            registro('despesa-paga-marco', 'despesa', '2026-03-14', 100, true),
            registro('despesa-futura-marco', 'despesa', '2026-03-16', 200, false),
            registro('conta-atrasada-fevereiro', 'conta', '2026-02-28', 300, false),
            registro('despesa-futura-abril', 'despesa', '2026-04-01', 400, false),
            registro('receita-fevereiro', 'receita', '2026-02-01', 999, true)
        ];
        const resumo = financeiroResumo.calcularResumoFinanceiro(
            registros,
            '2026-03'
        );

        assertResumo(resumo, {
            despesas: 300,
            pagas: 100,
            pendentes: 200,
            saldo: 899,
            atrasadas: ['conta-atrasada-fevereiro'],
            totalSaidas: 4,
            valorAtrasado: 300,
            progresso: 50
        });
    });
});

test('CPD-07.3: matriz definitiva usa registros e inclui receita legada sem duplicacao', () => {
 financeiroResumo.configurarDependencias({obterDataHoje:()=> '2026-03-15'});
 const receita=registro('r','receita','2026-03-01',200000,false);
 let dados=[receita];
 const conferir=(saldo,despesas,pagas,pendentes)=>{
  const r=financeiroResumo.calcularResumoFinanceiro(dados,'2026-03');
  assert.deepEqual([r.saldo,r.despesas,r.pagas,r.pendentes],[saldo,despesas,pagas,pendentes]);
  assert.equal(r.despesas,r.pagas+r.pendentes); assert.equal(r.rendaDisponivel,r.receitas);
 };
 conferir(200000,0,0,0);
 dados.push(registro('a','despesa','2026-03-02',20000,false),registro('b','despesa','2026-03-03',10000,false),registro('c','despesa','2026-03-04',20000,false));
 conferir(200000,50000,0,50000);
 dados[1].pago=true; dados[1].dataPagamento='2026-03-15'; conferir(180000,50000,20000,30000);
 // Reversao restaura integralmente as entradas: 200000 - nenhuma saida efetiva.
 dados[1].pago=false; dados[1].dataPagamento=null; conferir(200000,50000,0,50000);
 dados.pop(); conferir(200000,30000,0,30000);
 dados[1].pago=true; dados[1].dataPagamento='2026-03-15'; dados[1].valorCentavos=30000; conferir(170000,40000,30000,10000);
 dados[2].valorCentavos=20000; conferir(170000,50000,30000,20000);
 dados.splice(1,1); conferir(200000,20000,0,20000);
 receita.valorCentavos=10000; conferir(10000,20000,0,20000);
 dados.shift(); conferir(0,20000,0,20000);
 dados.push(registro('nova','receita','2026-03-01',40000,true)); conferir(40000,20000,0,20000);
 const antes=JSON.stringify(dados); conferir(40000,20000,0,20000); assert.equal(JSON.stringify(dados),antes);
});

test('CPD-08.5.5: saldo caixa acumulado separa pagamento de competencia e reporta legado',()=>{
 financeiroResumo.configurarDependencias({obterDataHoje:()=> '2027-01-10'});
 const dados=[{id:'r',tipo:'receita',data:'2026-12-01',valorCentavos:1000},{id:'d',tipo:'despesa',data:'2026-12-10',valorCentavos:200,pago:false},{id:'f',tipo:'receita',data:'2027-02-01',valorCentavos:9999}];
 const calc=mes=>financeiroResumo.calcularResumoFinanceiro(dados,mes);
 assert.equal(calc('2026-12').saldo,1000);dados[1].pago=true;dados[1].dataPagamento='2027-01-05';
 assert.equal(calc('2026-12').saldo,1000);assert.equal(calc('2026-12').pagas,200);assert.equal(calc('2027-01').saldo,800);assert.equal(calc('2027-02').saldo,800);
 dados[1].data='2027-03-10';assert.equal(calc('2027-01').saldo,800);dados[1].valorCentavos=1200;assert.equal(calc('2027-01').saldo,-200);
 dados[1].pago=false;dados[1].dataPagamento=null;assert.equal(calc('2027-01').saldo,1000);
 dados[1].pago=true;assert.equal(calc('2027-01').saldo,null);assert.deepEqual(calc('2027-01').pagamentosSemData,['d']);
 dados.splice(1,1);assert.equal(calc('2027-01').saldo,1000);assert.equal(dados.length,2);
});
