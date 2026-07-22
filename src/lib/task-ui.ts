import type { RoleName, TaskStatusName } from "@/lib/domain";

/** Serializable task shape passed from server components to client board. */
export type TaskView = {
  id: string;
  title: string;
  description: string;
  status: TaskStatusName;
  createdAt: string;
  updatedAt: string;
  deadline: string;
  completedAt: string | null;
  rating: number | null;
  ratingNote: string | null;
  ratedByName: string | null;
  /** True when a completed job was finished on or before its deadline. */
  onTime: boolean | null;
  assignedTo: { id: string; name: string };
  createdBy: { id: string; name: string };
  /** Who last corrected job details (null if never edited after create). */
  editedBy: { id: string; name: string } | null;
  /** When details were last corrected (null if never edited after create). */
  editedAt: string | null;
  branch: { id: string; name: string };
};

export const STATUS_META: Record<
  TaskStatusName,
  { label: string; dot: string; badge: string; column: string }
> = {
  PENDING: {
    label: "Pending",
    dot: "bg-brand-dark",
    badge: "bg-brand-soft text-zinc-800 border-brand-border",
    column: "border-brand-border",
  },
  ACCEPTED: {
    label: "Accepted",
    dot: "bg-sky-500",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    column: "border-sky-200",
  },
  IN_PROGRESS: {
    label: "In progress",
    dot: "bg-violet-500",
    badge: "bg-violet-50 text-violet-700 border-violet-200",
    column: "border-violet-200",
  },
  DONE: {
    label: "Done",
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    column: "border-emerald-200",
  },
};

/** Button label to advance a task to its next status, per role context. */
export const ADVANCE_LABEL: Record<TaskStatusName, string | null> = {
  PENDING: "Accept",
  ACCEPTED: "Start",
  IN_PROGRESS: "Mark done",
  DONE: null,
};

/** Label for moving a task one step back (assignee correction). */
export const REVERT_LABEL: Record<TaskStatusName, string | null> = {
  PENDING: null,
  ACCEPTED: "Back to Pending",
  IN_PROGRESS: "Back to Accepted",
  DONE: "Reopen job",
};

/** Whether the given role can advance a task in this view. */
export function canRoleAdvance(role: RoleName): boolean {
  // All roles can advance within their scope; server re-checks ownership.
  return role === "EMPLOYEE" || role === "ADMIN" || role === "SUPER_ADMIN";
}
