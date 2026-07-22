import type { RoleName, TaskStatusName } from "@/lib/domain";
import { TASK_STATUSES } from "@/lib/domain";
import {
  ADVANCE_LABEL,
  REVERT_LABEL,
  STATUS_META,
  type TaskView,
} from "@/lib/task-ui";
import { AdvanceButton } from "@/components/tasks/advance-button";
import { RevertButton } from "@/components/tasks/revert-button";
import { RatingControl } from "@/components/tasks/rating-control";
import {
  EditTaskControls,
  type AssigneeOption,
} from "@/components/tasks/edit-task-controls";
import { EditedCaption } from "@/components/tasks/edited-caption";
import Link from "next/link";

export type BoardViewer = {
  id: string;
  role: RoleName;
  branchId: string | null;
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function deadlineTone(iso: string, status: TaskStatusName): string {
  if (status === "DONE") return "text-zinc-400";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms < 0) return "text-red-600 font-medium";
  if (ms < 1000 * 60 * 60 * 24) return "text-amber-600";
  return "text-zinc-500";
}

function canManageTask(viewer: BoardViewer, task: TaskView): boolean {
  if (viewer.role === "SUPER_ADMIN") return true;
  if (viewer.role === "ADMIN") return viewer.branchId === task.branch.id;
  return false;
}

function TaskCard({
  task,
  viewer,
  showBranch,
  assignees,
}: {
  task: TaskView;
  viewer: BoardViewer;
  showBranch: boolean;
  assignees: AssigneeOption[];
}) {
  const meta = STATUS_META[task.status];
  const advanceLabel = ADVANCE_LABEL[task.status];
  const revertLabel = REVERT_LABEL[task.status];

  // Only the assigned person may move a task forward or back — regardless of role.
  const isAssignee = task.assignedTo.id === viewer.id;
  const canAdvance = advanceLabel !== null && isAssignee;
  const canRevert = revertLabel !== null && isAssignee;

  const isDone = task.status === "DONE";
  // Managers (same branch) and the super admin rate others' completed work.
  const canRate =
    isDone &&
    !isAssignee &&
    (viewer.role === "SUPER_ADMIN" ||
      (viewer.role === "ADMIN" && viewer.branchId === task.branch.id));
  const canEdit = canManageTask(viewer, task);

  return (
    <article className="space-y-2 rounded-lg border border-zinc-200 bg-white p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold leading-tight text-zinc-900">
          {task.title}
        </h3>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badge}`}
        >
          {meta.label}
        </span>
      </div>

      <p className="line-clamp-3 whitespace-pre-wrap text-xs text-zinc-600">
        {task.description}
      </p>

      <dl className="space-y-1 text-[11px] text-zinc-500">
        <div className="flex justify-between gap-2">
          <dt>Assignee</dt>
          <dd className="text-right font-medium text-zinc-700">
            <Link
              href={`/dashboard/people/${task.assignedTo.id}`}
              className="hover:underline"
            >
              {task.assignedTo.name}
            </Link>
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Submitted</dt>
          <dd className="text-right text-zinc-700">
            {formatDate(task.createdAt)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Deadline</dt>
          <dd className={`text-right ${deadlineTone(task.deadline, task.status)}`}>
            {formatDate(task.deadline)}
          </dd>
        </div>
        {isDone && task.onTime !== null ? (
          <div className="flex justify-between gap-2">
            <dt>Delivery</dt>
            <dd
              className={`text-right font-medium ${
                task.onTime ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {task.onTime ? "On time" : "Late"}
            </dd>
          </div>
        ) : null}
        {showBranch ? (
          <div className="flex justify-between gap-2">
            <dt>Branch</dt>
            <dd className="text-right text-zinc-700">{task.branch.name}</dd>
          </div>
        ) : null}
      </dl>

      <EditedCaption task={task} />

      {isDone ? (
        <RatingControl
          taskId={task.id}
          rating={task.rating}
          ratingNote={task.ratingNote}
          ratedByName={task.ratedByName}
          editable={canRate}
        />
      ) : null}

      {canAdvance || canRevert ? (
        <div className="flex flex-col gap-1.5 pt-0.5">
          {canAdvance && advanceLabel ? (
            <AdvanceButton taskId={task.id} label={advanceLabel} />
          ) : null}
          {canRevert && revertLabel ? (
            <RevertButton taskId={task.id} label={revertLabel} />
          ) : null}
        </div>
      ) : null}

      {canEdit ? <EditTaskControls task={task} assignees={assignees} /> : null}
    </article>
  );
}

export function TaskBoard({
  tasks,
  viewer,
  showBranch = false,
  assigneesByBranch = {},
}: {
  tasks: TaskView[];
  viewer: BoardViewer;
  showBranch?: boolean;
  assigneesByBranch?: Record<string, AssigneeOption[]>;
}) {
  const byStatus = (status: TaskStatusName) =>
    tasks.filter((t) => t.status === status);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((status) => {
        const meta = STATUS_META[status];
        const items = byStatus(status);
        return (
          <div
            key={status}
            className={`flex flex-col rounded-xl border-t-2 bg-zinc-100/60 ${meta.column}`}
          >
            <div className="flex items-center justify-between px-3 py-2">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                <span className="text-sm font-medium text-zinc-800">
                  {meta.label}
                </span>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs text-zinc-500">
                {items.length}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-2 px-2 pb-3">
              {items.length === 0 ? (
                <p className="px-1 py-6 text-center text-xs text-zinc-400">
                  No tasks
                </p>
              ) : (
                items.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    viewer={viewer}
                    showBranch={showBranch}
                    assignees={assigneesByBranch[task.branch.id] ?? []}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
