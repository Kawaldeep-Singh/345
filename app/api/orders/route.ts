import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/mongodb";
import { razorpayCredentials, razorpayRequest } from "@/lib/razorpay";
import type { OrderRecord } from "@/lib/store";
import { getStorefrontOffer, storefrontLive } from "@/lib/storefront";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown, limit: number) => typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit) : "";

export async function POST(request: Request) {
  if (!storefrontLive) return NextResponse.json({ error: "Orders are unavailable in store preview." }, { status: 503 });
  try {
    const { keyId } = razorpayCredentials();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || clean(body.website, 200)) return NextResponse.json({ error: "Unable to start checkout." }, { status: 400 });

    const customer = {
      name: clean(body.name, 100),
      email: clean(body.email, 254).toLowerCase(),
      phone: clean(body.phone, 24),
    };
    const address = {
      line1: clean(body.line1, 180), line2: clean(body.line2, 180), city: clean(body.city, 100),
      state: clean(body.state, 100), postalCode: clean(body.postalCode, 20), country: clean(body.country, 80), note: clean(body.note, 500),
    };
    const quantity = Number(body.quantity);
    const emailOkay = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email);
    const phoneOkay = /^[+()\d .-]{7,24}$/.test(customer.phone);
    const addressOkay = Boolean(address.line1 && address.city && address.state && /^[1-9][0-9]{5}$/.test(address.postalCode) && address.country === "India");
    if (!customer.name || !emailOkay || !phoneOkay || !addressOkay || !Number.isInteger(quantity) || quantity < 1 || quantity > 5 || body.consent !== true) {
      return NextResponse.json({ error: "Please check your details and required consent." }, { status: 400 });
    }

    const offer = await getStorefrontOffer();
    const { unitPricePaise, shippingPaise } = offer;
    if (!offer.razorpayEnabled || unitPricePaise === null || shippingPaise === null) return NextResponse.json({ error: "Razorpay checkout is not available yet." }, { status: 503 });
    const totalPaise = unitPricePaise * quantity + shippingPaise;
    if (!Number.isSafeInteger(totalPaise) || totalPaise < 100 || body.expectedTotalPaise !== totalPaise) {
      return NextResponse.json({ error: "The checkout total has changed or is below Razorpay's minimum. Reload checkout to review the current price." }, { status: 409 });
    }

    const now = new Date();
    const orderNumber = `ORD-${now.toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`;
    const compareAtPaise = offer.compareAtPaise ?? unitPricePaise;
    const gatewayOrder = await razorpayRequest<{ id: string; amount: number; currency: string; receipt: string }>("/orders", {
      method: "POST",
      body: JSON.stringify({ amount: totalPaise, currency: "INR", receipt: orderNumber, notes: { orderNumber, product: "Dr. Althea 345 Relief Cream", quantity: String(quantity) } }),
    });
    if (gatewayOrder.amount !== totalPaise || gatewayOrder.currency !== "INR" || gatewayOrder.receipt !== orderNumber || !gatewayOrder.id) {
      return NextResponse.json({ error: "Razorpay returned an invalid order. Please try again." }, { status: 502 });
    }

    const order: OrderRecord = {
      orderNumber, customer, address, quantity, unitPricePaise, compareAtPaise,
      discountPaise: (compareAtPaise - unitPricePaise) * quantity,
      shippingPaise, totalPaise, currency: "INR", paymentMethod: "razorpay", paymentStatus: "pending",
      razorpayOrderId: gatewayOrder.id, status: "received", createdAt: now, updatedAt: now,
    };
    const db = await getDatabase();
    await db.collection<OrderRecord>("orders").insertOne(order);
    return NextResponse.json({ orderNumber, keyId, razorpayOrderId: gatewayOrder.id, amount: totalPaise, currency: "INR", name: customer.name, email: customer.email, phone: customer.phone }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("POST /api/orders failed:", error);
    const message = error instanceof Error ? error.message : "";
    if (message === "Razorpay is not configured." || message === "Invalid RAZORPAY_KEY_ID format.") {
      return NextResponse.json(
        { error: message === "Razorpay is not configured." ? "Razorpay keys are missing from the server environment." : "Razorpay Key ID is invalid on the server." },
        { status: 503 },
      );
    }
    if (message.startsWith("Razorpay HTTP 401:")) {
      return NextResponse.json(
        { error: "Razorpay authentication failed. Verify Key ID and Key Secret on the server and redeploy." },
        { status: 502 },
      );
    }
    if (message.startsWith("Razorpay HTTP ")) {
      return NextResponse.json(
        { error: "Razorpay rejected the order request. Please try again." },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: "We could not start Razorpay checkout. Please try again." }, { status: 502 });
  }
}
