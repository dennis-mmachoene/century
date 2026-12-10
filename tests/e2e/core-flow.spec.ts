import { expect, test, type Page } from "@playwright/test";

/**
 * The core flow: sign up → log sets → reach 100 → undo → delete a set →
 * reload (data persisted) → delete the account (cleans up after itself).
 */

const ring = (page: Page) => page.getByRole("progressbar", { name: "Today's progress" });

async function logTwenty(page: Page, times: number) {
  for (let i = 0; i < times; i++) {
    await page.getByRole("button", { name: "Log 20 push-ups" }).click();
  }
}

test("core flow: sign up, log to 100, undo, delete, delete account", async ({ page }, info) => {
  const email = `e2e+${info.project.name}-${Date.now()}@century.test`;

  // Sign up
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("E2E Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("correct horse battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("E2E");
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "0 of 100");
  await expect(page.getByText("No sets yet.")).toBeVisible();

  // Log to exactly 100: the ring turns "Target hit"
  await logTwenty(page, 5);
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "100 of 100");
  await expect(page.getByText("Target hit", { exact: true })).toBeVisible();
  await expect(page.getByText("5 sets")).toBeVisible();

  // Undo the last set from the toast
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "80 of 100");

  // Delete a set (with confirmation)
  await page.getByRole("button", { name: "Delete set 1" }).click();
  await page.getByRole("button", { name: "Delete set", exact: true }).click();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "60 of 100");

  // Everything was saved on the server
  await page.reload();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "60 of 100");
  await expect(page.getByText("3 sets")).toBeVisible();

  // Clean up: delete the account
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByLabel('Type "DELETE" to confirm').fill("DELETE");
  await page.getByRole("button", { name: "Delete forever" }).click();
  await expect(page).toHaveURL(/\/\?deleted=1$/);
  await expect(page.getByText("Your account and all your data have been deleted")).toBeVisible();

  // Signed out: protected pages send you to sign in
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fdashboard$/);
});

test("signed-out visitors can't reach the app", async ({ page, request }) => {
  await page.goto("/history");
  await expect(page).toHaveURL(/\/sign-in/);
  const res = await request.get("/api/anything");
  expect(res.status()).toBe(401);
});
