/**
 * Shared domain constants for the Print Press EMS.
 * Prisma enums are the source of truth; these helpers are for UI/API use.
 */

export const ROLES = ["SUPER_ADMIN", "ADMIN", "EMPLOYEE"] as const;
export type RoleName = (typeof ROLES)[number];

export const TASK_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "IN_PROGRESS",
  "DONE",
] as const;
export type TaskStatusName = (typeof TASK_STATUSES)[number];

/** Strict lifecycle: each status may only advance to the next. */
export const TASK_STATUS_TRANSITIONS: Record<
  TaskStatusName,
  TaskStatusName | null
> = {
  PENDING: "ACCEPTED",
  ACCEPTED: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: null,
};

/**
 * Reverse lifecycle: the single step a status may be moved *back* to.
 * Used so the assignee can correct a mistake (e.g. "I marked it done but
 * it isn't"). PENDING has nowhere to go back to.
 */
export const TASK_STATUS_REVERSALS: Record<
  TaskStatusName,
  TaskStatusName | null
> = {
  PENDING: null,
  ACCEPTED: "PENDING",
  IN_PROGRESS: "ACCEPTED",
  DONE: "IN_PROGRESS",
};

export function canTransitionTaskStatus(
  from: TaskStatusName,
  to: TaskStatusName,
): boolean {
  return TASK_STATUS_TRANSITIONS[from] === to;
}

/** Midpoint timestamp halfway between createdAt and deadline. */
export function computeMidpointTime(createdAt: Date, deadline: Date): Date {
  const midMs = createdAt.getTime() + (deadline.getTime() - createdAt.getTime()) / 2;
  return new Date(midMs);
}
