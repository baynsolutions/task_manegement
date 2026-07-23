import { auth } from "@/lib/auth";
import { dashboardPathForRole, isRoleName } from "@/lib/routes";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { getBrandSettings } from "@/lib/queries/settings";

export default async function HomePage() {
  const session = await auth();
  if (isRoleName(session?.user?.role)) {
    redirect(dashboardPathForRole(session.user.role));
  }
  const brand = await getBrandSettings();

  return (
    <main className="bg-ink-atelier relative flex min-h-full flex-1 flex-col overflow-hidden">
      <div className="absolute inset-0 opacity-40" aria-hidden>
        <div className="absolute top-1/4 left-[8%] h-px w-40 bg-brand/40" />
        <div className="absolute top-1/3 right-[12%] h-px w-24 bg-white/20" />
        <div className="absolute bottom-1/4 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full border border-brand/15" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-10 px-6 py-20 text-center">
        <BrandLogo
          variant="stacked"
          tone="light"
          className="animate-messi-rise"
          settings={brand}
          priority
        />

        <div className="animate-messi-rise-delay max-w-xl space-y-4">
          <h1 className="font-display text-3xl font-medium tracking-tight text-white sm:text-4xl">
            Operations, elevated.
          </h1>
          <p className="text-base leading-relaxed text-white/70">
            The private command system for Messi Printing Press — jobs,
            people, and performance across every branch.
          </p>
        </div>

        <div className="animate-messi-rise-delay flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/login"
            className="rounded-md bg-brand px-7 py-3 text-sm font-semibold tracking-wide text-ink transition hover:bg-brand-dark"
          >
            Enter the system
          </Link>
          <span className="text-[10px] tracking-[0.3em] text-white/35 uppercase">
            Members only
          </span>
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/10 px-6 py-4 text-center text-[10px] tracking-[0.25em] text-white/35 uppercase">
        Messi Printing Press · Employee Management System
      </footer>
    </main>
  );
}
