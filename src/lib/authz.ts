import type { RoleName, TaskStatusName } from "@/lib/domain";
import {
  TASK_STATUS_REVERSALS,
  TASK_STATUS_TRANSITIONS,
} from "@/lib/domain";

export type SessionActor = {
  id: string;
  role: RoleName;
  branchId: string | null;
};

/** Can this actor create tasks in the given branch? */
export function canCreateTaskInBranch(
  actor: SessionActor,
  branchId: string,
): boolean {
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role === "ADMIN") return actor.branchId === branchId;
  return false;
}

/**
 * Who may this actor assign a task to?
 *  - Any active EMPLOYEE in the target branch, OR
 *  - Themselves (a manager taking on a job personally).
 * Employees cannot assign tasks at all.
 */
export function canAssignTaskTo(
  actor: SessionActor,
  assignee: { id: string; role: RoleName; branchId: string | null; isActive: boolean },
): boolean {
  if (actor.role === "EMPLOYEE") return false;
  if (!assignee.isActive || !assignee.branchId) return false;
  if (!canCreateTaskInBranch(actor, assignee.branchId)) return false;
  // Target must be a branch employee, or the actor assigning to themselves.
  return assignee.role === "EMPLOYEE" || assignee.id === actor.id;
}

/** Can this actor view a task belonging to branchId / assigned to assignedToId? */
export function canViewTask(
  actor: SessionActor,
  task: { branchId: string; assignedToId: string },
): boolean {
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role === "ADMIN") return actor.branchId === task.branchId;
  return actor.id === task.assignedToId;
}

/**
 * Lifecycle rules:
 *  - ONLY the person a task is assigned to may move it forward
 *    (Accept → In progress → Done). This is deliberate: a manager must not
 *    be able to accept/complete work on an operator's behalf.
 *  - Managers who assign a job to themselves become the assignee and can
 *    therefore advance it.
 *  - All transitions are still constrained to a single forward step.
 */
export function canTransition(
  actor: SessionActor,
  task: { branchId: string; assignedToId: string; status: TaskStatusName },
  nextStatus: TaskStatusName,
): boolean {
  if (TASK_STATUS_TRANSITIONS[task.status] !== nextStatus) return false;
  return actor.id === task.assignedToId;
}

export function nextStatusFor(status: TaskStatusName): TaskStatusName | null {
  return TASK_STATUS_TRANSITIONS[status];
}

export function prevStatusFor(status: TaskStatusName): TaskStatusName | null {
  return TASK_STATUS_REVERSALS[status];
}

/**
 * Reverting is a correction, so it follows the same ownership rule as
 * advancing: only the assigned person may move their task one step back.
 */
export function canRevert(
  actor: SessionActor,
  task: { branchId: string; assignedToId: string; status: TaskStatusName },
  prevStatus: TaskStatusName,
): boolean {
  if (TASK_STATUS_REVERSALS[task.status] !== prevStatus) return false;
  return actor.id === task.assignedToId;
}

/** Only the Super Admin manages branches and creates users. */
export function canManageOrg(actor: SessionActor): boolean {
  return actor.role === "SUPER_ADMIN";
}

/**
 * Rating a completed job:
 *  - Only after the task is DONE.
 *  - A manager (same branch) or the Super Admin may rate.
 *  - Nobody may rate their own work (keeps the score honest).
 */
export function canRateTask(
  actor: SessionActor,
  task: { branchId: string; assignedToId: string; status: TaskStatusName },
): boolean {
  if (task.status !== "DONE") return false;
  if (actor.id === task.assignedToId) return false;
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role === "ADMIN") return actor.branchId === task.branchId;
  return false;
}

/**
 * Edit / delete a job (fix mistakes, wrong assignee, etc.):
 *  - Super Admin: any task
 *  - Branch manager: tasks in their own branch
 *  - Employees: never (they only advance their own work)
 */
export function canEditTask(
  actor: SessionActor,
  task: { branchId: string },
): boolean {
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role === "ADMIN") return actor.branchId === task.branchId;
  return false;
}

export function canDeleteTask(
  actor: SessionActor,
  task: { branchId: string },
): boolean {
  return canEditTask(actor, task);
}

/**
 * Who may view another person's profile card:
 *  - Self: always
 *  - Super Admin: anyone
 *  - Branch Admin: people in their branch
 *  - Employee: active people in their branch (teammates)
 */
export function canViewProfile(
  actor: SessionActor,
  target: { id: string; branchId: string | null; isActive: boolean },
): boolean {
  if (actor.id === target.id) return true;
  if (actor.role === "SUPER_ADMIN") return true;
  if (!actor.branchId || !target.branchId) return false;
  if (actor.branchId !== target.branchId) return false;
  if (actor.role === "ADMIN") return true;
  return target.isActive;
}
