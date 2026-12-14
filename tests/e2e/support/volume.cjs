/* PREMISSAS DE UTILIZAÇÃO */

const REGISTROS_POR_DIA = 3;

const TAXAS_CONCLUSAO = {
    financeiro: 0.90,
    estudo: 0.80,
    rotina: 0.90,
    compromisso: 0.95,
    lembrete: 0.90
};

const modulos = [
    {
        id: "financeiro",
        nome: "Financeiro",
        seletor: ".card-financeiro",
        dados: {
            tipo: "despesa",
            tipoLancamento: "avista",
            valorCentavos: 12550,
            pago: false,
            prioritaria: false
        }
    },
    {
        id: "estudo",
        nome: "Estudo",
        seletor: ".card-estudo",
        dados: {
            tipo: "atividade",
            assunto: "Matemática",
            horasDiarias: 2,
            dias: [1, 3, 5],
            concluida: false,
            prioritaria: false
        }
    },
    {
        id: "rotina",
        nome: "Rotina",
        seletor: "#painel-rotina",
        dados: {
            horario: "09:00",
            concluida: false
        }
    },
    {
        id: "compromisso",
        nome: "Compromisso",
        seletor: "#painel-compromisso",
        dados: {
            horario: "14:30",
            concluido: false,
            prioritario: false
        }
    },
    {
        id: "lembrete",
        nome: "Lembrete",
        seletor: "#painel-lembrete",
        dados: {
            horario: "15:30",
            concluido: false
        }
    }
];

/* PREPARAR BASE SINTÉTICA */

async function preparar(page, volume) {

    return page.evaluate(({
    modulos,
    volume,
    registrosPorDia,
    taxasConclusao
}) => {

        const api = window.CheckData;
        const hoje = window.CheckClock.obterEstado().dataLocal;
        const quantidade = volume / modulos.length;

        let totalBytes = 0;

        const identificadores = {};

        for (const modulo of modulos) {

            const chave = "check:dados:" + modulo.id;

            const modelo = api.adicionar(modulo.id, {
                ...modulo.dados,
                titulo: "Registro de referência",
                descricao: "Registro sintético de desempenho",

                ...(modulo.id === "estudo"
                    ? { dataInicio: hoje }
                    : { data: hoje })
            });

            const envelope = JSON.parse(
                localStorage.getItem(chave)
            );

            /* DISTRIBUIÇÃO REALISTA DOS REGISTROS */

envelope.registros = Array.from(
    { length: quantidade },
    (_, i) => {

        const dia = new Date(
            hoje + "T12:00:00Z"
        );

        /* TRÊS REGISTROS POR DIA */

        const diasAnteriores = Math.floor(
            i / registrosPorDia
        );

        dia.setUTCDate(
            dia.getUTCDate() - diasAnteriores
        );

        const data = dia.toISOString()
            .slice(0, 10);

        /* SITUAÇÃO DO REGISTRO */

        const taxa = taxasConclusao[modulo.id];

        const concluido =
            diasAnteriores > 0 &&
            (i % 100) < taxa * 100;

        const situacao = {};

        if (modulo.id === "financeiro") {

            situacao.pago = concluido;

        } else if (
            modulo.id === "estudo" ||
            modulo.id === "rotina"
        ) {

            situacao.concluida = concluido;

        } else {

            situacao.concluido = concluido;

        }

        /* CONSTRUIR REGISTRO */

        const registro = {

            ...modelo,

            id: crypto.randomUUID(),

            titulo: `Registro sintético ${i + 1}`,

            ...situacao,

            ...(modulo.id === "estudo"
                ? {
                    dataInicio: data,
                    dataPrazo: data
                }
                : { data })

        };

        return registro;

    }
);

            identificadores[modulo.id] =
                envelope.registros[0].id;

            const conteudo = JSON.stringify(envelope);

            localStorage.setItem(chave, conteudo);

            totalBytes += new TextEncoder()
                .encode(conteudo).length;

        }

        return {
            identificadores,
            Dados_KiB: Number(
                (totalBytes / 1024).toFixed(2)
            )
        };

    }, {
    modulos,
    volume,
    registrosPorDia: REGISTROS_POR_DIA,
    taxasConclusao: TAXAS_CONCLUSAO
        });

        }

module.exports = { modulos, preparar };
