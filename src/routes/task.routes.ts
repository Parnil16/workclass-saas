import express from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth, requireTeamRole } from "../middleware/auth";
import { createTaskSchema } from "../validators/task.validators";
import * as taskService from "../services/task.service";

const listTasksQuerySchema = z.object({
  status: z.enum(["pending", "completed"]).optional(),
});

export const taskRouter = express.Router();

taskRouter.post(
  ["/:teamId", "/teams/:teamId/tasks"],
  requireAuth,
  requireTeamRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const body = createTaskSchema.parse(req.body);
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const created = await taskService.createTask({
      teamId,
      title: body.title,
      description: body.description,
      deadlineAt: body.deadlineAt,
      createdByUserId: req.user!.sub,
      assigneeIds: body.assigneeIds,
    });
    return res.status(201).json({ task: created });
  })
);

taskRouter.get(
  ["/", "/teams/:teamId/tasks"],
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = listTasksQuerySchema.parse(req.query);
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const tasks = await taskService.listMyTasks({ userId: req.user!.sub, teamId, status: query.status });
    return res.status(200).json({ tasks });
  })
);

