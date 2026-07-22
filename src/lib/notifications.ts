import { prisma } from "@/lib/prisma";
import { resolveTaskAudience } from "@/lib/notify-recipients";

export type NotificationView = {
  id: string;
  content: string;
  isRead: boolean;
  timestamp: string;
};

export async function createNotification(
  userId: string,
  content: string,
): Promise<void> {
  await prisma.notification.create({ data: { userId, content } });
}

/**
 * Tell the branch's manager(s) and the Super Admin(s) that a job is complete.
 * The assignee who just finished it is excluded (they already know).
 */
export async function notifyTaskCompleted(task: {
  title: string;
  branchId: string;
  assignedToId: string;
  assigneeName: string;
}): Promise<void> {
  const recipients = await resolveTaskAudience(
    prisma,
    { branchId: task.branchId, assignedToId: task.assignedToId },
    { includeAssignee: false, excludeUserId: task.assignedToId },
  );
  if (recipients.length === 0) return;

  await prisma.notification.createMany({
    data: recipients.map((userId) => ({
      userId,
      content: `✅ "${task.title}" was marked done by ${task.assigneeName}.`,
    })),
  });
}

export async function getRecentNotifications(
  userId: string,
  limit = 12,
): Promise<NotificationView[]> {
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: { timestamp: "desc" },
    take: limit,
    select: {
      id: true,
      content: true,
      isRead: true,
      timestamp: true,
    },
  });
  return rows.map((n) => ({
    id: n.id,
    content: n.content,
    isRead: n.isRead,
    timestamp: n.timestamp.toISOString(),
  }));
}

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}
