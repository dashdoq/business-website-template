import type { ColorAt, KnitPart, Part, Stitch } from "./render";

/**
 * Garment outlines, drawn on a 1000 × 1250 board and scaled to the scene.
 * `place` moves, scales and rotates a whole garment.
 */
type Yarn = string | ColorAt;
export type Place = { x?: number; y?: number; scale?: number; rotate?: number };

type Piece = Omit<KnitPart, "kind">;
const mirror = (path: string) =>
  path.replace(/([MLQC])([^MLQCZ]*)/g, (_m, command: string, args: string) => {
    const n = args.trim().split(/[\s,]+/).map(Number);
    return command + n.map((v, i) => (i % 2 ? v : 1000 - v)).join(" ");
  });

/** Bakes the placement into the path so every part shares one pixel space. */
export function place(pieces: (Piece | Part)[], { x = 0, y = 0, scale = 1, rotate = 0 }: Place = {}): Part[] {
  const rad = (rotate * Math.PI) / 180;
  const point = (px: number, py: number): [number, number] => {
    const dx = (px - 500) * scale;
    const dy = (py - 625) * scale;
    return [500 + x + dx * Math.cos(rad) - dy * Math.sin(rad), 625 + y + dx * Math.sin(rad) + dy * Math.cos(rad)];
  };
  return pieces.map((piece) => {
    if ("kind" in piece && piece.kind === "svg") {
      const t = `translate(${500 + x} ${625 + y}) rotate(${rotate}) scale(${scale}) translate(-500 -625)`;
      return { ...piece, markup: `<g transform="${t}">${piece.markup}</g>`, shadow: piece.shadow && `<g transform="${t}">${piece.shadow}</g>` };
    }
    if ("kind" in piece && (piece.kind === "ball" || piece.kind === "pompom")) {
      const [nx, ny] = point(piece.x, piece.y);
      return { ...piece, x: nx, y: ny, r: piece.r * scale };
    }
    const knit = piece as Piece;
    const path = knit.path.replace(/([MLQC])([^MLQCZ]*)/g, (_m, command: string, args: string) => {
      const n = args.trim().split(/[\s,]+/).map(Number);
      const out: string[] = [];
      for (let i = 0; i < n.length; i += 2) out.push(point(n[i]!, n[i + 1]!).map((v) => v.toFixed(1)).join(" "));
      return `${command}${out.join(" ")}`;
    });
    const origin = point(...(knit.origin ?? [500, 625]));
    const polar = knit.polar && { x: point(knit.polar.x, knit.polar.y)[0], y: point(knit.polar.x, knit.polar.y)[1] };
    return { ...knit, kind: "knit" as const, path, origin, polar, angle: (knit.angle ?? 0) + rotate, gauge: (knit.gauge ?? 16) * scale };
  });
}

const SLEEVE = "M318 318 Q228 352 196 520 L112 905 Q165 938 226 935 L318 610 Z";
const CUFF = "M114 893 Q168 925 229 921 L212 1018 Q154 1022 98 992 Z";

