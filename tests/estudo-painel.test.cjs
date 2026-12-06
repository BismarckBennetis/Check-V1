const assert = require('node:assert/strict');
const test = require('node:test');
const EstudoPainel = require('../estudo/painel.js');

test('resumo do Estudo conta assuntos, atividades, pendências e progresso', () => {
    const resumo = EstudoPainel.resumoEstudo([
        { tipo: 'assunto' },
        { tipo: 'atividade', concluida: true },
        { tipo: 'atividade', concluida: false },
        { tipo: 'atividade', concluida: true }
    ]);

    assert.deepEqual(resumo, {
        materias: 1,
        atividades: 3,
        concluidas: 2,
        pendentes: 1,
        progresso: 67
    });
});

test('resumo do Estudo retorna progresso zero sem atividades', () => {
    assert.deepEqual(EstudoPainel.resumoEstudo([{ tipo: 'assunto' }]), {
        materias: 1,
        atividades: 0,
        concluidas: 0,
        pendentes: 0,
        progresso: 0
    });
});

test('filtro mensal do Estudo prioriza prazo, usa início como fallback e mantém sem data', () => {
    const registros = [
        { id: 'prazo-no-mes', dataPrazo: '2026-12-20', dataInicio: '2026-11-01' },
        { id: 'prazo-fora-do-mes', dataPrazo: '2026-11-20', dataInicio: '2026-12-01' },
        { id: 'inicio-no-mes', dataInicio: '2026-12-01' },
        { id: 'sem-data' }
    ];

    assert.deepEqual(
        EstudoPainel.filtrarMesEstudo(registros, '2026-12').map((registro) => registro.id),
        ['prazo-no-mes', 'inicio-no-mes', 'sem-data']
    );
});