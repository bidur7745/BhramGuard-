import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: "http://127.0.0.1:3210",
    viewport: { width: 390, height: 700 }
  },
  webServer: {
    command: "node tests/serve.mjs",
    url: "http://127.0.0.1:3210/popup.html",
    reuseExistingServer: false
  }
})
