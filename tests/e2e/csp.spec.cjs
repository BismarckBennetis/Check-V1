const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

/* CALCULAR HASHES DOS SCRIPTS INLINE EXISTENTES */

const html = fs.readFileSync(
    path.resolve(__dirname, "../../index.html"),
    "utf8"
).replace(/\r\n?/g, "\n");

const scriptsInline = Array.from(
    html.matchAll(
        /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
    )
).filter(item => !/\bsrc\s*=/i.test(item[1]));

const hashes = scriptsInline.map(item => {

    const hash = crypto
        .createHash("sha256")
        .update(item[2], "utf8")
        .digest("base64");

    return `'sha256-${hash}'`;

});

/* POLÍTICA EXPERIMENTAL */

const CSP = [
    "default-src 'self'",

    `script-src 'self' ${hashes.join(" ")}`,

    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",

    "font-src 'self' https://fonts.gstatic.com",

    "img-src 'self' data:",

    "connect-src 'self'",

    "object-src 'none'",

    "frame-src 'none'",

    "base-uri 'self'",

    "form-action 'self'",

    "report-uri /__csp-relatorio"

].join("; ");

/* ATIVAR MONITORAMENTO ISOLADO */

test.beforeEach(async ({ page }, testInfo) => {

    const modoAtivo =
        testInfo.title.startsWith("CSP ativa:");

    const cabecalhoCSP = modoAtivo
        ? "content-security-policy"
        : "content-security-policy-report-only";
    expect(scriptsInline).toHaveLength(2);

    await page.addInitScript(() => {

        window.__violacoesCSP = [];

        document.addEventListener(
            "securitypolicyviolation",
            evento => {

                window.__violacoesCSP.push({
                    diretiva: evento.effectiveDirective,
                    recurso: evento.blockedURI,
                    modo: evento.disposition,
                    linha: evento.lineNumber
                });

            }
        );

    });

    /* RECEBER RELATÓRIOS SEM ENVIO EXTERNO */

    await page.route(
        "**/__csp-relatorio",
        async route => {

            await route.fulfill({
                status: 204,
                body: ""
            });

        }
    );

    /* APLICAR CSP SOMENTE AO DOCUMENTO DE TESTE */

    await page.route(
        /^http:\/\/127\.0\.0\.1:4173\/(?:index\.html)?(?:\?.*)?$/,
        async route => {

            if (route.request().resourceType() !== "document") {
                return route.continue();
            }

            const resposta = await route.fetch();

const headers = {
    ...resposta.headers(),
    [cabecalhoCSP]: CSP
};

/* PRESERVAR O MODO DE MONITORAMENTO */

if (!modoAtivo) {

    const htmlMonitoramento = (
        await resposta.text()
    ).replace(
        /<meta\b[^>]*\bhttp-equiv\s*=\s*["']Content-Security-Policy["'][^>]*>/gi,
        ""
    );

    delete headers["content-security-policy"];
    delete headers["content-length"];
    delete headers["content-encoding"];

    await route.fulfill({
        response: resposta,
        headers,
        body: htmlMonitoramento
    });

    return;
}

/* PRESERVAR A CSP ATIVA */

await route.fulfill({
    response: resposta,
    headers
});

        }
    );

});

/* TESTE 1 — COMPATIBILIDADE COM O APLICATIVO */

test("CSP: monitorar funcionalidades existentes", async ({ page }) => {

    await page.goto("/");

    const modulos = [
        {
            nome: "Financeiro",
            seletor: ".card-financeiro"
        },
        {
            nome: "Estudo",
            seletor: ".card-estudo"
        },
        {
            nome: "Rotina",
            seletor: "#painel-rotina"
        },
        {
            nome: "Compromisso",
            seletor: "#painel-compromisso"
        },
        {
            nome: "Lembrete",
            seletor: "#painel-lembrete"
        }
    ];

    for (const modulo of modulos) {

        await page.locator(
            "#navegacao-global .botao-menu"
        ).filter({
            hasText: modulo.nome
        }).click();

        await expect(
            page.locator(modulo.seletor)
        ).toBeVisible();

    }

    await page.locator(
        "#painel-lembrete .botao-detalhes"
    ).click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    const antes = await page.evaluate(() =>
        window.__violacoesCSP
    );

    await page.reload();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    const depois = await page.evaluate(() =>
        window.__violacoesCSP
    );

    const violacoes = [...antes, ...depois];

    console.log(
        "Violações CSP:",
        JSON.stringify(violacoes, null, 2)
    );

    expect(violacoes).toEqual([]);

});

/* TESTE 2 — CONFIRMAR QUE O MONITORAMENTO FUNCIONA */

test("CSP: detectar script inline não autorizado", async ({ page }) => {

    await page.goto("/");

    await page.evaluate(() => {

        window.__testeCSP = 0;

        const script = document.createElement("script");

        script.textContent =
            "window.__testeCSP = 1;";

        document.body.appendChild(script);

        script.remove();

    });

    /* REPORT-ONLY NÃO DEVE BLOQUEAR O TESTE */

    expect(
        await page.evaluate(() => window.__testeCSP)
    ).toBe(1);

    /* MAS DEVE REGISTRAR A VIOLAÇÃO */

    await expect.poll(async () => {

        return page.evaluate(() =>

            window.__violacoesCSP.some(evento =>

                evento.modo === "report" &&

                evento.recurso === "inline" &&

                evento.diretiva.startsWith("script-src")

            )

        );

    }).toBe(true);

});

/* CSP ATIVA — COMPATIBILIDADE FUNCIONAL */

test("CSP ativa: preservar funcionalidades", async ({ page, request }) => {

    if (process.env.CHECK_TEST_CSP === "1") {

        const respostaServidor = await request.get("/");

        expect(
            respostaServidor.headers()["content-security-policy"]
        ).toBe(CSP);

    }

    const resposta = await page.goto("/");

    expect(
        resposta.headers()["content-security-policy"]
    ).toBe(CSP);

    const modulos = [
        {
            id: "financeiro",
            nome: "Financeiro",
            seletor: ".card-financeiro"
        },
        {
            id: "estudo",
            nome: "Estudo",
            seletor: ".card-estudo"
        },
        {
            id: "rotina",
            nome: "Rotina",
            seletor: "#painel-rotina"
        },
        {
            id: "compromisso",
            nome: "Compromisso",
            seletor: "#painel-compromisso"
        },
        {
            id: "lembrete",
            nome: "Lembrete",
            seletor: "#painel-lembrete"
        }
    ];

    /* VERIFICAR INICIALIZAÇÃO DO NÚCLEO */

    expect(
        await page.evaluate(() =>
            typeof window.CheckData?.listar
        )
    ).toBe("function");

    expect(
        await page.evaluate(() =>
            typeof window.CheckClock?.obterEstado
        )
    ).toBe("function");

    /* VERIFICAR NAVEGAÇÃO ENTRE OS PAINÉIS */

    for (const modulo of modulos) {

        await page.locator(
            "#navegacao-global .botao-menu"
        ).filter({
            hasText: modulo.nome
        }).click();

        const painel = page.locator(
            `.grade-cards > ${modulo.seletor}`
        );

        await expect(painel).toBeVisible();

        await expect.poll(async () => {

            return painel.evaluate(elemento => {

                const atual =
                    elemento.getBoundingClientRect();

                const pai =
                    elemento.parentElement
                        .getBoundingClientRect();

                return Math.abs(
                    atual.left - pai.left
                );

            });

        }).toBeLessThan(5);

    }

    /* VERIFICAR FONTES */

    await page.evaluate(async () => {

        await document.fonts.ready;

    });

    /* ABRIR MEUS PLANOS */

    await page.locator(
        "#painel-lembrete .botao-detalhes"
    ).click();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    const antes = await page.evaluate(() =>
        window.__violacoesCSP
    );

    /* VERIFICAR RESTAURAÇÃO APÓS RECARREGAMENTO */

    await page.reload();

    await expect(
        page.locator("#pagina-meus-planos")
    ).toBeVisible();

    await expect(
        page.locator(
            '.meus-planos-painel[data-painel="lembrete"]'
        )
    ).toBeVisible();

    await page.evaluate(async () => {

        await document.fonts.ready;

    });

    const depois = await page.evaluate(() =>
        window.__violacoesCSP
    );

    const violacoes = [...antes, ...depois];

    console.log(
        "Violações CSP ativa:",
        JSON.stringify(violacoes, null, 2)
    );

    expect(violacoes).toEqual([]);

});

/* CSP ATIVA — BLOQUEIO REAL DE SCRIPT */

test("CSP ativa: bloquear script não autorizado", async ({ page }) => {

    await page.goto("/");

    await page.evaluate(() => {

        window.__testeCSP = 0;

        const script = document.createElement("script");

        script.textContent =
            "window.__testeCSP = 1;";

        document.body.appendChild(script);

        script.remove();

    });

    /* CONFIRMAR BLOQUEIO REGISTRADO PELO NAVEGADOR */

    await expect.poll(async () => {

        return page.evaluate(() =>

            window.__violacoesCSP.some(evento =>

                evento.modo === "enforce" &&

                evento.recurso === "inline" &&

                evento.diretiva.startsWith("script-src")

            )

        );

    }).toBe(true);

    /* CONFIRMAR QUE O SCRIPT NÃO FOI EXECUTADO */

    expect(
        await page.evaluate(() => window.__testeCSP)
    ).toBe(0);

    /* CONFIRMAR QUE O APLICATIVO CONTINUA FUNCIONANDO */

    expect(
        await page.evaluate(() =>
            typeof window.CheckData?.listar
        )
    ).toBe("function");

    await expect(
        page.locator("#navegacao-global")
    ).toBeVisible();

});