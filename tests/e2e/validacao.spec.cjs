const { test, expect } = require("@playwright/test");

/* CONFIGURAÇÃO DOS MÓDULOS */

const modulos = [
    {
        id: "financeiro",
        nome: "Financeiro",
        dados: {
            tipo: "despesa",
            tipoLancamento: "avista",
            valorCentavos: 12550,
            pago: false,
            prioritaria: false
        },
        invalidos: [
            { valorCentavos: -100 },
            { valorCentavos: 12.5 },
            { valorCentavos: "100" },
            { valorCentavos: Number.MAX_SAFE_INTEGER + 1 },
            { tipo: "desconhecido" },
            { tipoLancamento: "invalido" },
            { pago: "sim" }
        ]
    },
    {
        id: "estudo",
        nome: "Estudo",
        dados: {
            tipo: "atividade",
            assunto: "Matemática",
            horasDiarias: 2,
            dias: [1, 3, 5],
            concluida: false,
            prioritaria: false
        },
        invalidos: [
            { assunto: "" },
            { horasDiarias: -1 },
            { horasDiarias: 25 },
            { dias: [7] },
            { dias: [-1] },
            { horario: "25:00" },
            { dataPrazo: "2026-02-30" }
        ]
    },
    {
        id: "rotina",
        nome: "Rotina",
        dados: {
            horario: "09:00",
            concluida: false
        },
        invalidos: [
            { horario: "24:00" },
            { horario: "12:60" },
            { horario: "" },
            { concluida: "sim" }
        ]
    },
    {
        id: "compromisso",
        nome: "Compromisso",
        dados: {
            horario: "14:30",
            concluido: false,
            prioritario: false
        },
        invalidos: [
            { horario: "25:00" },
            { dataAviso: "2026-02-30" },
            { horarioAviso: "13:70" },
            { local: "A".repeat(241) },
            { prioritario: "sim" }
        ]
    },
    {
        id: "lembrete",
        nome: "Lembrete",
        dados: {
            horario: "15:30",
            concluido: false
        },
        invalidos: [
            { horario: "26:00" },
            { dataAviso: "2026-02-30" },
            { horarioAviso: "15:99" },
            { local: "A".repeat(241) },
            { concluido: "sim" }
        ]
    }
];

/* PREPARAR REGISTRO VÁLIDO */

async function prepararDados(page, modulo) {

    return page.evaluate(({ id, dados }) => {

        const data = window.CheckClock
            .obterEstado().dataLocal;

        return {
            titulo: "Validação E2E",
            descricao: "Registro sintético",
            ...dados,

            ...(id === "estudo"
                ? { dataInicio: data }
                : { data: data })
        };

    }, modulo);

}

/* INICIALIZAÇÃO ISOLADA */

test.beforeEach(async ({ page }) => {

    await page.goto("/");

});

/* VALIDAÇÃO DOS CINCO MÓDULOS */

for (const modulo of modulos) {

    /* REJEITAR DADOS INVÁLIDOS */

    test(`Validação: rejeição - ${modulo.nome}`, async ({ page }) => {

        const dados = await prepararDados(page, modulo);

        const resultado = await page.evaluate(
            ({ id, dados, invalidos }) => {

                const api = window.CheckData;
                const chave = "check:dados:" + id;

                const original = api.adicionar(id, dados);

                const armazenamentoOriginal =
                    localStorage.getItem(chave);

                function rejeitou(operacao) {

                    try {
                        operacao();
                        return false;
                    } catch (erro) {
                        return true;
                    }

                }

                const casos = [
                    ...invalidos,
                    { titulo: "" },
                    { titulo: "   " },
                    { titulo: "A".repeat(161) },
                    { descricao: "A".repeat(2001) },

                    id === "estudo"
                        ? { dataInicio: "2026-02-30" }
                        : { data: "2026-02-30" }
                ];

                return casos.map(invalido => {

                    const cadastroRejeitado = rejeitou(() =>
                        api.adicionar(id, {
                            ...dados,
                            ...invalido
                        })
                    );

                    const edicaoRejeitada = rejeitou(() =>
                        api.atualizar(
                            id,
                            original.id,
                            invalido
                        )
                    );

                    return {
                        campo: Object.keys(invalido)[0],

                        cadastroRejeitado,
                        edicaoRejeitada,

                        armazenamentoIntacto:
                            localStorage.getItem(chave) ===
                            armazenamentoOriginal,

                        registroIntacto:
                            JSON.stringify(api.listar(id)) ===
                            JSON.stringify([original])
                    };

                });

            },
            {
                id: modulo.id,
                dados,
                invalidos: modulo.invalidos
            }
        );

        for (const caso of resultado) {

            expect(
                caso,
                `Falha na validação: ${caso.campo}`
            ).toEqual({
                campo: caso.campo,
                cadastroRejeitado: true,
                edicaoRejeitada: true,
                armazenamentoIntacto: true,
                registroIntacto: true
            });

        }

    });

    /* PRESERVAR DADOS LEGÍTIMOS */

    test(`Sanitização: normalização - ${modulo.nome}`, async ({ page }) => {

        const dados = await prepararDados(page, modulo);

        const resultado = await page.evaluate(
            ({ id, dados }) => {

                return window.CheckData.adicionar(id, {
                    ...dados,
                    titulo: "  Organização pessoal  ",
                    descricao: "  Revisão: João & Maria — R$ 50  ",
                    propriedadeDesconhecida: "Teste E2E"
                });

            },
            { id: modulo.id, dados }
        );

        expect(resultado.titulo)
            .toBe("Organização pessoal");

        expect(resultado.descricao)
            .toBe("Revisão: João & Maria — R$ 50");

        expect(resultado)
            .not.toHaveProperty("propriedadeDesconhecida");

        await page.reload();

        const registros = await page.evaluate(id =>
            window.CheckData.listar(id),
            modulo.id
        );

        expect(registros).toEqual([resultado]);

    });

}

