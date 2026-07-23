import { prisma } from "@/lib/prisma";
import type { SessionActor } from "@/lib/authz";
import type { TaskStatusName } from "@/lib/domain";
import type { TaskView } from "@/lib/task-ui";

/** Lean selects — only fields the boards/tables actually render. */
const taskSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  deadline: true,
  completedAt: true,
  rating: true,
  ratingNote: true,
  editedAt: true,
  assignedTo: { select: { id: true, name: true } },
  createdBy: { select: { id: true, name: true } },
  editedBy: { select: { id: true, name: true } },
  ratedBy: { select: { id: true, name: true } },
  branch: { select: { id: true, name: true } },
} as const;

export type TaskWithRelations = Awaited<
  ReturnType<typeof getTasksForActor>
>[number];

/** Returns tasks visible to the actor, scoped by role. */
export async function getTasksForActor(actor: SessionActor) {
  if (actor.role === "SUPER_ADMIN") {
    return prisma.task.findMany({
      select: taskSelect,
      orderBy: [{ status: "asc" }, { deadline: "asc" }],
    });
  }

  if (actor.role === "ADMIN") {
    if (!actor.branchId) return [];
    return prisma.task.findMany({
      where: { branchId: actor.branchId },
      select: taskSelect,
      orderBy: [{ status: "asc" }, { deadline: "asc" }],
    });
  }

  return prisma.task.findMany({
    where: { assignedToId: actor.id },
    select: taskSelect,
    orderBy: [{ status: "asc" }, { deadline: "asc" }],
  });
}

/** Map a Prisma task (with relations) into the serializable client view. */
export function toTaskView(task: TaskWithRelations): TaskView {
  const onTime =
    task.completedAt != null
      ? task.completedAt.getTime() <= task.deadline.getTime()
      : null;

  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status as TaskStatusName,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
    deadline: task.deadline.toISOString(),
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    rating: task.rating ?? null,
    ratingNote: task.ratingNote ?? null,
    ratedByName: task.ratedBy?.name ?? null,
    onTime,
    assignedTo: task.assignedTo,
    createdBy: task.createdBy,
    editedBy: task.editedBy,
    editedAt: task.editedAt ? task.editedAt.toISOString() : null,
    branch: task.branch,
  };
}

/** Active employees in a branch, for the assignment dropdown. */
export async function getAssignableEmployees(branchId: string) {
  return prisma.user.findMany({
    where: { branchId, role: "EMPLOYEE", isActive: true },
    select: { id: true, name: true, email: true },
    orderBy: { name: "asc" },
  });
}
