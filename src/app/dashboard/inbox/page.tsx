import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dashboardPathForRole } from "@/lib/routes";
import { getContacts } from "@/lib/queries/messages";
import { DashboardShell } from "@/components/dashboard-shell";
import { InboxClient } from "@/components/messages/inbox-client";

export default async function InboxPage() {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    redirect("/login");
  }

  const actor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };

  const [branch, contacts] = await Promise.all([
    session.user.branchId
      ? prisma.branch.findUnique({
          where: { id: session.user.branchId },
          select: { name: true },
        })
      : Promise.resolve(null),
    getContacts(actor),
  ]);

  const home = dashboardPathForRole(session.user.role);

  return (
    <DashboardShell
      title="Inbox"
      role={session.user.role}
      userName={session.user.name ?? ""}
      userEmail={session.user.email ?? ""}
      avatarUrl={session.user.image}
      branchLabel={branch?.name ?? null}
      wide
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Messages
            </h2>
            <p className="text-sm text-ink-muted">
              Reach any teammate — choose them from the list or the Send to menu.
            </p>
          </div>
          <Link
            href={home}
            className="rounded-md border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink transition hover:border-brand hover:bg-brand-soft"
          >
            ← Back to dashboard
          </Link>
        </div>
        <InboxClient initialContacts={contacts} />
      </div>
    </DashboardShell>
  );
}
