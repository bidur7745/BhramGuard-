import AxeBuilder from "@axe-core/playwright"

import { expect, test } from "./extension"

test("popup button invokes the native side panel and retains popup default", async ({
  popup: page
}) => {
  const manifest = await page.evaluate(() => chrome.runtime.getManifest())
  expect(manifest.side_panel.default_path).toBe("sidepanel.html")
  expect(manifest.action.default_popup).toBe("popup.html")
  expect(manifest.permissions).toContain("sidePanel")
  await page.evaluate(() => {
    const open = chrome.sidePanel.open.bind(chrome.sidePanel)
    chrome.sidePanel.open = async (options) => {
      await open(options)
      document.documentElement.dataset.panelOpened = String(options.windowId)
    }
  })
  await page.getByRole("button", { name: "Open side panel" }).click()
  await expect(page.locator("html")).toHaveAttribute(
    "data-panel-opened",
    /^\d+$/
  )
  await expect(page.getByRole("alert")).toHaveCount(0)
})

test("side panel scans, shares results, and adapts to width", async ({
  popup,
  extension,
  popupURL,
  api
}, testInfo) => {
  const panel = await extension.newPage()
  await panel.setViewportSize({ width: 480, height: 900 })
  await panel.goto(popupURL.replace("popup.html", "sidepanel.html"))
  await expect(panel.getByRole("button", { name: "Scan now" })).toBeEnabled()
  await expect(
    panel.getByRole("button", { name: "Open side panel" })
  ).toHaveCount(0)
  await panel.getByRole("textbox").fill("Side panel example")
  await panel.getByRole("button", { name: "Scan now" }).click()
  await expect(panel.getByRole("heading", { name: "High risk" })).toBeVisible()
  await expect(popup.getByRole("heading", { name: "High risk" })).toBeVisible()
  expect(api.requests).toHaveLength(1)
  await panel.reload()
  await expect(panel.getByRole("heading", { name: "High risk" })).toBeVisible()
  await expect(panel.getByRole("textbox")).toHaveValue("")
  await expect(panel.locator("main")).toHaveCSS("width", "480px")
  await panel.screenshot({
    path: testInfo.outputPath("sidepanel.png"),
    fullPage: true
  })
  await panel.setViewportSize({ width: 320, height: 600 })
  expect(
    await panel.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  expect(
    (await new AxeBuilder({ page: panel }).include("main").analyze()).violations
  ).toEqual([])
})

test("side panel errors leave the popup and draft usable", async ({
  popup: page,
  api
}) => {
  await page.getByRole("textbox").fill("Keep this draft")
  await page.evaluate(() => {
    chrome.sidePanel.open = async () => {
      throw new Error("Unavailable")
    }
  })
  await page.getByRole("button", { name: "Open side panel" }).click()
  await expect(page.getByRole("alert")).toContainText(
    "Could not open the side panel"
  )
  await expect(page.getByRole("textbox")).toHaveValue("Keep this draft")
  await page.getByRole("button", { name: "Scan now" }).click()
  await expect(page.getByRole("heading", { name: "High risk" })).toBeVisible()
  expect(api.requests).toHaveLength(1)
})
