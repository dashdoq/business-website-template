import { msg } from "./errors";

export type Option = { value: string; label: string };

/** Seeded categories; administrators can edit them afterwards. */
export const DEFAULT_CATEGORIES = [
  { slug: "sweaters", name: msg("Sweaters") },
  { slug: "cardigans", name: msg("Cardigans") },
  { slug: "gloves-mittens", name: msg("Gloves and mittens") },
  { slug: "scarves", name: msg("Scarves") },
  { slug: "hats-beanies", name: msg("Hats and beanies") },
  { slug: "socks", name: msg("Socks") },
  { slug: "baby", name: msg("Baby clothing") },
  { slug: "blankets", name: msg("Blankets") },
  { slug: "accessories", name: msg("Accessories") },
  { slug: "other", name: msg("Other creations") },
] as const;

/** Fibre names follow Annex I of Regulation (EU) 1007/2011 where one exists. */
export const FIBRES: Option[] = [
  { value: "wool", label: msg("Wool") },
  { value: "merino", label: msg("Merino wool") },
  { value: "lambswool", label: msg("Lambswool") },
  { value: "alpaca", label: msg("Alpaca") },
  { value: "mohair", label: msg("Mohair") },
  { value: "cashmere", label: msg("Cashmere") },
  { value: "angora", label: msg("Angora") },
  { value: "yak", label: msg("Yak") },
  { value: "silk", label: msg("Silk") },
  { value: "cotton", label: msg("Cotton") },
  { value: "linen", label: msg("Linen") },
  { value: "viscose", label: msg("Viscose") },
  { value: "polyamide", label: msg("Polyamide") },
  { value: "acrylic", label: msg("Acrylic") },
  { value: "polyester", label: msg("Polyester") },
  { value: "elastane", label: msg("Elastane") },
];

export const COLORS: (Option & { hex: string })[] = [
  { value: "natural", label: msg("Natural"), hex: "#EFE6D5" },
  { value: "beige", label: msg("Beige"), hex: "#CDB998" },
  { value: "brown", label: msg("Brown"), hex: "#7A5A41" },
  { value: "grey", label: msg("Grey"), hex: "#9A958E" },
  { value: "charcoal", label: msg("Charcoal"), hex: "#3B3835" },
  { value: "black", label: msg("Black"), hex: "#1D1B1A" },
  { value: "red", label: msg("Red"), hex: "#A3372F" },
  { value: "terracotta", label: msg("Terracotta"), hex: "#B4522F" },
  { value: "pink", label: msg("Pink"), hex: "#D9A6A0" },
  { value: "yellow", label: msg("Yellow"), hex: "#D3A03E" },
  { value: "green", label: msg("Green"), hex: "#5C6B4E" },
  { value: "blue", label: msg("Blue"), hex: "#4A6480" },
  { value: "purple", label: msg("Purple"), hex: "#6E5573" },
  { value: "multicolour", label: msg("Multicolour"), hex: "" },
];

export const CARE: Option[] = [
  { value: "hand-wash", label: msg("Hand wash cold") },
  { value: "wool-cycle", label: msg("Machine wash, wool cycle, 30 °C") },
  { value: "do-not-tumble", label: msg("Do not tumble dry") },
  { value: "dry-flat", label: msg("Reshape and dry flat") },
  { value: "cool-iron", label: msg("Steam or cool iron only") },
  { value: "do-not-bleach", label: msg("Do not bleach") },
  { value: "air-only", label: msg("Air out instead of washing often") },
];

export const SIZES = [
  "One size", "XS", "S", "M", "L", "XL", "XXL",
  "0–3 months", "3–6 months", "6–12 months", "12–18 months", "18–24 months", "2–4 years", "4–6 years",
  "EU 36–38", "EU 39–41", "EU 42–44", "EU 45–47",
] as const;

export const PRODUCTION_TIMES: Option[] = [
  { value: "0", label: msg("Ready to send") },
  { value: "3", label: msg("Up to 3 days") },
  { value: "7", label: msg("Up to 1 week") },
  { value: "14", label: msg("Up to 2 weeks") },
  { value: "28", label: msg("Up to 4 weeks") },
  { value: "56", label: msg("Up to 8 weeks") },
];

export const SORTS: Option[] = [
  { value: "new", label: msg("Newest first") },
  { value: "popular", label: msg("Most loved") },
  { value: "price-asc", label: msg("Price, low to high") },
  { value: "price-desc", label: msg("Price, high to low") },
];

export const labelOf = (options: Option[], value: string) => options.find((o) => o.value === value)?.label ?? value;

export type Material = { fibre: string; percent: number };

/** The JSON column is only ever written by us, but never trust its shape blindly. */
export function readMaterials(value: unknown): Material[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (m): m is Material => !!m && typeof m === "object" && typeof m.fibre === "string" && typeof m.percent === "number",
  );
}
