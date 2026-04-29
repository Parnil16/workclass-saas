import { prisma } from "../prisma/prismaClient";
import { HttpError } from "../lib/httpErrors";

export async function createTeam(input: { name: string; description?: string }, adminUserId: string) {
  return prisma.$transaction(async (tx) => {
    const team = await tx.team.create({
      data: {
        name: input.name,
        description: input.description,
        createdById: adminUserId,
        members: {
          create: {
            userId: adminUserId,
            role: "ADMIN",
          },
        },
      },
      select: { id: true, name: true, description: true, createdAt: true },
    });

    return team;
  });
}

export async function listMyTeams(userId: string) {
  const memberships = await prisma.teamMember.findMany({
    where: { userId },
    orderBy: { team: { createdAt: "desc" } },
    include: {
      team: {
        select: { id: true, name: true, description: true, createdAt: true },
      },
    },
  });

  return memberships.map((membership) => ({
    ...membership.team,
    role: membership.role,
  }));
}

async function assertAdminMembership(teamId: string, userId: string) {
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId, userId } },
    select: { role: true },
  });
  if (!membership || membership.role !== "ADMIN") {
    throw new HttpError(403, "Forbidden");
  }
}

export async function addMemberToTeam(input: { teamId: string; email: string; addedByUserId: string }) {
  const email = input.email.toLowerCase().trim();
  await assertAdminMembership(input.teamId, input.addedByUserId);

  return prisma.$transaction(async (tx) => {
    const team = await tx.team.findUnique({
      where: { id: input.teamId },
      select: { id: true, createdById: true },
    });
    if (!team) throw new HttpError(404, "Team not found");

    const user = await tx.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) throw new HttpError(404, "User not found");

    const membership = await tx.teamMember.upsert({
      where: { teamId_userId: { teamId: input.teamId, userId: user.id } },
      create: {
        teamId: input.teamId,
        userId: user.id,
        role: "EMPLOYEE",
      },
      update: {},
      select: { id: true, teamId: true, userId: true, role: true, joinedAt: true },
    });

    return membership;
  });
}

export async function removeMemberFromTeam(input: { teamId: string; userId: string; removedByUserId: string }) {
  await assertAdminMembership(input.teamId, input.removedByUserId);
  return prisma.$transaction(async (tx) => {
    const team = await tx.team.findUnique({
      where: { id: input.teamId },
      select: { id: true, createdById: true },
    });
    if (!team) throw new HttpError(404, "Team not found");

    if (team.createdById === input.userId) {
      throw new HttpError(400, "Cannot remove the team creator from the team");
    }

    const membership = await tx.teamMember.findUnique({
      where: { teamId_userId: { teamId: input.teamId, userId: input.userId } },
      select: { id: true },
    });

    if (!membership) throw new HttpError(404, "Member is not part of this team");

    await tx.teamMember.delete({ where: { id: membership.id } });
    return { ok: true };
  });
}

export async function listTeamMembers(input: { teamId: string; userId: string }) {
  // ensure user is a member
  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: input.teamId, userId: input.userId } },
  });
  if (!membership) throw new HttpError(404, "Team not found or not a member");

  const members = await prisma.teamMember.findMany({
    where: { teamId: input.teamId },
    include: {
      user: {
        select: { id: true, email: true },
      },
    },
    orderBy: { joinedAt: "asc" },
  });

  return members.map((m) => ({
    id: m.id,
    userId: m.userId,
    email: m.user.email,
    role: m.role,
    roleTitle: m.roleTitle,
    joinedAt: m.joinedAt,
  }));
}

export async function updateMemberRole(input: {
  teamId: string;
  userId: string;
  updatedByUserId: string;
  role?: "ADMIN" | "EMPLOYEE";
  roleTitle?: string | null;
}) {
  await assertAdminMembership(input.teamId, input.updatedByUserId);

  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: input.teamId, userId: input.userId } },
  });
  if (!membership) throw new HttpError(404, "Member not found");

  // Avoid removing the last admin by self-demotion
  if (input.role === "EMPLOYEE" && membership.role === "ADMIN") {
    const adminCount = await prisma.teamMember.count({
      where: { teamId: input.teamId, role: "ADMIN" },
    });
    if (adminCount <= 1) {
      throw new HttpError(400, "Cannot demote the only admin of the team");
    }
  }

  const updated = await prisma.teamMember.update({
    where: { id: membership.id },
    data: {
      ...(input.role && { role: input.role }),
      ...(input.roleTitle !== undefined && { roleTitle: input.roleTitle }),
    },
  });

  return updated;
}

