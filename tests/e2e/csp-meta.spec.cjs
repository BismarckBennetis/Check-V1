const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

/* HASHES FIXOS HOMOLOGADOS */

const HASHES = [
    "sha256-JQ1Rdno1iCOW0iN2zLKi0yJx2MlQgdQao2JZ1r6C/80=",
    "sha256-VBRfO8eProd6l2jrk8EHsbp0A29DFBDMj0Bjq7xlezg="
];

/* POLÍTICA COMPATÍVEL COM META TAG */

const CSP = [
    "default-src 'self'",

    `script-src 'self' ${HASHES.map(
        hash => `'${hash}'`
    ).join(" ")}`,

    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"

].join("; ");

/* HTML ORIGINAL */

const html = fs.readFileSync(
    path.resolve(__dirname, "../../index.html"),
    "utf8"
).replace(/\r\n?/g, "\n");

/* SIMULAR META TAG SEM ALTERAR O INDEX */

const htmlSemCSP = html.replace(
    /<meta\b[^>]*\bhttp-equiv\s*=\s*["']Content-Security-Policy["'][^>]*>/gi,
    ""
);

/* PAINÉIS MOBILE */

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

/* CAPTURAR OS CINCO PAINÉIS */

async function capturarPaineis(page) {

    const imagens = {};

    await page.evaluate(async () => {

        await document.fonts.ready;

    });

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

        await expect.poll(async () =>

            painel.evaluate(elemento =>
                Number(getComputedStyle(elemento).opacity)
            )

        ).toBeGreaterThan(0.98);

        imagens[modulo.nome] = await page.screenshot({
            animations: "disabled",
            caret: "hide",
            scale: "css"
        });

    }

    return imagens;

}

/* VERIFICAR FONTES */

async function verificarFontes(page) {

    return page.evaluate(async () => {

        const resultado = {};

        for (const nome of [
            "Sora",
            "Nunito Sans",
            "Poppins"
        ]) {

            const fontes = await document.fonts.load(
                `600 16px "${nome}"`,
                "Check.ing Financeiro"
            );

            resultado[nome] = fontes.length > 0 &&
                fontes.every(fonte =>
                    fonte.status === "loaded"
                );

        }

        return resultado;

    });

}

/* HOMOLOGAÇÃO VISUAL */

test("CSP meta: preservar aparência e bloquear scripts", async ({
    page
}, testInfo) => {

    test.setTimeout(90000);

    /* CONFERIR HASHES FIXOS */

    const hashesAtuais = Array.from(
        html.matchAll(
            /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
        )
    ).filter(item => !/\bsrc\s*=/i.test(item[1]))
     .map(item =>

        "sha256-" + crypto
            .createHash("sha256")
            .update(item[2], "utf8")
            .digest("base64")

    );

    expect(hashesAtuais).toEqual(HASHES);

    expect(htmlSemCSP).not.toBe(html);

    /* FIXAR DATA PARA COMPARAÇÃO VISUAL */

    await page.clock.setFixedTime(
        new Date("2026-12-12T12:00:00-04:00")
    );

    await page.addInitScript(() => {

        window.__violacoesMeta = [];

        document.addEventListener(
            "securitypolicyviolation",
            evento => {

                window.__violacoesMeta.push({
                    diretiva: evento.effectiveDirective,
                    recurso: evento.blockedURI,
                    modo: evento.disposition
                });

            }
        );

    });

    /* CAPTURAR VERSÃO SEM CSP */

await page.route(
    "http://127.0.0.1:4173/",
    async route => {

        await route.fulfill({
            status: 200,
            contentType: "text/html; charset=utf-8",
            body: htmlSemCSP
        });

    }
);

const resposta = await page.goto("/");

    expect(
        resposta.headers()["content-security-policy"]
    ).toBeUndefined();

    const fontesAntes = await verificarFontes(page);

    expect(fontesAntes).toEqual({
        "Sora": true,
        "Nunito Sans": true,
        "Poppins": true
    });

    const antes = await capturarPaineis(page);

    /* REINICIAR SOMENTE O AMBIENTE SINTÉTICO */

    await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
    });

    /* UTILIZAR A CSP DEFINITIVA DO HTML */

await page.unroute(
    "http://127.0.0.1:4173/"
);

await page.goto("/");

    await expect(
        page.locator(
            'meta[http-equiv="Content-Security-Policy"]'
        )
    ).toHaveAttribute("content", CSP);

    /* CAPTURAR VERSÃO COM CSP */

    const fontesDepois = await verificarFontes(page);

    expect(fontesDepois).toEqual(fontesAntes);

    const depois = await capturarPaineis(page);

    /* COMPARAÇÃO VISUAL */

    for (const modulo of modulos) {

        const iguais = antes[modulo.nome]
            .equals(depois[modulo.nome]);

        console.log(
            modulo.nome + ": " +
            (iguais ? "Visual preservado" : "Diferença visual")
        );

        if (!iguais) {

            await testInfo.attach(
                modulo.nome + "-antes",
                {
                    body: antes[modulo.nome],
                    contentType: "image/png"
                }
            );

            await testInfo.attach(
                modulo.nome + "-depois",
                {
                    body: depois[modulo.nome],
                    contentType: "image/png"
                }
            );

        }

        expect.soft(
            iguais,
            "Comparação visual: " + modulo.nome
        ).toBe(true);

    }

    /* CONFERIR AUSÊNCIA DE VIOLAÇÕES LEGÍTIMAS */

    const violacoes = await page.evaluate(() =>
        window.__violacoesMeta
    );

    expect(violacoes).toEqual([]);

    /* CONFIRMAR BLOQUEIO REAL */

    await page.evaluate(() => {

        window.__testeMeta = 0;

        const script = document.createElement("script");

        script.textContent =
            "window.__testeMeta = 1;";

        document.body.appendChild(script);

        script.remove();

    });

    await expect.poll(async () =>

        page.evaluate(() =>

            window.__violacoesMeta.some(evento =>

                evento.modo === "enforce" &&
                evento.recurso === "inline" &&
                evento.diretiva.startsWith("script-src")

            )

        )

    ).toBe(true);

    expect(
        await page.evaluate(() => window.__testeMeta)
    ).toBe(0);

});