import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgresql://woolup:woolup@localhost:5432/woolup_e2e";
/** The production build with its own database, no outside services and simulated payments. */
export const SERVER_ENV = {
  DATABASE_URL,
  APP_URL: `http://localhost:${PORT}`,
  AUTH_SECRET: "e2e-secret-that-is-long-enough",
  DATA_ENCRYPTION_KEY: Buffer.alloc(32, 3).toString("base64"),
  ALLOW_SIMULATED_PAYMENTS: "true",
  LAUNCH_MODE: "",
  RESEND_API_KEY: "",
  STRIPE_SECRET_KEY: "",
  S3_BUCKET: "",
  TURNSTILE_SITE_KEY: "",
  TURNSTILE_SECRET_KEY: "",
};

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  // The journey opens the marketplace, so everything that needs it open comes afterwards.
  fullyParallel: true,
  workers: 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL: SERVER_ENV.APP_URL, actionTimeout: 15_000, trace: "retain-on-failure", locale: "en-GB" },
  projects: [
    { name: "journey", testMatch: "journey.spec.ts", use: devices["Desktop Chrome"] },
    { name: "demo", testMatch: "demo.setup.ts", dependencies: ["journey"] },
    { name: "pages", testMatch: "pages.spec.ts", dependencies: ["demo"], use: devices["Desktop Chrome"] },
  ],
  webServer: {
    command: `${process.env.E2E_SKIP_BUILD ? "" : "npm run build && "}npx next start -p ${PORT}`,
    port: PORT,
    env: SERVER_ENV,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
  },
});
