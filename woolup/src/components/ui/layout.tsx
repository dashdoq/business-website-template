import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const Container = ({ className, ...props }: ComponentProps<"div">) => (
  <div className={cn("mx-auto w-full max-w-[82rem] px-5 sm:px-8 lg:px-12", className)} {...props} />
);

export function PageHeader({ title, description, actions, className }: { title: string; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <header className={cn("mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-4", className)}>
      <div className="max-w-2xl">
        <h1 className="text-[clamp(1.9rem,1.5rem+1.4vw,2.6rem)] leading-tight">{title}</h1>
        {description && <p className="mt-2 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

export function EmptyState({ title, children, action, className }: { title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("border-y-2 border-dashed border-beige px-6 py-14 text-center", className)}>
      <h2 className="text-heading">{title}</h2>
      {children && <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

const tones = {
  neutral: "bg-cream text-charcoal",
  good: "bg-[#e3e8d8] text-moss",
  attention: "bg-[#f6e3bf] text-[#6a4a0c]",
  bad: "bg-[#f4d9d3] text-danger",
};
export type Tone = keyof typeof tones;

export const Status = ({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={cn("inline-block rounded-xs px-2 py-0.5 text-sm font-semibold whitespace-nowrap", tones[tone])}>{children}</span>
);

export function Notice({ tone = "neutral", title, children, className }: { tone?: Tone; title?: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-sm px-5 py-4", tones[tone], className)}>
      {title && <p className="font-bold">{title}</p>}
      {children && <div className={cn("text-[0.975rem]", title && "mt-1")}>{children}</div>}
    </div>
  );
}

/** Scrolls sideways on small screens instead of squeezing the columns. */
export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0", className)}>
      <table className="w-full min-w-160 border-collapse text-left text-[0.9688rem]">
        <thead>
          <tr className="border-b-2 border-charcoal/80">
            {head.map((h, i) =>
              // A column of buttons has no title, and an empty header cell confuses screen readers.
              h === "" ? <td key={i} /> : <th key={i} scope="col" className="py-2.5 pr-5 font-semibold last:pr-0">{h}</th>,
            )}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-line [&_td]:py-3.5 [&_td]:pr-5 [&_td]:align-top [&_td:last-child]:pr-0">{children}</tbody>
      </table>
    </div>
  );
}

export function Panel({ title, description, children, className, id }: { title?: string; description?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("border-t border-charcoal/25 pt-7 pb-10", className)}>
      {title && <h2 className="text-heading">{title}</h2>}
      {description && <p className="mt-1.5 max-w-2xl text-muted">{description}</p>}
      <div className={cn(title && "mt-6")}>{children}</div>
    </section>
  );
}
