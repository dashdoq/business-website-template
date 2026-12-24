import type { ComponentProps } from "react";
import { Link } from "@/components/link";
import { cn } from "@/lib/cn";

type Look = { variant?: "primary" | "secondary" | "quiet" | "danger"; size?: "sm" | "md" | "lg" };

const variants = {
  primary: "stitched bg-terracotta text-white hover:bg-terracotta-dark",
  secondary: "border border-charcoal/70 bg-transparent text-charcoal hover:border-charcoal hover:bg-cream",
  quiet: "text-charcoal underline decoration-1 underline-offset-4 hover:text-terracotta",
  danger: "border border-danger text-danger hover:bg-danger hover:text-white",
};
const sizes = {
  sm: "min-h-9 px-3.5 py-1.5 text-[0.9375rem]",
  md: "min-h-11 px-5 py-2.5",
  lg: "min-h-14 px-8 py-3.5 text-lg",
};

export function buttonClass({ variant = "primary", size = "md" }: Look = {}, className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-sm text-center leading-tight font-semibold transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-55",
    variants[variant],
    sizes[size],
    variant === "quiet" && "px-0",
    // The stitched edge needs room; small buttons go without it.
    size === "sm" && variant === "primary" && "after:hidden",
    className,
  );
}

export function Button({ variant, size, className, type = "button", ...props }: Look & ComponentProps<"button">) {
  return <button type={type} className={buttonClass({ variant, size }, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: Look & ComponentProps<typeof Link>) {
  return <Link className={buttonClass({ variant, size }, className)} {...props} />;
}
