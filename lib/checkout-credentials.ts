import "server-only";
import { TEST_PRICE_ONLY } from "@/lib/config";

export function checkoutCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim().replace(/^['"]|['"]$/g, "") || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim().replace(/^['"]|['"]$/g, "") || "";
  if (!keyId || !keySecret) throw new Error("Razorpay keys are missing.");
  if (!keyId.startsWith("rzp_test_") && !keyId.startsWith("rzp_live_")) throw new Error("Invalid Razorpay Key ID.");
  if (TEST_PRICE_ONLY && !keyId.startsWith("rzp_test_")) throw new Error("₹1 test checkout requires Razorpay test keys.");
  return { keyId, keySecret };
}
