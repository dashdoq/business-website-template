import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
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

/** No accessibility violations, no browser errors, no sideways scrolling on a phone. */
export async function checkPage(page: Page, path: string) {
  const errors: string[] = [];
  const onConsole = (m: { type(): string; text(): string }) => m.type() === "error" && !m.text().includes("404 (Not Found)") && errors.push(m.text());
  const onError = (e: Error) => errors.push(e.message);
  page.on("console", onConsole).on("pageerror", onError);
  await page.setViewportSize({ width: 1280, height: 900 });
  const response = await page.goto(path);
  expect.soft(response?.status(), path).toBe(path === "/no-such-page" ? 404 : 200);
  // Pages arrive in two parts: first a placeholder, then the content with its heading.
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 140)).join(" | ")}`), path).toEqual([]);
  await page.setViewportSize({ width: 360, height: 780 });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect.soft(wide, `${path} scrolls sideways on a phone`).toBeLessThanOrEqual(0);
  expect.soft(errors, path).toEqual([]);
  page.off("console", onConsole).off("pageerror", onError);
}
