import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // Raw keyboard/mouse events do not auto-wait for streamed content or hydration.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".hero")
        .evaluate((element) =>
          element.style.getPropertyValue("--cursor-visible"),
        ),
    )
    .toBe("0");
});

test("desktop navigation reaches each implemented destination", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
  for (const [name, target] of [
    ["Scan preview", "#scan-preview"],
    ["Extension coming soon", "#release"],
    ["Overview", "#home"],
  ]) {
    await nav.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(target + "$"));
    await expect(page.locator(target)).toBeInViewport();
  }
});

test("keyboard users can skip navigation and operate the sample", async ({
  page,
  browserName,
}) => {
  // WebKit defaults to form-only Tab navigation; Option/Alt+Tab includes links.
  // https://github.com/microsoft/playwright/issues/5609
  const nextControl = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(nextControl);
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press(nextControl);
  await expect(
    page.getByRole("button", { name: "Explore a sample scan" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#scan-preview")).toBeFocused();
  await page.keyboard.press(nextControl);
  await expect(
    page.getByRole("button", { name: "Reset example" }),
  ).toBeFocused();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Reveal warning signs" }),
  ).toBeVisible();
});

test("pointer tilt and cursor tracking stop when leaving the hero or reducing motion", async ({
  page,
}) => {
  const lens = page.locator(".lens-plane");
  await page.mouse.move(1100, 300);
  await expect(page.locator(".cursor-halo")).toHaveCSS("opacity", "1");
  await expect(lens).not.toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  const moved = await lens.evaluate((el) => getComputedStyle(el).transform);
  await page.mouse.move(250, 600);
  await expect
    .poll(() => lens.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(moved);
  await page.mouse.move(100, 40);
  await expect(page.locator(".cursor-halo")).toHaveCSS("opacity", "0");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(lens).toHaveCSS("transform", "none");
  await expect(page.locator(".cursor-halo")).toBeHidden();
});

test("scroll adds depth and responsive widths do not overflow", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.mouse.move(100, 40);
  const lens = page.locator(".lens-plane");
  await page.evaluate(() => window.scrollTo({ top: 350, behavior: "instant" }));
  await expect
    .poll(() =>
      lens.evaluate((el) => {
        const transform = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        return transform.m42;
      }),
    )
    .toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 760, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Explore a sample scan" }),
    ).toBeVisible();
  }
});
