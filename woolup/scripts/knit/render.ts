/**
 * A small software renderer for knitted fabric.
 *
 * Every garment is a stack of parts. A part is an SVG outline filled with real stitches:
 * each pixel is mapped into fabric space, the yarn's height is computed there, and the
 * result is lit from the top left. No photographs or third-party images are involved.
 */
import sharp, { type Sharp } from "sharp";

export type Stitch = "stockinette" | "rib" | "garter" | "moss" | "cable";
export type ColorAt = (col: number, row: number) => string;

export type KnitPart = {
  kind: "knit";
  path: string;
  stitch?: Stitch;
  /** Width of one stitch in pixels. */
  gauge?: number;
  /** Rotation of the fabric inside the outline, in degrees. */
  angle?: number;
  /** Fabric origin; defaults to the middle of the canvas. */
  origin?: [number, number];
  /** Knitted in the round from this point outwards, as in a yoke or a crown. */
  polar?: { x: number; y: number };
  color: string | ColorAt;
  /** How round the piece looks, 0–1. */
  volume?: number;
  /** Strength of the large soft folds, 0–1. */
  folds?: number;
  shadow?: number;
  fuzz?: number;
};
export type BallPart = { kind: "ball"; x: number; y: number; r: number; color: string; seed?: number };
export type PompomPart = { kind: "pompom"; x: number; y: number; r: number; color: string; seed?: number };
/** Anything that isn't yarn: buttons, needles, labels. */
export type SvgPart = { kind: "svg"; markup: string; shadow?: string };
export type Part = KnitPart | BallPart | PompomPart | SvgPart;

export type Scene = { width: number; height: number; background: string; surface?: "linen" | "plaster"; parts: Part[]; seed?: number };

type RGB = [number, number, number];
const LIGHT: RGB = normalize([-0.52, -0.62, 0.78]);

function normalize([x, y, z]: RGB): RGB {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}

const rgbCache = new Map<string, RGB>();
/** Hex to linear light, so shading behaves like light rather than like paint. */
function rgb(hex: string): RGB {
  let value = rgbCache.get(hex);
  if (!value) {
    const n = Number.parseInt(hex.slice(1), 16);
    value = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 2.2) as RGB;
    rgbCache.set(hex, value);
  }
  return value;
}

export function hash(x: number, y: number, seed = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash(xi, yi, seed) * (1 - sx) + hash(xi + 1, yi, seed) * sx;
  const bottom = hash(xi, yi + 1, seed) * (1 - sx) + hash(xi + 1, yi + 1, seed) * sx;
  return top * (1 - sy) + bottom * sy;
}

const fbm = (x: number, y: number, seed: number) =>
  noise(x, y, seed) * 0.6 + noise(x * 2.1, y * 2.1, seed + 1) * 0.28 + noise(x * 4.3, y * 4.3, seed + 2) * 0.12;

/** Result of one fabric lookup; reused to avoid allocating millions of objects. */
const hit = { h: 0, col: 0, row: 0 };

/** Stockinette: rows of V-shaped stitches, each one growing out of the V below it. */
function stockinette(u: number, v: number, w: number): void {
  const rowH = w * 0.8;
  const col = Math.floor(u / w);
  const x = u / w - col - 0.5;
  const ax = Math.abs(x);
  const base = Math.floor(v / rowH);
  let best = 0;
  let bestRow = base;
  for (let row = base - 1; row <= base + 1; row++) {
    const y = v / rowH - row;
    const along = (y - 0.5) / 1.02;
    if (along < -1 || along > 1) continue;
    const across = (ax - (0.335 - 0.17 * y)) / 0.215;
    const d = across * across + along * along * along * along;
    if (d >= 1) continue;
    const twist = Math.sin((y * 1.9 + across * 0.42 * (x < 0 ? -1 : 1)) * Math.PI * 2) * 0.07;
    const h = Math.sqrt(1 - d) * (1 + twist) - (y - 0.5) * 0.24;
    if (h > best) {
      best = h;
      bestRow = row;
    }
  }
  hit.h = best;
  hit.col = col;
  hit.row = bestRow;
}

