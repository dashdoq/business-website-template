import { z } from "zod";
import { isEuCountry } from "@/lib/countries";
import { UserError, msg } from "@/lib/errors";
import { requiredText } from "@/lib/fields";
import { parseEuros } from "@/lib/money";
import type { Rate } from "@/lib/shipping";
import { db } from "./db";

const row = z.object({ country: z.string(), first: z.string(), extra: z.string(), minDays: z.string(), maxDays: z.string() });

/** One row per country. Prices arrive as people typed them, like "6,50". */
export const shippingSchema = z.object({
  name: requiredText(msg("Give this profile a name."), 60),
  rates: z.string().transform((text, ctx): Rate[] => {
    const problem = (message: string) => {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    let rows: z.output<typeof row>[];
    try {
      rows = z.array(row).max(27).parse(JSON.parse(text));
    } catch {
      return problem(msg("Something in this part couldn't be read. Check it and try again."));
    }
    if (!rows.length) return problem(msg("Choose at least one country."));
    if (new Set(rows.map((r) => r.country)).size !== rows.length) return problem(msg("A country is listed twice."));
    const rates: Rate[] = [];
    for (const r of rows) {
      const firstItemCents = parseEuros(r.first || "0");
      const extraItemCents = parseEuros(r.extra || "0");
      const [minDays, maxDays] = [Number(r.minDays), Number(r.maxDays)];
      if (!isEuCountry(r.country)) return problem(msg("Choose countries in the European Union."));
      if (firstItemCents === null || extraItemCents === null || firstItemCents > 50_000 || extraItemCents > 50_000) return problem(msg("Check the prices. Enter amounts like 6.50, up to €500."));
      if (![minDays, maxDays].every((d) => Number.isInteger(d) && d >= 1 && d <= 60) || minDays > maxDays) return problem(msg("Check the delivery days. The first number can't be higher than the second."));
      rates.push({ country: r.country, firstItemCents, extraItemCents, minDays, maxDays });
    }
    return rates;
  }),
});

export async function saveShippingProfile(sellerId: string, id: string | null, input: z.output<typeof shippingSchema>): Promise<void> {
  await db.$transaction(async (tx) => {
    if (id) {
      const { count } = await tx.shippingProfile.updateMany({ where: { id, sellerId }, data: { name: input.name } });
      if (!count) throw new UserError("We couldn't find this shipping profile.");
      await tx.shippingRate.deleteMany({ where: { profileId: id } });
      await tx.shippingRate.createMany({ data: input.rates.map((r) => ({ ...r, profileId: id })) });
      return;
    }
    if ((await tx.shippingProfile.count({ where: { sellerId } })) >= 20) throw new UserError("You can have up to 20 shipping profiles.");
    await tx.shippingProfile.create({ data: { sellerId, name: input.name, rates: { create: input.rates } } });
  });
}
