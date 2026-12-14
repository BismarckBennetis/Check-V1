const { test, expect } = require("@playwright/test");

/* CONFIGURAÇÃO DOS MÓDULOS */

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

/* ABRIR PAINEL */

async function abrirPainel(page, modulo) {

    await page.locator(
        "#navegacao-global .botao-menu"
    ).filter({
        hasText: modulo.nome
    }).click();

    await expect.poll(() =>
        page.locator(modulo.seletor).evaluate(el => {

            const atual = el.getBoundingClientRect();

            const pai = el.parentElement
                .getBoundingClientRect();

            return (
                Math.abs(atual.left - pai.left) < 5 &&
                Number(getComputedStyle(el).opacity) > 0.98
            );

        })
    ).toBe(true);

}

/* DIAGNÓSTICO DE RENDERIZAÇÃO */

test("Renderização: atualizações dos módulos", async ({
    page
}, testInfo) => {

    test.setTimeout(120000);

    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00-04:00"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    await page.evaluate(() => document.fonts.ready);

    /* PREPARAR REGISTROS SINTÉTICOS */

    const registros = await page.evaluate(modulos => {

        const api = window.CheckData;
        const data = window.CheckClock
            .obterEstado().dataLocal;

        const registros = {};

        for (const modulo of modulos) {

            for (let i = 0; i < 20; i++) {

                const registro = api.adicionar(
                    modulo.id,
                    {
                        ...modulo.dados,
                        titulo: `Renderização ${i + 1}`,
                        descricao: "Registro sintético",

                        ...(modulo.id === "estudo"
                            ? { dataInicio: data }
                            : { data })
                    }
                );

                registros[modulo.id] = registro.id;

            }

        }

        return registros;

    }, modulos);

    const resultados = [];
    const distribuicao = [];

    /* MEDIR DISTRIBUIÇÃO DOS ELEMENTOS */

    const estrutura = await page.evaluate(modulos => {

        return modulos.map(modulo => {

            const painel = document.querySelector(
                modulo.seletor
            );

            const detalhes = document.querySelector(
                `.meus-planos-painel[data-painel="${modulo.id}"]`
            );

            return {
                Modulo: modulo.id,

                Painel: painel
                    ? painel.querySelectorAll("*").length + 1
                    : 0,

                Detalhes: detalhes
                    ? detalhes.querySelectorAll("*").length + 1
                    : 0
            };

        });

    }, modulos);

    distribuicao.push(...estrutura);

    /* AVALIAR PAINÉIS ATIVOS E INATIVOS */

    for (const modulo of modulos) {

        for (const ativo of [true, false]) {

            const painelVisivel = ativo
                ? modulo
                : modulos.find(item => item.id !== modulo.id);

            await abrirPainel(page, painelVisivel);

            await page.evaluate(() => new Promise(resolve =>
                requestAnimationFrame(() => requestAnimationFrame(resolve))));

            const resultado = await page.evaluate(
                async ({ modulos, id, registroId, ativo }) => {

                    const observadores = [];

                    for (const modulo of modulos) {

                        const alvos = [
                            {
                                area: "Principal",
                                elemento: document.querySelector(
                                    modulo.seletor
                                )
                            },
                            {
                                area: "Detalhes",
                                elemento: document.querySelector(
                                    `.meus-planos-painel[data-painel="${modulo.id}"]`
                                )
                            }
                        ];

                        for (const alvo of alvos) {

                            if (!alvo.elemento) continue;

                            const dados = {
                                Modulo: modulo.id,
                                Area: alvo.area,
                                Adicionados: 0,
                                Removidos: 0,
                                Atributos: 0,
                                Textos: 0
                            };
                            dados.NosAntes = alvo.elemento.querySelectorAll("*").length;

                            function contabilizar(mudancas) {

                                for (const mudanca of mudancas) {

                                    dados.Adicionados +=
                                        mudanca.addedNodes.length;

                                    dados.Removidos +=
                                        mudanca.removedNodes.length;

                                    if (mudanca.type === "attributes") {
                                        dados.Atributos++;
                                    }

                                    if (mudanca.type === "characterData") {
                                        dados.Textos++;
                                    }

                                }

                            }

                            const observer = new MutationObserver(
                                contabilizar
                            );

                            observer.observe(alvo.elemento, {
                                subtree: true,
                                childList: true,
                                attributes: true,
                                characterData: true
                            });

                            observadores.push({
                                observer,
                                dados,
                                contabilizar,
                                elemento: alvo.elemento
                            });

                        }

                    }

                    try {

                        const inicio = performance.now();

                        const atualizado = window.CheckData.atualizar(
                            id,
                            registroId,
                            {
                                titulo: ativo
                                    ? "Atualização ativa"
                                    : "Atualização inativa"
                            }
                        );

                        const tempo = performance.now() - inicio;

                        await new Promise(resolve =>
                            requestAnimationFrame(() =>
                                requestAnimationFrame(resolve)
                            )
                        );

                        const alteracoes = observadores.map(item => {

                            item.contabilizar(
                                item.observer.takeRecords()
                            );

                            item.dados.NosDepois = item.elemento.querySelectorAll("*").length;
                            return item.dados;

                        });

                        return {
                            ModuloEditado: id,
                            Estado: ativo ? "Ativo" : "Inativo",
                            Tempo_ms: Number(tempo.toFixed(3)),
                            Titulo: atualizado.titulo,
                            Alteracoes: alteracoes
                        };

                    } finally {

                        for (const item of observadores) {
                            item.observer.disconnect();
                        }

                    }

                },
                {
                    modulos,
                    id: modulo.id,
                    registroId: registros[modulo.id],
                    ativo
                }
            );

            resultados.push(resultado);

        }

    }

    /* APRESENTAR RESULTADOS */

    console.log(
        "\nDISTRIBUIÇÃO DOM — " +
        testInfo.project.name
    );

    console.table(distribuicao);

    console.log("\nRESUMO DAS ATUALIZAÇÕES:");

    console.table(resultados.map(resultado => {

        const somar = (itens, chave) =>
            itens.reduce((total, item) =>
                total + item[chave], 0
            );

        const proprio = resultado.Alteracoes.filter(
            item => item.Modulo === resultado.ModuloEditado
        );

        const outros = resultado.Alteracoes.filter(
            item => item.Modulo !== resultado.ModuloEditado
        );

        return {
            Modulo: resultado.ModuloEditado,
            Estado: resultado.Estado,
            Tempo_ms: resultado.Tempo_ms,

            NosAdicionados: somar(proprio, "Adicionados"),
            NosRemovidos: somar(proprio, "Removidos"),

            OutrosAdicionados: somar(outros, "Adicionados"),
            OutrosRemovidos: somar(outros, "Removidos"),
            OutrosAtributos: somar(outros, "Atributos"),
            OutrosTextos: somar(outros, "Textos")
        };

    }));

    await testInfo.attach("renderizacao.json", {
        body: JSON.stringify({
            projeto: testInfo.project.name,
            distribuicao,
            resultados
        }, null, 2),

        contentType: "application/json"
    });

    expect(resultados).toHaveLength(10);

    for (const resultado of resultados) {

        expect(resultado.Titulo).toBe(
            resultado.Estado === "Ativo"
                ? "Atualização ativa"
                : "Atualização inativa"
        );
        for (const alteracao of resultado.Alteracoes) {
            expect.soft(alteracao.NosDepois, "Cardinalidade equivalente apos editar somente o titulo").toBe(alteracao.NosAntes);
            expect.soft(alteracao.Adicionados, "Reconstrucao legitima deve remover a mesma quantidade de nos").toBe(alteracao.Removidos);
            if (alteracao.Modulo !== resultado.ModuloEditado) {
                expect.soft(alteracao.Adicionados + alteracao.Removidos + alteracao.Atributos + alteracao.Textos,
                    "Edicao isolada nao deve alterar outro modulo; referencia historica zero").toBe(0);
            }
        }

    }

});
