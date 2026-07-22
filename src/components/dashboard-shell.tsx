import Link from "next/link";
import { logoutAction } from "@/lib/actions/auth";
import type { RoleName } from "@/lib/domain";
import { NotificationBell } from "@/components/notification-bell";
import { InboxButton } from "@/components/inbox-button";
import { BrandLogo } from "@/components/brand-logo";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getBrandSettings } from "@/lib/queries/settings";
import { auth } from "@/lib/auth";

const ROLE_LABELS: Record<RoleName, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Branch Admin",
  EMPLOYEE: "Employee",
};

type DashboardShellProps = {
  title: string;
  role: RoleName;
  userName: string;
  userEmail: string;
  branchLabel?: string | null;
  wide?: boolean;
  children?: React.ReactNode;
};

export async function DashboardShell({
  title,
  role,
  userName,
  userEmail,
  branchLabel,
  wide = false,
  children,
}: DashboardShellProps) {
  const [brand, session] = await Promise.all([getBrandSettings(), auth()]);
  const avatarUrl = session?.user?.image ?? null;

  const maxWidth = wide ? "max-w-7xl" : "max-w-5xl";
  return (
    <div className="bg-atelier min-h-full text-ink">
      <header className="border-b border-line/80 bg-white/90 backdrop-blur-md">
        <div className="h-1 w-full bg-gradient-to-r from-ink via-brand to-ink" />
        <div
          className={`mx-auto flex ${maxWidth} items-center justify-between gap-4 px-6 py-4`}
        >
          <div className="flex min-w-0 items-center gap-5">
            <BrandLogo variant="mark" settings={brand} />
            <div className="hidden h-10 w-px bg-line sm:block" />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.28em] text-ink-muted uppercase">
                Operations
              </p>
              <h1 className="font-display truncate text-2xl font-semibold tracking-tight text-ink">
                {title}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden text-right text-sm md:block">
              <p className="font-medium text-ink">{userName}</p>
              <p className="text-ink-muted">
                {ROLE_LABELS[role]}
                {branchLabel ? ` · ${branchLabel}` : ""}
              </p>
              <p className="text-xs text-ink-muted/70">{userEmail}</p>
            </div>
            <Link
              href="/dashboard/profile"
              className="flex items-center gap-2 rounded-md border border-ink/10 bg-white px-2.5 py-1.5 text-sm font-medium text-ink transition hover:bg-brand-soft"
              title="My profile"
            >
              <UserAvatar name={userName} src={avatarUrl} size={28} />
              <span className="hidden sm:inline">Profile</span>
            </Link>
            {role === "SUPER_ADMIN" ? (
              <Link
                href="/dashboard/super-admin/settings"
                className="rounded-md border border-ink/10 bg-white px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-brand-soft"
              >
                Settings
              </Link>
            ) : null}
            <InboxButton />
            <NotificationBell />
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-md border border-ink/10 bg-ink px-3 py-1.5 text-sm font-medium text-white transition hover:bg-ink-soft"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className={`mx-auto ${maxWidth} px-6 py-8`}>{children}</main>
    </div>
  );
}
