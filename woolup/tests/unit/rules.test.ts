import { describe, expect, it } from "vitest";
import { createTranslator } from "@/i18n/translate";
import { catalogues } from "@/i18n/catalogues";
import { LOCALES, splitLocale } from "@/i18n/config";
import { EU_COUNTRIES } from "@/lib/countries";
import { commissionFor, formatMoney, parseEuros } from "@/lib/money";
import { quoteShipping } from "@/lib/shipping";
import { slugify } from "@/lib/slug";
import { earnedBadges } from "@/server/badges";
import { createOrderNumber, decrypt, encrypt, hashPassword, sign, signatureMatches, verifyPassword } from "@/server/crypto";
import { isPathOpen } from "@/server/launch-paths";
import { renderEmail } from "@/server/email";
import { createFormToken, judge } from "@/server/spam";
import { keyOwner, isValidKey } from "@/server/storage";

describe("launch phase", () => {
  const closed = { mode: "prelaunch", makerAccess: false } as const;
  it.each(["/", "/privacy", "/join/confirm", "/login", "/admin/launch", "/api/stripe/webhook"])("keeps %s open before launch", (path) => expect(isPathOpen(path, closed)).toBe(true));
  it.each(["/shop", "/product/x", "/maker/x", "/makers", "/cart", "/checkout", "/register", "/sell", "/dashboard", "/privacy-of-others", "/something-new"])("keeps %s closed before launch", (path) => expect(isPathOpen(path, closed)).toBe(false));
  it("lets invited makers prepare without opening the shop", () => {
    expect(isPathOpen("/dashboard/products", { ...closed, makerAccess: true })).toBe(true);
    expect(isPathOpen("/shop", { ...closed, makerAccess: true })).toBe(false);
  });
  it("opens everything once live", () => expect(isPathOpen("/shop", { mode: "live", makerAccess: false })).toBe(true));
});

describe("money", () => {
  it.each([["48.50", 4850], ["48,50", 4850], ["€ 12", 1200], ["0,5", 50], ["abc", null], ["-3", null], ["1.234", 123400], ["1.234,50", 123450], ["1.2345", null]])("reads %s as %s cents", (text, cents) => expect(parseEuros(text)).toBe(cents));
  it("formats euros for the reader's language", () => {
    expect(formatMoney(123450, "en")).toBe("€1,234.50");
    expect(formatMoney(123450, "de").replace(/\s/g, " ")).toBe("1.234,50 €");
  });
  it("rounds commission to whole cents", () => expect(commissionFor(995, 1000)).toBe(100));
});

describe("delivery", () => {
  const rate = (firstItemCents: number, extraItemCents: number) => ({ country: "DE", firstItemCents, extraItemCents, minDays: 2, maxDays: 5 });
  it("charges the dearest first piece once and the rest as extras", () => {
    expect(quoteShipping([{ quantity: 1, rate: rate(400, 100), productionDays: 0 }, { quantity: 2, rate: rate(900, 200), productionDays: 7 }])).toMatchObject({ cents: 900 + 200 + 100 });
  });
  it("adds the time to make it", () => expect(quoteShipping([{ quantity: 1, rate: rate(400, 100), productionDays: 7 }])!.maxDays).toBeGreaterThan(5));
  it("has no price when a piece can't go there", () => expect(quoteShipping([{ quantity: 1, rate: undefined, productionDays: 0 }])).toBeNull());
});

describe("badges", () => {
  const rules = { topRatedMinReviews: 10, topRatedMinAverage: 4.8, experiencedMinSales: 25 };
  const base = { isFounding: false, verified: false, ratingAverage: 0, ratingCount: 0, salesCount: 0 };
  it("never claims verification for simply having a shop", () => expect([...earnedBadges({ ...base, isFounding: true }, rules)].sort()).toEqual(["FOUNDING_MAKER", "WOOLUP_MAKER"]));
  it("needs both a high rating and enough reviews", () => {
    expect(earnedBadges({ ...base, ratingAverage: 5, ratingCount: 9 }, rules).has("TOP_RATED_MAKER")).toBe(false);
    expect(earnedBadges({ ...base, ratingAverage: 4.8, ratingCount: 10 }, rules).has("TOP_RATED_MAKER")).toBe(true);
  });
  it("counts completed sales", () => expect(earnedBadges({ ...base, salesCount: 25 }, rules).has("EXPERIENCED_MAKER")).toBe(true));
});

