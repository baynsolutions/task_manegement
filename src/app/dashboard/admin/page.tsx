import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";
import {
  getAssignableEmployees,
  getTasksForActor,
  toTaskView,
} from "@/lib/queries/tasks";
import { CreateTaskForm } from "@/components/tasks/create-task-form";
import { TaskViews } from "@/components/tasks/task-views";
import { getLeaderboard } from "@/lib/queries/performance";
import { Leaderboard } from "@/components/performance/leaderboard";

export default async function BranchAdminDashboardPage() {
  const session = await requireRole("ADMIN");
  const actor = {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };
  const branchId = actor.branchId;

  const branch = branchId
    ? await prisma.branch.findUnique({
        where: { id: branchId },
        select: { name: true, location: true },
      })
    : null;

  const [employees, tasks, leaderboard] = await Promise.all([
    branchId ? getAssignableEmployees(branchId) : Promise.resolve([]),
    getTasksForActor(actor),
    getLeaderboard({ branchId }),
  ]);

  // A manager may also take a job on personally.
  const assignees = [
    {
      id: actor.id,
      name: `${session.user.name ?? "Me"} (me)`,
      email: session.user.email ?? "",
    },
    ...employees,
  ];

  const taskViews = tasks.map(toTaskView);
  const openCount = taskViews.filter((t) => t.status !== "DONE").length;
  const doneCount = taskViews.filter((t) => t.status === "DONE").length;

  return (
    <DashboardShell
      title="Branch Admin"
      role={session.user.role}
      userName={session.user.name ?? "Branch Admin"}
      userEmail={session.user.email ?? ""}
      avatarUrl={session.user.image}
      branchLabel={branch ? `${branch.name} (${branch.location})` : null}
      wide
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Active employees" value={employees.length} />
          <StatCard label="Open tasks" value={openCount} />
          <StatCard label="Completed" value={doneCount} />
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-zinc-900">Print job board</h2>
        </div>

        <CreateTaskForm employees={assignees} />

        <TaskViews
          tasks={taskViews}
          viewer={actor}
          assigneesByBranch={
            branchId
              ? {
                  [branchId]: assignees,
                }
              : {}
          }
        />

        <div>
          <h2 className="text-lg font-medium text-zinc-900">
            Team leaderboard
          </h2>
          <p className="text-sm text-zinc-600">
            Rate completed jobs on the board above. Score = jobs done + quality
            ratings + on-time deliveries.
          </p>
        </div>
        <Leaderboard entries={leaderboard} />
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
