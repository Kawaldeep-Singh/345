import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { readBoundedText } from "@/lib/request-json";
import type { OrderRecord } from "@/lib/store";
import { sendMetaPurchaseOnce } from "@/lib/meta-capi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CapturedPayment = { id?: string; order_id?: string; amount?: number; currency?: "INR"; status?: string };

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!secret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });

  const raw = await readBoundedText(request, 1_000_000);
  if (!raw.ok) return NextResponse.json({ error: raw.status === 413 ? "Payload too large." : "Invalid webhook payload." }, { status: raw.status });
  if (!verifyRazorpaySignature(raw.value, signature, secret)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });

  try {
    const event = JSON.parse(raw.value) as {
      event?: string;
      payload?: { payment?: { entity?: CapturedPayment } };
    };
    if (event.event !== "payment.captured") return NextResponse.json({ received: true });
    const payment = event.payload?.payment?.entity;
    const amount = payment?.amount;
    if (!payment?.id || !/^pay_[A-Za-z0-9]+$/.test(payment.id) || !payment.order_id ||
      !/^order_[A-Za-z0-9]+$/.test(payment.order_id) || typeof amount !== "number" || !Number.isSafeInteger(amount) ||
      amount <= 0 || payment.currency !== "INR" || payment.status !== "captured") {
      return NextResponse.json({ error: "Invalid captured payment payload." }, { status: 400 });
    }

    const db = await getDatabase();
    const orders = db.collection<OrderRecord>("orders");
    await orders.updateOne(
      { paymentMethod: "razorpay", razorpayOrderId: payment.order_id, totalPaise: payment.amount, currency: payment.currency, paymentStatus: { $ne: "paid" } },
      { $set: { paymentStatus: "paid", razorpayPaymentId: payment.id, updatedAt: new Date() } },
    );
    const paidOrder = await orders.findOne({ paymentMethod: "razorpay", razorpayOrderId: payment.order_id });
    if (paidOrder && (paidOrder.totalPaise !== payment.amount || paidOrder.currency !== payment.currency ||
      paidOrder.paymentStatus !== "paid" || paidOrder.razorpayPaymentId !== payment.id)) {
      return NextResponse.json({ error: "Payment does not match the order state." }, { status: 409 });
    }
    if (paidOrder) await sendMetaPurchaseOnce(orders, paidOrder);
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 503 });
  }
}
