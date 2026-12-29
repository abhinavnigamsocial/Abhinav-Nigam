import { expect, test } from "@playwright/test";

test("Ask explains the daily limit and lets the visitor close the chat", async ({ page }) => {
  const question = "What has Abhinav worked on at Google?";
  await page.route("**/api/trpc/assistant.ask*", route => route.fulfill({
    status: 429,
    json: { error: { json: { code: -32029, message: "Daily quota reached", data: { code: "TOO_MANY_REQUESTS", httpStatus: 429 } } } },
  }));
  await page.goto("/ask/");
  await page.getByRole("button", { name: question }).click();
  await expect(page.getByText(/five-question limit.*midnight UTC/)).toBeVisible();
  await page.getByRole("button", { name: "Close chat" }).click();
  await expect(page.getByRole("button", { name: question })).toBeVisible();
});

test("Ask keeps the menu in place and clear of the chat portrait and close button", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/api/trpc/assistant.ask*", route => route.fulfill({
    json: { result: { data: { json: { answer: "Abhinav works at Google.", sources: [] } } } },
  }));
  await page.goto("/ask/");

  const question = page.getByRole("button", { name: "What has Abhinav worked on at Google?" });
  const menu = page.locator('button[aria-controls="site-menu"]');
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  await expect(menu).toBeVisible();
  const initial = (await menu.boundingBox())!;

  await question.click();
  const closeChat = page.getByRole("button", { name: "Close chat" });
  const portrait = page.locator(".ask-chip-avatar");
  await expect(closeChat).toBeVisible();
  await expect(portrait).toBeVisible();
  await expect(menu).toBeVisible();
  expect(await menu.boundingBox()).toEqual(initial);
  for (const control of [portrait, closeChat]) {
    const { x, y, width, height } = (await control.boundingBox())!;
    expect(x + width <= initial.x || initial.x + initial.width <= x || y + height <= initial.y || initial.y + initial.height <= y).toBe(true);
  }
  await menu.click();
  await expect(navigation).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(closeChat).toBeVisible();

  await closeChat.click();
  await expect(question).toBeVisible();
  await expect(closeChat).toHaveCount(0);
  expect(await menu.boundingBox()).toEqual(initial);
  await menu.click();
  await expect(navigation).toBeVisible();
});
