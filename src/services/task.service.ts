import { prisma } from "../prisma/prismaClient";
import { HttpError } from "../lib/httpErrors";

export function mapTaskStatus(status?: "pending" | "completed") {
  if (!status) return undefined;
  if (status === "pending") return "PENDING" as const;
  return "SUBMITTED" as const;
}

export async function createTask(input: {
  teamId: string;
  title: string;
  description: string;
  deadlineAt: Date;
  createdByUserId: string;
  assigneeIds?: string[];
}) {
  return prisma.$transaction(async (tx) => {
    const actorMembership = await tx.teamMember.findUnique({
      where: { teamId_userId: { teamId: input.teamId, userId: input.createdByUserId } },
      select: { role: true },
    });
    if (!actorMembership || actorMembership.role !== "ADMIN") {
      throw new HttpError(403, "Forbidden");
    }

    const teamMembers = await tx.teamMember.findMany({
      where: { teamId: input.teamId },
      select: { userId: true },
    });

    if (teamMembers.length === 0) throw new HttpError(400, "Team has no members");
    
    // Filter by assigneeIds if provided and non-empty
    let targetUserIds = teamMembers.map(m => m.userId);
    if (input.assigneeIds && input.assigneeIds.length > 0) {
      targetUserIds = targetUserIds.filter(id => input.assigneeIds!.includes(id));
      if (targetUserIds.length === 0) {
        throw new HttpError(400, "None of the provided assignees are members of this team");
      }
    }

    const task = await tx.task.create({
      data: {
        teamId: input.teamId,
        title: input.title,
        description: input.description,
        deadlineAt: input.deadlineAt,
        createdById: input.createdByUserId,
      },
      select: { id: true, teamId: true, title: true, description: true, deadlineAt: true, createdAt: true },
    });

    await tx.taskMember.createMany({
      data: targetUserIds.map((userId) => ({
        taskId: task.id,
        userId,
        status: "PENDING",
      })),
    });

    return task;
  });
}

export async function listMyTasks(input: { userId: string; teamId?: string; status?: "pending" | "completed" }) {
  const status = mapTaskStatus(input.status);

  const taskMembers = await prisma.taskMember.findMany({
    where: {
      userId: input.userId,
      ...(input.teamId ? { task: { teamId: input.teamId } } : {}),
      ...(status ? { status } : {}),
    },
    include: {
      task: {
        select: {
          id: true,
          teamId: true,
          title: true,
          description: true,
          deadlineAt: true,
        },
      },
    },
    orderBy: {
      task: { deadlineAt: "asc" },
    },
  });

  return taskMembers.map((tm) => ({
    taskMemberId: tm.id,
    status: tm.status,
    submittedAt: tm.submittedAt,
    task: tm.task,
  }));
}

