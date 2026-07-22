import type { PrismaClient } from "@/generated/prisma/client";

/**
 * Everyone who should hear about a task event:
 *   - the assigned employee (optional),
 *   - every active branch manager (ADMIN) of the task's branch,
 *   - every active Super Admin.
 *
 * `excludeUserId` drops the person who triggered the event so they don't get
 * notified about their own action. Returns a de-duplicated list of user ids.
 */
export async function resolveTaskAudience(
  prisma: PrismaClient,
  task: { branchId: string; assignedToId: string },
  opts: { includeAssignee?: boolean; excludeUserId?: string } = {},
): Promise<string[]> {
  const oversight = await prisma.user.findMany({
    where: {
      isActive: true,
      OR: [
        { role: "SUPER_ADMIN" },
        { role: "ADMIN", branchId: task.branchId },
      ],
    },
    select: { id: true },
  });

  const ids = new Set<string>(oversight.map((u) => u.id));
  if (opts.includeAssignee !== false) ids.add(task.assignedToId);
  if (opts.excludeUserId) ids.delete(opts.excludeUserId);
  return [...ids];
}
