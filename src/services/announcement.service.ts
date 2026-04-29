import { prisma } from "../prisma/prismaClient";
import { HttpError } from "../lib/httpErrors";

export async function createAnnouncement(input: { teamId: string; authorId: string; content: string }) {
  const team = await prisma.team.findUnique({
    where: { id: input.teamId },
    select: { id: true },
  });
  if (!team) throw new HttpError(404, "Team not found");

  return prisma.announcement.create({
    data: {
      teamId: input.teamId,
      authorId: input.authorId,
      content: input.content,
    },
    select: { id: true, content: true, createdAt: true, teamId: true, authorId: true },
  });
}

export async function listTeamAnnouncements(input: { teamId: string; userId: string }) {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: input.teamId, userId: input.userId } },
    select: { id: true },
  });
  if (!membership) throw new HttpError(403, "Forbidden");

  return prisma.announcement.findMany({
    where: { teamId: input.teamId },
    orderBy: { createdAt: "desc" },
    select: { id: true, content: true, createdAt: true, authorId: true },
  });
}

