import IORedis, { type Redis } from "ioredis";

export const TASK_QUEUE_NAME = "task-notifications";

export type ReminderType = "midpoint" | "deadline";

export type ReminderJobData = {
  type: ReminderType;
  taskId: string;
};

const globalForRedis = globalThis as unknown as {
  __ppRedis?: Redis;
};

/**
 * Shared ioredis connection. BullMQ requires maxRetriesPerRequest = null.
 * Cached on globalThis so dev HMR doesn't open a new socket each reload.
 */
export function getRedisConnection(): Redis {
  if (globalForRedis.__ppRedis) return globalForRedis.__ppRedis;

  const url = process.env.REDIS_URL ?? "redis://localhost:6379";
  const connection = new IORedis(url, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });

  connection.on("error", (err) => {
    console.error("[redis] connection error:", err.message);
  });

  globalForRedis.__ppRedis = connection;
  return connection;
}
