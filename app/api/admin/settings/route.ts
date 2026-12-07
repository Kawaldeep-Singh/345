import { NextRequest, NextResponse } from "next/server";
import { stock } from "@/content/seller";
import { isAdminRequest, isSameOrigin } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/mongodb";
import { DEFAULT_STORE_CONFIG, STORE_CONFIG_ID, type StoreConfig } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const db = await getDatabase();
    const settings = await db.collection<StoreConfig>("settings").findOne({ _id: STORE_CONFIG_ID });
    return NextResponse.json(
      { ...DEFAULT_STORE_CONFIG, ...settings, stockQuantity: settings?.stockQuantity ?? stock.initialQuantity },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Could not load store settings." }, { status: 503 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const { priceRupees, compareAtRupees, shippingRupees, razorpayEnabled, stockQuantity } = await request.json();
    const price = Math.round(Number(priceRupees) * 100);
    const hasCompareAt = compareAtRupees !== undefined && compareAtRupees !== null && String(compareAtRupees).trim() !== "";
    const compareAt = hasCompareAt ? Math.round(Number(compareAtRupees) * 100) : null;
    const shipping = Math.round(Number(shippingRupees) * 100);
    if (!Number.isSafeInteger(price) || price < 1 || price > 100000000 || !Number.isSafeInteger(shipping) || shipping < 0 || shipping > 10000000 || typeof razorpayEnabled !== "boolean") {
      return NextResponse.json({ error: "Enter a valid selling price and shipping fee." }, { status: 400 });
    }
    if (stock.mrpPaise !== null && price > stock.mrpPaise) {
      return NextResponse.json({ error: "The selling price must be at or below the verified pack MRP." }, { status: 400 });
    }
    if (compareAt !== null && (compareAt !== stock.mrpPaise || compareAt <= price)) {
      return NextResponse.json({ error: "To show a discount, enter the verified pack MRP above the selling price. Otherwise, leave MRP blank." }, { status: 400 });
    }

    const db = await getDatabase();
    const collection = db.collection<StoreConfig>("settings");
    const existing = await collection.findOne({ _id: STORE_CONFIG_ID });
    const parsedStock = stockQuantity !== undefined && stockQuantity !== null ? Number(stockQuantity) : undefined;
    const nextStock = parsedStock !== undefined && Number.isInteger(parsedStock) && parsedStock >= 0 && parsedStock <= 1000000
      ? parsedStock
      : (existing?.stockQuantity ?? stock.initialQuantity);

    const config: StoreConfig = {
      ...DEFAULT_STORE_CONFIG,
      unitPricePaise: price,
      compareAtPaise: compareAt,
      shippingPaise: shipping,
      stockQuantity: nextStock,
      razorpayEnabled,
      updatedAt: new Date(),
    };
    await collection.replaceOne({ _id: STORE_CONFIG_ID }, config, { upsert: true });
    return NextResponse.json(config, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not save store settings." }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const body = await request.json();
    const qty = Number(body?.stockQuantity);
    if (!Number.isInteger(qty) || qty < 0 || qty > 1000000) {
      return NextResponse.json({ error: "Enter a valid whole number between 0 and 1,000,000." }, { status: 400 });
    }
    const db = await getDatabase();
    const collection = db.collection<StoreConfig>("settings");
    const existing = await collection.findOne({ _id: STORE_CONFIG_ID });
    const config: StoreConfig = {
      ...DEFAULT_STORE_CONFIG,
      ...existing,
      _id: STORE_CONFIG_ID,
      stockQuantity: qty,
      updatedAt: new Date(),
    };
    await collection.replaceOne({ _id: STORE_CONFIG_ID }, config, { upsert: true });
    return NextResponse.json(config, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not save stock count." }, { status: 503 });
  }
}
