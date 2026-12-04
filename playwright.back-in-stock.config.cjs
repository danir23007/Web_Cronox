const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: "./tests/back-in-stock",
  workers: 1,
  timeout: 45000,
  use: { baseURL: "http://127.0.0.1:4173", browserName: "chromium" },
  webServer: {
    command: "node tests/cart/server.cjs",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});
