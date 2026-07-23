import { AuthSessionProvider } from "@/components/auth-session-provider";
import { DashboardShell } from "@/components/dashboard-shell";
import { ProfileForm } from "@/components/profile/profile-form";
import { requireSession } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import type { RoleName } from "@/lib/domain";

const ROLE_LABELS: Record<RoleName, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Branch Admin",
  EMPLOYEE: "Employee",
};

export default async function ProfilePage() {
  const session = await requireSession();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      phone: true,
      jobTitle: true,
      bio: true,
      avatarUrl: true,
      role: true,
      branch: { select: { name: true, location: true } },
    },
  });

  if (!user) {
    return null;
  }

  const role = user.role as RoleName;
  const branchLabel = user.branch
    ? `${user.branch.name} (${user.branch.location})`
    : null;

  return (
    <DashboardShell
      title="My profile"
      role={role}
      userName={user.name}
      userEmail={user.email}
      avatarUrl={user.avatarUrl}
      branchLabel={branchLabel}
    >
      <div className="space-y-4">
        <p className="text-sm text-zinc-600">
          Keep your details current so managers and teammates know who they are
          working with.
        </p>
        <AuthSessionProvider>
          <ProfileForm
            user={{
              name: user.name,
              email: user.email,
              phone: user.phone,
              jobTitle: user.jobTitle,
              bio: user.bio,
              avatarUrl: user.avatarUrl,
              roleLabel: ROLE_LABELS[role],
              branchLabel,
            }}
          />
        </AuthSessionProvider>
      </div>
    </DashboardShell>
  );
}
