import { createHmac, timingSafeEqual } from "node:crypto";

const API_BASE = "https://api.razorpay.com/v1";

function cleanEnv(value: string | undefined) {
  return value?.trim().replace(/^["']|["']$/g, "") || "";
}

export function razorpayCredentials() {
  const keyId = cleanEnv(process.env.RAZORPAY_KEY_ID);
  const keySecret = cleanEnv(process.env.RAZORPAY_KEY_SECRET);
  if (!keyId || !keySecret) throw new Error("Razorpay is not configured.");
  if (!keyId.startsWith("rzp_")) throw new Error("Invalid RAZORPAY_KEY_ID format.");
  return { keyId, keySecret };
}

export async function razorpayRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const { keyId, keySecret } = razorpayCredentials();
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const result = await response.json().catch(() => null) as (T & { error?: { description?: string } }) | null;
  if (!response.ok || !result) {
    throw new Error(`Razorpay HTTP ${response.status}: ${result?.error?.description || "Razorpay request failed."}`);
  }
  return result;
}

export function verifyRazorpaySignature(message: string, signature: string, secret: string) {
  const cleanSecret = cleanEnv(secret);
  if (!cleanSecret || !/^[a-f\d]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", cleanSecret).update(message).digest();
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
