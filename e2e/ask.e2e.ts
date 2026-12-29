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
