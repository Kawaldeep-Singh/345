import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { checkoutCredentials } from "@/lib/checkout-credentials";
import { getDatabase } from "@/lib/mongodb";
import { razorpayRequest } from "@/lib/razorpay";
import type { OrderRecord } from "@/lib/store";
import { readJson } from "@/lib/request-json";
import { makeMetaPurchaseEventId, sendMetaPurchaseOnce } from "@/lib/meta-capi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Payment = { id: string; order_id: string; amount: number; currency: string; status: string };

export async function POST(request: Request) {
  try {
    const parsedBody = await readJson(request, 2048);
    if (!parsedBody.ok) return NextResponse.json({ error: "Invalid payment details." }, { status: parsedBody.status });
    const body = parsedBody.value as Record<string, unknown> | null;
    const orderNumber = typeof body?.orderNumber === "string" ? body.orderNumber : "";
    const orderId = typeof body?.razorpay_order_id === "string" ? body.razorpay_order_id : "";
    const paymentId = typeof body?.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
    const signature = typeof body?.razorpay_signature === "string" ? body.razorpay_signature : "";
    if (!/^(?:\d{10}|DA345-\d{6}-\d{5})$/.test(orderNumber) || !/^order_[A-Za-z0-9]+$/.test(orderId) ||
      !/^pay_[A-Za-z0-9]+$/.test(paymentId) || !/^[a-f\d]{64}$/i.test(signature)) {
      return NextResponse.json({ error: "Invalid payment details." }, { status: 400 });
    }

    const orders = (await getDatabase()).collection<OrderRecord>("orders");
    const order = await orders.findOne({ orderNumber, razorpayOrderId: orderId, paymentMethod: "razorpay" });
    if (!order) return NextResponse.json({ error: "Order could not be matched." }, { status: 404 });

    const { keySecret } = checkoutCredentials();
    const expected = createHmac("sha256", keySecret).update(`${order.razorpayOrderId}|${paymentId}`).digest();
    const received = Buffer.from(signature, "hex");
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return NextResponse.json({ error: "Payment signature did not match." }, { status: 400 });
    }

    const payment = await razorpayRequest<Payment>(`/payments/${encodeURIComponent(paymentId)}`);
    if (payment.id !== paymentId || payment.order_id !== orderId || payment.amount !== order.totalPaise ||
      payment.currency !== "INR" || payment.status !== "captured") {
      return NextResponse.json({ error: "Payment is still being confirmed. Keep your order number." }, { status: 409 });
    }

    await orders.updateOne(
      { orderNumber, razorpayOrderId: orderId, paymentStatus: { $ne: "paid" } },
      { $set: { paymentStatus: "paid", razorpayPaymentId: paymentId, updatedAt: new Date() } },
    );
    const paidOrder = await orders.findOne({ orderNumber, razorpayOrderId: orderId });
    if (!paidOrder || paidOrder.paymentStatus !== "paid" || paidOrder.razorpayPaymentId !== paymentId) {
      return NextResponse.json({ error: "This order has already been confirmed with a different payment." }, { status: 409 });
    }
    await sendMetaPurchaseOnce(orders, paidOrder);
    // TODO: Send the order confirmation email after this verified payment. The payment.captured webhook is the backup path.
    return NextResponse.json({ ok: true, orderNumber, paymentId, amount: order.totalPaise, eventId: makeMetaPurchaseEventId(orderNumber) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Checkout verification failed:", error);
    return NextResponse.json({ error: "Payment confirmation is delayed. Keep your order number." }, { status: 503 });
  }
}
