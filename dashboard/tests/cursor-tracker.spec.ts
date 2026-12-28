import { test, expect } from "@playwright/test";

test("mouse tracking works on touch-capable devices and stops on touch input", async ({
  page,
}) => {
  await page.goto("/");
  await expect
    .poll(() =>
      page
        .locator(".hero")
        .evaluate((el) => el.style.getPropertyValue("--cursor-visible")),
    )
    .toBe("0");
  const cursor = page.locator(".cursor-halo");
  // Simulate switching inputs, including on the mobile project's coarse-pointer device.
  await page
    .getByRole("banner")
    .dispatchEvent("pointermove", {
      pointerType: "mouse",
      clientX: 100,
      clientY: 40,
    });
  await expect(cursor).toBeVisible();
  await expect(cursor).toHaveCSS("opacity", "1");
  await page
    .getByRole("banner")
    .dispatchEvent("pointerdown", {
      pointerType: "touch",
      clientX: 100,
      clientY: 40,
    });
  await expect(cursor).toBeHidden();
  await page
    .getByRole("banner")
    .dispatchEvent("pointermove", {
      pointerType: "mouse",
      clientX: 110,
      clientY: 40,
    });
  await expect(cursor).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(cursor).toBeHidden();
});

test("one tracker covers navbar and footer without blocking links", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const cursor = page.locator(".cursor-halo");
  await expect(cursor).toHaveCount(1);
  await expect
    .poll(() =>
      page
        .locator(".hero")
        .evaluate((el) => el.style.getPropertyValue("--cursor-visible")),
    )
    .toBe("0");
  const brand = page
    .getByRole("banner")
    .getByRole("link", { name: "BhramGuard home" });
  if (isMobile) {
    await brand.tap();
    await expect(cursor).toBeHidden();
  } else {
    await brand.hover();
    await expect(cursor).toHaveCSS("opacity", "1");
    const box = await brand.boundingBox();
    await expect
      .poll(() =>
        cursor.evaluate((el) => Math.round(el.getBoundingClientRect().y + 15)),
      )
      .toBe(Math.round(box!.y + box!.height / 2));
    await brand.click();
  }
  await expect(page).toHaveURL(/#home$/);
  const footerLink = page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Scan preview" });
  await footerLink.scrollIntoViewIfNeeded();
  if (!isMobile) {
    await footerLink.hover();
    await expect(cursor).toHaveCSS("opacity", "1");
  }
  await footerLink.click();
  await expect(page).toHaveURL(/#scan-preview$/);
  await expect(page.locator("#scan-preview")).toBeInViewport();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(cursor).toBeHidden();
});

for (const id of ["deception", "beneath"]) {
  test(`${id} cursor follows the pointer and stays aligned during scrolling`, async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    const section = page.locator(`#${id}`);
    await section.scrollIntoViewIfNeeded();
    const cursor = page.locator(".cursor-halo");
    if (isMobile) {
      await section.getByRole("heading", { level: 2 }).tap();
      await expect(cursor).toBeHidden();
      return;
    }
    await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
    await section.getByRole("heading", { level: 2 }).hover();
    await expect(cursor).toHaveCSS("opacity", "1");
    await page.mouse.move(300, 400);
    await expect(cursor).toHaveCSS("opacity", "1");
    await expect
      .poll(() =>
        cursor.evaluate((el) => {
          const bounds = el.getBoundingClientRect();
          return [
            Math.round(bounds.x + bounds.width / 2),
            Math.round(bounds.y + bounds.height / 2),
          ];
        }),
      )
      .toEqual([300, 400]);
    await page.evaluate(() =>
      window.scrollBy({ top: 60, behavior: "instant" }),
    );
    await expect(cursor).toHaveCSS("opacity", "1");
    await expect
      .poll(() =>
        cursor.evaluate((el) => Math.round(el.getBoundingClientRect().y + 15)),
      )
      .toBe(400);
    await expect(cursor).toHaveCSS("pointer-events", "none");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(cursor).toBeHidden();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Overview", exact: true })
      .hover();
    await expect(cursor).toHaveCSS("opacity", "1");
  });
}

test("cursor overlay does not block warning disclosures", async ({ page }) => {
  await page.goto("/#deception");
  const summary = page.locator("#deception summary").first();
  await summary.click();
  await expect(page.locator("#deception details").first()).toHaveAttribute(
    "open",
    "",
  );
  await summary.click();
  await expect(page.locator("#deception details").first()).not.toHaveAttribute(
    "open",
    "",
  );
});
