import type { TaskStatusName } from "@/lib/domain";
import {
  ADVANCE_LABEL,
  REVERT_LABEL,
  STATUS_META,
  type TaskView,
} from "@/lib/task-ui";
import { AdvanceButton } from "@/components/tasks/advance-button";
import { RevertButton } from "@/components/tasks/revert-button";
import { RatingControl } from "@/components/tasks/rating-control";
import { Stars } from "@/components/ui/stars";
import type { BoardViewer } from "@/components/tasks/task-board";
import {
  EditTaskControls,
  type AssigneeOption,
} from "@/components/tasks/edit-task-controls";
import { EditedCaption } from "@/components/tasks/edited-caption";
import Link from "next/link";

const STATUS_ORDER: Record<TaskStatusName, number> = {
  PENDING: 0,
  ACCEPTED: 1,
  IN_PROGRESS: 2,
  DONE: 3,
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
  return "text-zinc-600";
}

function canManageTask(viewer: BoardViewer, task: TaskView): boolean {
  if (viewer.role === "SUPER_ADMIN") return true;
  if (viewer.role === "ADMIN") return viewer.branchId === task.branch.id;
  return false;
}

export function TaskTable({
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
  const sorted = [...tasks].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
  );

  if (sorted.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
        No print jobs yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full min-w-[820px] text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
            <th className="px-4 py-3 font-medium">Print job</th>
            {showBranch ? (
              <th className="px-4 py-3 font-medium">Branch</th>
            ) : null}
            <th className="px-4 py-3 font-medium">Assigned by</th>
            <th className="px-4 py-3 font-medium">Assigned to</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Submitted</th>
            <th className="px-4 py-3 font-medium">Deadline</th>
            <th className="px-4 py-3 font-medium">Quality</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((task) => {
            const meta = STATUS_META[task.status];
            const advanceLabel = ADVANCE_LABEL[task.status];
            const revertLabel = REVERT_LABEL[task.status];

            const isAssignee = task.assignedTo.id === viewer.id;
            const canAdvance = advanceLabel !== null && isAssignee;
            const canRevert = revertLabel !== null && isAssignee;

            const isDone = task.status === "DONE";
            const canRate =
              isDone &&
              !isAssignee &&
              (viewer.role === "SUPER_ADMIN" ||
                (viewer.role === "ADMIN" &&
                  viewer.branchId === task.branch.id));
            const canEdit = canManageTask(viewer, task);

            return (
              <tr
                key={task.id}
                className="border-b border-zinc-100 align-top last:border-0 hover:bg-zinc-50/60"
              >
                <td className="px-4 py-3">
                  <p className="font-medium text-zinc-900">{task.title}</p>
                  <p className="line-clamp-2 max-w-xs text-xs text-zinc-500">
                    {task.description}
                  </p>
                  <EditedCaption task={task} />
                </td>

                {showBranch ? (
                  <td className="px-4 py-3 text-zinc-600">{task.branch.name}</td>
                ) : null}

                <td className="px-4 py-3 text-zinc-600">
                  {task.createdBy.name}
                </td>
                <td className="px-4 py-3 font-medium text-zinc-800">
                  <Link
                    href={`/dashboard/people/${task.assignedTo.id}`}
                    className="hover:underline"
                  >
                    {task.assignedTo.name}
                  </Link>
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                </td>

                <td className="px-4 py-3 text-zinc-600">
                  {formatDate(task.createdAt)}
                </td>

                <td className="px-4 py-3">
                  <div className={deadlineTone(task.deadline, task.status)}>
                    {formatDate(task.deadline)}
                  </div>
                  {isDone && task.onTime !== null ? (
                    <div
                      className={`text-xs font-medium ${
                        task.onTime ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {task.onTime ? "On time" : "Late"}
                    </div>
                  ) : null}
                </td>

                <td className="w-52 px-4 py-3">
                  {isDone ? (
                    <RatingControl
                      taskId={task.id}
                      rating={task.rating}
                      ratingNote={task.ratingNote}
                      ratedByName={task.ratedByName}
                      editable={canRate}
                    />
                  ) : task.rating != null ? (
                    <Stars value={task.rating} />
                  ) : (
                    <span className="text-xs text-zinc-400">—</span>
                  )}
                </td>

                <td className="w-52 px-4 py-3">
                  <div className="flex flex-col gap-1.5">
                    {canAdvance || canRevert ? (
                      <>
                        {canAdvance && advanceLabel ? (
                          <AdvanceButton
                            taskId={task.id}
                            label={advanceLabel}
                          />
                        ) : null}
                        {canRevert && revertLabel ? (
                          <RevertButton taskId={task.id} label={revertLabel} />
                        ) : null}
                      </>
                    ) : (
                      <span className="text-xs text-zinc-400">
                        {isDone
                          ? "Completed"
                          : `Waiting on ${task.assignedTo.name}`}
                      </span>
                    )}
                    {canEdit ? (
                      <EditTaskControls
                        task={task}
                        assignees={assigneesByBranch[task.branch.id] ?? []}
                      />
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
