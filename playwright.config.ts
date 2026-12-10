import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests. They need a real MongoDB (see README: "Running the
 * end-to-end tests"). CI starts one as a service container.
 *
 * They run against a production build (`next build && next start`), so the
 * real Content-Security-Policy and headers are tested. Set E2E_DEV=1 to use
 * the dev server instead while writing tests.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const executablePath = process.env.PW_CHROME_PATH || undefined;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    timezoneId: "Africa/Johannesburg",
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: process.env.E2E_DEV
      ? `npm run dev -- --port ${PORT}`
      : `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
