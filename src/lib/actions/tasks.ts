"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import type { SessionActor } from "@/lib/authz";
import {
  canAssignTaskTo,
  canDeleteTask,
  canEditTask,
  canRateTask,
  canRevert,
  canTransition,
  nextStatusFor,
  prevStatusFor,
} from "@/lib/authz";
import { computeMidpointTime, type TaskStatusName } from "@/lib/domain";
import {
  createTaskSchema,
  setTaskStatusSchema,
  advanceTaskSchema,
  revertTaskSchema,
  rateTaskSchema,
  updateTaskSchema,
  deleteTaskSchema,
} from "@/lib/validators/task";
import {
  scheduleTaskReminders,
  cancelTaskReminders,
} from "@/lib/queue/task-queue";
import { notifyTaskCompleted } from "@/lib/notifications";

export type ActionResult = {
  ok: boolean;
  error?: string;
};

async function getActor(): Promise<SessionActor | null> {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) return null;
  return {
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  };
}

function revalidateDashboards() {
  revalidatePath("/dashboard/super-admin");
  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/employee");
}

export async function createTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "Not authenticated" };
  if (actor.role === "EMPLOYEE") {
    return { ok: false, error: "Employees cannot create tasks" };
  }

  const parsed = createTaskSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    assignedToId: formData.get("assignedToId"),
    deadline: formData.get("deadline"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { title, description, assignedToId, deadline } = parsed.data;

  // Assignee may be an active employee in the branch, or the manager herself.
  const assignee = await prisma.user.findUnique({
    where: { id: assignedToId },
    select: { id: true, role: true, branchId: true, isActive: true },
  });

  if (!assignee) {
    return { ok: false, error: "Selected assignee is not valid" };
  }
  if (!canAssignTaskTo(actor, assignee)) {
    return { ok: false, error: "You cannot assign this task to that person" };
  }
  if (!assignee.branchId) {
    return { ok: false, error: "Assignee has no branch" };
  }

  const createdAt = new Date();
  const midpointTime = computeMidpointTime(createdAt, deadline);

  const created = await prisma.task.create({
    data: {
      title,
      description,
      createdAt,
      deadline,
      midpointTime,
      status: "PENDING",
      assignedToId: assignee.id,
      createdById: actor.id,
      branchId: assignee.branchId,
    },
  });

  // Schedule the midpoint + deadline background reminders (BullMQ).
  await scheduleTaskReminders({ id: created.id, midpointTime, deadline });

  revalidateDashboards();
  return { ok: true };
}

async function transitionTo(
  taskId: string,
  nextStatus: TaskStatusName,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "Not authenticated" };

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      title: true,
      branchId: true,
      assignedToId: true,
      status: true,
      assignedTo: { select: { name: true } },
    },
  });
  if (!task) return { ok: false, error: "Task not found" };

  if (
    !canTransition(
      actor,
      {
        branchId: task.branchId,
        assignedToId: task.assignedToId,
        status: task.status as TaskStatusName,
      },
      nextStatus,
    )
  ) {
    return { ok: false, error: "That status change is not allowed" };
  }

  await prisma.task.update({
    where: { id: taskId },
    data: {
      status: nextStatus,
      // Stamp completion the first time a job reaches DONE (for on-time metric).
      ...(nextStatus === "DONE" ? { completedAt: new Date() } : {}),
    },
  });

  if (nextStatus === "DONE") {
    // No more reminders needed, and tell the manager who assigned it.
    await cancelTaskReminders(taskId);
    await notifyTaskCompleted({
      title: task.title,
      branchId: task.branchId,
      assignedToId: task.assignedToId,
      assigneeName: task.assignedTo.name,
    });
  }

  revalidateDashboards();
  return { ok: true };
}

/** Move a task one step back — a correction, assignee-only. */
async function revertTo(
  taskId: string,
  prevStatus: TaskStatusName,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "Not authenticated" };

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      branchId: true,
      assignedToId: true,
      status: true,
      midpointTime: true,
      deadline: true,
    },
  });
  if (!task) return { ok: false, error: "Task not found" };

  if (
    !canRevert(
      actor,
      {
        branchId: task.branchId,
        assignedToId: task.assignedToId,
        status: task.status as TaskStatusName,
      },
      prevStatus,
    )
  ) {
    return { ok: false, error: "Only the assigned person can move this back" };
  }

  // Reopening a completed job voids its completion stamp and any rating,
  // since the work is changing again.
  const leavingDone = task.status === "DONE";

  await prisma.task.update({
    where: { id: taskId },
    data: {
      status: prevStatus,
      ...(leavingDone
        ? {
            completedAt: null,
            rating: null,
            ratingNote: null,
            ratedById: null,
            ratedAt: null,
          }
        : {}),
    },
  });

  // A reopened job should get its reminders back (for any still-future times).
  if (leavingDone) {
    await scheduleTaskReminders({
      id: task.id,
      midpointTime: task.midpointTime,
      deadline: task.deadline,
    });
  }

  revalidateDashboards();
  return { ok: true };
}

