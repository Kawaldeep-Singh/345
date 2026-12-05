import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { STORE_CONFIG_ID, type OrderRecord, type StoreConfig } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown, limit: number) => typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit) : "";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (clean(body.website, 200)) return NextResponse.json({ error: "Unable to place order." }, { status: 400 });
    const customer = {
      name: clean(body.name, 100),
      email: clean(body.email, 254).toLowerCase(),
      phone: clean(body.phone, 24),
    };
    const address = {
      line1: clean(body.line1, 180),
      line2: clean(body.line2, 180),
      city: clean(body.city, 100),
      state: clean(body.state, 100),
      postalCode: clean(body.postalCode, 20),
      country: clean(body.country, 80),
      note: clean(body.note, 500),
    };
    const quantity = Number(body.quantity);
    const emailOkay = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email);
    const phoneOkay = /^[+()\d .-]{7,24}$/.test(customer.phone);
    if (!customer.name || !emailOkay || !phoneOkay || !address.line1 || !address.city || !address.state || !address.postalCode || !address.country || !Number.isInteger(quantity) || quantity < 1 || quantity > 5 || body.paymentMethod !== "cod" || body.consent !== true) {
      return NextResponse.json({ error: "Please check your details and required consent." }, { status: 400 });
    }

    const db = await getDatabase();
    const config = await db.collection<StoreConfig>("settings").findOne({ _id: STORE_CONFIG_ID });
    if (!config || !config.codEnabled || !Number.isSafeInteger(config.unitPricePaise) || (config.unitPricePaise ?? 0) < 1 || !Number.isSafeInteger(config.shippingPaise) || config.shippingPaise < 0) {
      return NextResponse.json({ error: "Checkout is not available yet. Please contact the store." }, { status: 503 });
    }
    const totalPaise = config.unitPricePaise! * quantity + config.shippingPaise;
    if (!Number.isSafeInteger(totalPaise)) return NextResponse.json({ error: "Unable to calculate this order." }, { status: 400 });
    const compareAtPaise = config.compareAtPaise ?? config.unitPricePaise!;
    if (!Number.isSafeInteger(compareAtPaise) || compareAtPaise < config.unitPricePaise!) return NextResponse.json({ error: "Unable to calculate this offer." }, { status: 400 });
    const discountPaise = (compareAtPaise - config.unitPricePaise!) * quantity;

    const now = new Date();
    const order: OrderRecord = {
      orderNumber: `DA-${now.toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`,
      customer,
      address,
      quantity,
      unitPricePaise: config.unitPricePaise!,
      compareAtPaise,
      discountPaise,
      shippingPaise: config.shippingPaise,
      totalPaise,
      currency: "INR",
      paymentMethod: "cod",
      status: "received",
      createdAt: now,
      updatedAt: now,
    };
    await db.collection<OrderRecord>("orders").insertOne(order);
    return NextResponse.json({ orderNumber: order.orderNumber, totalPaise: order.totalPaise, discountPaise: order.discountPaise, currency: order.currency }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "We could not save your order. Please try again." }, { status: 503 });
  }
}
