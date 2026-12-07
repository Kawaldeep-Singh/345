import { NextRequest, NextResponse } from "next/server";
import { stock } from "@/content/seller";
import { isAdminRequest, isSameOrigin } from "@/lib/admin-auth";
import { getDatabase } from "@/lib/mongodb";
import { DEFAULT_STORE_CONFIG, STORE_CONFIG_ID, type StoreConfig } from "@/lib/store";
import { readJson } from "@/lib/request-json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function rupeesToPaise(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const raw = String(value).trim();
  if (!/^(?:0|[1-9]\d{0,8})(?:\.\d{1,2})?$/.test(raw)) return null;
  const amount = Number(raw) * 100;
  return Number.isSafeInteger(amount) ? amount : null;
}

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
    const parsedBody = await readJson(request, 4096);
    if (!parsedBody.ok) return NextResponse.json({ error: "Invalid settings." }, { status: parsedBody.status });
    const body = parsedBody.value as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
    const { priceRupees, compareAtRupees, discountEndsAt: rawDiscountEndsAt, shippingRupees, razorpayEnabled, stockQuantity } = body;
    const price = rupeesToPaise(priceRupees);
    const hasCompareAt = compareAtRupees !== undefined && compareAtRupees !== null && compareAtRupees !== "";
    const compareAt = hasCompareAt ? rupeesToPaise(compareAtRupees) : null;
    const hasDiscountEnd = rawDiscountEndsAt !== undefined && rawDiscountEndsAt !== null && rawDiscountEndsAt !== "";
    const discountEndMs = typeof rawDiscountEndsAt === "string" ? Date.parse(rawDiscountEndsAt) : Number.NaN;
    const normalizedDiscountEndsAt = hasDiscountEnd && Number.isFinite(discountEndMs) ? new Date(discountEndMs).toISOString() : null;
    const shipping = rupeesToPaise(shippingRupees);
    const validStock = stockQuantity === undefined || (typeof stockQuantity === "number" && Number.isInteger(stockQuantity) && stockQuantity >= 0 && stockQuantity <= 1000000);
    if (price === null || price < 1 || price > 100000000 || shipping === null || shipping < 0 || shipping > 10000000 ||
      (hasCompareAt && compareAt === null) || (hasDiscountEnd && normalizedDiscountEndsAt === null) ||
      (hasCompareAt !== hasDiscountEnd) || typeof razorpayEnabled !== "boolean" || !validStock) {
      return NextResponse.json({ error: "Enter a valid selling price and shipping fee." }, { status: 400 });
    }
    if (stock.mrpPaise !== null && price > stock.mrpPaise) {
      return NextResponse.json({ error: "The selling price must be at or below the verified pack MRP." }, { status: 400 });
    }
    if (compareAt !== null && (compareAt !== stock.mrpPaise || compareAt <= price)) {
      return NextResponse.json({ error: "To show a discount, enter the verified pack MRP above the selling price. Otherwise, leave MRP blank." }, { status: 400 });
    }
    if (normalizedDiscountEndsAt !== null && discountEndMs <= Date.now()) {
      return NextResponse.json({ error: "Choose a future date and time for the discount countdown." }, { status: 400 });
    }

    const db = await getDatabase();
    const collection = db.collection<StoreConfig>("settings");
    const existing = await collection.findOne({ _id: STORE_CONFIG_ID });
    const nextStock = stockQuantity ?? existing?.stockQuantity ?? stock.initialQuantity;

    const config: StoreConfig = {
      ...DEFAULT_STORE_CONFIG,
      unitPricePaise: price,
      compareAtPaise: compareAt,
      discountEndsAt: normalizedDiscountEndsAt,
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
    const parsedBody = await readJson(request, 2048);
    if (!parsedBody.ok) return NextResponse.json({ error: "Invalid stock count." }, { status: parsedBody.status });
    const body = parsedBody.value as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid stock count." }, { status: 400 });
    const qty = body.stockQuantity;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 0 || qty > 1000000) {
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
