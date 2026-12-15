// Perfil Chromium mobile: maior amplitude entre medianas pós-GC nos dois
// controles ociosos 13.3.11.1/12.1. Não é intervalo de confiança.
const RUIDO_OCIOSO_BYTES = 3293036 - 3262884;

function avaliarHeap(blocos) {
    if (blocos.length < 4) throw Error('Heap: faltam blocos para analisar a tendência');
    const faixas = blocos.map(({ etapa, leituras }) => {
        const valores = leituras.map(l => l.heapBytes);
        if (valores.length !== 3 || valores.some(v => !Number.isSafeInteger(v) || v <= 0)) {
            throw Error('Heap: bloco pós-GC inválido em ' + etapa);
        }
        const [minimo, mediana, maximo] = valores.sort((a, b) => a - b);
        return { etapa, minimo, mediana, maximo };
    });
    const dispersaoControle = faixas[0].maximo - faixas[0].minimo;
    const incrementos = faixas.slice(1).map((f, i) => ({
        etapa: f.etapa, minimoRetido: f.minimo - faixas[i].maximo,
        deltaMediana: f.mediana - faixas[i].mediana
    }));
    const crescimentoBytes = faixas.at(-1).mediana - faixas[0].mediana;
    return {
        faixas, dispersaoControle, incrementos, crescimentoBytes,
        crescimentoRelativo: crescimentoBytes / faixas[0].mediana,
        sinalPersistente: incrementos.slice(-3).every(i => i.minimoRetido > dispersaoControle),
        interpretacao: 'Sinal histórico de três intervalos; não é, sozinho, reprovação nem prova de vazamento.'
    };
}

// Duas janelas de trabalho: dias distintos na sessão, ou metades do
// percurso curto. A virada em si nunca entra na soma dos deslocamentos.
function janela(faixas, marcos) {
    if (marcos.length !== faixas.length || marcos.some((n, i) =>
        !Number.isSafeInteger(n) || n < 0 || (i && n <= marcos[i - 1]))) {
        throw Error('Heap: marcos de trabalho inválidos');
    }
    const ciclos = marcos.at(-1) - marcos[0];
    const ganho = faixas.at(-1).mediana - faixas[0].mediana;
    // Para confirmar continuidade, usar apenas avanço demonstrável entre
    // as duas faixas finais, não um deslocamento de medianas sobrepostas.
    const ganhoFinal = faixas.at(-1).minimo - faixas.at(-2).maximo;
    const ciclosFinais = marcos.at(-1) - marcos.at(-2);
    return { marcos, ciclos, ganho, bytesPorCiclo: ganho / ciclos,
        bytesPorCicloFinal: ganhoFinal / ciclosFinais };
}

function decidirHeap(fases, marcosPorFase, bytesCarga) {
    if (![1, 2].includes(fases.length) || marcosPorFase.length !== fases.length ||
        (fases.length === 2 && (!Number.isSafeInteger(bytesCarga) || bytesCarga <= 0))) {
        throw Error('Heap: exposição inválida');
    }
    let janelas;
    if (fases.length === 2) {
        janelas = fases.map((fase, i) => janela(fase.faixas, marcosPorFase[i]));
    } else {
        const { faixas } = fases[0];
        const marcos = marcosPorFase[0];
        const meio = Math.ceil((faixas.length - 1) / 2);
        janelas = [janela(faixas.slice(0, meio + 1), marcos.slice(0, meio + 1)),
            janela(faixas.slice(meio), marcos.slice(meio))];
    }
    // Orçamento de engenharia: se repetido dez vezes, o ganho duplicaria
    // o heap inicial; na sessão, também barrar uma cópia extra da base.
    const limiteMaterialBytes = Math.max(RUIDO_OCIOSO_BYTES,
        Math.min(bytesCarga ?? Infinity, Math.ceil(fases[0].faixas[0].mediana / 10)));
    const crescimentoBytes = fases.reduce((soma, fase) => soma + fase.crescimentoBytes, 0);
    const material = Math.max(crescimentoBytes, ...fases.map(f => f.crescimentoBytes)) >= limiteMaterialBytes;
    // Não extrapolar além do trabalho observado. A janela mais lenta
    // limita a componente que se repetiu, sem atribuir um salto inicial às duas.
    const ciclos = janelas.reduce((soma, j) => soma + j.ciclos, 0);
    const taxas = janelas.flatMap(j => [j.bytesPorCiclo, j.bytesPorCicloFinal]);
    const crescimentoComumBytes = ciclos * Math.max(0, Math.min(...taxas));
    const acumulativo = crescimentoComumBytes > RUIDO_OCIOSO_BYTES;
    return { janelas, bytesCarga, crescimentoBytes, crescimentoComumBytes, ruidoOciosoBytes: RUIDO_OCIOSO_BYTES,
        limiteMaterialBytes, material, acumulativo, reprovar: material || acumulativo,
        alerta: fases.some(f => f.sinalPersistente) };
}

module.exports = { avaliarHeap, decidirHeap, RUIDO_OCIOSO_BYTES };
