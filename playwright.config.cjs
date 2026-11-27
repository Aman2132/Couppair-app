const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: "./tests/browser",
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:8093",
    viewport: { width: 390, height: 844 },
    launchOptions: { channel: "msedge" },
  },
  webServer: {
    command: "node tools/serve.cjs",
    url: "http://127.0.0.1:8093",
    reuseExistingServer: true,
  },
});
