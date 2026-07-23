import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <main
      className="bg-ink-atelier relative flex min-h-full flex-1 flex-col overflow-hidden"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-10 px-6 py-20">
        <Skeleton className="h-16 w-16 rounded-xl bg-white/10" />
        <div className="w-full max-w-xl space-y-4 text-center">
          <Skeleton className="mx-auto h-10 w-64 bg-white/10" />
          <Skeleton className="mx-auto h-4 w-full max-w-md bg-white/10" />
          <Skeleton className="mx-auto h-4 w-5/6 max-w-sm bg-white/10" />
        </div>
        <Skeleton className="h-11 w-40 rounded-md bg-white/15" />
      </div>
    </main>
  );
}
