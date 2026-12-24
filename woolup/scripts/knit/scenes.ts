import { EU_COUNTRIES } from "../../src/lib/countries";
import { bands, chart, marl, stripes, type ChartName } from "./charts";
import { beanie, blanket, cardigan, headband, mitten, needles, place, scarf, sock, sweater } from "./garments";
import type { Part, Scene } from "./render";

const C = {
  natural: "#EFE3CC", cream: "#E3D2B4", oat: "#CBB48F", camel: "#A97F54", brown: "#6A4A33",
  terracotta: "#B24E2B", rust: "#8E3A1F", rose: "#CF9A8E", ochre: "#C98F35",
  sage: "#A0A892", moss: "#646C58", pine: "#434D45", mist: "#A9B4B5", denim: "#4C647C", navy: "#2B3A4C",
  grey: "#9C968D", charcoal: "#3A3632", plum: "#6C4657",
};

const portrait = (background: string, parts: Part[], seed = 1, surface: Scene["surface"] = "plaster"): Scene => ({ width: 1000, height: 1250, background, surface, parts, seed });

/** Icelandic-style round yoke. */
const yoke = (base: string, a: string, b: string) =>
  bands(base, 17, [
    { rows: 2, ground: a },
    { chart: "zigzag", rows: 5, ground: base, yarn: a },
    { chart: "leaves", rows: 8, ground: base, yarn: b },
    { rows: 1, ground: a },
    { chart: "crosses", rows: 6, ground: base, yarn: a },
    { chart: "lice", rows: 4, ground: base, yarn: b },
  ]);

/** Detail shots: the same fabric, close enough to see the plies. */
const swatch = (color: Parameters<typeof chart>[1] | ReturnType<typeof chart>, options: { stitch?: "stockinette" | "cable" | "garter" | "moss" | "rib"; gauge?: number; angle?: number; seed?: number } = {}): Scene => ({
  width: 1000, height: 1250, background: "#000000", seed: options.seed ?? 3,
  parts: [{ kind: "knit", path: "M-90 -90 L1090 -90 L1090 1340 L-90 1340 Z", color, stitch: options.stitch, gauge: options.gauge ?? 46, angle: options.angle ?? -8, volume: 0, folds: 1.1, shadow: 0, fuzz: 1.6 }],
});

/** One square of the blanket per member state. The patterns are ours, not national motifs. */
const SQUARES: [ChartName, string, string][] = [
  ["star", C.terracotta, C.natural], ["lice", C.natural, C.moss], ["diamond", C.moss, C.cream], ["hearts", C.cream, C.terracotta],
  ["waves", C.mist, C.navy], ["peaks", C.charcoal, C.oat], ["crosses", C.natural, C.rust], ["leaves", C.ochre, C.brown],
  ["checks", C.sage, C.natural], ["zigzag", C.rose, C.rust], ["tulip", C.natural, C.terracotta], ["hooks", C.oat, C.charcoal],
  ["fern", C.pine, C.sage], ["steps", C.terracotta, C.ochre], ["star", C.cream, C.pine], ["stripes", C.natural, C.denim],
  ["diamond", C.rust, C.rose], ["lice", C.moss, C.natural], ["zigzag", C.oat, C.moss], ["tulip", C.ochre, C.natural],
  ["leaves", C.natural, C.brown], ["peaks", C.sage, C.pine], ["hearts", C.charcoal, C.rose], ["crosses", C.terracotta, C.cream],
  ["fern", C.cream, C.camel], ["hooks", C.denim, C.natural], ["star", C.natural, C.charcoal],
];
const square = (index: number): Scene => {
  const [name, ground, yarn] = SQUARES[index]!;
  return {
    width: 420, height: 420, background: "#CBB79A", seed: index + 1,
    parts: [
      { kind: "knit", path: "M-20 -20 L440 -20 L440 440 L-20 440 Z", stitch: "garter", gauge: 13, color: "#EADCC3", volume: 0, folds: 0.4, shadow: 0, fuzz: 0.4 },
      { kind: "knit", path: "M17 18 Q210 12 403 17 Q408 210 403 403 Q210 408 17 403 Q12 210 17 18 Z", gauge: 14.6, origin: [210, 14], color: chart(name, ground, yarn), volume: 0.35, folds: 0.35, shadow: 0.5, fuzz: 0.8 },
    ],
  };
};

