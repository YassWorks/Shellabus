import { defineConfig, devices } from "@playwright/test";

const port = 3100;

/** The tests run against the built site, served with the same headers as in production. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 3,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    actionTimeout: 7_000,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: "phone.spec.ts" },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: "phone.spec.ts" },
  ],
  webServer: {
    command: "node tools/serve.ts",
    env: { PORT: String(port) },
    port,
    reuseExistingServer: !process.env.CI,
  },
});