export function sweater({ body, rib, sleeve = body, yoke, stitch = "stockinette", gauge = 15, turtleneck = false }: { body: Yarn; rib: Yarn; sleeve?: Yarn; yoke?: ColorAt; stitch?: Stitch; gauge?: number; turtleneck?: boolean }): Piece[] {
  const torso = "M302 322 Q372 276 418 258 Q500 352 582 258 Q628 276 698 322 L716 985 Q500 1006 284 985 Z";
  const pieces: Piece[] = [
    { path: "M430 252 Q500 226 570 252 Q560 330 500 340 Q440 330 430 252 Z", stitch: "rib", gauge: gauge * 0.8, color: rib, volume: 0.1, folds: 0, shadow: 0.6 },
    { path: SLEEVE, stitch, gauge, angle: 13, origin: [230, 620], color: sleeve, volume: 0.8 },
    { path: mirror(SLEEVE), stitch, gauge, angle: -13, origin: [770, 620], color: sleeve, volume: 0.8 },
    { path: CUFF, stitch: "rib", gauge: gauge * 0.86, angle: 13, origin: [165, 960], color: rib, volume: 0.8, folds: 0 },
    { path: mirror(CUFF), stitch: "rib", gauge: gauge * 0.86, angle: -13, origin: [835, 960], color: rib, volume: 0.8, folds: 0 },
    { path: torso, stitch, gauge, color: body, volume: 0.75, folds: 0.5 },
  ];
  if (yoke) {
    pieces.push({
      path: "M302 322 Q372 276 418 258 Q500 352 582 258 Q628 276 698 322 L704 470 Q500 610 296 470 Z",
      gauge, polar: { x: 500, y: 130 }, color: yoke, volume: 0.35, folds: 0.4, shadow: 0, fuzz: 0.5,
    });
  }
  pieces.push(
    { path: "M283 965 Q500 987 717 965 L712 1072 Q500 1096 288 1072 Z", stitch: "rib", gauge: gauge * 0.86, color: rib, volume: 0.7, folds: 0.1, shadow: 0.7 },
    turtleneck
      ? { path: "M414 176 Q500 158 586 176 L594 292 Q500 352 406 292 Z", stitch: "rib", gauge: gauge * 0.86, color: rib, volume: 0.7, folds: 0.15 }
      : { path: "M408 270 Q410 246 436 240 Q500 330 564 240 Q590 246 592 270 Q500 396 408 270 Z", stitch: "rib", gauge: gauge * 0.7, color: rib, volume: 0.6, folds: 0, shadow: 0.7 },
  );
  return pieces;
}

const button = (x: number, y: number, r = 15) =>
  `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#6B4A2F"/><circle cx="${x - 1}" cy="${y - 1.5}" r="${r * 0.88}" fill="#8E6642"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#7C5636"/>${[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([a, b]) => `<circle cx="${x + a! * 1.1}" cy="${y + b! * 1.1}" r="1.7" fill="#2f1f13"/>`).join("")}</g>`;

export function cardigan({ body, rib, stitch = "stockinette", gauge = 15 }: { body: Yarn; rib: Yarn; stitch?: Stitch; gauge?: number }): (Piece | Part)[] {
  const left = "M302 322 Q372 276 420 256 L492 520 L494 1000 Q388 998 284 985 Z";
  const buttons = [560, 665, 770, 875, 980].map((y) => button(502, y)).join("");
  return [
    { path: "M424 250 Q500 226 576 250 L520 500 L480 500 Z", stitch: "rib", gauge: gauge * 0.8, color: rib, volume: 0.1, folds: 0, shadow: 0.6 },
    { path: SLEEVE, stitch, gauge, angle: 13, origin: [230, 620], color: body, volume: 0.8 },
    { path: mirror(SLEEVE), stitch, gauge, angle: -13, origin: [770, 620], color: body, volume: 0.8 },
    { path: CUFF, stitch: "rib", gauge: gauge * 0.86, angle: 13, origin: [165, 960], color: rib, volume: 0.8, folds: 0 },
    { path: mirror(CUFF), stitch: "rib", gauge: gauge * 0.86, angle: -13, origin: [835, 960], color: rib, volume: 0.8, folds: 0 },
    { path: mirror(left), stitch, gauge, color: body, volume: 0.7, folds: 0.5 },
    { path: left, stitch, gauge, color: body, volume: 0.7, folds: 0.5 },
    { path: "M283 965 Q390 985 494 980 L494 1088 Q388 1086 288 1072 Z", stitch: "rib", gauge: gauge * 0.86, color: rib, volume: 0.7, folds: 0.1, shadow: 0.6 },
    { path: mirror("M283 965 Q390 985 494 980 L494 1088 Q388 1086 288 1072 Z"), stitch: "rib", gauge: gauge * 0.86, color: rib, volume: 0.7, folds: 0.1, shadow: 0.6 },
    { path: "M412 254 L440 232 L528 512 L528 1092 L476 1092 L476 520 Z", stitch: "rib", gauge: gauge * 0.8, angle: 0, color: rib, volume: 0.6, folds: 0, shadow: 0.7 },
    { path: "M588 254 L560 232 L500 430 L522 505 Z", stitch: "rib", gauge: gauge * 0.8, angle: 0, color: rib, volume: 0.6, folds: 0, shadow: 0.5 },
    { kind: "svg", markup: buttons, shadow: [560, 665, 770, 875, 980].map((y) => `<circle cx="502" cy="${y}" r="15" fill="#fff"/>`).join("") },
  ];
}

