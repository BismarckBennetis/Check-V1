const { test, expect } = require("@playwright/test");

const VOLUMES = [450, 900, 1350, 2700];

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

        /* TESTAR OS DIFERENTES VOLUMES */

        for (const volume of VOLUMES) {

    test(`Volume: ${volume} registros`, async ({
        page,
        context
    }, testInfo) => {

        test.setTimeout(180000);

        await page.goto("/");

        const base = await preparar(page, volume);

        /* TEST-07.9 — LIMITAÇÃO DE PROCESSAMENTO */

        const taxaCPU = Number(
            process.env.CHECK_CPU_RATE || 1
        );

        const cpu = await context.newCDPSession(page);

        await cpu.send(
            "Emulation.setCPUThrottlingRate",
            { rate: taxaCPU }
        );

        console.log(
            "FATOR DE LENTIDÃO DA CPU: " + taxaCPU + "x"
        );

        const inicioCarga = performance.now();

        await page.reload({
            waitUntil: "load",
            timeout: 90000
        });

        await expect(
            page.locator("#navegacao-global")
        ).toBeVisible();

        await page.evaluate(() => document.fonts.ready);

        const carga = performance.now() - inicioCarga;

        /* MEDIR MEMÓRIA E ESTRUTURA */

        const cdp = await context.newCDPSession(page);

        let memoria;
        let estrutura;

        try {

            await cdp.send("HeapProfiler.collectGarbage");

            memoria = await cdp.send(
                "Runtime.getHeapUsage"
            );

            estrutura = await cdp.send(
                "Memory.getDOMCounters"
            );

        } finally {

            await cdp.detach();

        }

        /* TEST-07.8.2 — DIAGNÓSTICO TEMPORÁRIO DO DOM */

if (process.env.CHECK_DIAGNOSTICO_DOM === "1") {

    const diagnostico = await page.evaluate(modulos => {

        function contarNos(elemento) {

            if (!elemento) return 0;

            const walker = document.createTreeWalker(
                elemento,
                NodeFilter.SHOW_ALL
            );

            let total = 1;

            while (walker.nextNode()) {
                total++;
            }

            return total;

        }

        function identificar(elemento) {

            return elemento.tagName.toLowerCase() +
                (elemento.id ? "#" + elemento.id : "") +
                [...elemento.classList]
                    .map(classe => "." + classe)
                    .join("");

        }

        const areas = [];

        for (const modulo of modulos) {

            areas.push({
                Modulo: modulo.id,
                Area: "Principal",
                elemento: document.querySelector(
                    modulo.seletor
                )
            });

            areas.push({
                Modulo: modulo.id,
                Area: "Detalhes",
                elemento: document.querySelector(
                    `.meus-planos-painel[data-painel="${modulo.id}"]`
                )
            });

        }

        /* DISTRIBUIÇÃO POR ÁREA */

        const distribuicao = areas.map(area => ({

            Modulo: area.Modulo,
            Area: area.Area,

            Elementos: area.elemento
                ? area.elemento.querySelectorAll("*").length + 1
                : 0,

            Nos: contarNos(area.elemento),

            RegistrosDOM: area.elemento
                ? area.elemento.querySelectorAll(
                    "[data-record-id]"
                ).length
                : 0

        }));

        /* IDENTIFICAR LISTAS DE REGISTROS */

        const grupos = new Map();

        for (const registro of document.querySelectorAll(
            "[data-record-id]"
        )) {

            const pai = registro.parentElement;

            grupos.set(
                pai,
                (grupos.get(pai) || 0) + 1
            );

        }

        const listas = Array.from(grupos.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(([elemento, quantidade]) => {

                const area = areas.find(item =>
                    item.elemento &&
                    item.elemento.contains(elemento)
                );

                return {
                    Modulo: area?.Modulo || "Outro",
                    Area: area?.Area || "Outra",
                    Lista: identificar(elemento),
                    Registros: quantidade,
                    Nos: contarNos(elemento)
                };

            });

        /* IDENTIFICAR ESTRUTURAS DO CALENDÁRIO */

        const calendario = Array.from(
            document.querySelectorAll(
                '[id*="calendario" i]'
            )
        ).map(elemento => ({

            ID: elemento.id,
            Nos: contarNos(elemento)

        }))
        .sort((a, b) => b.Nos - a.Nos)
        .slice(0, 8);

        return {

            TotalNosDocumento: contarNos(document),

            TotalElementos:
                document.querySelectorAll("*").length,

            distribuicao,
            listas,
            calendario

        };

    }, modulos);

    console.log("\nDIAGNÓSTICO DOM — " + volume);

    console.table([{
        NosConectados: diagnostico.TotalNosDocumento,
        ElementosHTML: diagnostico.TotalElementos
    }]);

    console.log("\nDISTRIBUIÇÃO POR MÓDULO:");
    console.table(diagnostico.distribuicao);

    console.log("\nMAIORES LISTAS:");
    console.table(diagnostico.listas);

    console.log("\nESTRUTURAS DO CALENDÁRIO:");
    console.table(diagnostico.calendario);

    await testInfo.attach("diagnostico-dom.json", {

        body: JSON.stringify(diagnostico, null, 2),

        contentType: "application/json"

    });

    }

        const resultados = [];

        /* MEDIR CADA MÓDULO */

        for (const modulo of modulos) {

            const inicioNavegacao = performance.now();

            await page.locator(
                "#navegacao-global .botao-menu"
            ).filter({
                hasText: modulo.nome
            }).click();

            await expect.poll(async () => {

                return page.locator(modulo.seletor)
                    .evaluate(el => {

                        const atual =
                            el.getBoundingClientRect();

                        const pai =
                            el.parentElement
                                .getBoundingClientRect();

                        return (
                            Math.abs(atual.left - pai.left) < 5 &&
                            Number(getComputedStyle(el).opacity) > 0.98
                        );

                    });

            }, {
                timeout: 15000
            }).toBe(true);

            const navegacao =
                performance.now() - inicioNavegacao;

            const resultado = await page.evaluate(
                ({ id, registroId }) => {

                    const api = window.CheckData;

                    let inicio = performance.now();

                    const registros = api.listar(id);

                    const leitura =
                        performance.now() - inicio;

                    inicio = performance.now();

                    const atualizado = api.atualizar(
                        id,
                        registroId,
                        { titulo: "Edição sob carga" }
                    );

                    const edicao =
                        performance.now() - inicio;

                    return {
                        Registros: registros.length,
                        Leitura_ms: Number(leitura.toFixed(2)),
                        Edicao_ms: Number(edicao.toFixed(2)),
                        Titulo: atualizado.titulo
                    };

                },
                {
                    id: modulo.id,
                    registroId:
                        base.identificadores[modulo.id]
                }
            );

            expect(resultado.Registros)
                .toBe(volume / modulos.length);

            expect(resultado.Titulo)
                .toBe("Edição sob carga");

            resultados.push({
                Modulo: modulo.id,
                Navegacao_ms: Number(navegacao.toFixed(2)),
                ...resultado
            });

        }

        /* VERIFICAR PERSISTÊNCIA */

        await page.reload({
            timeout: 90000
        });

        const persistidos = await page.evaluate(
            identificadores => {

                return Object.entries(identificadores)
                    .map(([id, registroId]) => {

                        const registros =
                            window.CheckData.listar(id);

                        return {
                            id,
                            quantidade: registros.length,
                            titulo: registros.find(
                                item => item.id === registroId
                            )?.titulo
                        };

                    });

            },
            base.identificadores
        );

        for (const registro of persistidos) {

            expect(registro.quantidade)
                .toBe(volume / modulos.length);

            expect(registro.titulo)
                .toBe("Edição sob carga");

        }

        /* CONSOLIDAR RESULTADOS */

        const resumo = {

            Registros: volume,

            Carga_ms: Number(carga.toFixed(2)),

            HeapMiB: Number(
                (memoria.usedSize / 1024 / 1024)
                    .toFixed(3)
            ),

            NosDOM: estrutura.nodes,

            Eventos: estrutura.jsEventListeners,

            Dados_KiB: base.Dados_KiB

        };

        console.log(
            "\nVOLUME — " +
            testInfo.project.name +
            " — " + volume + " registros"
        );

        console.table([resumo]);
        console.table(resultados);

        await testInfo.attach("volume.json", {

            body: JSON.stringify({
                projeto: testInfo.project.name,
                resumo,
                resultados
            }, null, 2),

            contentType: "application/json"

        });

    });

}
