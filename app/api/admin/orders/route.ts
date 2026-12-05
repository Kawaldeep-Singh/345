import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/mongodb";
import type { OrderRecord } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const db = await getDatabase();
    const orders = await db.collection<OrderRecord>("orders").find({}).sort({ createdAt: -1 }).limit(200).toArray();
    return NextResponse.json(orders.map((order) => ({ ...order, _id: order._id?.toString() })), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load orders." }, { status: 503 });
  }
}
