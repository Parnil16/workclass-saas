import express from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth, requireTeamRole } from "../middleware/auth";
import { createAnnouncementSchema } from "../validators/announcement.validators";
import * as announcementService from "../services/announcement.service";

export const announcementRouter = express.Router();

announcementRouter.post(
  "/:teamId",
  requireAuth,
  requireTeamRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const body = createAnnouncementSchema.parse(req.body);
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const created = await announcementService.createAnnouncement({
      teamId,
      authorId: req.user!.sub,
      content: body.content,
    });
    return res.status(201).json({ announcement: created });
  })
);

announcementRouter.get(
  "/:teamId",
  requireAuth,
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const items = await announcementService.listTeamAnnouncements({
      teamId,
      userId: req.user!.sub,
    });
    return res.status(200).json({ announcements: items });
  })
);

