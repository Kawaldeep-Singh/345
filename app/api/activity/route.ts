import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { isSameOrigin } from "@/lib/admin-auth";
import type { OrderRecord } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const visitorIdPattern = /^[0-9a-f-]{36}$/i;
let visitorExpiryIndex: Promise<string> | undefined;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });

  const body = await request.json().catch(() => null);
  const visitorId = typeof body?.visitorId === "string" ? body.visitorId : "";
  if (!visitorIdPattern.test(visitorId)) return NextResponse.json({ error: "Invalid visitor session." }, { status: 400 });

  try {
    const db = await getDatabase();
    const now = new Date();
    const visitors = db.collection("visitor_activity");
    visitorExpiryIndex ??= visitors.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await visitorExpiryIndex;
    await visitors.updateOne(
      { _id: visitorId },
      { $set: { lastSeen: now, expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) } },
      { upsert: true },
    );

    const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const [activeVisitors, deliveredOrders] = await Promise.all([
      visitors.countDocuments({ lastSeen: { $gte: new Date(now.getTime() - 2 * 60 * 1000) } }),
      db.collection<OrderRecord>("orders").countDocuments({ status: "delivered", deletedAt: null, updatedAt: { $gte: since } }),
    ]);

    return NextResponse.json({ activeVisitors, deliveredOrders }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Activity counts are unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
