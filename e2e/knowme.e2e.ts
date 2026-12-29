import { expect, test } from "@playwright/test";
import { SITE_ORIGIN } from "../shared/site-origin";

test("Know Me leads with portfolio and contact, and sends portfolio links to the main site", async ({ page }) => {
  await page.goto("/knowme/");

  const cards = page.getByRole("region", { name: "All links" }).getByRole("link");
  await expect(cards.nth(0)).toHaveText(/Portfolio & experience/);
  await expect(cards.nth(0)).toHaveAttribute("href", `${SITE_ORIGIN}/`);
  await expect(cards.nth(1)).toHaveText(/Work with me/);
  await expect(cards.nth(1)).toHaveAttribute("href", /^mailto:/);
  await expect(page.getByRole("region", { name: "All links" }).getByRole("link", { name: /Ask Abhinav/ })).toHaveAttribute("href", `${SITE_ORIGIN}/ask/`);
  await expect(page.getByRole("region", { name: "All links" }).getByRole("link", { name: /Google referral/ })).toHaveAttribute("href", `${SITE_ORIGIN}/google-refer/`);
  await expect(page.getByRole("link", { name: "Abhinav Nigam, home" })).toHaveAttribute("href", `${SITE_ORIGIN}/`);
  await expect(page.getByRole("navigation", { name: "Footer" }).getByRole("link", { name: "Writing" })).toHaveAttribute("href", `${SITE_ORIGIN}/blog`);
});