describe("secrets", () => {
  it("hashes passwords with a salt", async () => {
    const [a, b] = await Promise.all([hashPassword("moss stitch"), hashPassword("moss stitch")]);
    expect(a).not.toBe(b);
    expect(await verifyPassword("moss stitch", a)).toBe(true);
    expect(await verifyPassword("garter stitch", a)).toBe(false);
  });
  it("notices tampering with encrypted values", () => {
    const secret = encrypt("123456782");
    expect(decrypt(secret)).toBe("123456782");
    expect(() => decrypt(secret.slice(0, -4) + "AAAA")).toThrow();
  });
  it("ties a signature to its purpose", () => expect(signatureMatches("form", "1", sign("manage", "1"))).toBe(false));
  it("makes order numbers without look-alike characters", () => {
    for (let i = 0; i < 200; i++) expect(createOrderNumber()).toMatch(/^WU-[^01OIL]{4}-[^01OIL]{4}$/);
  });
});

describe("spam check", () => {
  const form = (fields: Record<string, string>) => Object.entries(fields).reduce((f, [k, v]) => (f.set(k, v), f), new FormData());
  const later = Date.now() + 10_000;
  it("accepts a person", () => expect(judge(form({ website: "", formToken: createFormToken() }), later)).toBe("human"));
  it("rejects the honeypot, instant posts, old pages and forged tokens", () => {
    expect(judge(form({ website: "x", formToken: createFormToken() }), later)).toBe("bot");
    expect(judge(form({ formToken: createFormToken() }))).toBe("bot");
    expect(judge(form({ formToken: createFormToken() }), Date.now() + 86_400_000)).toBe("bot");
    expect(judge(form({ formToken: `${Date.now()}.abc` }), later)).toBe("bot");
  });
});

describe("files", () => {
  it("only accepts keys we made ourselves", () => {
    const key = `public/seller1/${"a".repeat(32)}.webp`;
    expect(["../../.env", "public/../x.webp", "/etc/passwd", "public/a/b.svg"].filter(isValidKey)).toEqual([]);
    expect(keyOwner(key)).toBe("seller1");
  });
});

describe("languages", () => {
  it("falls back to English and picks plurals", () => {
    const { t, tn } = createTranslator("pl", { "Hello {name}": "Cześć {name}" });
    expect(t("Hello {name}", { name: "Ola" })).toBe("Cześć Ola");
    expect(t("Not translated")).toBe("Not translated");
    expect(tn(1, { one: "{count} piece", other: "{count} pieces" })).toBe("1 piece");
  });
  it("treats unknown prefixes as normal paths", () => expect(splitLocale("/shop")).toEqual({ locale: "en", path: "/shop" }));
  it("keeps every {placeholder} in the translations", () => {
    const names = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [locale, texts] of Object.entries(catalogues)) {
      for (const [key, text] of Object.entries(texts)) if (text) expect({ locale, key, names: names(text) }).toEqual({ locale, key, names: names(key) });
    }
  });
  it("opens links from emails in the reader's language, once that language is switched on", () => {
    const mail = () => renderEmail({ locale: "nl", subject: "", heading: "", paragraphs: ["Lees http://localhost:3000/withdrawal. En http://localhost:3000/nl/shop"], button: { label: "Ga", url: "http://localhost:3000/join/confirm?token=a" } }).text;
    const dutch = LOCALES.find((l) => l.code === "nl")! as { enabled: boolean };
    const before = dutch.enabled;
    try {
      dutch.enabled = false;
      expect(mail()).toContain("localhost:3000/join/confirm?token=a");
      dutch.enabled = true;
      expect(mail()).toContain("localhost:3000/nl/join/confirm?token=a");
      expect(mail()).toContain("localhost:3000/nl/withdrawal. En http://localhost:3000/nl/shop");
    } finally {
      dutch.enabled = before;
    }
  });
  it("covers all 27 member states", () => expect(new Set(EU_COUNTRIES).size).toBe(27));
  it("makes readable addresses from any European name", () => expect(slugify("Žofie's Šály & Čepice ßöł")).toMatch(/^[a-z0-9-]+$/));
});
