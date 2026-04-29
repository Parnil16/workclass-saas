import { prisma } from "../prisma/prismaClient";
import { HttpError } from "../lib/httpErrors";
import { Prisma } from "@prisma/client";

export async function submitForTask(input: {
  teamId?: string;
  taskId: string;
  userId: string;
  contentText?: string;
  fileUrl?: string;
}) {
  const taskMember = await prisma.taskMember.findUnique({
    where: { taskId_userId: { taskId: input.taskId, userId: input.userId } },
    include: { task: { select: { id: true, deadlineAt: true, teamId: true } } },
  });

  if (!taskMember) throw new HttpError(404, "Task not found for this user");
  if (input.teamId && taskMember.task.teamId !== input.teamId) {
    throw new HttpError(404, "Task not found for this team");
  }

  const now = new Date();
  if (taskMember.task.deadlineAt.getTime() < now.getTime()) {
    throw new HttpError(400, "Deadline has passed");
  }

  return prisma.$transaction(async (tx) => {
    const submittedAt = new Date();

    const submission = await tx.submission.upsert({
      where: { taskMemberId: taskMember.id },
      create: {
        taskMemberId: taskMember.id,
        status: "SUBMITTED",
        contentText: input.contentText?.trim() || null,
        fileUrl: input.fileUrl || null,
        submittedAt,
      },
      update: {
        status: "SUBMITTED",
        contentText: input.contentText?.trim() || null,
        fileUrl: input.fileUrl || null,
        submittedAt,
      },
    });

    await tx.taskMember.update({
      where: { id: taskMember.id },
      data: {
        status: "SUBMITTED",
        submittedAt,
      },
    });

    return {
      taskMemberId: taskMember.id,
      status: "SUBMITTED",
      submittedAt,
      submission,
    };
  });
}

async function assertAdminForSubmission(input: { userId: string; submissionId: string; teamId?: string }) {
  const submission = await prisma.submission.findUnique({
    where: { id: input.submissionId },
    select: { id: true, taskMember: { select: { task: { select: { teamId: true } } } } },
  });
  if (!submission) throw new HttpError(404, "Submission not found");
  const resolvedTeamId = submission.taskMember.task.teamId;
  if (input.teamId && input.teamId !== resolvedTeamId) {
    throw new HttpError(404, "Submission not found for this team");
  }

  const membership = await prisma.teamMember.findUnique({
    where: { teamId_userId: { teamId: resolvedTeamId, userId: input.userId } },
    select: { role: true },
  });
  if (!membership || membership.role !== "ADMIN") throw new HttpError(403, "Forbidden");
}

export async function listSubmissionsForAdmin(input: { userId: string; teamId?: string }) {
  if (!input.teamId) {
    const adminMembership = await prisma.teamMember.findFirst({
      where: { userId: input.userId, role: "ADMIN" },
      select: { id: true },
    });
    if (!adminMembership) throw new HttpError(403, "Forbidden");
  } else {
    const membership = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: input.teamId, userId: input.userId } },
      select: { role: true },
    });
    if (!membership || membership.role !== "ADMIN") throw new HttpError(403, "Forbidden");
  }

  return prisma.submission.findMany({
    where: input.teamId
      ? {
          taskMember: {
            task: {
              teamId: input.teamId,
            },
          },
        }
      : undefined,
    include: {
      taskMember: {
        select: {
          id: true,
          status: true,
          submittedAt: true,
          user: { select: { id: true, email: true } },
          task: {
            select: {
              id: true,
              title: true,
              teamId: true,
            },
          },
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  });
}

async function getSubmissionOrThrow(submissionId: string) {
  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    select: { id: true, taskMemberId: true, status: true },
  });

  if (!submission) throw new HttpError(404, "Submission not found");
  return submission;
}

export async function approveSubmission(input: { submissionId: string; userId: string; teamId?: string }) {
  try {
    await assertAdminForSubmission(input);
    return await prisma.$transaction(async (tx) => {
      const submission = await tx.submission.findUnique({
        where: { id: input.submissionId },
        select: { id: true, taskMemberId: true },
      });
      if (!submission) throw new HttpError(404, "Submission not found");

      await tx.taskMember.update({
        where: { id: submission.taskMemberId },
        data: { status: "APPROVED" },
      });
      return tx.submission.update({
        where: { id: input.submissionId },
        data: { status: "APPROVED" },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new HttpError(404, "Submission not found");
    }
    throw error;
  }
}

export async function rejectSubmission(input: { submissionId: string; userId: string; teamId?: string }) {
  try {
    await assertAdminForSubmission(input);
    return await prisma.$transaction(async (tx) => {
      const submission = await tx.submission.findUnique({
        where: { id: input.submissionId },
        select: { id: true, taskMemberId: true },
      });
      if (!submission) throw new HttpError(404, "Submission not found");

      await tx.taskMember.update({
        where: { id: submission.taskMemberId },
        data: { status: "REJECTED" },
      });
      return tx.submission.update({
        where: { id: input.submissionId },
        data: { status: "REJECTED" },
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new HttpError(404, "Submission not found");
    }
    throw error;
  }
}

export async function updateSubmissionFeedback(input: {
  submissionId: string;
  feedback: string;
  userId: string;
  teamId?: string;
}) {
  try {
    await assertAdminForSubmission(input);
    await getSubmissionOrThrow(input.submissionId);
    return await prisma.submission.update({
      where: { id: input.submissionId },
      data: { feedback: input.feedback.trim() },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new HttpError(404, "Submission not found");
    }
    throw error;
  }
}

