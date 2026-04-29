import express from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { loginSchema, signupSchema } from "../validators/auth.validators";
import * as authService from "../services/auth.service";

export const authRouter = express.Router();

authRouter.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const body = signupSchema.parse(req.body);
    const result = await authService.signup(body);
    return res.status(201).json(result);
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const result = await authService.login(body);
    return res.status(200).json(result);
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    return res.status(200).json({
      user: {
        id: req.user!.sub,
        email: req.user!.email,
      },
    });
  })
);

