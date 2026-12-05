import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import type { OrderRecord } from "@/lib/store";
import { getStorefrontOffer, storefrontLive } from "@/lib/storefront";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown, limit: number) => typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit) : "";

export async function POST(request: Request) {
  if (!storefrontLive) {
    return NextResponse.json({ error: "Orders are unavailable in store preview." }, { status: 503 });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || clean(body.website, 200)) {
      return NextResponse.json({ error: "Unable to place order." }, { status: 400 });
    }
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
    const addressOkay = Boolean(address.line1 && address.city && address.state && /^[1-9][0-9]{5}$/.test(address.postalCode) && address.country === "India");
    if (!customer.name || !emailOkay || !phoneOkay || !addressOkay || !Number.isInteger(quantity) || quantity < 1 || quantity > 5 || body.paymentMethod !== "cod" || body.consent !== true) {
      return NextResponse.json({ error: "Please check your details and required consent." }, { status: 400 });
    }

    const offer = await getStorefrontOffer();
    const { unitPricePaise, shippingPaise } = offer;
    if (!offer.codEnabled || unitPricePaise === null || shippingPaise === null) {
      return NextResponse.json({ error: "Checkout is not available yet. Please contact the store." }, { status: 503 });
    }
    const totalPaise = unitPricePaise * quantity + shippingPaise;
    if (!Number.isSafeInteger(totalPaise) || body.expectedTotalPaise !== totalPaise) {
      return NextResponse.json({ error: "The checkout total has changed. Reload checkout to review the current price before ordering." }, { status: 409 });
    }

    const compareAtPaise = offer.compareAtPaise ?? unitPricePaise;
    const discountPaise = (compareAtPaise - unitPricePaise) * quantity;

    const now = new Date();
    const order: OrderRecord = {
      orderNumber: `ORD-${now.toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`,
      customer,
      address,
      quantity,
      unitPricePaise,
      compareAtPaise,
      discountPaise,
      shippingPaise,
      totalPaise,
      currency: "INR",
      paymentMethod: "cod",
      status: "received",
      createdAt: now,
      updatedAt: now,
    };
    const db = await getDatabase();
    await db.collection<OrderRecord>("orders").insertOne(order);
    return NextResponse.json({ orderNumber: order.orderNumber, totalPaise: order.totalPaise, discountPaise: order.discountPaise, currency: order.currency }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "We could not save your order. Please try again." }, { status: 503 });
  }
}
