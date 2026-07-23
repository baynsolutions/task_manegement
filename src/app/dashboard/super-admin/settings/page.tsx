import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { BrandSettingsForm } from "@/components/admin/brand-settings-form";
import { EditBranchForm } from "@/components/admin/edit-branch-form";
import { requireRole } from "@/lib/auth-guards";
import { getBrandSettings } from "@/lib/queries/settings";
import { getBranchesOverview } from "@/lib/queries/org";

export default async function SuperAdminSettingsPage() {
  const session = await requireRole("SUPER_ADMIN");
  const [settings, branches] = await Promise.all([
    getBrandSettings(),
    getBranchesOverview(),
  ]);

  return (
    <DashboardShell
      title="Brand & settings"
      role={session.user.role}
      userName={session.user.name ?? "Super Admin"}
      userEmail={session.user.email ?? ""}
      avatarUrl={session.user.image}
      wide
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-zinc-600">
              Edit the logo wordmark, tagline, and theme colors used across the
              app.
            </p>
          </div>
          <Link
            href="/dashboard/super-admin"
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            ← Back to dashboard
          </Link>
        </div>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-zinc-900">Logo &amp; UI</h2>
          <p className="mb-5 text-sm text-zinc-600">
            Changes apply to the logo, buttons, and accent colors everywhere.
          </p>
          <BrandSettingsForm
            key={`${settings.brandName}-${settings.logoUrl ?? "none"}-${settings.colorBrand}`}
            settings={settings}
          />
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-medium text-zinc-900">Branches</h2>
            <p className="text-sm text-zinc-600">
              Rename branches or update locations after they were created.
            </p>
          </div>
          {branches.length === 0 ? (
            <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
              No branches yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {branches.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">
                        {b.name}
                      </p>
                      <p className="text-xs text-zinc-500">{b.location}</p>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {b.users.length} people · {b.taskCount} tasks
                      </p>
                    </div>
                  </div>
                  <EditBranchForm
                    branchId={b.id}
                    name={b.name}
                    location={b.location}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
