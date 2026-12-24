import { z } from "zod";
import { msg } from "@/lib/errors";
import { env } from "@/lib/env";
import { db } from "./db";

const schemas = {
  launch: z.object({
    mode: z.enum(["prelaunch", "live"]).default("prelaunch"),
    /** During pre-launch, lets invited makers prepare their shops while the public site stays closed. */
    makerAccess: z.boolean().default(false),
  }),
  commerce: z.object({
    commissionBps: z.number().int().min(0).max(5000).default(1000),
    /** Shipped orders complete by themselves after this many days without a problem reported. */
    autoCompleteDays: z.number().int().min(1).max(90).default(21),
  }),
  badges: z.object({
    topRatedMinReviews: z.number().int().min(1).default(10),
    topRatedMinAverage: z.number().min(1).max(5).default(4.8),
    experiencedMinSales: z.number().int().min(1).default(25),
  }),
  // The texts below are translated; once an administrator writes their own, every language shows that.
  home: z.object({
    heroTitle: z.string().default(msg("Knitted by someone, for someone.")),
    heroText: z
      .string()
      .default(msg("Sweaters, mittens, blankets and small wonders, made by hand by people across the European Union.")),
    heroImage: z.string().default("/images/hero-market.webp"),
    storyTitle: z.string().default(msg("Every piece starts with a person")),
    storyText: z
      .string()
      .default(
        msg("Behind each listing is someone with a favourite chair, a basket of yarn and a way of doing things. Read their story before you choose."),
      ),
  }),
} as const;

export type SettingKey = keyof typeof schemas;
export type Settings = { [K in SettingKey]: z.infer<(typeof schemas)[K]> };

const TTL = 5_000;
/** Kept on globalThis because the proxy and the pages are separate bundles in one process. */
const shared = globalThis as unknown as { woolupSettings?: { at: number; value: Settings } };

export async function getSettings(): Promise<Settings> {
  const memo = shared.woolupSettings;
  if (memo && Date.now() - memo.at < TTL) return memo.value;
  const rows = await db.siteSetting.findMany();
  const read = <K extends SettingKey>(key: K): Settings[K] => {
    const stored = rows.find((r) => r.key === key)?.value ?? {};
    const parsed = schemas[key].safeParse(stored);
    return (parsed.success ? parsed.data : schemas[key].parse({})) as Settings[K];
  };
  const value: Settings = {
    launch: read("launch"),
    commerce: read("commerce"),
    badges: read("badges"),
    home: read("home"),
  };
  const forced = env().LAUNCH_MODE;
  if (forced) value.launch = { ...value.launch, mode: forced };
  shared.woolupSettings = { at: Date.now(), value };
  return value;
}

export async function updateSettings<K extends SettingKey>(key: K, patch: Partial<Settings[K]>): Promise<void> {
  const row = await db.siteSetting.findUnique({ where: { key } });
  const current = schemas[key].safeParse(row?.value ?? {});
  const value = schemas[key].parse({ ...(current.success ? current.data : {}), ...patch });
  await db.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
  shared.woolupSettings = undefined;
}

export const clearSettingsCache = () => {
  shared.woolupSettings = undefined;
};

export const isLive = async () => (await getSettings()).launch.mode === "live";
