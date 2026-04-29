import express from "express";
import { asyncHandler } from "../lib/asyncHandler";
import { requireAuth } from "../middleware/auth";
import * as paymentService from "../services/payment.service";
import { z } from "zod";

export const paymentRouter = express.Router();

const createOrderSchema = z.object({
  teamName: z.string().min(1),
  teamDescription: z.string().optional(),
});

paymentRouter.post(
  "/create-order",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = createOrderSchema.parse(req.body);

    const orderData = await paymentService.createOrder({
      userId: req.user!.sub,
      teamName: body.teamName,
      teamDescription: body.teamDescription,
    });

    return res.status(201).json(orderData);
  })
);

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

paymentRouter.post(
  "/verify-payment",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = verifyPaymentSchema.parse(req.body);

    const result = await paymentService.verifyPaymentAndCreateTeam({
      userId: req.user!.sub,
      orderId: body.razorpay_order_id,
      paymentId: body.razorpay_payment_id,
      signature: body.razorpay_signature,
    });

    return res.status(200).json({ success: true, team: result });
  })
);
