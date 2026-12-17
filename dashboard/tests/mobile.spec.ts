import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("mobile menu opens, closes with Escape, and restores toggle focus", async ({
  page,
}) => {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  await menu.tap();
  const close = page.getByRole("button", { name: "Close", exact: true });
  await expect(close).toHaveAttribute("aria-expanded", "true");
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "Overview", exact: true }).focus();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.tap();
  await close.tap();
  await expect(nav).toBeHidden();
});

test("each mobile menu link navigates and closes the menu", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const [name, target] of [
    ["Scan preview", "#scan-preview"],
    ["Extension coming soon", "#release"],
    ["Overview", "#home"],
  ]) {
    await page.getByRole("button", { name: "Menu", exact: true }).tap();
    await nav.getByRole("link", { name, exact: true }).tap();
    await expect(page).toHaveURL(new RegExp(target + "$"));
    await expect(nav).toBeHidden();
    await expect(page.locator(target)).toBeInViewport();
  }
});

test("touch users see no cursor halo and can reveal and reset the example", async ({
  page,
}) => {
  await expect(page.locator(".cursor-halo")).toBeHidden();
  await page.getByRole("button", { name: "Explore a sample scan" }).tap();
  await expect(page.getByText("Pause before you act")).toBeVisible();
  await page.getByRole("button", { name: "Reset example" }).tap();
  await expect(
    page.getByRole("button", { name: "Reveal warning signs" }),
  ).toBeVisible();
  await expect(page.locator(".cursor-halo")).toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("expanded mobile navigation has no automated accessibility violations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Menu", exact: true }).tap();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
