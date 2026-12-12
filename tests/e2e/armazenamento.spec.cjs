const { test, expect } = require("@playwright/test");

/* CONFIGURAÇÃO DOS MÓDULOS */

const modulos = [
    {
        id: "financeiro",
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
        dados: {
            horario: "09:00",
            concluida: false
        }
    },
    {
        id: "compromisso",
        dados: {
            horario: "14:30",
            concluido: false,
            prioritario: false
        }
    },
    {
        id: "lembrete",
        dados: {
            horario: "15:30",
            concluido: false
        }
    }
];

/* PREPARAR AMBIENTE SINTÉTICO */

async function preparar(page) {

    await page.goto("/");

    return page.evaluate(modulos => {

        const data = window.CheckClock
            .obterEstado().dataLocal;

        const resultado = {};

        for (const modulo of modulos) {

            const dados = {
                titulo: "Armazenamento E2E",
                descricao: "Registro sintético",
                ...modulo.dados,

                ...(modulo.id === "estudo"
                    ? { dataInicio: data }
                    : { data })
            };

            const registro = window.CheckData.adicionar(
                modulo.id,
                dados
            );

            resultado[modulo.id] = {
                dados,
                registro,
                backup: localStorage.getItem(
                    "check:dados:" + modulo.id
                )
            };

        }

        return resultado;

    }, modulos);

}

/* TESTES DOS CINCO MÓDULOS */

for (const modulo of modulos) {

    /* TESTE A — CORRUPÇÃO E RECUPERAÇÃO */

    test(`Armazenamento: corrupção - ${modulo.id}`, async ({ page }) => {

        const originais = await preparar(page);

        const resultado = await page.evaluate(
            ({ id, originais }) => {

                const api = window.CheckData;
                const chave = "check:dados:" + id;
                const original = originais[id];

                const envelope = JSON.parse(
                    original.backup
                );

                const casos = [
                    {
                        nome: "JSON corrompido",
                        conteudo: "{JSON_INVALIDO"
                    },
                    {
                        nome: "Versão incompatível",
                        conteudo: JSON.stringify({
                            ...envelope,
                            versaoEsquema: 999
                        })
                    },
                    {
                        nome: "Identificadores duplicados",
                        conteudo: JSON.stringify({
                            ...envelope,
                            registros: [
                                original.registro,
                                original.registro
                            ]
                        })
                    }
                ];

                function rejeitou(operacao) {

                    try {
                        operacao();
                        return false;
                    } catch (erro) {
                        return true;
                    }

                }

                return casos.map(caso => {

                    localStorage.setItem(
                        chave,
                        caso.conteudo
                    );

                    const leitura = rejeitou(() =>
                        api.listar(id)
                    );

                    const cadastro = rejeitou(() =>
                        api.adicionar(id, original.dados)
                    );

                    const edicao = rejeitou(() =>
                        api.atualizar(
                            id,
                            original.registro.id,
                            { titulo: "Alteração indevida" }
                        )
                    );

                    const exclusao = rejeitou(() =>
                        api.remover(
                            id,
                            original.registro.id
                        )
                    );

                    const preservado =
                        localStorage.getItem(chave) ===
                        caso.conteudo;

                    const isolamento = Object.keys(originais)
                        .filter(outro => outro !== id)
                        .every(outro =>

                            localStorage.getItem(
                                "check:dados:" + outro
                            ) === originais[outro].backup &&

                            api.listar(outro).length === 1

                        );

                    localStorage.setItem(
                        chave,
                        original.backup
                    );

                    return {
                        nome: caso.nome,
                        leitura,
                        cadastro,
                        edicao,
                        exclusao,
                        preservado,
                        isolamento
                    };

                });

            },
            { id: modulo.id, originais }
        );

        for (const caso of resultado) {

            expect(caso, caso.nome).toEqual({
                nome: caso.nome,
                leitura: true,
                cadastro: true,
                edicao: true,
                exclusao: true,
                preservado: true,
                isolamento: true
            });

        }

        /* CONFIRMAR RECUPERAÇÃO */

        await page.reload();

        for (const id of Object.keys(originais)) {

            const registros = await page.evaluate(id =>
                window.CheckData.listar(id),
                id
            );

            expect(registros).toEqual([
                originais[id].registro
            ]);

        }

    });

    /* TESTE B — FALTA DE ESPAÇO */

    test(`Armazenamento: quota excedida - ${modulo.id}`, async ({ page }) => {

        const originais = await preparar(page);

        const resultado = await page.evaluate(
            ({ id, originais }) => {

                const api = window.CheckData;
                const chave = "check:dados:" + id;
                const original = originais[id];

                const setItemOriginal =
                    Storage.prototype.setItem;

                let eventos = 0;

                function registrarEvento(evento) {

                    if (evento.detail?.modulo === id) {
                        eventos++;
                    }

                }

                window.addEventListener(
                    "check:dados-alterados",
                    registrarEvento
                );

                /* SIMULAR ARMAZENAMENTO CHEIO */

                Storage.prototype.setItem = function (
                    nome,
                    valor
                ) {

                    if (
                        this === window.localStorage &&
                        nome === chave
                    ) {
                        throw new DOMException(
                            "Quota excedida",
                            "QuotaExceededError"
                        );
                    }

                    return setItemOriginal.call(
                        this,
                        nome,
                        valor
                    );

                };

                function rejeitou(operacao) {

                    try {
                        operacao();
                        return false;
                    } catch (erro) {

                        return erro.message.includes(
                            "Não foi possível salvar"
                        );

                    }

                }

                try {

                    const cadastro = rejeitou(() =>
                        api.adicionar(id, original.dados)
                    );

                    const edicao = rejeitou(() =>
                        api.atualizar(
                            id,
                            original.registro.id,
                            { titulo: "Alteração E2E" }
                        )
                    );

                    const exclusao = rejeitou(() =>
                        api.remover(
                            id,
                            original.registro.id
                        )
                    );

                    const dadosPreservados =
                        Object.keys(originais).every(outro =>

                            localStorage.getItem(
                                "check:dados:" + outro
                            ) === originais[outro].backup

                        );

                    return {
                        cadastro,
                        edicao,
                        exclusao,
                        dadosPreservados,
                        eventos
                    };

                } finally {

                    Storage.prototype.setItem =
                        setItemOriginal;

                    window.removeEventListener(
                        "check:dados-alterados",
                        registrarEvento
                    );

                }

            },
            { id: modulo.id, originais }
        );

        expect(resultado).toEqual({
            cadastro: true,
            edicao: true,
            exclusao: true,
            dadosPreservados: true,
            eventos: 0
        });

        /* CONFIRMAR QUE VOLTA A SALVAR NORMALMENTE */

        const atualizado = await page.evaluate(
            ({ id, registroId }) =>

                window.CheckData.atualizar(
                    id,
                    registroId,
                    { titulo: "Armazenamento recuperado" }
                ),

            {
                id: modulo.id,
                registroId: originais[modulo.id].registro.id
            }
        );

        expect(atualizado.titulo)
            .toBe("Armazenamento recuperado");

        await page.reload();

        const registros = await page.evaluate(id =>
            window.CheckData.listar(id),
            modulo.id
        );

        expect(registros).toEqual([atualizado]);

    });

}