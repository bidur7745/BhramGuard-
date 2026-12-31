import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { chromium, expect } from "@playwright/test"

// Run only against an authorized local backend, with the extension built for this origin.
const origin = process.argv[2] || "http://127.0.0.1:8000"
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))
  throw new Error("Smoke test requires an explicit loopback API origin.")
const profile = await mkdtemp(join(tmpdir(), "bhramguard-smoke-"))
const path = resolve("build/chrome-mv3-prod")
let context
try {
  context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`]
  })
  const worker =
    context.serviceWorkers()[0] || (await context.waitForEvent("serviceworker"))
  const page = await context.newPage()
  await page.goto(`chrome-extension://${new URL(worker.url()).host}/popup.html`)
  for (const [mode, key, input] of [
    ["Message", "text", "The team meeting is at noon tomorrow."],
    ["Link", "url", "https://example.com/meeting?day=monday"]
  ]) {
    const response = await fetch(`${origin}/api/v1/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: input }),
      signal: AbortSignal.timeout(20000)
    })
    if (!response.ok)
      throw new Error(`Local backend returned ${response.status}`)
    const expected = await response.json()
    await page.getByRole("button", { name: mode, exact: true }).click()
    await page.getByRole("textbox").fill(input)
    await page.getByRole("button", { name: "Scan now" }).click()
    await expect(
      page.getByRole("heading", {
        name: `${expected.risk_level[0].toUpperCase()}${expected.risk_level.slice(1)} risk`
      })
    ).toBeVisible({ timeout: 20000 })
    await expect(page.locator(".score")).toHaveText(
      `${expected.risk_score}/100`
    )
    await expect(page.locator(".model-results dd")).toContainText(
      `${expected.results[0].risk_score}/100`
    )
    console.log(
      `${mode} scan matched backend: ${expected.risk_score}/100, ${expected.risk_level}, guest scan_id=${expected.scan_id}`
    )
  }
} finally {
  await context?.close()
  await rm(profile, { recursive: true, force: true })
}
