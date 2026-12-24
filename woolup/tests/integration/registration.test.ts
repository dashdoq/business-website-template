import { describe, expect, it, vi } from "vitest";
vi.mock("@/server/email", async () => (await import("./factory")).emailMock());

import { randomUUID } from "node:crypto";
import { db } from "@/server/db";
import { confirmSubscription, newsletterAudience, newsletterCsv, requestSubscription, unsubscribe, unsubscribeUrl } from "@/server/newsletter";
import { confirm, exportCsv, invite, preRegistrationSchema, register, withdraw } from "@/server/preregistration";
import { activateInvitation, activateSchema } from "@/server/sellers";
import { mailTo } from "./factory";

const newEmail = () => `knitter-${randomUUID().slice(0, 8)}@example.test`;
const input = (email: string, extra: Record<string, unknown> = {}) =>
  preRegistrationSchema.parse({ firstName: "Nora", email, country: "BE", products: ["sweaters", "socks"], link: "@nora.knits", introduction: "", privacy: "on", ...extra });
const param = (url: string | undefined, name: string) => new URL(url!).searchParams.get(name)!;

async function confirmed(email = newEmail()) {
  await register(input(email), "en");
  return (await confirm(param(mailTo(email).at(-1)!.url, "token")))!;
}

describe("newsletter", () => {
  it("lists everyone who agreed once, and one click stops all letters to that address", async () => {
    const email = newEmail();
    await register(input(email, { marketing: "on" }), "en");
    await requestSubscription(email, "en");
    const mine = async () => (await newsletterAudience()).filter((p) => p.email === email);
    expect(await mine()).toHaveLength(0);
    const [first, second] = mailTo(email);
    await confirm(param(first!.url, "token"));
    await confirmSubscription(param(second!.url, "token"));
    expect(await mine()).toMatchObject([{ source: "Registered maker", name: "Nora" }]);

    const link = unsubscribeUrl((await mine())[0]!.id, "en");
    expect(await newsletterCsv()).toContain(link);
    expect(await unsubscribe(param(link, "id"), "wrong")).toBe(false);
    expect(await mine()).toHaveLength(1);
    expect(await unsubscribe(param(link, "id"), param(link, "key"))).toBe(true);
    expect(await mine()).toHaveLength(0);
    expect(await db.preRegistration.count({ where: { email, status: "CONFIRMED" } })).toBe(1);
  });
});

describe("maker registration", () => {
  it("counts only after the email address is confirmed", async () => {
    const email = newEmail();
    await register(input(email.toUpperCase()), "en");
    const row = await db.preRegistration.findUniqueOrThrow({ where: { email } });
    expect(row).toMatchObject({ status: "PENDING", marketingConsentAt: null });
    expect(row.privacyAcceptedAt).toBeInstanceOf(Date);
    await confirm(param(mailTo(email)[0]!.url, "token"));
    expect((await db.preRegistration.findUniqueOrThrow({ where: { email } })).status).toBe("CONFIRMED");
    expect(mailTo(email).map((m) => m.subject)).toEqual(["Confirm your place as a founding maker", "Welcome, founding maker"]);
  });

  it("keeps one registration per address and doesn't tell the visitor that it exists", async () => {
    const { email, id } = await confirmed();
    await expect(register(input(email, { firstName: "Mallory" }), "en")).resolves.toBeUndefined();
    const rows = await db.preRegistration.findMany({ where: { email } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id, firstName: "Nora", status: "CONFIRMED" });
    expect(mailTo(email).at(-1)!.subject).toBe("You're already on the list");
  });

  it("survives the same form being sent several times at once", async () => {
    const email = newEmail();
    await Promise.all(Array.from({ length: 5 }, () => register(input(email), "en")));
    expect(await db.preRegistration.count({ where: { email } })).toBe(1);
  });

  it.each([
    ["privacy", { privacy: undefined }],
    ["email", { email: "nobody" }],
    ["country", { country: "CH" }],
    ["products", { products: [] }],
  ])("rejects a form without a valid %s", (field, extra) => {
    const result = preRegistrationSchema.safeParse({ firstName: "Nora", email: "a@example.test", country: "BE", products: ["socks"], privacy: "on", ...extra });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual([field]);
  });

  it("can be withdrawn with the personal link only", async () => {
    const { id, email } = await confirmed();
    const key = param(mailTo(email).at(-1)!.url, "key");
    await expect(withdraw(id, "0".repeat(key.length))).rejects.toThrow();
    await withdraw(id, key);
    expect(await db.preRegistration.count({ where: { id } })).toBe(0);
  });

  it("turns an invitation into a shop with a Founding Maker badge, once", async () => {
    const { id, email } = await confirmed();
    expect(await invite([id], "admin")).toBe(1);
    const token = param(mailTo(email).at(-1)!.url, "token");
    const shop = activateSchema.parse({ shopName: "Nora knits", sellerType: "PRIVATE", terms: "on", adult: "on", password: "a-long-password-1" });
    await activateInvitation(token, shop);
    const seller = await db.sellerProfile.findFirstOrThrow({ where: { user: { email } }, include: { badges: true, user: true } });
    expect(seller.user.role).toBe("SELLER");
    expect(seller.badges.map((b) => b.type).sort()).toEqual(["FOUNDING_MAKER", "WOOLUP_MAKER"]);
    await expect(activateInvitation(token, shop)).rejects.toThrow();
  });

  it("exports a CSV that a spreadsheet can't be tricked with", async () => {
    const email = newEmail();
    await register(input(email, { firstName: "=HYPERLINK(1)", introduction: 'I say "hi", often' }), "en");
    const line = (await exportCsv({ q: email })).split("\r\n")[1]!;
    expect(line.startsWith("'=HYPERLINK(1),")).toBe(true);
    expect(line).toContain('"I say ""hi"", often"');
  });
});
