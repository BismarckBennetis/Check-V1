const { test, expect } = require("@playwright/test");

const REGISTROS_INICIAIS = 20;
const REPETICOES = 10;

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

/* DIAGNÓSTICO DE DESEMPENHO */

test("Armazenamento: eficiência das operações", async ({
    page
}, testInfo) => {

    test.setTimeout(120000);

    await page.goto("/");

    const resultado = await page.evaluate(
        async ({ modulos, quantidade, repeticoes }) => {

            const api = window.CheckData;

            const data = window.CheckClock
                .obterEstado().dataLocal;

            const resultados = [];
            const registrosEsperados = {};

            function criarDados(modulo, titulo) {

                return {
                    ...modulo.dados,
                    titulo,
                    descricao: "Registro sintético de desempenho",

                    ...(modulo.id === "estudo"
                        ? { dataInicio: data }
                        : { data })
                };

            }

            /* PREPARAR BASE SINTÉTICA */

            for (const modulo of modulos) {

                for (let i = 0; i < quantidade; i++) {

                    api.adicionar(
                        modulo.id,
                        criarDados(modulo, `Registro ${i + 1}`)
                    );

                }

            }

            /* CALCULAR ESTATÍSTICAS */

            function estatisticas(valores) {

                const ordenados = [...valores]
                    .sort((a, b) => a - b);

                const meio = Math.floor(
                    ordenados.length / 2
                );

                const mediana = ordenados.length % 2
                    ? ordenados[meio]
                    : (
                        ordenados[meio - 1] +
                        ordenados[meio]
                    ) / 2;

                const arredondar = valor =>
                    Number(valor.toFixed(3));

                return {
                    Mediana_ms: arredondar(mediana),

                    P95_ms: arredondar(
                        ordenados[
                            Math.ceil(ordenados.length * 0.95) - 1
                        ]
                    ),

                    Maximo_ms: arredondar(
                        Math.max(...ordenados)
                    )
                };

            }

            /* MEDIR UMA OPERAÇÃO */

            function medir(amostras, operacao) {

                const inicio = performance.now();

                const retorno = operacao();

                amostras.push(
                    performance.now() - inicio
                );

                return retorno;

            }

            /* EXECUTAR MEDIÇÕES */

            for (const modulo of modulos) {

                const id = modulo.id;

                const amostras = {
                    Leitura: [],
                    Cadastro: [],
                    Edicao: [],
                    Exclusao: []
                };

                const antes = api.listar(id);

                for (let i = 0; i < repeticoes; i++) {

                    await new Promise(resolve =>
                        requestAnimationFrame(resolve)
                    );

                    medir(amostras.Leitura, () =>
                        api.listar(id)
                    );

                    const novo = medir(
                        amostras.Cadastro,
                        () => api.adicionar(
                            id,
                            criarDados(modulo, `Temporário ${i}`)
                        )
                    );

                    medir(amostras.Edicao, () =>
                        api.atualizar(id, novo.id, {
                            titulo: `Editado ${i}`
                        })
                    );

                    medir(amostras.Exclusao, () =>
                        api.remover(id, novo.id)
                    );

                }

                const depois = api.listar(id);

                if (
                    JSON.stringify(antes) !==
                    JSON.stringify(depois)
                ) {
                    throw new Error(
                        "Registros originais alterados: " + id
                    );
                }

                registrosEsperados[id] = depois;

                const conteudo = localStorage.getItem(
                    "check:dados:" + id
                );

                const tamanho = new TextEncoder()
                    .encode(conteudo).length;

                for (const [operacao, valores]
                    of Object.entries(amostras)) {

                    resultados.push({
                        Modulo: id,
                        Operacao: operacao,
                        Amostras: valores.length,
                        ...estatisticas(valores)
                    });

                }

                resultados.push({
                    Modulo: id,
                    Operacao: "Armazenamento",
                    Registros: depois.length,
                    Dados_KiB: Number(
                        (tamanho / 1024).toFixed(3)
                    )
                });

            }

            return {
                resultados,
                registrosEsperados
            };

        },
        {
            modulos,
            quantidade: REGISTROS_INICIAIS,
            repeticoes: REPETICOES
        }
    );

    /* CONFIRMAR PERSISTÊNCIA */

    await page.reload();

    const persistidos = await page.evaluate(ids => {

        return Object.fromEntries(
            ids.map(id => [
                id,
                window.CheckData.listar(id)
            ])
        );

    }, modulos.map(modulo => modulo.id));

    expect(persistidos)
        .toEqual(resultado.registrosEsperados);

    for (const registros of Object.values(persistidos)) {

        expect(registros)
            .toHaveLength(REGISTROS_INICIAIS);

    }

    /* APRESENTAR RESULTADOS */

    console.log(
        "\nARMAZENAMENTO — " + testInfo.project.name
    );

    console.table(
        resultado.resultados.filter(
            item => item.Operacao !== "Armazenamento"
        )
    );

    console.log("\nESPAÇO OCUPADO:");

    console.table(
        resultado.resultados.filter(
            item => item.Operacao === "Armazenamento"
        )
    );

    await testInfo.attach("armazenamento-desempenho.json", {
        body: JSON.stringify({
            projeto: testInfo.project.name,
            resultados: resultado.resultados
        }, null, 2),

        contentType: "application/json"
    });

});