function fabric(stitch: Stitch, u: number, v: number, w: number): void {
  if (stitch === "stockinette") return stockinette(u, v, w);
  const rowH = w * 0.8;
  if (stitch === "rib") {
    const pair = u / (w * 2);
    const inPair = pair - Math.floor(pair);
    stockinette(u, v, w);
    const ridge = Math.cos((inPair - 0.25) * Math.PI * 2) * 0.5 + 0.5;
    hit.h = hit.h * (0.35 + 0.65 * ridge) + ridge * 0.9 - 0.45;
    return;
  }
  if (stitch === "garter" || stitch === "moss") {
    const row = Math.floor(v / rowH);
    const shift = row % 2 ? 0.5 : 0;
    const cell = u / w + shift;
    const col = Math.floor(cell);
    const x = cell - col - 0.5;
    const y = v / rowH - row - 0.5;
    // Purl bumps: short arcs lying across the fabric.
    const arc = (y + (x * x - 0.12) * (stitch === "garter" ? 1.1 : 0.7)) / 0.44;
    const d = arc * arc + (x / 0.56) ** 4;
    const twist = Math.sin((x * 2.6 + arc * 0.4) * Math.PI * 2) * 0.07;
    hit.h = d < 1 ? Math.sqrt(1 - d) * (1 + twist) : 0;
    hit.col = col;
    hit.row = row;
    return;
  }
  // Cable: two ropes of three stitches crossing over a purl ground, one centred on the origin.
  const repeat = w * 11;
  const k = Math.round(u / repeat);
  const x = u - k * repeat;
  const phase = (v / (w * 11)) * Math.PI * 2 + (k % 2 ? Math.PI : 0);
  const swing = w * 1.75;
  const half = w * 1.55;
  let done = false;
  for (const side of Math.cos(phase) > 0 ? [1, -1] : [-1, 1]) {
    const centre = Math.sin(phase) * swing * side;
    const off = (x - centre) / half;
    if (Math.abs(off) > 1) continue;
    stockinette(x - centre + w * 1.5, v, w);
    const over = Math.cos(phase) * side > 0;
    hit.h = hit.h * 0.8 + Math.sqrt(1 - off * off) * (over ? 1.9 : 1.2);
    done = true;
    break;
  }
  if (!done) {
    fabric("garter", u, v, w);
    hit.h = hit.h * 0.55 - 0.1;
  }
  hit.col = Math.floor(u / w);
  hit.row = Math.floor(v / rowH);
}

async function rasterise(svg: string, width: number, height: number, blur = 0): Promise<Uint8Array> {
  let image = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#000"/>${svg}</svg>`));
  if (blur) image = sharp(await image.png().toBuffer()).blur(blur);
  return image.removeAlpha().toColourspace("b-w").raw().toBuffer();
}

class Canvas {
  readonly data: Float32Array;
  constructor(readonly width: number, readonly height: number) {
    this.data = new Float32Array(width * height * 3);
  }

  shade(i: number, factor: number) {
    this.data[i]! *= factor;
    this.data[i + 1]! *= factor;
    this.data[i + 2]! *= factor;
  }

  blend(i: number, r: number, g: number, b: number, a: number) {
    this.data[i] = this.data[i]! * (1 - a) + r * a;
    this.data[i + 1] = this.data[i + 1]! * (1 - a) + g * a;
    this.data[i + 2] = this.data[i + 2]! * (1 - a) + b * a;
  }

