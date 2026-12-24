import { cn } from "@/lib/cn";

/**
 * One strand of two-ply yarn, looped into a "w" whose tail lifts off upwards.
 * The dashes on top are the twist of the plies.
 */
const STRAND = "M5 15C6.5 24 9 34 13.5 34S19.5 24 21 18.5C22.5 24 24 34 28.5 34S36.5 22 38 6";

export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 43 40" className={cn("h-8 w-auto", className)} fill="none" strokeLinecap="round" strokeLinejoin="round" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d={STRAND} stroke="var(--color-terracotta)" strokeWidth="8" />
      <path d={STRAND} stroke="var(--color-ivory)" strokeOpacity=".75" strokeWidth="5" strokeDasharray="1.1 4.4" strokeLinecap="butt" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-[1.05em]" />
      <span className="font-serif text-[1em] leading-none font-semibold tracking-[-0.03em]">woolup</span>
    </span>
  );
}
