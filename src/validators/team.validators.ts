import { z } from "zod";

export const createTeamSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(1000).optional(),
});

export const addMemberSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
});

