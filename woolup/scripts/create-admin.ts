import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { emailField, passwordField } from "../src/lib/fields";
import { audit } from "../src/server/audit";
import { hashPassword } from "../src/server/crypto";
import { db } from "../src/server/db";

/**
 * Creates an administrator, or promotes an existing account and sets a new password.
 *   npm run admin:create                      asks for the details
 *   ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run admin:create   for scripts
 */
async function main() {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const ask = async (question: string, preset?: string) => preset ?? (await terminal.question(question));
  const email = emailField.safeParse(await ask("Email address: ", process.env.ADMIN_EMAIL));
  const password = passwordField.safeParse(await ask("Password (at least 10 characters): ", process.env.ADMIN_PASSWORD));
  terminal.close();
  for (const field of [email, password]) if (!field.success) throw new Error(field.error.issues[0]?.message);

  const data = { passwordHash: await hashPassword(password.data!), role: "ADMIN" as const, emailVerifiedAt: new Date(), suspendedAt: null };
  const user = await db.user.upsert({
    where: { email: email.data! },
    create: { email: email.data!, name: process.env.ADMIN_NAME ?? "Administrator", ...data },
    update: { ...data, sessionVersion: { increment: 1 } },
  });
  await audit({ action: "user.admin_created", target: ["user", user.id] });
  console.log(`Administrator ready: ${user.email}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
