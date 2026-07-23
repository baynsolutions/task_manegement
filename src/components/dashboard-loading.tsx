import { Skeleton } from "@/components/ui/skeleton";

type DashboardLoadingProps = {
  wide?: boolean;
  statCount?: number;
};

/** Shell + content placeholders while dashboard pages load. */
export function DashboardLoading({
  wide = true,
  statCount = 3,
}: DashboardLoadingProps) {
  const maxWidth = wide ? "max-w-7xl" : "max-w-5xl";

  return (
    <div
      className="bg-atelier min-h-full text-ink"
      role="status"
      aria-live="polite"
      aria-label="Loading dashboard"
    >
      <header className="border-b border-line/80 bg-white/90 backdrop-blur-md">
        <div className="h-1 w-full bg-gradient-to-r from-ink via-brand to-ink" />
        <div
          className={`mx-auto flex ${maxWidth} items-center justify-between gap-4 px-6 py-4`}
        >
          <div className="flex min-w-0 items-center gap-5">
            <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
            <div className="hidden h-10 w-px bg-line sm:block" />
            <div className="min-w-0 space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-7 w-40 max-w-[50vw]" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden space-y-1.5 text-right md:block">
              <Skeleton className="ml-auto h-4 w-28" />
              <Skeleton className="ml-auto h-3 w-20" />
            </div>
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="hidden h-9 w-20 sm:block" />
            <Skeleton className="h-9 w-9 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
            <Skeleton className="h-9 w-20 rounded-md" />
          </div>
        </div>
      </header>

      <main className={`mx-auto ${maxWidth} space-y-6 px-6 py-8`}>
        {statCount > 0 ? (
          <div
            className={`grid gap-4 ${
              statCount >= 4
                ? "sm:grid-cols-2 lg:grid-cols-4"
                : "sm:grid-cols-3"
            }`}
          >
            {Array.from({ length: statCount }, (_, i) => (
              <div
                key={i}
                className="rounded-lg border border-line bg-white p-4"
              >
                <Skeleton className="mb-2 h-3 w-24" />
                <Skeleton className="h-8 w-12" />
              </div>
            ))}
          </div>
        ) : null}

        <div className="rounded-xl border border-line bg-white p-5 shadow-sm">
          <Skeleton className="mb-4 h-6 w-48" />
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-3/4" />
          </div>
        </div>

        <div className="rounded-xl border border-line bg-white p-5 shadow-sm">
          <Skeleton className="mb-4 h-6 w-36" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