/** Advance a task one step along the strict lifecycle. */
export async function advanceTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = advanceTaskSchema.safeParse({
    taskId: formData.get("taskId"),
  });
  if (!parsed.success) return { ok: false, error: "Invalid task" };

  const task = await prisma.task.findUnique({
    where: { id: parsed.data.taskId },
    select: { status: true },
  });
  if (!task) return { ok: false, error: "Task not found" };

  const next = nextStatusFor(task.status as TaskStatusName);
  if (!next) return { ok: false, error: "Task is already complete" };

  return transitionTo(parsed.data.taskId, next);
}

/** Move a task one step back along the lifecycle (assignee correction). */
export async function revertTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = revertTaskSchema.safeParse({
    taskId: formData.get("taskId"),
  });
  if (!parsed.success) return { ok: false, error: "Invalid task" };

  const task = await prisma.task.findUnique({
    where: { id: parsed.data.taskId },
    select: { status: true },
  });
  if (!task) return { ok: false, error: "Task not found" };

  const prev = prevStatusFor(task.status as TaskStatusName);
  if (!prev) return { ok: false, error: "This task can't be moved back" };

  return revertTo(parsed.data.taskId, prev);
}

/** Rate the quality of a completed job (manager / super admin). */
export async function rateTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "Not authenticated" };

  const parsed = rateTaskSchema.safeParse({
    taskId: formData.get("taskId"),
    rating: formData.get("rating"),
    note: formData.get("note") ?? undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const task = await prisma.task.findUnique({
    where: { id: parsed.data.taskId },
    select: { id: true, branchId: true, assignedToId: true, status: true },
  });
  if (!task) return { ok: false, error: "Task not found" };

  if (
    !canRateTask(actor, {
      branchId: task.branchId,
      assignedToId: task.assignedToId,
      status: task.status as TaskStatusName,
    })
  ) {
    return { ok: false, error: "You can't rate this job" };
  }

  const note = parsed.data.note?.trim();

  await prisma.task.update({
    where: { id: task.id },
    data: {
      rating: parsed.data.rating,
      ratingNote: note && note.length > 0 ? note : null,
      ratedById: actor.id,
      ratedAt: new Date(),
    },
  });

  revalidateDashboards();
  return { ok: true };
}

/** Manager / Super Admin corrects a job's details (title, specs, assignee, deadline). */
export async function updateTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "Not authenticated" };

  const parsed = updateTaskSchema.safeParse({
    taskId: formData.get("taskId"),
    title: formData.get("title"),
    description: formData.get("description"),
    assignedToId: formData.get("assignedToId"),
    deadline: formData.get("deadline"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const task = await prisma.task.findUnique({
    where: { id: parsed.data.taskId },
    select: {
      id: true,
      branchId: true,
      createdAt: true,
      status: true,
      assignedToId: true,
    },
  });
  if (!task) return { ok: false, error: "Task not found" };

  if (!canEditTask(actor, { branchId: task.branchId })) {
    return { ok: false, error: "You can't edit this job" };
  }

  const assignee = await prisma.user.findUnique({
    where: { id: parsed.data.assignedToId },
    select: { id: true, role: true, branchId: true, isActive: true },
  });
  if (!assignee || !assignee.branchId) {
    return { ok: false, error: "Assignee not found" };
  }
  if (assignee.branchId !== task.branchId) {
    return { ok: false, error: "Assignee must belong to this job's branch" };
  }
  const keepCurrent = assignee.id === task.assignedToId;
  if (
    !keepCurrent &&
    !canAssignTaskTo(actor, {
      id: assignee.id,
      role: assignee.role as import("@/lib/domain").RoleName,
      branchId: assignee.branchId,
      isActive: assignee.isActive,
    })
  ) {
    return { ok: false, error: "You can't assign this person" };
  }

  const deadline = parsed.data.deadline;
  const midpointTime = computeMidpointTime(task.createdAt, deadline);
  const stillOpen = task.status !== "DONE";

  await prisma.task.update({
    where: { id: task.id },
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      assignedToId: assignee.id,
      deadline,
      midpointTime,
      editedById: actor.id,
      editedAt: new Date(),
    },
  });

  if (stillOpen) {
    await scheduleTaskReminders({
      id: task.id,
      midpointTime,
      deadline,
    });
  }

  revalidateDashboards();
  return { ok: true };
}

/** Manager / Super Admin deletes a mistaken job. */
export async function deleteTaskAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await getActor();
  if (!actor) return { ok: false, error: "Not authenticated" };

  const parsed = deleteTaskSchema.safeParse({
    taskId: formData.get("taskId"),
  });
  if (!parsed.success) return { ok: false, error: "Invalid task" };

  const task = await prisma.task.findUnique({
    where: { id: parsed.data.taskId },
    select: { id: true, branchId: true },
  });
  if (!task) return { ok: false, error: "Task not found" };

  if (!canDeleteTask(actor, { branchId: task.branchId })) {
    return { ok: false, error: "You can't delete this job" };
  }

  await cancelTaskReminders(task.id);
  await prisma.task.delete({ where: { id: task.id } });

  revalidateDashboards();
  return { ok: true };
}

/** Explicit status set (validated against strict single-step rule in authz). */
export async function setTaskStatusAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = setTaskStatusSchema.safeParse({
    taskId: formData.get("taskId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, error: "Invalid input" };

  return transitionTo(parsed.data.taskId, parsed.data.status);
}
