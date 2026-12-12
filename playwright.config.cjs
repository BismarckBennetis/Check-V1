const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
    testDir: "./tests/e2e",

    timeout: 30000,
    retries: 0,
    workers: 1,
    reporter: "list",

    use: {
        browserName: "chromium",
        headless: true,
        baseURL: "http://127.0.0.1:4173",
        screenshot: "only-on-failure",
        trace: "retain-on-failure",
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 1
    },

    projects: [
        {
            name: "Mobile-360",
            use: {
                viewport: { width: 360, height: 800 }
            }
        },
        {
            name: "Mobile-390",
            use: {
                viewport: { width: 390, height: 844 }
            }
        }
    ],

    webServer: {
        command: "node tests/e2e/server.cjs",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: false,
        timeout: 30000
    }
});