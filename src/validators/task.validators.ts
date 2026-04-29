import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  deadlineAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "deadlineAt must be a valid ISO datetime")
    .transform((v) => new Date(v)),
  assigneeIds: z.array(z.string()).optional(),
});