/* VALIDAÇÃO DE COMPROVANTES */

async function testarComprovante(page, comprovante) {

    const modulo = modulos[0];
    const dados = await prepararDados(page, modulo);

    return page.evaluate(
        ({ dados, comprovante }) => {

            const api = window.CheckData;
            const chave = "check:dados:financeiro";

            const original = api.adicionar(
                "financeiro",
                dados
            );

            const antes = localStorage.getItem(chave);

            function rejeitou(operacao) {

                try {
                    operacao();
                    return false;
                } catch (erro) {
                    return true;
                }

            }

            const cadastroRejeitado = rejeitou(() =>
                api.adicionar("financeiro", {
                    ...dados,
                    comprovante
                })
            );

            const edicaoRejeitada = rejeitou(() =>
                api.atualizar(
                    "financeiro",
                    original.id,
                    { comprovante }
                )
            );

            return {
                cadastroRejeitado,
                edicaoRejeitada,
                armazenamentoIntacto:
                    localStorage.getItem(chave) === antes
            };

        },
        { dados, comprovante }
    );

}

/* FORMATOS LEGÍTIMOS */

test("Comprovantes: preservar formatos permitidos", async ({ page }) => {

    const dados = await prepararDados(page, modulos[0]);

    const tipos = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    for (const tipo of tipos) {

        const comprovante = {
            nome: "arquivo-sintetico",
            tipo,
            dados: `data:${tipo};base64,QUJD`
        };

        const registro = await page.evaluate(
            ({ dados, comprovante }) =>
                window.CheckData.adicionar("financeiro", {
                    ...dados,
                    pago: true,
                    comprovante
                }),
            { dados, comprovante }
        );

        expect(registro.comprovante)
            .toEqual(comprovante);

    }

    await page.reload();

    const registros = await page.evaluate(() =>
        window.CheckData.listar("financeiro")
    );

    expect(registros).toHaveLength(4);

});

/* FORMATO INVÁLIDO */

test("Comprovantes: rejeitar formato inválido", async ({ page }) => {

    const resultado = await testarComprovante(page, {
        nome: "arquivo.pdf",
        tipo: "application/pdf",
        dados: "conteudo-invalido"
    });

    expect(resultado).toEqual({
        cadastroRejeitado: true,
        edicaoRejeitada: true,
        armazenamentoIntacto: true
    });

});

/* INVESTIGAR POSSÍVEIS LACUNAS */

const lacunas = [
    {
        nome: "tipo HTML não permitido",
        comprovante: {
            nome: "arquivo.html",
            tipo: "text/html",
            dados: "data:text/html;base64,QUJD"
        }
    },
    {
        nome: "tipo MIME divergente",
        comprovante: {
            nome: "arquivo.pdf",
            tipo: "application/pdf",
            dados: "data:text/plain;base64,QUJD"
        }
    },
    {
        nome: "conteúdo Base64 inválido",
        comprovante: {
            nome: "arquivo.pdf",
            tipo: "application/pdf",
            dados: "data:application/pdf;base64,%%%%"
        }
    }
];

for (const caso of lacunas) {

    test(`Lacuna: ${caso.nome}`, async ({ page }) => {

        const resultado = await testarComprovante(
            page,
            caso.comprovante
        );

        expect(resultado).toEqual({
            cadastroRejeitado: true,
            edicaoRejeitada: true,
            armazenamentoIntacto: true
        });

    });

}