import { Skeleton } from "@/components/ui/skeleton";

/** Login split-layout placeholder. */
export function LoginLoading() {
  return (
    <main
      className="flex min-h-full flex-1"
      role="status"
      aria-live="polite"
      aria-label="Loading sign in"
    >
      <aside className="bg-ink-atelier relative hidden w-[46%] overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Skeleton className="h-12 w-12 rounded-lg bg-white/10" />
        <div className="space-y-4">
          <Skeleton className="h-10 w-48 bg-white/10" />
          <Skeleton className="h-4 w-64 max-w-full bg-white/10" />
          <Skeleton className="h-4 w-52 bg-white/10" />
        </div>
        <Skeleton className="h-3 w-40 bg-white/10" />
      </aside>

      <section className="bg-atelier flex flex-1 flex-col justify-center px-6 py-16 sm:px-12">
        <div className="mx-auto w-full max-w-md space-y-8">
          <div className="space-y-2 lg:hidden">
            <Skeleton className="h-8 w-40" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-4 w-full max-w-sm" />
          </div>
          <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_20px_50px_-28px_rgba(10,22,40,0.35)] sm:p-8">
            <div className="space-y-4">
              <div className="space-y-2">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-10 w-full" />
              </div>
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
