import { z } from "zod";

export const sendMessageSchema = z.object({
  receiverId: z.string().min(1, "Pick someone to message"),
  content: z
    .string()
    .trim()
    .min(1, "Message can't be empty")
    .max(2000, "Message is too long"),
  taskId: z.string().min(1).optional(),
});

export type SendMessageInput = z.infer<typeof sendMessageSchema>;
