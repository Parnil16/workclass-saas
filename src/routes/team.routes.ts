import express from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth, requireTeamRole } from "../middleware/auth";
import { createTeamSchema, addMemberSchema } from "../validators/team.validators";
import * as teamService from "../services/team.service";

export const teamRouter = express.Router();

teamRouter.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = createTeamSchema.parse(req.body);
    const created = await teamService.createTeam(body, req.user!.sub);
    return res.status(201).json({ team: created });
  })
);

teamRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const teams = await teamService.listMyTeams(req.user!.sub);
    return res.status(200).json({ teams });
  })
);

teamRouter.post(
  "/:teamId/members",
  requireAuth,
  requireTeamRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const body = addMemberSchema.parse(req.body);
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const membership = await teamService.addMemberToTeam({
      teamId,
      email: body.email,
      addedByUserId: req.user!.sub,
    });
    return res.status(200).json({ membership });
  })
);

teamRouter.delete(
  "/:teamId/members/:userId",
  requireAuth,
  requireTeamRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
    const result = await teamService.removeMemberFromTeam({
      teamId,
      userId,
      removedByUserId: req.user!.sub,
    });
    return res.status(200).json(result);
  })
);

teamRouter.get(
  "/:teamId/members",
  requireAuth,
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const members = await teamService.listTeamMembers({ teamId, userId: req.user!.sub });
    return res.status(200).json({ members });
  })
);

teamRouter.put(
  "/:teamId/members/:userId",
  requireAuth,
  requireTeamRole("ADMIN"),
  asyncHandler(async (req, res) => {
    const teamId = Array.isArray(req.params.teamId) ? req.params.teamId[0] : req.params.teamId;
    const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
    const { role, roleTitle } = req.body;
    
    const updated = await teamService.updateMemberRole({
      teamId,
      userId,
      updatedByUserId: req.user!.sub,
      role,
      roleTitle,
    });
    return res.status(200).json({ member: updated });
  })
);

