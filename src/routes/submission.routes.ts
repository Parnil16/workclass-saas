import express from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { feedbackSchema, submitSchema } from "../validators/submission.validators";
import * as submissionService from "../services/submission.service";

export const submissionRouter = express.Router();

submissionRouter.post(
  ["/:taskId", "/teams/:teamId/submissions/:taskId"],
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = submitSchema.parse(req.body);
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const taskId = Array.isArray(req.params.taskId) ? req.params.taskId[0] : req.params.taskId;
    const result = await submissionService.submitForTask({
      teamId,
      taskId,
      userId: req.user!.sub,
      contentText: body.contentText,
      fileUrl: body.fileUrl,
    });

    return res.status(200).json({ submission: result });
  })
);

submissionRouter.get(
  ["/", "/teams/:teamId/submissions"],
  requireAuth,
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const submissions = await submissionService.listSubmissionsForAdmin({
      userId: req.user!.sub,
      teamId,
    });
    return res.status(200).json({ submissions });
  })
);

submissionRouter.patch(
  ["/:submissionId/approve", "/teams/:teamId/submissions/:submissionId/approve"],
  requireAuth,
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const submissionId = Array.isArray(req.params.submissionId)
      ? req.params.submissionId[0]
      : req.params.submissionId;
    const submission = await submissionService.approveSubmission({
      submissionId,
      userId: req.user!.sub,
      teamId,
    });
    return res.status(200).json({ submission });
  })
);

submissionRouter.patch(
  ["/:submissionId/reject", "/teams/:teamId/submissions/:submissionId/reject"],
  requireAuth,
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const submissionId = Array.isArray(req.params.submissionId)
      ? req.params.submissionId[0]
      : req.params.submissionId;
    const submission = await submissionService.rejectSubmission({
      submissionId,
      userId: req.user!.sub,
      teamId,
    });
    return res.status(200).json({ submission });
  })
);

submissionRouter.patch(
  ["/:submissionId/feedback", "/teams/:teamId/submissions/:submissionId/feedback"],
  requireAuth,
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const submissionId = Array.isArray(req.params.submissionId)
      ? req.params.submissionId[0]
      : req.params.submissionId;
    const body = feedbackSchema.parse(req.body);
    const submission = await submissionService.updateSubmissionFeedback({
      submissionId,
      feedback: body.feedback,
      userId: req.user!.sub,
      teamId,
    });
    return res.status(200).json({ submission });
  })
);