export function beanie({ crown, brim, pompom, stitch = "stockinette", gauge = 21 }: { crown: Yarn; brim: Yarn; pompom?: string; stitch?: Stitch; gauge?: number }): (Piece | Part)[] {
  return [
    { path: "M212 870 Q190 560 330 400 Q430 312 500 312 Q570 312 670 400 Q810 560 788 870 Z", stitch, gauge, origin: [500, 870], color: crown, volume: 1.3, folds: 0.4 },
    { path: "M190 800 Q500 858 810 800 L814 985 Q500 1048 186 985 Z", stitch: "rib", gauge: gauge * 0.98, color: brim, volume: 1, folds: 0.15 },
    ...(pompom ? [{ kind: "pompom" as const, x: 500, y: 268, r: 122, color: pompom, seed: 4 }] : []),
  ];
}

export function mitten({ hand, cuff, gauge = 14 }: { hand: Yarn; cuff: Yarn; gauge?: number }): Piece[] {
  return [
    { path: "M640 690 Q700 600 742 520 Q790 452 832 492 Q862 530 836 600 Q790 730 664 842 Z", gauge, angle: 24, origin: [740, 650], color: hand, volume: 0.9, folds: 0.1 },
    { path: "M340 860 L330 520 Q338 262 500 236 Q662 262 670 520 L660 860 Z", gauge, origin: [500, 236], color: hand, volume: 1.1, folds: 0.2 },
    { path: "M346 838 Q500 862 654 838 L664 1080 Q500 1108 336 1080 Z", stitch: "rib", gauge: gauge * 0.95, color: cuff, volume: 0.9, folds: 0.1 },
  ];
}

export function sock({ leg, cuff, heel, gauge = 13 }: { leg: Yarn; cuff: Yarn; heel: Yarn; gauge?: number }): Piece[] {
  return [
    { path: "M330 300 L560 300 L566 720 Q580 790 660 830 L800 900 Q880 950 860 1020 Q838 1082 740 1080 L480 1050 Q330 1010 326 860 Z", gauge, color: leg, volume: 1, folds: 0.25 },
    { path: "M326 800 Q420 800 500 900 Q506 990 470 1050 Q330 1006 326 860 Z", gauge: gauge * 0.95, angle: 30, color: heel, volume: 0.4, folds: 0, shadow: 0, fuzz: 0.3 },
    { path: "M770 885 Q880 940 862 1020 Q840 1082 740 1080 Q700 980 770 885 Z", gauge: gauge * 0.95, angle: -60, color: heel, volume: 0.4, folds: 0, shadow: 0, fuzz: 0.3 },
    { path: "M322 230 Q445 246 566 230 L564 400 Q445 416 326 400 Z", stitch: "rib", gauge: gauge * 0.95, color: cuff, volume: 0.9, folds: 0, shadow: 0.6 },
  ];
}

const fringe = (x1: number, x2: number, y: number, color: string) =>
  Array.from({ length: 13 }, (_, i) => {
    const x = x1 + ((x2 - x1) * (i + 0.5)) / 13;
    return [-5, 0, 5].map((o) => `<path d="M${x} ${y - 6}q${o} 40 ${o * 1.6 + Math.sin(i * 9.1 + o) * 5} ${92 + Math.sin(i * 5.3 + o) * 7}" stroke="${color}"/>`).join("");
  }).join("");

