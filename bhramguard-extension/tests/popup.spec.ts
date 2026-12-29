import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.goto("/popup.html")
})

test("rejects blank and oversized input and focuses the field", async ({
  page
}) => {
  const input = page.getByRole("textbox")
  await input.fill("   ")
  await page.getByRole("button", { name: "Preview scan" }).click()
  await expect(page.getByRole("alert")).toContainText("Enter a message")
  await expect(input).toBeFocused()
  await input.fill("x".repeat(5001))
  await page.getByRole("button", { name: "Preview scan" }).click()
  await expect(page.getByRole("alert")).toContainText("5,000")
})

test("validates URL schemes and clears results when changing mode", async ({
  page
}) => {
  await page.getByRole("button", { name: "Link", exact: true }).click()
  for (const value of [
    "example.com",
    "javascript:alert(1)",
    "https://user:password@example.com"
  ]) {
    await page.getByRole("textbox").fill(value)
    await page.getByRole("button", { name: "Preview scan" }).click()
    await expect(page.getByRole("alert")).toContainText("complete http")
  }
  await page.getByRole("textbox").fill("https://example.com/path?q=1")
  await page.getByRole("button", { name: "Preview scan" }).click()
  await expect(page.getByRole("heading", { name: "High risk" })).toBeVisible()
  await page.getByRole("button", { name: "Message", exact: true }).click()
  await expect(page.getByRole("textbox")).toHaveValue("")
  await expect(
    page.getByText("Your example result will appear here.")
  ).toBeVisible()
})

for (const [scenario, label] of Object.entries({
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
  critical: "Critical risk"
})) {
  test(`${label} fixture is explicitly labeled and accessible`, async ({
    page
  }, testInfo) => {
    const requests: string[] = []
    page.on("request", (request) => requests.push(request.url()))
    await page.getByRole("textbox").fill("Example message")
    await page.getByLabel("Example outcome").selectOption(scenario)
    await page.getByRole("button", { name: "Preview scan" }).click()
    await expect(
      page.getByRole("button", { name: "Preparing example" })
    ).toBeDisabled()
    await expect(page.getByRole("textbox")).toBeDisabled()
    await expect(page.getByRole("heading", { name: label })).toBeVisible()
    await expect(
      page.getByText("Sample score · unrelated to your input")
    ).toBeVisible()
    expect(requests).toEqual([])
    await page.screenshot({
      path: testInfo.outputPath("popup.png"),
      fullPage: true
    })
    expect(
      (await new AxeBuilder({ page }).include("main").analyze()).violations
    ).toEqual([])
  })
}

test("simulated failure supports retry and recovery", async ({ page }) => {
  await page.getByRole("textbox").fill("Example")
  await page.getByLabel("Example outcome").selectOption("unavailable")
  await page.getByRole("button", { name: "Preview scan" }).click()
  await expect(
    page.getByRole("heading", { name: "Service unavailable" })
  ).toBeVisible()
  await page.getByRole("button", { name: "Retry preview" }).click()
  await expect(
    page.getByRole("button", { name: "Preparing example" })
  ).toBeDisabled()
  await expect(
    page.getByRole("heading", { name: "Service unavailable" })
  ).toBeVisible()
  await page.getByLabel("Example outcome").selectOption("low")
  await page.getByRole("button", { name: "Preview scan" }).click()
  await expect(page.getByRole("heading", { name: "Low risk" })).toBeVisible()
})

test("keyboard flow and narrow layout", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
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
