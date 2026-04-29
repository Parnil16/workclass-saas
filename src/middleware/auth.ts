import type { NextFunction, Response } from "express";
import type { Request } from "express";
import { verifyAccessToken } from "../lib/jwt";
import { HttpError } from "../lib/httpErrors";
import { prisma } from "../prisma/prismaClient";
import { env } from "../config/env";

export type AuthenticatedUser = {
  sub: string;
  email?: string;
};

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("Authorization");
  if (!header?.startsWith("Bearer ")) {
    return next(new HttpError(401, "Missing or invalid Authorization header"));
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) return next(new HttpError(401, "Missing access token"));

  let payload: ReturnType<typeof verifyAccessToken>;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(new HttpError(401, "Invalid or expired access token"));
  }

  if (env.NODE_ENV === "development") {
    console.log("[auth] jwt payload:", payload);
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true },
  });

  if (!user) return next(new HttpError(401, "User not found"));

  req.user = { sub: user.id, email: user.email };
  return next();
}

export function requireTeamRole(...allowed: ("ADMIN" | "EMPLOYEE")[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const userId = req.user?.sub;

    if (!teamId || !userId) {
      return next(new HttpError(403, "Forbidden"));
    }

    const membership = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId, userId } },
      select: { role: true },
    });

    if (!membership || !allowed.includes(membership.role)) {
      return next(new HttpError(403, "Forbidden"));
    }

    return next();
  };
}