const hero = (): Scene => ({
  width: 2000, height: 1500, background: "#DCCDB3", surface: "linen", seed: 8,
  parts: [
    ...place(blanket({ color: chart("lice", C.sage, C.natural), edge: C.natural, gauge: 17 }), { x: -340, y: 520, scale: 1.15, rotate: -14 }),
    ...place(sweater({ body: C.natural, rib: C.natural, yoke: yoke(C.natural, C.terracotta, C.moss), gauge: 13 }), { x: 640, y: 190, scale: 1.62, rotate: 7 }),
    needles(150, 420, 640, 1010, 17),
    needles(300, 330, 560, 1050, 17),
    { kind: "ball", x: 470, y: 640, r: 208, color: C.terracotta, seed: 3 },
    { kind: "ball", x: 178, y: 268, r: 148, color: C.moss, seed: 5 },
    { kind: "ball", x: 1840, y: 1330, r: 210, color: C.ochre, seed: 9 },
    { kind: "svg", shadow: "", markup: `<path d="M620 780 C800 900 640 1060 740 1190 S980 1270 900 1440" fill="none" stroke="#8E3A1F" stroke-width="13" stroke-linecap="round"/><path d="M619 779 C799 899 639 1059 739 1189 S979 1269 899 1439" fill="none" stroke="#C2603A" stroke-width="8" stroke-linecap="round" stroke-dasharray="7 5"/>` },
  ],
});

const heroMarket = (): Scene => ({
  width: 2200, height: 1300, background: "#8E9A7E", surface: "plaster", seed: 12,
  parts: [
    ...place(cardigan({ body: C.oat, rib: C.oat, stitch: "cable", gauge: 14 }), { x: 1330, y: 120, scale: 1.25, rotate: 9 }),
    ...place(beanie({ crown: chart("peaks", C.terracotta, C.natural), brim: C.terracotta, pompom: C.natural }), { x: 560, y: 250, scale: 0.72, rotate: -12 }),
    ...place(mitten({ hand: chart("star", C.natural, C.charcoal), cuff: C.natural }), { x: 420, y: -300, scale: 0.6, rotate: 24 }),
    ...place(mitten({ hand: chart("star", C.natural, C.charcoal), cuff: C.natural }), { x: 760, y: -280, scale: 0.6, rotate: 8 }),
    { kind: "ball", x: 1080, y: 1120, r: 150, color: C.ochre, seed: 4 },
  ],
});

const single = (parts: ReturnType<typeof sweater> | Part[], background: string, seed: number, options?: Parameters<typeof place>[1]) => () => portrait(background, place(parts as Part[], options), seed);
const pair = (make: () => ReturnType<typeof mitten>, background: string, seed: number, flip = false) => () =>
  portrait(background, [
    ...place(make(), { x: -185, y: 40, scale: 0.74, rotate: flip ? -4 : -14 }),
    ...place(make(), { x: 195, y: 10, scale: 0.74, rotate: flip ? 7 : 12 }),
  ], seed);

