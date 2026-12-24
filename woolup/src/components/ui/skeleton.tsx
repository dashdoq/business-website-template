import { cn } from "@/lib/cn";

/** Placeholder for content on its way. Decorative: `Loading` announces it. */
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cn("rounded-xs bg-beige/45 motion-safe:animate-pulse", className)} />;

export const Loading = ({ children, label }: { children: React.ReactNode; label: string }) => (
  <div role="status">
    <span className="sr-only">{label}</span>
    {children}
  </div>
);

/** For the dashboard, the administration and the account pages. */
export const WorkspaceSkeleton = ({ label }: { label: string }) => (
  <Loading label={label}>
    <Skeleton className="h-11 w-64" />
    <Skeleton className="mt-9 h-24" />
    <div className="mt-9 space-y-4">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
  </Loading>
);
