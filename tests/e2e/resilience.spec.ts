import { expect, test } from "@playwright/test";
import { deleteAccount, ring, signIn, signUp } from "./helpers";

test("offline: logging pauses with a clear message, then resumes", async ({
  page,
  context,
}, info) => {
  await signUp(page, info, "offline");
  await context.setOffline(true);
  await expect(page.getByText("You're offline. Logging is paused")).toBeVisible();
  await expect(page.getByRole("button", { name: "Log 10 push-ups" })).toBeDisabled();

  await context.setOffline(false);
  await expect(page.getByText("You're offline. Logging is paused")).toBeHidden();
  await page.getByRole("button", { name: "Log 10 push-ups" }).click();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "10 of 100");
  await deleteAccount(page);
});

test("session ends mid-tap: the set is kept and logged once after signing in", async ({
  page,
  context,
}, info) => {
  const email = await signUp(page, info, "expiry");
  const cookies = await context.cookies();
  await context.clearCookies();

  await page.getByRole("button", { name: "Log 20 push-ups" }).click();
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fdashboard/);

  await signIn(page, email);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Logged 20 push-ups from before you signed in.")).toBeVisible();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "20 of 100");

  await page.reload();
  await expect(ring(page)).toHaveAttribute("aria-valuetext", "20 of 100");
  expect(cookies.length).toBeGreaterThan(0);
  await deleteAccount(page);
});
