import AxeBuilder from "@axe-core/playwright"

import { expect, fixture, test } from "./extension"

test("privacy panel and compact popup remain usable with reduced motion", async ({
  popup: page,
  api
}, testInfo) => {
  await expect(page.getByRole("button", { name: "Scan now" })).toBeEnabled()
  await expect(page.getByText("Manual scanning", { exact: true })).toBeVisible()
  await page.screenshot({
    path: testInfo.outputPath("idle.png"),
    fullPage: true
  })
  await page.setViewportSize({ width: 320, height: 480 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page
    .locator("summary")
    .filter({ hasText: "Privacy & connection" })
    .click()
  await expect(
    page.getByText("Automatic page scanning is not enabled in this version.")
  ).toBeVisible()
  await expect(
    page.getByText("Guest scans are not saved to account history.")
  ).toBeVisible()
  expect(api.requests).toHaveLength(0)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  await page.screenshot({
    path: testInfo.outputPath("compact.png"),
    fullPage: true
  })
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations
  ).toEqual([])
  api.delay = 1000
  await page.getByRole("textbox").fill("Example")
  await page.getByRole("button", { name: "Scan now" }).click()
  await expect(page.locator(".intro")).toHaveClass(/is-scanning/)
  await expect(page.locator(".orbit")).toHaveCSS("animation-name", "none")
  await expect(page.getByRole("heading", { name: "High risk" })).toBeVisible()
})

test("rejects blank and oversized input and focuses the field", async ({
  popup: page,
  api
}) => {
  const input = page.getByRole("textbox")
  await input.fill("   ")
  await page.getByRole("button", { name: "Scan now" }).click()
  await expect(page.getByRole("alert")).toContainText("Enter a message")
  await expect(input).toBeFocused()
  await input.fill("x".repeat(5001))
  await page.getByRole("button", { name: "Scan now" }).click()
  await expect(page.getByRole("alert")).toContainText("5,000")
  expect(api.requests).toHaveLength(0)
})
test("validates links and preserves the exact submitted URL", async ({
  popup: page,
  api
}) => {
  await page.getByRole("button", { name: "Link", exact: true }).click()
  for (const value of [
    "example.com",
    "javascript:alert(1)",
    "https://user:password@example.com",
    "https://example.com/a b",
    "https://example.com/" + "x".repeat(2048)
  ]) {
    await page.getByRole("textbox").fill(value)
    await page.getByRole("button", { name: "Scan now" }).click()
    await expect(page.getByRole("alert")).toBeVisible()
  }
  expect(api.requests).toHaveLength(0)
  api.body = fixture(78, "url")
  const url = "https://Example.com/Path?b=2&a=%2F#part"
  await page.getByRole("textbox").fill(url)
  await page.getByRole("button", { name: "Scan now" }).click()
  await expect(page.getByRole("heading", { name: "High risk" })).toBeVisible()
  expect(api.requests[0].body).toEqual({ url })
  await page.getByRole("button", { name: "Message", exact: true }).click()
  await expect(page.getByRole("textbox")).toHaveValue("")
  await expect(
    page.getByText("Your scan result will appear here.")
  ).toBeVisible()
})
for (const [score, label] of [
  [12, "Low"],
  [46, "Medium"],
  [78, "High"],
  [96, "Critical"]
] as const) {
  test(`${label} result uses API output and is accessible`, async ({
    popup: page,
    api
  }, testInfo) => {
    api.body = fixture(score)
    api.delay = 500
    await page.getByRole("textbox").fill("Example message")
    expect(api.requests).toHaveLength(0)
    await page.getByRole("button", { name: "Scan now" }).click()
    await expect(page.getByRole("button", { name: "Scanning" })).toBeDisabled()
    await expect(page.getByRole("textbox")).toBeDisabled()
    await expect(
      page.getByRole("heading", { name: `${label} risk` })
    ).toBeVisible()
    await expect(page.getByText("Test model")).toBeVisible()
    await expect(
      page.getByText("A model risk score, not a safety guarantee.", {
        exact: false
      })
    ).toBeVisible()
    expect(api.requests).toEqual([
      {
        body: { text: "Example message" },
        cookie: undefined,
        authorization: undefined
      }
    ])
    expect(
      (await new AxeBuilder({ page }).include("main").analyze()).violations
    ).toEqual([])
    await page.screenshot({
      path: testInfo.outputPath("popup.png"),
      fullPage: true
    })
  })
}
test("server failure supports explicit retry and recovery", async ({
  popup: page,
  api
}) => {
  api.code = 503
  await page.getByRole("textbox").fill("Example")
  await page.getByRole("button", { name: "Scan now" }).click()
  await expect(
    page.getByRole("heading", { name: "Scan unavailable" })
  ).toBeVisible()
  expect(api.requests).toHaveLength(1)
  api.code = 200
  await page.getByRole("button", { name: "Retry scan" }).click()
  await expect(page.getByRole("heading", { name: "High risk" })).toBeVisible()
  expect(api.requests).toHaveLength(2)
})
for (const failure of [
  "malformed",
  "empty",
  "wrong-tier",
  "disconnect",
  "rate-limit",
  "timeout"
]) {
  test(`${failure} never becomes a safe result`, async ({
    popup: page,
    api
  }) => {
    if (failure === "malformed")
      api.body = { risk_score: "0", risk_level: "low", results: [] }
    if (failure === "empty") api.body = { ...fixture(0), results: [] }
    if (failure === "wrong-tier")
      api.body = { ...fixture(96), risk_level: "low" }
    if (failure === "disconnect") api.disconnect = true
    if (failure === "rate-limit") api.code = 429
    if (failure === "timeout") api.delay = 20000
    await page.getByRole("textbox").fill("Example")
    await page.getByRole("button", { name: "Scan now" }).click()
    await expect(
      page.getByRole("heading", { name: "Scan unavailable" })
    ).toBeVisible({ timeout: 19000 })
    await expect(page.getByText("No risk result is available.")).toBeVisible()
    await expect(page.getByRole("heading", { name: "Low risk" })).toHaveCount(0)
    if (failure === "timeout")
      await expect(
        page.getByText("The scan timed out.", { exact: false })
      ).toBeVisible()
  })
}
test("reopening recovers pending and completed scans without retaining input", async ({
  popup: page,
  extension,
  popupURL,
  api
}) => {
  api.delay = 1500
  await page.getByRole("textbox").fill("Private example message")
  await page.getByRole("button", { name: "Scan now" }).click()
  await expect.poll(() => api.requests.length).toBe(1)
  await page.close()
  const reopened = await extension.newPage()
  await reopened.goto(popupURL)
  await expect(
    reopened.getByRole("heading", { name: "High risk" })
  ).toBeVisible()
  await reopened.reload()
  await expect(
    reopened.getByRole("heading", { name: "High risk" })
  ).toBeVisible()
  await expect(reopened.getByRole("textbox")).toHaveValue("")
  const stored = await reopened.evaluate(() => chrome.storage.session.get(null))
  expect(JSON.stringify(stored)).not.toContain("Private example message")
  expect(api.requests).toHaveLength(1)
})
test("orphaned pending scan recovers as interrupted and expired results clear", async ({
  popup: page
}) => {
  await page.evaluate(async () => {
    await chrome.storage.session.set({
      scanState: {
        status: "pending",
        id: "old",
        mode: "message",
        updatedAt: Date.now()
      }
    })
  })
  await page.reload()
  await expect(
    page.getByText("The previous scan was interrupted.", { exact: false })
  ).toBeVisible()
  await page.evaluate(async () => {
    await chrome.storage.session.set({
      scanState: {
        status: "pending",
        id: "expired",
        mode: "message",
        updatedAt: Date.now() - 16 * 60000
      }
    })
  })
  await page.reload()
  await expect(
    page.getByText("Your scan result will appear here.")
  ).toBeVisible()
})
test("worker rejects malformed messages and prevents concurrent scans", async ({
  popup: page,
  api
}) => {
  api.delay = 1000
  const responses = await page.evaluate(() =>
    Promise.all([
      chrome.runtime.sendMessage({
        type: "scan:start",
        mode: "message",
        input: "x".repeat(5001)
      }),
      chrome.runtime.sendMessage({
        type: "scan:start",
        mode: "message",
        input: "first"
      }),
      chrome.runtime.sendMessage({
        type: "scan:start",
        mode: "message",
        input: "second"
      })
    ])
  )
  expect(responses[0].error).toBeTruthy()
  expect(responses[1].state.id).toBe(responses[2].state.id)
  await expect.poll(() => api.requests.length).toBe(1)
})
test("keyboard flow and narrow layout", async ({ popup: page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  await expect(page.getByRole("button", { name: "Scan now" })).toBeEnabled()
  await page.keyboard.press("Tab")
  await expect(
    page.getByRole("button", { name: "Message", exact: true })
  ).toBeFocused()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Space")
  await expect(
    page.getByRole("button", { name: "Link", exact: true })
  ).toHaveAttribute("aria-pressed", "true")
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations
  ).toEqual([])
})
