import { hash, type ColorAt } from "./render";

/** Colourwork charts, one character per stitch. "." is the ground; other characters index the yarns. */
export const CHARTS = {
  star: [
    ".........x.........",
    "x...x...xxx...x...x",
    "xx.xx....x....xx.xx",
    "xxxxx.xx.x.xx.xxxxx",
    ".xxxxxxx...xxxxxxx.",
    "..xxxxxxx.xxxxxxx..",
    ".xxxxxxx...xxxxxxx.",
    "xxxxx.xx.x.xx.xxxxx",
    "xx.xx....x....xx.xx",
    "x...x...xxx...x...x",
    ".........x.........",
    "...................",
  ],
  diamond: ["....x....", "...xxx...", "..xx.xx..", ".xx.x.xx.", "xx.xxx.xx", ".xx.x.xx.", "..xx.xx..", "...xxx...", "....x....", "........."],
  peaks: ["...x....", "..xxx...", ".xxxxx..", "xxxxxxx.", "xx...xxx", "x.....xx", "........", "........"],
  crosses: ["x...x.", ".x.x..", "..x...", ".x.x..", "x...x.", "......"],
  lice: ["x...", "....", "..x.", "...."],
  waves: ["..xxx.....", ".xx.xx....", "xx...xx..x", "x.....xxxx", "..........", ".........."],
  checks: ["xx..", "xx..", "..xx", "..xx"],
  leaves: ["....x....", "...xxx...", "x..xxx..x", "xx..x..xx", ".xx.x.xx.", "..xxxxx..", "....x....", "....x...."],
  tulip: ["..x.x.x..", "..xxxxx..", "..xxxxx..", "...xxx...", "....x....", ".xx.x.xx.", "..xxxxx..", "....x....", "........."],
  steps: ["x.......", "xx......", ".xx.....", "..xx....", "...xx...", "....xx..", ".....xx.", "......xx"],
  hearts: [".xx.xx..", "xxxxxxx.", "xxxxxxx.", ".xxxxx..", "..xxx...", "...x....", "........"],
  zigzag: ["x...x...", "xx.xx.xx", ".xxx.xxx", "..x...x.", "........"],
  hooks: ["xxxxx.", "x.....", "x.xxx.", "x.x.x.", "xxx.x.", "......"],
  fern: ["x..x..x.", ".x.x.x..", "..xxx...", "...x....", "x..x..x.", ".x.x.x..", "..xxx...", "...x...."],
  stripes: ["xxxx", "xxxx", "....", "....", "....", "....", "....", "...."],
} satisfies Record<string, string[]>;

export type ChartName = keyof typeof CHARTS;

const mod = (n: number, m: number) => ((n % m) + m) % m;

export const chart = (name: ChartName, ground: string, yarn: string): ColorAt => {
  const rows = CHARTS[name];
  return (col, row) => {
    const line = rows[mod(row, rows.length)]!;
    return line[mod(col, line.length)] === "x" ? yarn : ground;
  };
};

type Band = { chart?: ChartName; rows: number; ground: string; yarn?: string };

/** Stacks charted bands from `start` downwards; plain ground everywhere else. */
export const bands = (base: string, start: number, list: Band[]): ColorAt => (col, row) => {
  let offset = row - start;
  if (offset < 0) return base;
  for (const band of list) {
    if (offset < band.rows) {
      if (!band.chart) return band.ground;
      const rows = CHARTS[band.chart];
      const line = rows[mod(offset, rows.length)]!;
      return line[mod(col, line.length)] === "x" ? band.yarn! : band.ground;
    }
    offset -= band.rows;
  }
  return base;
};

export const stripes = (colors: string[], each: number): ColorAt => (_col, row) => colors[mod(Math.floor(row / each), colors.length)]!;

/** Two plies spun together: stitches flicker between shades. */
export const marl = (colors: string[], seed = 1): ColorAt => (col, row) => colors[Math.floor(hash(col, row, seed) * colors.length)]!;
