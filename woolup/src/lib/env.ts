import { z } from "zod";

const flag = z
  .enum(["true", "false", ""])
  .default("false")
  .transform((v) => v === "true");
const optional = z
  .string()
  .default("")
  .transform((v) => v.trim() || undefined);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  APP_URL: z.url("APP_URL must be a full URL").transform((v) => v.replace(/\/$/, "")),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters"),
  DATA_ENCRYPTION_KEY: z
    .string()
    .refine((v) => Buffer.from(v, "base64").length === 32, "DATA_ENCRYPTION_KEY must be 32 bytes, base64 encoded"),
  TRUST_PROXY: flag,
  LAUNCH_MODE: z.enum(["prelaunch", "live", ""]).default(""),
  RESEND_API_KEY: optional,
  EMAIL_FROM: z.string().default("woolup <hello@example.com>"),
  SUPPORT_EMAIL: z.string().default("support@example.com"),
  S3_BUCKET: optional,
  S3_REGION: z.string().default("eu-central-1"),
  S3_ENDPOINT: optional,
  S3_ACCESS_KEY_ID: optional,
  S3_SECRET_ACCESS_KEY: optional,
  S3_FORCE_PATH_STYLE: flag,
  STRIPE_SECRET_KEY: optional,
  STRIPE_WEBHOOK_SECRET: optional,
  ALLOW_SIMULATED_PAYMENTS: flag,
  CRON_SECRET: optional,
  TURNSTILE_SITE_KEY: optional,
  TURNSTILE_SECRET_KEY: optional,
  COMPANY_NAME: optional,
  COMPANY_ADDRESS: optional,
  COMPANY_REGISTRATION: optional,
  COMPANY_VAT_ID: optional,
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated lazily so `next build` can run without production secrets. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${problems}\nSee .env.example.`);
  }
  return (cached = parsed.data);
}

export const isProduction = () => env().NODE_ENV === "production";
