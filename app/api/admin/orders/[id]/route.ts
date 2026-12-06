import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest, isSameOrigin } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/mongodb";
import { ORDER_STATUSES, type OrderRecord } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid order." }, { status: 400 });
  try {
    const { status } = await request.json();
    if (!ORDER_STATUSES.includes(status)) return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    const db = await getDatabase();
    const orders = db.collection<OrderRecord>("orders");
    const existing = await orders.findOne({ _id: new ObjectId(id) });
    if (!existing) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (existing.paymentMethod === "razorpay" && existing.paymentStatus !== "paid" && !["received", "cancelled"].includes(status)) {
      return NextResponse.json({ error: "Only paid orders can move to fulfilment." }, { status: 409 });
    }
    const result = await orders.updateOne({ _id: new ObjectId(id), ...(existing.paymentMethod === "razorpay" && status !== "received" && status !== "cancelled" ? { paymentStatus: "paid" } : {}) }, { $set: { status, updatedAt: new Date() } });
    if (!result.matchedCount) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not update this order." }, { status: 503 });
  }
}
