import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("deception scenes load and warning details work with the keyboard", async ({
  page,
}) => {
  await page.goto("/#deception");
  const section = page.getByRole("region", {
    name: "Deception looks familiar.",
  });
  await expect(section).toBeVisible();
  await expect(section.getByRole("article")).toHaveCount(3);
  for (const article of await section.getByRole("article").all()) {
    const summary = article.locator("summary");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(article.locator("details")).toHaveAttribute("open", "");
    await expect(article.locator("details p")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(article.locator("details")).not.toHaveAttribute("open", "");
    await article.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        article
          .locator("img")
          .evaluate(
            (el) =>
              el instanceof HTMLImageElement &&
              el.complete &&
              el.naturalWidth > 0,
          ),
      )
      .toBe(true);
  }
  await section.getByRole("link", { name: "Take a closer look" }).click();
  await expect(page).toHaveURL(/#scan-preview$/);
  await expect(page.locator("#scan-preview")).toBeInViewport();
});

test("deception content stays accessible with reduced motion and expanded details", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#deception");
  const section = page.locator("#deception");
  for (const summary of await section.locator("summary").all())
    await summary.click();
  for (const art of await section.locator("[data-scene-art]").all()) {
    await expect(art).toHaveCSS("transform", "none");
  }
  const results = await new AxeBuilder({ page })
    .include("#deception")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