export const SCENES: Record<string, () => Scene> = {
  hero,
  "hero-market": heroMarket,
  "texture-stockinette": () => ({ ...swatch(C.natural, { gauge: 44, angle: 0 }), width: 1600, height: 1000, parts: [{ kind: "knit", path: "M-90 -90 L1700 -90 L1700 1100 L-90 1100 Z", color: C.natural, gauge: 44, volume: 0, folds: 1.1, shadow: 0, fuzz: 1.2 }] }),
  "texture-colourwork": () => ({ ...swatch(chart("star", C.terracotta, C.natural), { gauge: 34, angle: -10 }), width: 1600, height: 1200, parts: [{ kind: "knit", path: "M-90 -90 L1700 -90 L1700 1300 L-90 1300 Z", color: chart("star", C.terracotta, C.natural), gauge: 34, angle: -10, volume: 0, folds: 1.3, shadow: 0, fuzz: 1.4 }] }),
  "making": () => ({
    width: 1400, height: 1500, background: "#B9A58A", surface: "linen", seed: 21,
    parts: [
      { kind: "knit", path: "M230 420 Q700 380 1180 440 L1230 1120 Q700 1190 200 1100 Z", color: bands(C.sage, -8, [{ rows: 2, ground: C.natural }, { chart: "tulip", rows: 9, ground: C.sage, yarn: C.natural }, { rows: 2, ground: C.natural }]), gauge: 25, angle: 1, volume: 0.6, folds: 0.8 },
      needles(110, 372, 1310, 436, 22),
      needles(1330, 250, 560, 470, 22),
      { kind: "ball", x: 1090, y: 1290, r: 185, color: C.sage, seed: 2 },
      { kind: "ball", x: 330, y: 1330, r: 140, color: C.natural, seed: 7 },
    ],
  }),
  ...Object.fromEntries(EU_COUNTRIES.map((code, i) => [`blanket/${code.toLowerCase()}`, () => square(i)])),

  // Demonstration products: a full view and a detail each.
  "demo/yoke-sweater": single(sweater({ body: C.natural, rib: C.natural, yoke: yoke(C.natural, C.rust, C.moss) }), "#C9A48D", 31),
  "demo/yoke-sweater-detail": () => swatch(chart("leaves", C.natural, C.moss), { seed: 31 }),
  "demo/cable-sweater": single(sweater({ body: C.cream, rib: C.cream, stitch: "cable", turtleneck: true, gauge: 14 }), "#8D987C", 32),
  "demo/cable-sweater-detail": () => swatch(C.cream, { stitch: "cable", gauge: 30, seed: 32 }),
  "demo/striped-sweater": single(sweater({ body: stripes([C.navy, C.navy, C.navy, C.natural], 3), rib: C.navy }), "#E2D6C2", 33),
  "demo/striped-sweater-detail": () => swatch(stripes([C.navy, C.navy, C.navy, C.natural], 3), { seed: 33 }),
  "demo/moss-cardigan": single(cardigan({ body: C.moss, rib: C.moss, stitch: "moss" }) as Part[], "#DCCBB0", 34),
  "demo/moss-cardigan-detail": () => swatch(C.moss, { stitch: "moss", gauge: 34, seed: 34 }),
  "demo/rust-cardigan": single(cardigan({ body: marl([C.terracotta, C.terracotta, C.rust]), rib: C.rust }) as Part[], "#CFC6B4", 35),
  "demo/rust-cardigan-detail": () => swatch(marl([C.terracotta, C.terracotta, C.rust]), { seed: 35 }),
  "demo/star-mittens": pair(() => mitten({ hand: chart("star", C.natural, C.charcoal), cuff: C.charcoal }), "#A9B2A0", 36),
  "demo/star-mittens-detail": () => swatch(chart("star", C.natural, C.charcoal), { gauge: 40, seed: 36 }),
  "demo/plain-mittens": pair(() => mitten({ hand: marl([C.rose, C.rose, "#BD8579"]), cuff: C.rose }), "#E6DAC6", 37),
  "demo/plain-mittens-detail": () => swatch(marl([C.rose, C.rose, "#BD8579"]), { seed: 37 }),
  "demo/garter-scarf": single(scarf({ color: C.ochre, fringeColor: C.ochre }) as Part[], "#B9BFB2", 38),
  "demo/garter-scarf-detail": () => swatch(C.ochre, { stitch: "garter", gauge: 40, seed: 38 }),
  "demo/striped-scarf": single(scarf({ color: stripes([C.moss, C.natural, C.terracotta, C.natural], 6), fringeColor: C.moss, stitch: "stockinette" }) as Part[], "#D8C7AA", 39),
  "demo/striped-scarf-detail": () => swatch(stripes([C.moss, C.natural, C.terracotta, C.natural], 5), { seed: 39 }),
  "demo/pompom-beanie": single(beanie({ crown: chart("peaks", C.terracotta, C.natural), brim: C.terracotta, pompom: C.natural }) as Part[], "#D9CDB9", 40, { scale: 0.9 }),
  "demo/pompom-beanie-detail": () => swatch(chart("peaks", C.terracotta, C.natural), { seed: 40 }),
  "demo/rib-beanie": single(beanie({ crown: C.charcoal, brim: C.charcoal, stitch: "rib" }) as Part[], "#C4A78C", 41, { scale: 0.95, y: 30 }),
  "demo/rib-beanie-detail": () => swatch(C.charcoal, { stitch: "rib", gauge: 40, seed: 41 }),
  "demo/forest-socks": pair(() => sock({ leg: chart("zigzag", C.pine, C.natural), cuff: C.pine, heel: C.terracotta }), "#DACBB2", 42, true),
  "demo/forest-socks-detail": () => swatch(chart("zigzag", C.pine, C.natural), { seed: 42 }),
  "demo/house-socks": pair(() => sock({ leg: marl([C.grey, C.grey, "#857F77"]), cuff: C.natural, heel: C.ochre }), "#98A28A", 43, true),
  "demo/house-socks-detail": () => swatch(marl([C.grey, C.grey, "#857F77"]), { seed: 43 }),
  "demo/baby-cardigan": single(cardigan({ body: chart("lice", C.natural, C.sage), rib: C.sage, gauge: 21 }) as Part[], "#DDBFB0", 44, { scale: 0.82 }),
  "demo/baby-cardigan-detail": () => swatch(chart("lice", C.natural, C.sage), { seed: 44 }),
  "demo/baby-hat": single(beanie({ crown: C.sage, brim: C.natural, pompom: C.sage, gauge: 25 }) as Part[], "#EADFCB", 45, { scale: 0.7, y: 40 }),
  "demo/baby-hat-detail": () => swatch(C.sage, { seed: 45 }),
  "demo/tulip-blanket": single(blanket({ color: chart("tulip", C.natural, C.terracotta), edge: C.terracotta, gauge: 15 }), "#A7AE99", 46),
  "demo/tulip-blanket-detail": () => swatch(chart("tulip", C.natural, C.terracotta), { gauge: 38, seed: 46 }),
  "demo/cable-blanket": single(blanket({ color: C.mist, edge: C.mist, stitch: "cable", gauge: 17 }), "#CDB79A", 47),
  "demo/cable-blanket-detail": () => swatch(C.mist, { stitch: "cable", gauge: 30, seed: 47 }),
  "demo/cable-headband": single(headband({ color: C.plum }), "#D6CBB8", 48, { y: -40 }),
  "demo/cable-headband-detail": () => swatch(C.plum, { stitch: "cable", gauge: 30, seed: 48 }),
};