export function scarf({ color, fringeColor, stitch = "garter", gauge = 17 }: { color: Yarn; fringeColor: string; stitch?: Stitch; gauge?: number }): (Piece | Part)[] {
  const strands = (x1: number, x2: number, y: number) => ({ kind: "svg" as const, markup: `<g fill="none" stroke-width="5.5" stroke-linecap="round">${fringe(x1, x2, y, fringeColor)}</g>`, shadow: `<g fill="none" stroke-width="6">${fringe(x1, x2, y, "#fff")}</g>` });
  return [
    strands(556, 762, 1010),
    { path: "M540 300 Q640 270 716 330 L768 1010 Q660 1026 550 1012 Z", stitch, gauge, angle: -3, color, volume: 0.8, folds: 0.6 },
    { path: "M262 420 Q270 236 480 214 Q700 200 736 400 Q730 500 640 506 Q600 380 490 378 Q392 384 384 470 Q330 500 262 420 Z", stitch, gauge, angle: 78, color, volume: 0.9, folds: 0.5 },
    strands(248, 462, 1086),
    { path: "M262 400 Q330 372 420 420 Q470 560 468 700 L466 1088 Q354 1104 242 1088 Z", stitch, gauge, angle: 2, color, volume: 0.8, folds: 0.6 },
  ];
}

export function blanket({ color, edge, stitch = "stockinette", gauge = 20 }: { color: Yarn; edge: Yarn; stitch?: Stitch; gauge?: number }): Piece[] {
  return [
    { path: "M150 760 Q500 728 850 760 L862 1050 Q500 1090 138 1050 Z", stitch, gauge, color, volume: 0.9, folds: 0.4 },
    { path: "M150 540 Q500 506 850 540 L858 850 Q500 890 142 850 Z", stitch, gauge, color, volume: 0.9, folds: 0.4 },
    { path: "M160 250 Q500 214 840 250 L852 640 Q500 686 148 640 Z", stitch, gauge, color, volume: 0.9, folds: 0.6 },
    { path: "M148 604 Q500 648 852 604 L852 662 Q500 706 148 662 Z", stitch: "garter", gauge: gauge * 0.8, color: edge, volume: 0.5, folds: 0, shadow: 0.4 },
  ];
}

export function headband({ color, stitch = "cable", gauge = 19 }: { color: Yarn; stitch?: Stitch; gauge?: number }): Piece[] {
  return [
    { path: "M170 560 Q500 410 830 560 L824 640 Q500 520 176 640 Z", stitch: "rib", gauge: gauge * 0.8, color, volume: 0.3, folds: 0.1 },
    { path: "M168 558 Q330 700 500 704 Q670 700 832 558 L826 800 Q660 912 500 914 Q340 912 174 800 Z", stitch, gauge, angle: 90, color, volume: 1, folds: 0.3 },
  ];
}

export function needles(x1: number, y1: number, x2: number, y2: number, width = 15): Part {
  const id = `n${Math.round(x1 + y1)}`;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(angle) * width * 0.5;
  const ny = Math.cos(angle) * width * 0.5;
  const line = (stroke: string, w: number, o = 0) => `<line x1="${x1 + nx * o}" y1="${y1 + ny * o}" x2="${x2 + nx * o}" y2="${y2 + ny * o}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
  return {
    kind: "svg",
    shadow: `${line("#fff", width)}<circle cx="${x1}" cy="${y1}" r="${width}" fill="#fff"/>`,
    markup: `<defs><radialGradient id="${id}" cx=".35" cy=".3"><stop offset="0" stop-color="#C99B6B"/><stop offset="1" stop-color="#70482A"/></radialGradient></defs>${line("#8A5F3A", width)}${line("#B98A5C", width * 0.62, -0.25)}${line("#DDB98C", width * 0.2, -0.45)}<circle cx="${x1}" cy="${y1}" r="${width * 1.05}" fill="url(#${id})"/>`,
  };
}
