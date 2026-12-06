import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { razorpayCredentials, razorpayRequest, verifyRazorpaySignature } from "@/lib/razorpay";
import type { OrderRecord } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RazorpayPayment = { id: string; order_id: string; amount: number; currency: string; status: string };

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid payment confirmation." }, { status: 400 });
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber : "";
    const paymentId = typeof body.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
    const gatewayOrderId = typeof body.razorpay_order_id === "string" ? body.razorpay_order_id : "";
    const signature = typeof body.razorpay_signature === "string" ? body.razorpay_signature : "";
    if (!orderNumber || !paymentId || !gatewayOrderId || !signature) return NextResponse.json({ error: "Missing Razorpay payment details." }, { status: 400 });

    const db = await getDatabase();
    const orders = db.collection<OrderRecord>("orders");
    const order = await orders.findOne({ orderNumber });
    if (!order || order.paymentMethod !== "razorpay" || order.razorpayOrderId !== gatewayOrderId) {
      return NextResponse.json({ error: "Payment order could not be matched." }, { status: 404 });
    }
    const { keySecret } = razorpayCredentials();
    if (!verifyRazorpaySignature(`${order.razorpayOrderId}|${paymentId}`, signature, keySecret)) {
      return NextResponse.json({ error: "Razorpay payment signature is invalid." }, { status: 400 });
    }

    const payment = await razorpayRequest<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);
    if (payment.order_id !== order.razorpayOrderId || payment.amount !== order.totalPaise || payment.currency !== order.currency || payment.status !== "captured") {
      return NextResponse.json({ error: "Payment is not captured yet. Its status will update automatically." }, { status: 409 });
    }
    await orders.updateOne(
      { orderNumber, razorpayOrderId: gatewayOrderId, paymentStatus: { $ne: "paid" } },
      { $set: { paymentStatus: "paid", razorpayPaymentId: payment.id, updatedAt: new Date() } },
    );
    return NextResponse.json({ ok: true, orderNumber, totalPaise: order.totalPaise, discountPaise: order.discountPaise, currency: order.currency }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "We could not verify payment yet. Keep your order reference; confirmation will update after Razorpay notifies the store." }, { status: 503 });
  }
}
