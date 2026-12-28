import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("browser walkthrough explains three layers without collecting data", async ({
  page,
}) => {
  await page.goto("/#beneath");
  const section = page.locator("#beneath");
  await expect(
    section.getByRole("heading", { name: "Look beneath the surface." }),
  ).toBeVisible();
  await expect(section.getByRole("article")).toHaveCount(3);
  await expect(section.locator("input, form, textarea")).toHaveCount(0);
  await expect(
    section.getByText("A visual walkthrough, not a live analysis."),
  ).toBeVisible();
  await expect(
    section.getByText("The destination is not example.com."),
  ).toBeVisible();
  const results = await new AxeBuilder({ page })
    .include("#beneath")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("scroll separates layers on desktop and reduced motion removes transforms", async ({
  page,
  isMobile,
}) => {
  await page.goto("/#beneath");
  const section = page.locator("#beneath");
  await section.scrollIntoViewIfNeeded();
  const layer = section.getByRole("article").nth(1);
  if (!isMobile) {
    await page.evaluate(() => {
      const element = document.querySelector("#beneath")!;
      window.scrollTo({
        top:
          element.getBoundingClientRect().top +
          scrollY +
          (element.clientHeight - innerHeight) * 0.9,
        behavior: "instant",
      });
    });
    await expect
      .poll(() => layer.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe("matrix(1, 0, 0, 1, 0, 0)");
    await expect(section.locator('li[data-active="true"]')).toContainText(
      "The message adds pressure.",
    );
  } else {
    for (const article of await section.getByRole("article").all()) {
      await article.scrollIntoViewIfNeeded();
      await expect(article).toBeInViewport();
      await expect(article).toHaveCSS("transform", "none");
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const article of await section.getByRole("article").all())
    await expect(article).toHaveCSS("transform", "none");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
