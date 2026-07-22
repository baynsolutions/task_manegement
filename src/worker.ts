import "dotenv/config";
import { Worker, type Job } from "bullmq";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";
import {
  TASK_QUEUE_NAME,
  getRedisConnection,
  type ReminderJobData,
} from "./lib/queue/connection";
import { resolveTaskAudience } from "./lib/notify-recipients";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const STATUS_PHRASE: Record<string, string> = {
  PENDING: "still pending (not accepted yet)",
  ACCEPTED: "accepted but not started",
  IN_PROGRESS: "in progress",
  DONE: "done",
};

async function handleReminder(job: Job<ReminderJobData>) {
  const { type, taskId } = job.data;

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      title: true,
      status: true,
      branchId: true,
      assignedToId: true,
    },
  });

  // Task deleted or already finished — nothing to remind about.
  if (!task || task.status === "DONE") return;

  const phrase = STATUS_PHRASE[task.status] ?? task.status;

  // Assignee + the branch's manager(s) + the Super Admin(s).
  const recipients = await resolveTaskAudience(prisma, {
    branchId: task.branchId,
    assignedToId: task.assignedToId,
  });
  if (recipients.length === 0) return;

  const content =
    type === "midpoint"
      ? `⏰ Halfway to the deadline for "${task.title}" — it's ${phrase}.`
      : `⚠️ Deadline reached for "${task.title}" and it's ${phrase}.`;

  await prisma.notification.createMany({
    data: recipients.map((userId) => ({ userId, content })),
  });

  console.log(
    `[worker] ${type} reminder handled for task ${taskId} (${recipients.length} recipients)`,
  );
}

const worker = new Worker<ReminderJobData>(TASK_QUEUE_NAME, handleReminder, {
  connection: getRedisConnection(),
  concurrency: 5,
});

worker.on("ready", () => {
  console.log(`[worker] listening on queue "${TASK_QUEUE_NAME}"`);
});
worker.on("failed", (job, err) => {
  console.error(`[worker] job ${job?.id} failed:`, err.message);
});

async function shutdown() {
  console.log("[worker] shutting down…");
  await worker.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
