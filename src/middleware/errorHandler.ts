import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { HttpError } from "../lib/httpErrors";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { message: err.message } });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: { message: "Invalid request payload", details: err.flatten() },
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // Keep error details minimal in production; clients should get actionable messages.
    return res.status(400).json({ error: { message: "Database request failed" } });
  }

  void _next;
  console.error(err);
  return res.status(500).json({ error: { message: "Internal server error" } });
}