  background(hex: string, surface: Scene["surface"], seed: number) {
    const [r, g, b] = rgb(hex);
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const falloff = 1.12 - 0.34 * ((x / this.width) * 0.45 + (y / this.height) * 0.55);
        let texture = 0.94 + fbm(x / 210, y / 210, seed) * 0.12;
        if (surface === "linen") {
          const warp = Math.sin(x * 1.05 + noise(x / 5, y / 46, seed) * 5) * 0.5 + 0.5;
          const weft = Math.sin(y * 1.05 + noise(x / 46, y / 5, seed + 9) * 5) * 0.5 + 0.5;
          texture *= 0.9 + 0.09 * warp + 0.09 * weft;
        } else {
          texture *= 0.985 + 0.03 * noise(x / 2.4, y / 2.4, seed);
        }
        const l = falloff * texture;
        this.blend((y * this.width + x) * 3, r * l, g * l, b * l, 1);
      }
    }
  }

  async shadow(svg: string, strength: number) {
    const { width, height } = this;
    const soft = await rasterise(`<g transform="translate(${width * 0.012} ${width * 0.02})">${svg}</g>`, width, height, width * 0.018);
    const contact = await rasterise(`<g transform="translate(3 5)">${svg}</g>`, width, height, 5);
    for (let i = 0; i < soft.length; i++) {
      const s = 1 - strength * (0.42 * (soft[i]! / 255) + 0.4 * (contact[i]! / 255));
      if (s < 0.999) this.shade(i * 3, s);
    }
  }

  async knit(part: KnitPart, seed: number) {
    const { width, height } = this;
    const { stitch = "stockinette", gauge = 16, angle = 0, volume = 0.6, folds = 0.35, shadow = 1, fuzz = 1 } = part;
    const outline = `<path d="${part.path}" fill="#fff"/>`;
    if (shadow) await this.shadow(outline, shadow);

    // A slightly wavy edge, because knitted edges are never straight lines.
    const mask = await rasterise(outline, width, height, 0.6);
    const round = await rasterise(outline, width, height, Math.max(6, width * 0.028));
    const [ox, oy] = part.origin ?? [width / 2, height / 2];
    const cos = Math.cos((-angle * Math.PI) / 180);
    const sin = Math.sin((-angle * Math.PI) / 180);

    const drift = gauge * 4.2;
    const heights = new Float32Array(width * height);
    const stitches = new Float32Array(width * height);
    const cells = new Int32Array(width * height * 2);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (!mask[i]) continue;
        // Uneven tension: what makes it look made by a person.
        const wx = x + (noise(x / drift, y / drift, seed) - 0.5) * gauge * 0.7;
        const wy = y + (noise(x / drift, y / drift, seed + 5) - 0.5) * gauge * 0.7;
        let u: number;
        let v: number;
        if (part.polar) {
          const dx = wx - part.polar.x;
          const dy = wy - part.polar.y;
          const radius = Math.hypot(dx, dy);
          // Increase the stitch count in steps as the circle grows, as a real yoke does.
          const ring = Math.max(1, Math.round(radius / (gauge * 5)));
          const around = Math.max(8, Math.round((ring * gauge * 5 * Math.PI * 2) / gauge / 8) * 8);
          u = ((Math.atan2(dx, dy) / (Math.PI * 2) + 0.5) * around) * gauge;
          v = radius;
        } else {
          const dx = wx - ox;
          const dy = wy - oy;
          u = dx * cos - dy * sin;
          v = dx * sin + dy * cos;
        }
        fabric(stitch, u, v, gauge);
        stitches[i] = hit.h;
        cells[i * 2] = hit.col;
        cells[i * 2 + 1] = hit.row;
        const r = Math.min(1, Math.max(0, (round[i]! / 255 - 0.16) / 0.84));
        const body = Math.sqrt(1 - (1 - r) * (1 - r)) * volume * width * 0.05;
        const fold = fbm(x / (width * 0.17), y / (width * 0.26), seed + 21) * folds * width * 0.055;
        heights[i] = body + fold + hit.h * gauge * 0.27;
      }
    }

    const colorAt: ColorAt = typeof part.color === "string" ? () => part.color as string : part.color;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        const a = mask[i]! / 255;
        if (!a) continue;
        const l = mask[i - 1] ? heights[i - 1]! : heights[i]!;
        const r = mask[i + 1] ? heights[i + 1]! : heights[i]!;
        const t = mask[i - width] ? heights[i - width]! : heights[i]!;
        const b = mask[i + width] ? heights[i + width]! : heights[i]!;
        const n = normalize([(l - r) / 2, (t - b) / 2, 1]);
        const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        const h = Math.max(0, stitches[i]!);
        const occlusion = 0.32 + 0.68 * Math.min(1, h * 1.15);
        const col = cells[i * 2]!;
        const row = cells[i * 2 + 1]!;
        const [cr, cg, cb] = rgb(colorAt(col, row));
        const dye = 0.93 + 0.14 * hash(col, row, seed);
        const fibre = 0.93 + 0.14 * noise(x / 1.3, y / 1.3, seed + 3);
        const sheen = lit ** 9 * 0.05;
        const light = (0.24 + 1.02 * lit) * occlusion * dye * fibre;
        this.blend(i * 3, cr * light + sheen, cg * light + sheen, cb * light + sheen, a);
      }
    }
    if (fuzz) await this.halo(mask, colorAt, cells, fuzz, seed);
  }

  /** Loose fibres along the outline and across the surface. */
  async halo(mask: Uint8Array, colorAt: ColorAt, cells: Int32Array, amount: number, seed: number) {
    const { width, height } = this;
    const hairs: string[] = [];
    const count = Math.round(width * height * 0.0016 * amount);
    for (let k = 0; k < count * 14 && hairs.length < count; k++) {
      const x = 2 + Math.floor(hash(k, 1, seed) * (width - 4));
      const y = 2 + Math.floor(hash(k, 2, seed) * (height - 4));
      const i = y * width + x;
      if (!mask[i]) continue;
      const edge = !mask[i - 2] || !mask[i + 2] || !mask[i - width * 2] || !mask[i + width * 2];
      if (!edge && hash(k, 7, seed) > 0.12) continue;
      const a = hash(k, 3, seed) * Math.PI * 2;
      const len = 5 + hash(k, 4, seed) * 13;
      const bend = (hash(k, 5, seed) - 0.5) * 12;
      const dx = Math.cos(a) * len;
      const dy = Math.sin(a) * len;
      const color = colorAt(cells[i * 2]!, cells[i * 2 + 1]!);
      hairs.push(`<path d="M${x} ${y}q${(dx / 2 - dy * 0.08 * bend).toFixed(1)} ${(dy / 2 + dx * 0.08 * bend).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}" stroke="${color}" stroke-opacity="${edge ? 0.5 : 0.28}"/>`);
    }
    await this.overlay(`<g fill="none" stroke-width=".8" stroke-linecap="round">${hairs.join("")}</g>`);
  }

  async overlay(markup: string) {
    const { width, height } = this;
    const raw = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${markup}</svg>`)).ensureAlpha().raw().toBuffer();
    for (let i = 0; i < width * height; i++) {
      const a = raw[i * 4 + 3]! / 255;
      if (a) this.blend(i * 3, (raw[i * 4]! / 255) ** 2.2, (raw[i * 4 + 1]! / 255) ** 2.2, (raw[i * 4 + 2]! / 255) ** 2.2, a);
    }
  }

  async ball({ x: cx, y: cy, r, color, seed = 1 }: BallPart) {
    await this.shadow(`<circle cx="${cx}" cy="${cy}" r="${r * 0.97}" fill="#fff"/>`, 1.1);
    const wraps = Array.from({ length: 34 }, (_, k): RGB => {
      const z = hash(k, 1, seed) * 2 - 1;
      const a = hash(k, 2, seed) * Math.PI * 2;
      const s = Math.sqrt(1 - z * z);
      return [Math.cos(a) * s, Math.sin(a) * s, z];
    });
    const strand = 0.052;
    const [cr, cg, cb] = rgb(color);
    const band = strand * 5;
    const heightAt = (px: number, py: number, pz: number) => {
      for (let k = wraps.length - 1; k >= 0; k--) {
        const w = wraps[k]!;
        const d = px * w[0] + py * w[1] + pz * w[2];
        if (Math.abs(d) > band && k > 0) continue;
        const s = d / strand;
        const c = s - Math.floor(s) - 0.5;
        const along = Math.atan2(px * w[1] - py * w[0], pz) / strand;
        return Math.sqrt(Math.max(0, 1 - 4 * c * c)) * (1 + 0.12 * Math.sin((along * 0.9 + c * 1.4) * Math.PI * 2)) + (1 - Math.abs(d) / band) * 0.6;
      }
      return 0;
    };
    const step = 1 / r;
    for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(this.height, cy + r); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(this.width, cx + r); x++) {
        const px = (x - cx) / r;
        const py = (y - cy) / r;
        const d2 = px * px + py * py;
        if (d2 >= 1) continue;
        const pz = Math.sqrt(1 - d2);
        const h = heightAt(px, py, pz);
        const hx = heightAt(px + step, py, pz) - h;
        const hy = heightAt(px, py + step, pz) - h;
        const bump = r * strand * 0.55;
        const n = normalize([px - hx * bump, py - hy * bump, pz + 0.12]);
        const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        const light = (0.22 + 1.02 * lit) * (0.42 + 0.58 * Math.min(1, h)) * (0.92 + 0.16 * noise(x / 1.4, y / 1.4, seed));
        this.blend((y * this.width + x) * 3, cr * light, cg * light, cb * light, Math.min(1, (1 - Math.sqrt(d2)) * r));
      }
    }
  }

  async pompom({ x: cx, y: cy, r, color, seed = 1 }: PompomPart) {
    await this.shadow(`<circle cx="${cx}" cy="${cy}" r="${r * 0.9}" fill="#fff"/>`, 0.8);
    const [cr, cg, cb] = rgb(color);
    const strands: string[] = [];
    for (let k = 0; k < 2600; k++) {
      const a = hash(k, 1, seed) * Math.PI * 2;
      const depth = k / 2600;
      const inner = Math.sqrt(hash(k, 2, seed)) * r * 0.86;
      const len = r * (0.16 + 0.14 * hash(k, 3, seed));
      const x = cx + Math.cos(a) * inner;
      const y = cy + Math.sin(a) * inner;
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      const lit = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * LIGHT[2]);
      const l = (0.16 + 0.95 * lit) * (0.45 + 0.65 * depth) * (0.8 + 0.4 * hash(k, 4, seed));
      const c = [cr, cg, cb].map((v) => Math.round(Math.min(1, v * l) ** (1 / 2.2) * 255));
      const spread = a + (hash(k, 5, seed) - 0.5) * 0.9;
      strands.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(spread) * len).toFixed(1)} ${(Math.sin(spread) * len).toFixed(1)}" stroke="rgb(${c.join()})"/>`);
    }
    await this.overlay(`<g stroke-width="${(r * 0.045).toFixed(1)}" stroke-linecap="round">${strands.join("")}</g>`);
  }

  toBuffer(seed: number): Buffer {
    const out = Buffer.alloc(this.data.length);
    const { width, height } = this;
    for (let i = 0; i < width * height; i++) {
      const x = i % width;
      const y = (i / width) | 0;
      const grain = (hash(x, y, seed + 77) - 0.5) * 0.012;
      for (let c = 0; c < 3; c++) {
        // Gentle shoulder so highlights roll off like film instead of clipping.
        const v = this.data[i * 3 + c]!;
        const mapped = v < 0.75 ? v : 0.75 + 0.25 * (1 - Math.exp(-(v - 0.75) / 0.25));
        out[i * 3 + c] = Math.max(0, Math.min(255, Math.round((Math.max(0, mapped) ** (1 / 2.2) + grain) * 255)));
      }
    }
    return out;
  }
}

export async function render(scene: Scene): Promise<Sharp> {
  const { width, height, seed = 1 } = scene;
  const canvas = new Canvas(width, height);
  canvas.background(scene.background, scene.surface ?? "plaster", seed);
  let index = 0;
  for (const part of scene.parts) {
    index += 1;
    if (part.kind === "knit") await canvas.knit(part, seed * 100 + index);
    else if (part.kind === "ball") await canvas.ball(part);
    else if (part.kind === "pompom") await canvas.pompom(part);
    else {
      if (part.shadow) await canvas.shadow(part.shadow, 0.8);
      await canvas.overlay(part.markup);
    }
  }
  return sharp(canvas.toBuffer(seed), { raw: { width, height, channels: 3 } });
}
