import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect, type Browser, type Page } from "@playwright/test";

const OUTBOX = path.join(process.cwd(), ".data", "outbox");
const started = Date.now();

/** Finds the newest email to someone and returns the address behind its button. */
export async function linkFromEmail(to: string, subject: RegExp): Promise<string> {
  let link = "";
  await expect(async () => {
    const files = (await readdir(OUTBOX)).filter((f) => Number(f.split("-")[0]) >= started && subject.test(f)).sort().reverse();
    for (const file of files) {
      const html = await readFile(path.join(OUTBOX, file), "utf8");
      if (!html.startsWith(`<!-- to: ${to} -->`)) continue;
      link = html.match(/<a href="([^"]+)"/)![1]!.replace(/&amp;/g, "&");
      return;
    }
    throw new Error(`No email to ${to} about ${subject}`);
  }).toPass({ timeout: 10_000 });
  return link;
}

/** A separate visitor with their own cookies, who already answered the cookie question. */
export async function visitor(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  await context.addInitScript(() => localStorage.setItem("woolup.consent", "essential"));
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error("Page error:", error.message));
  return page;
}

export async function login(page: Page, who: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Email address").first().fill(who.email);
  await page.getByLabel("Password", { exact: true }).fill(who.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

/** Forms reject anything sent within the first seconds after loading, as a bot would. */
export const actLikeAPerson = (page: Page) => page.waitForTimeout(2_700);
