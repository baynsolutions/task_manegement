import { LoginForm } from "@/components/login-form";
import { BrandLogo } from "@/components/brand-logo";
import { auth } from "@/lib/auth";
import { dashboardPathForRole, isRoleName } from "@/lib/routes";
import { getBrandSettings } from "@/lib/queries/settings";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const session = await auth();
  if (isRoleName(session?.user?.role)) {
    redirect(dashboardPathForRole(session.user.role));
  }
  const brand = await getBrandSettings();

  return (
    <main className="flex min-h-full flex-1">
      {/* Brand plane */}
      <aside className="bg-ink-atelier relative hidden w-[46%] overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <BrandLogo variant="mark" tone="light" settings={brand} priority />
        <div className="animate-messi-rise space-y-6">
          <BrandLogo
            variant="stacked"
            tone="light"
            className="items-start text-left"
            settings={brand}
            priority
          />          <p className="max-w-sm text-base leading-relaxed text-white/75">
            Precision workflow for a house that prints like it means it —
            branches, crews, and craft under one roof.
          </p>
        </div>
        <p className="text-[11px] tracking-[0.2em] text-white/40 uppercase">
          Established excellence · Multi-branch EMS
        </p>
        <div
          className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-64 rounded-full border border-brand/30"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-8 -bottom-8 h-40 w-40 rounded-full border border-brand/20"
          aria-hidden
        />
      </aside>

      {/* Sign-in */}
      <section className="bg-atelier flex flex-1 flex-col justify-center px-6 py-16 sm:px-12">
        <div className="animate-messi-rise mx-auto w-full max-w-md space-y-8">
          <div className="lg:hidden">
            <BrandLogo variant="full" settings={brand} />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold tracking-[0.32em] text-brand-dark uppercase">
              Secure access
            </p>
            <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
              Sign in
            </h1>
            <p className="text-sm text-ink-muted">
              Enter your Messi Printing Press credentials to open your floor.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_20px_50px_-28px_rgba(10,22,40,0.35)] sm:p-8">
            <LoginForm />
          </div>

          {process.env.NODE_ENV !== "production" ||
          process.env.SHOW_DEMO_ACCOUNTS === "1" ? (
            <div className="rounded-xl border border-brand-border/60 bg-brand-soft/50 px-4 py-3 text-xs text-ink-muted">
              <p className="font-semibold text-ink">Demo accounts</p>
              <ul className="mt-1.5 space-y-0.5 font-mono text-[11px]">
                <li>super@printpress.local / password123</li>
                <li>admin.downtown@printpress.local / password123</li>
                <li>operator.downtown@printpress.local / password123</li>
              </ul>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
