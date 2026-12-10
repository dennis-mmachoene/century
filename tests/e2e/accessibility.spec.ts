import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { deleteAccount, signUp } from "./helpers";

/** Runs axe (WCAG 2.2 A and AA rules) on the current page in both themes. */
async function audit(page: Page, path: string) {
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => localStorage.setItem("century-theme", t), theme);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const found = results.violations.map((v) => `${v.id} (${v.nodes.length}) on ${path} ${theme}`);
    expect(found, found.join("\n")).toEqual([]);
  }
}

test("public pages pass axe", async ({ page }) => {
  await page.goto("/");
  for (const path of ["/", "/sign-in", "/sign-up", "/forgot-password", "/privacy", "/terms"]) {
    await audit(page, path);
  }
});

test("signed-in pages pass axe", async ({ page }, info) => {
  await signUp(page, info, "axe");
  await page.getByRole("button", { name: "Log 20 push-ups" }).click();
  for (const path of ["/dashboard", "/history", "/settings"]) {
    await audit(page, path);
  }
  await deleteAccount(page);
});
