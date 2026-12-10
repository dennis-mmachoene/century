import { expect, test, type Page } from "@playwright/test";
import { deleteAccount, ring, signUp, watchCsp } from "./helpers";

/**
 * The core flow: sign up → log sets → reach 100 → undo → delete a set →
 * reload (data persisted) → delete the account (cleans up after itself).
 */

async function logTwenty(page: Page, times: number) {
  for (let i = 0; i < times; i++) {
    await page.getByRole("button", { name: "Log 20 push-ups" }).click();
  }
}

test("core flow: sign up, log to 100, undo, delete, delete account", async ({ page }, info) => {
  const csp = watchCsp(page);
  await signUp(page, info, "core");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("E2E");
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "0 of 100");
  await expect(page.getByText("No sets yet.")).toBeVisible();

  // Log to exactly 100: the ring turns "Target hit"
  await logTwenty(page, 5);
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "100 of 100");
  await expect(page.getByText("Target hit", { exact: true })).toBeVisible();
  await expect(page.getByText("5 sets")).toBeVisible();

  // Undo the last set from the toast
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "80 of 100");

  // Delete a set (with confirmation), then undo that delete
  await page.getByRole("button", { name: "Delete set 1" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete set" }).click();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "60 of 100");
  await expect(page.locator("#sets-heading")).toBeFocused();
  await page.getByRole("button", { name: "Undo" }).first().click();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "80 of 100");

  // Everything was saved on the server, exactly once
  await page.reload();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "80 of 100");
  await expect(page.getByText("4 sets")).toBeVisible();

  await deleteAccount(page);
  await expect(page.getByText("Your account and all your data have been deleted")).toBeVisible();

  // Signed out: protected pages send you to sign in
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fdashboard$/);
  expect(csp).toEqual([]);
});

test("signed-out visitors can't reach the app", async ({ page, request }) => {
  await page.goto("/history");
  await expect(page).toHaveURL(/\/sign-in/);
  expect((await request.get("/api/export")).status()).toBe(401);
  expect((await request.get("/api/anything")).status()).toBe(401);
});
