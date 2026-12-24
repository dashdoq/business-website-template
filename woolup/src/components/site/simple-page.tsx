import type { ReactNode } from "react";
import { Container } from "@/components/ui/layout";
import { cn } from "@/lib/cn";

/** Narrow page for forms and short messages. */
export function SimplePage({ title, intro, children, className }: { title: string; intro?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <Container className="py-14 md:py-24">
      <div className={cn("max-w-xl", className)}>
        <h1 className="text-title">{title}</h1>
        {intro && <div className="mt-4 space-y-3 text-lg text-muted">{intro}</div>}
        {children && <div className="mt-9">{children}</div>}
      </div>
    </Container>
  );
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <Container className="py-14 md:py-24">
      <h1 className="max-w-3xl text-title">{title}</h1>
      <p className="mt-3 text-muted">{updated}</p>
      <div className="prose-legal mt-10">{children}</div>
    </Container>
  );
}
