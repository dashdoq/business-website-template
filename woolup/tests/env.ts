/** Fixed values: tests must never pick up real keys from a developer's .env file. */
Object.assign(process.env, {
  DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://woolup:woolup@localhost:5432/woolup_test",
  APP_URL: "http://localhost:3000",
  AUTH_SECRET: "test-secret-that-is-long-enough",
  DATA_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"),
  LAUNCH_MODE: "",
  RESEND_API_KEY: "",
  STRIPE_SECRET_KEY: "",
  STRIPE_WEBHOOK_SECRET: "",
  S3_BUCKET: "",
});
