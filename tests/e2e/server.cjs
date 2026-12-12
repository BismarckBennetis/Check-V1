const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

/* CONFIGURAÇÃO DO SERVIDOR */

const ROOT = path.resolve(__dirname, "../..");
/* CSP EXPERIMENTAL — EXCLUSIVA DOS TESTES */

const htmlCSP = require("node:fs").readFileSync(
    path.resolve(ROOT, "index.html"),
    "utf8"
).replace(/\r\n?/g, "\n");

const hashesCSP = Array.from(
    htmlCSP.matchAll(
        /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
    )
).filter(item => !/\bsrc\s*=/i.test(item[1]))
 .map(item => {

    const hash = require("node:crypto")
        .createHash("sha256")
        .update(item[2], "utf8")
        .digest("base64");

    return `'sha256-${hash}'`;

});

const CSP_REGRESSAO = [
    "default-src 'self'",
    `script-src 'self' ${hashesCSP.join(" ")}`,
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
const HOST = "127.0.0.1";
const PORT = 4173;

/* TIPOS DE ARQUIVOS PERMITIDOS */

const tipos = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2"
};

/* SERVIDOR LOCAL DE TESTES */

const servidor = http.createServer((req, res) => {
    try {
        if (req.method !== "GET" && req.method !== "HEAD") {
            res.writeHead(405);
            return res.end();
        }

        const url = new URL(req.url, `http://${HOST}:${PORT}`);
        const rota = decodeURIComponent(url.pathname);

        const arquivo = path.resolve(
            ROOT,
            "." + (rota === "/" ? "/index.html" : rota)
        );

        const relativo = path.relative(ROOT, arquivo);

        if (
            relativo.startsWith("..") ||
            path.isAbsolute(relativo) ||
            relativo.split(path.sep).some(
                parte => parte.startsWith(".") ||
                    ["node_modules", "tests", "test-results",
                     "playwright-report"].includes(parte)
            )
        ) {
            res.writeHead(403);
            return res.end("Acesso negado");
        }

        const tipo = tipos[path.extname(arquivo).toLowerCase()];

        if (!tipo || !fs.existsSync(arquivo) ||
            !fs.statSync(arquivo).isFile()) {
            res.writeHead(404);
            return res.end("Arquivo não encontrado");
        }

        res.writeHead(200, {
            "Content-Type": tipo,
            "Cache-Control": "no-store",
            ...(process.env.CHECK_TEST_CSP === "1"
    ? { "Content-Security-Policy": CSP_REGRESSAO }
    : {}),
            "X-Content-Type-Options": "nosniff"
        });

        if (req.method === "HEAD") {
            return res.end();
        }

        const stream = fs.createReadStream(arquivo);

        stream.on("error", () => res.destroy());
        stream.pipe(res);

    } catch (erro) {
        res.writeHead(400);
        res.end("Requisição inválida");
    }
});

/* INICIALIZAÇÃO */

servidor.listen(PORT, HOST, () => {
    console.log(`Servidor de testes: http://${HOST}:${PORT}`);
});