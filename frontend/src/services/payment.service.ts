import { http } from "./http";

export async function createOrder(teamName: string, teamDescription?: string) {
  const { data } = await http.post("/payments/create-order", {
    teamName,
    teamDescription,
  });
  return data;
}

export async function verifyPayment(
  razorpay_order_id: string,
  razorpay_payment_id: string,
  razorpay_signature: string
) {
  const { data } = await http.post("/payments/verify-payment", {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });
  return data;
}
