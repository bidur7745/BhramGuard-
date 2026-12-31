import { mkdtemp, rm } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { test as base, chromium } from "@playwright/test"
import type { BrowserContext, Page } from "@playwright/test"

export const fixture = (score = 78, kind = "text") => ({
  risk_score: score,
  risk_level:
    score >= 80
      ? "critical"
      : score >= 60
        ? "high"
        : score >= 35
          ? "medium"
          : "low",
  results: [
    {
      kind,
      risk_score: score,
      phishing_probability: score / 100,
      label: Number(score >= 50),
      best_model_name: "Test model"
    }
  ]
})
type API = {
  body: unknown
  code: number
  delay: number
  disconnect: boolean
  requests: { body: unknown; cookie?: string; authorization?: string }[]
}
export const test = base.extend<{
  api: API
  extension: BrowserContext
  popup: Page
  popupURL: string
}>({
  api: async ({}, use) => {
    const api: API = {
      body: fixture(),
      code: 200,
      delay: 0,
      disconnect: false,
      requests: []
    }
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const server = createServer(async (request, response) => {
      if (request.url !== "/api/v1/scan" || request.method !== "POST") {
        response.writeHead(404).end()
        return
      }
      let body = ""
      for await (const chunk of request) body += chunk
      api.requests.push({
        body: JSON.parse(body),
        cookie: request.headers.cookie,
        authorization: request.headers.authorization
      })
      if (api.disconnect) {
        request.socket.destroy()
        return
      }
      const timer = setTimeout(() => {
        timers.delete(timer)
        response
          .writeHead(api.code, { "Content-Type": "application/json" })
          .end(JSON.stringify(api.body))
      }, api.delay)
      timers.add(timer)
    })
    await new Promise<void>((done, reject) => {
      server.once("error", reject)
      server.listen(3211, "127.0.0.1", done)
    })
    try {
      await use(api)
    } finally {
      for (const timer of timers) clearTimeout(timer)
      server.closeAllConnections()
      await new Promise<void>((done) => server.close(() => done()))
    }
  },
  extension: async ({ api }, use) => {
    const profile = await mkdtemp(join(tmpdir(), "bhramguard-test-"))
    const path = resolve("build/chrome-mv3-prod")
    const context = await chromium.launchPersistentContext(profile, {
      channel: "chromium",
      headless: true,
      viewport: { width: 390, height: 700 },
      args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`]
    })
    try {
      await use(context)
    } finally {
      await context.close()
      await rm(profile, { recursive: true, force: true })
    }
  },
  popupURL: async ({ extension }, use) => {
    const worker =
      extension.serviceWorkers()[0] ||
      (await extension.waitForEvent("serviceworker"))
    await use(`chrome-extension://${new URL(worker.url()).host}/popup.html`)
  },
  popup: async ({ extension, popupURL }, use) => {
    const page = await extension.newPage()
    await page.goto(popupURL)
    await use(page)
  }
})
export { expect } from "@playwright/test"
