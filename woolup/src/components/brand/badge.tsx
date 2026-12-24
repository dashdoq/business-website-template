"use client";

import { useId } from "react";
import type { BadgeType } from "@/generated/prisma/enums";
import { useT } from "@/i18n/client";
import { BADGES } from "@/lib/badges";
import { cn } from "@/lib/cn";

const W = 10;
const H = 8;

/** Draws a knitting chart as actual stitches: every "x" is one V in the contrast yarn. */
export function Motif({ chart, ground, yarn, className }: { chart: string[]; ground: string; yarn: string; className?: string }) {
  const cols = chart[0]!.length;
  const paths = { ground: "", yarn: "" };
  chart.forEach((row, y) => {
    [...row].forEach((stitch, x) => {
      const cx = x * W + W / 2;
      const top = y * H;
      const v = `M${cx - 3.6} ${top + 0.6}L${cx - 1.3} ${top + H + 1}M${cx + 3.6} ${top + 0.6}L${cx + 1.3} ${top + H + 1}`;
      if (stitch === "x") paths.yarn += v;
      else paths.ground += v;
    });
  });
  return (
    <svg viewBox={`0 0 ${cols * W} ${chart.length * H + 2}`} className={className} fill="none" strokeLinecap="round" strokeWidth="3.7" aria-hidden>
      <rect width="100%" height="100%" fill={ground} />
      <path d={paths.ground} stroke="#000" strokeOpacity=".13" />
      <path d={paths.yarn} stroke={yarn} />
    </svg>
  );
}

/** The woven label: used next to names. Focus or hover explains what it means. */
export function MakerBadge({ type, className, compact }: { type: BadgeType; className?: string; compact?: boolean }) {
  const { t } = useT();
  const id = useId();
  const badge = BADGES[type];
  return (
    <span className={cn("group/badge relative inline-flex", className)}>
      <button
        type="button"
        aria-describedby={id}
        className="stitched inline-flex cursor-help items-stretch overflow-hidden rounded-xs leading-none after:inset-[2px] after:border after:opacity-35"
        style={{ background: badge.ground, color: badge.yarn }}
      >
        <Motif chart={badge.chart} ground={badge.ground} yarn={badge.yarn} className={cn("m-[4px] w-auto", compact ? "h-4" : "h-5")} />
        <span className={cn("flex items-center pr-2.5 pl-1 font-semibold", compact ? "text-[0.75rem]" : "text-sm", compact && "sr-only")}>
          {t(badge.name)}
        </span>
      </button>
      <span
        role="tooltip"
        id={id}
        className="pointer-events-none invisible absolute bottom-full left-0 z-30 mb-2 w-64 rounded-sm bg-charcoal px-3.5 py-2.5 text-left font-sans text-sm leading-snug font-normal text-ivory opacity-0 transition-opacity group-focus-within/badge:visible group-focus-within/badge:opacity-100 group-hover/badge:visible group-hover/badge:opacity-100"
      >
        <strong className="block">{t(badge.name)}</strong>
        {t(badge.meaning)}
      </span>
    </span>
  );
}

/** The knitted patch: used large, where a badge is being presented or explained. */
export function BadgePatch({ type, className, muted }: { type: BadgeType; className?: string; muted?: boolean }) {
  const { t } = useT();
  const badge = BADGES[type];
  return (
    <figure
      className={cn("stitched inline-flex aspect-4/5 w-44 flex-col items-center justify-center gap-4 rounded-sm p-5 shadow-[0_2px_0_#0002,0_14px_24px_-14px_#0006]", muted && "opacity-45 grayscale", className)}
      style={{ background: badge.ground, color: badge.yarn }}
    >
      <Motif chart={badge.chart} ground={badge.ground} yarn={badge.yarn} className="w-3/4" />
      <figcaption className="text-center font-serif text-lg leading-tight font-semibold">{t(badge.name)}</figcaption>
    </figure>
  );
}
