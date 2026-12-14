const base = require("../../playwright.config.cjs");
module.exports = {
    ...base,
    testDir: __dirname,
    testMatch: "estabilidade.probe.cjs",
    projects: base.projects.filter(p => p.name === "Mobile-360"),
    webServer: { ...base.webServer, command: "node tests/e2e/server.cjs", cwd: require("node:path").resolve(__dirname, "../..") }
};
