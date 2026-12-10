import { expect, type Page, type TestInfo } from "@playwright/test";

let nextIp = Math.floor(Math.random() * 250);

export const PASSWORD = "correct horse battery";

export const ring = (page: Page) => page.getByRole("progressbar", { name: "Today's progress" });

/** Creates a fresh account and lands on the dashboard. Returns its email. */
export async function signUp(page: Page, info: TestInfo, tag: string): Promise<string> {
  // Each test looks like a different visitor, so the sign-up limit (5 per IP
  // per hour) isn't hit by the suite. Locally nothing overwrites this header;
  // on Vercel the platform does, so it can't be used to dodge limits there.
  await page.context().setExtraHTTPHeaders({ "x-real-ip": `198.51.100.${(nextIp++ % 250) + 1}` });
  const email = `e2e+${tag}-${info.project.name}-${Date.now()}@century.test`;
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("E2E Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return email;
}

export async function signIn(page: Page, email: string): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

/** Deletes the signed-in account (cleans up after a test). */
export async function deleteAccount(page: Page): Promise<void> {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel('Type "DELETE" to confirm').fill("DELETE");
  await dialog.getByLabel("Your password").fill(PASSWORD);
  await dialog.getByRole("button", { name: "Delete forever" }).click();
  await expect(page).toHaveURL(/\/\?deleted=1$/);
}

/** Collects Content-Security-Policy violations reported in the console. */
export function watchCsp(page: Page): string[] {
  const violations: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && /Content Security Policy/i.test(msg.text())) {
      violations.push(msg.text());
    }
  });
  return violations;
}
