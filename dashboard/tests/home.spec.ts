import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("introduces the extension with correct metadata and release status", async ({
  page,
}) => {
  await expect(page).toHaveTitle("BhramGuard — See through deception");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /browser extension in development/,
  );
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Not everythingis what itseems.",
  );
  await expect(page.getByRole("contentinfo")).toContainText(
    "Extension coming soon",
  );
  await expect(
    page.getByText("No live scan is performed", { exact: false }),
  ).toBeVisible();
  const links = await page
    .locator("a")
    .evaluateAll((elements) => elements.map((el) => el.getAttribute("href")));
  for (const href of links) {
    expect(href).toMatch(/^#[a-z-]+$/);
    await expect(page.locator(href!)).toHaveCount(1);
  }
});

test("sample scan reveals warnings, moves focus, resets, and never calls an API", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("**/api/**", async (route) => {
    requests.push(route.request().url());
    await route.abort();
  });
  await page.getByRole("button", { name: "Explore a sample scan" }).click();
  await expect(page.locator("#scan-preview")).toBeFocused();
  await expect(page.getByText("Pause before you act")).toBeVisible();
  await expect(
    page.getByText("Urgency and a request for your password."),
  ).toBeVisible();
  await expect(page.locator('[aria-live="polite"]')).toContainText(
    "Pause before you act",
  );
  await page.getByRole("button", { name: "Reset example" }).click();
  await expect(page.getByText("Pause before you act")).toHaveCount(0);
  const reveal = page.getByRole("button", { name: "Reveal warning signs" });
  await reveal.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Reset example" }),
  ).toBeVisible();
  expect(requests).toEqual([]);
});

test("footer links reach the preview and return to the hero", async ({
  page,
}) => {
  const footer = page.getByRole("contentinfo");
  await page.getByRole("link", { name: "About the extension" }).click();
  await expect(page).toHaveURL(/#release$/);
  await expect(footer).toBeInViewport();
  await footer.getByRole("link", { name: "Scan preview" }).click();
  await expect(page).toHaveURL(/#scan-preview$/);
  await expect(page.locator("#scan-preview")).toBeInViewport();
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
});

test("images load and interactions produce no browser errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const failedResponses: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400) failedResponses.push(response.url());
  });
  await page.reload();
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page
        .locator("img")
        .evaluateAll((images) =>
          images.every(
            (image) =>
              image instanceof HTMLImageElement &&
              image.complete &&
              image.naturalWidth > 0,
          ),
        ),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Explore a sample scan" }).click();
  await expect(page.getByText("Pause before you act")).toBeVisible();
  expect(errors).toEqual([]);
  expect(failedResponses).toEqual([]);
});

test("has no automated accessibility violations before and after revealing warnings", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => document.fonts.ready);
  for (const revealed of [false, true]) {
    if (revealed)
      await page.getByRole("button", { name: "Explore a sample scan" }).click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  }
});

test("reduced motion leaves content visible and controls usable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".hero-copy")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".lens-plane")).toHaveCSS("transform", "none");
  await expect(page.locator(".cursor-halo")).toBeHidden();
  await page.getByRole("button", { name: "Explore a sample scan" }).click();
  await expect(page.getByText("Pause before you act")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(page.locator(".lens-plane")).toHaveCSS("transform", "none");
});
