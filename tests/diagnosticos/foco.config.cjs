const path = require("node:path");
const base = require("../../playwright.config.cjs");
module.exports = {
    ...base,
    testDir: path.resolve(__dirname, ".."),
    testMatch: ["**/e2e/{estudo,rotina,compromisso,lembrete,acessibilidade}.spec.cjs", "**/diagnosticos/foco*.probe.cjs"],
    projects: base.projects.map(({ testMatch, grep, ...project }) => project),
    webServer: { ...base.webServer, cwd: path.resolve(__dirname, "../..") }
};
