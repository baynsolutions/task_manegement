import { Queue } from "bullmq";
import {
  TASK_QUEUE_NAME,
  getRedisConnection,
  type ReminderJobData,
} from "./connection";

const globalForQueue = globalThis as unknown as {
  __ppTaskQueue?: Queue<ReminderJobData>;
};

function getQueue(): Queue<ReminderJobData> {
  if (globalForQueue.__ppTaskQueue) return globalForQueue.__ppTaskQueue;
  const queue = new Queue<ReminderJobData>(TASK_QUEUE_NAME, {
    connection: getRedisConnection(),
    defaultJobOptions: {
      removeOnComplete: true,
      removeOnFail: 100,
    },
  });
  globalForQueue.__ppTaskQueue = queue;
  return queue;
}

const jobId = (type: ReminderJobData["type"], taskId: string) =>
  `${type}:${taskId}`;

/**
 * Schedule (or reschedule) the midpoint and deadline reminders for a task.
 * Delays are relative to now; past times are skipped. Best-effort: if Redis
 * is unavailable the task operation still succeeds.
 */
export async function scheduleTaskReminders(task: {
  id: string;
  midpointTime: Date;
  deadline: Date;
}): Promise<void> {
  try {
    const queue = getQueue();
    const now = Date.now();

    await cancelTaskReminders(task.id);

    const midpointDelay = task.midpointTime.getTime() - now;
    if (midpointDelay > 0) {
      await queue.add(
        "midpoint",
        { type: "midpoint", taskId: task.id },
        { delay: midpointDelay, jobId: jobId("midpoint", task.id) },
      );
    }

    const deadlineDelay = task.deadline.getTime() - now;
    if (deadlineDelay > 0) {
      await queue.add(
        "deadline",
        { type: "deadline", taskId: task.id },
        { delay: deadlineDelay, jobId: jobId("deadline", task.id) },
      );
    }
  } catch (err) {
    console.error("[queue] scheduleTaskReminders failed:", err);
  }
}

/** Remove any pending reminders for a task (e.g. once it's done). */
export async function cancelTaskReminders(taskId: string): Promise<void> {
  try {
    const queue = getQueue();
    await Promise.all([
      queue.remove(jobId("midpoint", taskId)).catch(() => undefined),
      queue.remove(jobId("deadline", taskId)).catch(() => undefined),
    ]);
  } catch (err) {
    console.error("[queue] cancelTaskReminders failed:", err);
  }
}
