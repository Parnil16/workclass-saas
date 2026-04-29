import bcrypt from "bcrypt";
import { Role } from "@prisma/client";
import { env } from "../config/env";
import { HttpError } from "../lib/httpErrors";
import { signAccessToken } from "../lib/jwt";
import { prisma } from "../prisma/prismaClient";

export async function ensureBootstrapAdmin() {
  if (!env.BOOTSTRAP_ADMIN_EMAIL || !env.BOOTSTRAP_ADMIN_PASSWORD) return;

  const existing = await prisma.user.findUnique({
    where: { email: env.BOOTSTRAP_ADMIN_EMAIL.toLowerCase().trim() },
    select: { id: true },
  });
  if (existing) return;

  const passwordHash = await bcrypt.hash(env.BOOTSTRAP_ADMIN_PASSWORD, 12);
  await prisma.user.create({
    data: {
      email: env.BOOTSTRAP_ADMIN_EMAIL.toLowerCase().trim(),
      passwordHash,
      role: Role.ADMIN,
    },
  });
}

export async function signup(input: { email: string; password: string }) {
  const email = input.email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new HttpError(409, "Email already registered");

  const passwordHash = await bcrypt.hash(input.password, 12);

  const created = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: Role.EMPLOYEE,
    },
    select: { id: true, email: true, role: true },
  });

  const accessToken = signAccessToken({ sub: created.id });
  return { accessToken, user: created };
}

export async function login(input: { email: string; password: string }) {
  const email = input.email.toLowerCase().trim();

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, role: true, passwordHash: true },
  });

  if (!user) throw new HttpError(401, "Invalid email or password");

  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new HttpError(401, "Invalid email or password");

  const accessToken = signAccessToken({ sub: user.id });
  return { accessToken, user: { id: user.id, email: user.email, role: user.role } };
}

