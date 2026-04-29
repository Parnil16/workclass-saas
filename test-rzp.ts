import Razorpay from "razorpay";

async function run() {
  try {
    const razorpay = new Razorpay({
      key_id: "rzp_test_SjJ7VY0hU02YdL",
      key_secret: "C02QvVQZaE0KK6bI9rvfkv3h",
    });

    const amount = 10000;
    const currency = "INR";
    const receipt = `team_12345678_${Date.now()}`;

    console.log("Calling Razorpay...");
    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt,
    });
    console.log("Success:", order);
  } catch (err) {
    console.error("Razorpay Error:", err);
  }
}

run();
