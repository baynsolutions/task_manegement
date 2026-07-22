import { z } from "zod";

/** Deadline must be in the future at creation time. */
export const createTaskSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
    description: z
      .string()
      .trim()
      .min(1, "Print specs / description are required")
      .max(4000),
    assignedToId: z.string().min(1, "Assign the job to an employee"),
    deadline: z.coerce.date({ message: "Enter a valid deadline" }),
  })
  .refine((data) => data.deadline.getTime() > Date.now(), {
    message: "Deadline must be in the future",
    path: ["deadline"],
  });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const advanceTaskSchema = z.object({
  taskId: z.string().min(1),
});

export const revertTaskSchema = z.object({
  taskId: z.string().min(1),
});

export const setTaskStatusSchema = z.object({
  taskId: z.string().min(1),
  status: z.enum(["PENDING", "ACCEPTED", "IN_PROGRESS", "DONE"]),
});

export const rateTaskSchema = z.object({
  taskId: z.string().min(1),
  rating: z.coerce
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating is 1 to 5")
    .max(5, "Rating is 1 to 5"),
  note: z.string().trim().max(500).optional(),
});

export const updateTaskSchema = z.object({
  taskId: z.string().min(1),
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(160),
  description: z
    .string()
    .trim()
    .min(1, "Print specs / description are required")
    .max(4000),
  assignedToId: z.string().min(1, "Assign the job to someone"),
  deadline: z.coerce.date({ message: "Enter a valid deadline" }),
});

export const deleteTaskSchema = z.object({
  taskId: z.string().min(1),
});
