import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { getTasksForActor, toTaskView } from "@/lib/queries/tasks";
import { getBranchesOverview } from "@/lib/queries/org";
import { getLeaderboard } from "@/lib/queries/performance";
import { TaskViews } from "@/components/tasks/task-views";
import { CreateBranchForm } from "@/components/admin/create-branch-form";
import { CreateUserForm } from "@/components/admin/create-user-form";
import { EditBranchForm } from "@/components/admin/edit-branch-form";
import { UserRow } from "@/components/admin/user-row";
import { Leaderboard } from "@/components/performance/leaderboard";
import Link from "next/link";

export default async function SuperAdminDashboardPage() {
  const session = await requireRole("SUPER_ADMIN");
  const actor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };

  const [branchCount, userCount, tasks, branches, leaderboard, employees] =
    await Promise.all([
      prisma.branch.count(),
      prisma.user.count(),
      getTasksForActor(actor),
      getBranchesOverview(),
      getLeaderboard(),
      prisma.user.findMany({
        where: { role: "EMPLOYEE", isActive: true, branchId: { not: null } },
        select: { id: true, name: true, email: true, branchId: true },
        orderBy: { name: "asc" },
      }),
    ]);

  const taskViews = tasks.map(toTaskView);
  const openCount = taskViews.filter((t) => t.status !== "DONE").length;
  // Derive select options from overview — avoids a second branches query.
  const branchOptions = branches.map((b) => ({
    id: b.id,
    name: b.name,
    location: b.location,
  }));

  const assigneesByBranch: Record<
    string,
    { id: string; name: string; email: string }[]
  > = {};
  for (const e of employees) {
    if (!e.branchId) continue;
    if (!assigneesByBranch[e.branchId]) assigneesByBranch[e.branchId] = [];
    assigneesByBranch[e.branchId].push({
      id: e.id,
      name: e.name,
      email: e.email,
    });
  }

  return (
    <DashboardShell
      title="Super Admin"
      role={session.user.role}
      userName={session.user.name ?? "Super Admin"}
      userEmail={session.user.email ?? ""}
      avatarUrl={session.user.image}
      wide
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-600">
            Manage branches, people, brand, and every print job company-wide.
          </p>
          <Link
            href="/dashboard/super-admin/settings"
            className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft"
          >
            Brand &amp; settings
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="Branches" value={branchCount} />
          <StatCard label="Users" value={userCount} />
          <StatCard label="Tasks (all)" value={taskViews.length} />
          <StatCard label="Open tasks" value={openCount} />
        </div>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium text-zinc-900">
                Branches &amp; people
              </h2>
              <p className="text-sm text-zinc-600">
                Add people to any branch. Use Manage to reset passwords, move
                between branches, or deactivate drop-outs.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <CreateBranchForm />
              <CreateUserForm branches={branchOptions} />
            </div>
          </div>

          {branches.length === 0 ? (
            <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
              No branches yet. Create your first branch to get started.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {branches.map((branch) => (
                <div
                  key={branch.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900">
                        {branch.name}
                      </h3>
                      <p className="text-xs text-zinc-500">{branch.location}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
                      {branch.taskCount} tasks
                    </span>
                  </div>

                  <EditBranchForm
                    branchId={branch.id}
                    name={branch.name}
                    location={branch.location}
                  />

                  <ul className="mt-3 space-y-1.5">
                    {branch.users.length === 0 ? (
                      <li className="text-xs text-zinc-400">
                        No people assigned yet.
                      </li>
                    ) : (
                      branch.users.map((u) => (
                        <UserRow
                          key={u.id}
                          user={u}
                          currentUserId={actor.id}
                          currentBranchId={branch.id}
                          branches={branchOptions}
                        />
                      ))
                    )}
                  </ul>

                  <div className="mt-3 border-t border-zinc-100 pt-3">
                    <CreateUserForm
                      branches={branchOptions}
                      fixedBranchId={branch.id}
                      fixedBranchName={branch.name}
                      compact
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-medium text-zinc-900">
              Company leaderboard
            </h2>
            <p className="text-sm text-zinc-600">
              Every employee, all branches. Score = jobs done + quality ratings
              + on-time deliveries.
            </p>
          </div>
          <Leaderboard entries={leaderboard} showBranch />
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-medium text-zinc-900">
              Global task board
            </h2>
            <p className="text-sm text-zinc-600">
              All print jobs across every branch. Rate completed jobs here.
            </p>
          </div>

          <TaskViews
            tasks={taskViews}
            viewer={actor}
            showBranch
            defaultMode="table"
            assigneesByBranch={assigneesByBranch}
          />
        </section>
      </div>
    </DashboardShell>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
