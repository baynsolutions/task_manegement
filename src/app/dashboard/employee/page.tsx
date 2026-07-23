import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import { getTasksForActor, toTaskView } from "@/lib/queries/tasks";
import { getLeaderboard } from "@/lib/queries/performance";
import { TaskViews } from "@/components/tasks/task-views";
import { Leaderboard } from "@/components/performance/leaderboard";
import { Stars } from "@/components/ui/stars";

export default async function EmployeeDashboardPage() {
  const session = await requireRole("EMPLOYEE");
  const actor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };

  const branch = actor.branchId
    ? await prisma.branch.findUnique({
        where: { id: actor.branchId },
        select: { name: true, location: true },
      })
    : null;

  const [tasks, leaderboard] = await Promise.all([
    getTasksForActor(actor).then((rows) => rows.map(toTaskView)),
    getLeaderboard({ branchId: actor.branchId }),
  ]);

  const open = tasks.filter((t) => t.status !== "DONE").length;
  const done = tasks.filter((t) => t.status === "DONE").length;
  const me = leaderboard.find((e) => e.userId === actor.id);

  return (
    <DashboardShell
      title="My floor"
      role={session.user.role}
      userName={session.user.name ?? "Employee"}
      userEmail={session.user.email ?? ""}
      avatarUrl={session.user.image}
      branchLabel={branch ? `${branch.name} (${branch.location})` : null}
      wide
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="My open tasks" value={String(open)} />
          <StatCard label="My completed" value={String(done)} />
          <StatCard
            label="Avg quality"
            value={me?.avgRating != null ? `${me.avgRating.toFixed(1)}/5` : "—"}
            extra={
              me?.avgRating != null ? <Stars value={me.avgRating} /> : undefined
            }
          />
          <StatCard
            label="My rank"
            value={me ? `#${me.rank}` : "—"}
          />
        </div>

        <div>
          <h2 className="text-lg font-medium text-zinc-900">My print jobs</h2>
          <p className="text-sm text-zinc-600">
            Move each job forward: Accept → Start → Mark done. Completed jobs
            show the quality rating your manager gave.
          </p>
        </div>

        <TaskViews tasks={tasks} viewer={actor} />

        <div>
          <h2 className="text-lg font-medium text-zinc-900">
            Branch leaderboard
          </h2>
          <p className="text-sm text-zinc-600">
            Ranked by score = jobs done + quality ratings + on-time deliveries.
          </p>
        </div>
        <Leaderboard entries={leaderboard} highlightUserId={actor.id} />
      </div>
    </DashboardShell>
  );
}

function StatCard({
  label,
  value,
  extra,
}: {
  label: string;
  value: string;
  extra?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
      {extra ? <div className="mt-1 text-sm">{extra}</div> : null}
    </div>
  );
}
