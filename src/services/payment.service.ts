import Razorpay from "razorpay";
import crypto from "crypto";
import { env } from "../config/env";
import { prisma } from "../prisma/prismaClient";
import { HttpError } from "../lib/httpErrors";

const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});

export async function createOrder(input: {
  userId: string;
  teamName: string;
  teamDescription?: string;
}) {
  const amount = 10000; // 100 INR in paise
  const currency = "INR";
  // Razorpay receipt max length is 40 chars. userId is 36 chars, so we truncate it.
  const shortUserId = input.userId.substring(0, 8);
  const receipt = `team_${shortUserId}_${Date.now()}`;

  // 1. Call Razorpay API
  const options = {
    amount,
    currency,
    receipt,
  };
  const order = await razorpay.orders.create(options);

  // 2. Set expiry to 15 mins from now
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 15);

  // 3. Store pending payment in DB
  const payment = await prisma.payment.create({
    data: {
      userId: input.userId,
      orderId: order.id,
      amount,
      status: "PENDING",
      teamName: input.teamName,
      teamDescription: input.teamDescription,
      expiresAt,
    },
  });

  return {
    order_id: order.id,
    amount,
    currency,
  };
}

export async function verifyPaymentAndCreateTeam(input: {
  userId: string;
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  const { userId, orderId, paymentId, signature } = input;

  return prisma.$transaction(async (tx) => {
    // 1. Fetch payment
    const payment = await tx.payment.findUnique({
      where: { orderId },
    });

    if (!payment) {
      throw new HttpError(404, "Payment order not found");
    }

    // 2. Validate Ownership
    if (payment.userId !== userId) {
      throw new HttpError(403, "Unauthorized to verify this order");
    }

    // 3. Validate Amount (ensure it hasn't been tampered with)
    if (payment.amount !== 10000) {
      throw new HttpError(400, "Invalid payment amount");
    }

    // 4. Validate Idempotency
    if (payment.status === "SUCCESS") {
      // Safely return success response if already processed
      return { message: "Payment already verified" };
    }

    // 5. Validate Expiration
    if (new Date() > payment.expiresAt) {
      // Mark as failed just in case
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      throw new HttpError(400, "Payment order expired");
    }

    // 6. Verify Signature
    const expectedSignature = crypto
      .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
      .update(orderId + "|" + paymentId)
      .digest("hex");

    if (expectedSignature !== signature) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });
      throw new HttpError(400, "Invalid payment signature");
    }

    // 7. Update Payment to Success
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "SUCCESS",
        paymentId,
      },
    });

    // 8. Create the Team
    const team = await tx.team.create({
      data: {
        name: payment.teamName,
        description: payment.teamDescription,
        createdById: userId,
        createdAfterPayment: true,
        members: {
          create: {
            userId,
            role: "ADMIN",
            roleTitle: "Owner",
          },
        },
      },
      select: { id: true, name: true, description: true, createdAt: true },
    });

    return team;
  });
}
