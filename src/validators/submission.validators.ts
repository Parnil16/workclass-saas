import { z } from "zod";

export const submitSchema = z
  .object({
    contentText: z.string().max(2000).optional(),
    fileUrl: z.string().url().max(2000).optional(),
  })
  .refine((v) => (v.contentText && v.contentText.trim().length > 0) || !!v.fileUrl, {
    message: "Provide either contentText or fileUrl",
  });

export const feedbackSchema = z.object({
  feedback: z.string().trim().min(1).max(2000),
});

