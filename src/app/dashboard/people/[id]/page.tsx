import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireSession } from "@/lib/auth-guards";
import { canViewProfile, type SessionActor } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import type { RoleName } from "@/lib/domain";
import { UserAvatar } from "@/components/ui/user-avatar";

const ROLE_LABELS: Record<RoleName, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Branch Admin",
  EMPLOYEE: "Employee",
};

export default async function PersonProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const actor: SessionActor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };

  if (id === actor.id) {
    redirect("/dashboard/profile");
  }

  const person = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      jobTitle: true,
      bio: true,
      avatarUrl: true,
      role: true,
      isActive: true,
      branchId: true,
      branch: { select: { name: true, location: true } },
    },
  });

  if (!person) notFound();

  if (
    !canViewProfile(actor, {
      id: person.id,
      branchId: person.branchId,
      isActive: person.isActive,
    })
  ) {
    notFound();
  }

  const role = person.role as RoleName;
  const branchLabel = person.branch
    ? `${person.branch.name} (${person.branch.location})`
    : null;

  return (
    <DashboardShell
      title="Team profile"
      role={actor.role}
      userName={session.user.name ?? "User"}
      userEmail={session.user.email ?? ""}
      avatarUrl={session.user.image}
      wide
    >
      <div className="mx-auto max-w-xl space-y-5">
        <Link
          href={
            actor.role === "SUPER_ADMIN"
              ? "/dashboard/super-admin"
              : actor.role === "ADMIN"
                ? "/dashboard/admin"
                : "/dashboard/employee"
          }
          className="text-sm text-zinc-500 hover:text-zinc-800"
        >
          ← Back
        </Link>

        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <UserAvatar name={person.name} src={person.avatarUrl} size={80} className="rounded-xl" />
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-ink">
                {person.name}
              </h2>
              <p className="text-sm text-zinc-500">{person.email}</p>
              <p className="mt-1 text-xs font-medium tracking-wide text-zinc-600 uppercase">
                {ROLE_LABELS[role]}
                {branchLabel ? ` · ${branchLabel}` : ""}
                {!person.isActive ? " · inactive" : ""}
              </p>
              {person.jobTitle ? (
                <p className="mt-2 text-sm font-medium text-zinc-800">
                  {person.jobTitle}
                </p>
              ) : null}
            </div>
          </div>

          <dl className="mt-6 space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium tracking-wide text-zinc-400 uppercase">
                Phone
              </dt>
              <dd className="text-zinc-800">{person.phone || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium tracking-wide text-zinc-400 uppercase">
                About
              </dt>
              <dd className="whitespace-pre-wrap text-zinc-700">
                {person.bio || "No bio yet."}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </DashboardShell>
  );
}
