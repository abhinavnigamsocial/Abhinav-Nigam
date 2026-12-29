import { expect, test } from "@playwright/test";

const portfolioOrigin = "https://abhinavnigam.in";

test("Know Me paints its background behind the cards and footer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/knowme/");

  const theme = page.locator('.site-frame[data-theme="sky"]');
  await expect(theme).toHaveCSS("isolation", "isolate");
  for (const layer of ["::before", "::after"]) {
    const style = await theme.evaluate((element, pseudo) => {
      const { display, zIndex, pointerEvents } = getComputedStyle(element, pseudo);
      return { display, zIndex, pointerEvents };
    }, layer);
    expect(style.display).not.toBe("none");
    expect(style.zIndex).toBe("-1");
    expect(style.pointerEvents).toBe("none");
  }
  await expect(theme.locator(".aurora")).toHaveCSS("z-index", "-1");
  await expect(page.getByRole("navigation", { name: "Footer" })).toBeVisible();
});

test("Know Me leads with portfolio and contact, and sends portfolio links to the main site", async ({ page }) => {
  await page.goto("/knowme/");

  const cards = page.getByRole("region", { name: "All links" }).getByRole("link");
  await expect(cards.nth(0)).toHaveText(/Portfolio & experience/);
  await expect(cards.nth(0)).toHaveAttribute("href", `${portfolioOrigin}/`);
  await expect(cards.nth(1)).toHaveText(/Work with me/);
  await expect(cards.nth(1)).toHaveAttribute("href", /^mailto:/);
  await expect(page.getByRole("region", { name: "All links" }).getByRole("link", { name: /Ask Abhinav/ })).toHaveAttribute("href", `${portfolioOrigin}/ask/`);
  await expect(page.getByRole("region", { name: "All links" }).getByRole("link", { name: /Google referral/ })).toHaveAttribute("href", `${portfolioOrigin}/google-refer/`);
  await expect(page.getByRole("link", { name: "Abhinav Nigam, home" })).toHaveAttribute("href", `${portfolioOrigin}/`);
  await expect(page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Writing" })).toHaveAttribute("href", `${portfolioOrigin}/blog`);
});

test("Know Me keeps its links ready and starts the touch shell on scroll", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Fine pointers start the interactive shell on load");
  const applicationRequests: string[] = [];
  page.on("request", request => {
    if (request.resourceType() === "script" && /\/assets\/index-[\w-]+\.js$/.test(request.url())) {
      applicationRequests.push(request.url());
    }
  });
  await page.goto("/knowme/", { waitUntil: "load" });
  await expect(page.getByRole("link", { name: "Abhinav Nigam, home" })).toHaveAttribute("href", `${portfolioOrigin}/`);
  expect(applicationRequests).toHaveLength(0);

  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
  const backToTop = page.getByRole("button", { name: "Scroll to top" });
  await expect(backToTop).toHaveAttribute("tabindex", "0");
  await expect(page.locator(".aurora")).not.toHaveClass(/is-live/);
  await backToTop.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});
