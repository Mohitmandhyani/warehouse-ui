import { test, expect } from "@playwright/test";

test("admin can log in and see the warehouse dashboard", async ({ page }) => {
  const baseURL = process.env.UI_BASE_URL || "http://127.0.0.1:5173";
  const username = process.env.EVAL_ADMIN_USERNAME || "wm_admin";
  const password = process.env.EVAL_ADMIN_PASSWORD;

  if (!password) {
    throw new Error("Set EVAL_ADMIN_PASSWORD before running this test.");
  }

  await page.goto(baseURL);

  await expect(page.locator("#login-username")).toBeVisible();
  await page.locator("#login-username").fill(username);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.locator(".app-shell")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".sidebar")).toBeVisible();
});
