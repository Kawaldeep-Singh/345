import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import type { OrderRecord } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CapturedPayment = { id?: string; order_id?: string; amount?: number; currency?: "INR"; status?: string };

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });

  const rawBody = await request.text();
  if (rawBody.length > 1_000_000) return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  if (!verifyRazorpaySignature(rawBody, signature, secret)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: { payment?: { entity?: CapturedPayment } };
    };
    if (event.event !== "payment.captured") return NextResponse.json({ received: true });
    const payment = event.payload?.payment?.entity;
    if (!payment?.id || !payment.order_id || !Number.isSafeInteger(payment.amount) || payment.status !== "captured") {
      return NextResponse.json({ error: "Invalid captured payment payload." }, { status: 400 });
    }

    const db = await getDatabase();
    await db.collection<OrderRecord>("orders").updateOne(
      { paymentMethod: "razorpay", razorpayOrderId: payment.order_id, totalPaise: payment.amount, currency: payment.currency, paymentStatus: { $ne: "paid" } },
      { $set: { paymentStatus: "paid", razorpayPaymentId: payment.id, updatedAt: new Date() } },
    );
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 503 });
  }
}
