import { randomBytes } from "node:crypto";
import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { MAX_QUANTITY } from "@/lib/config";
import { checkoutCredentials } from "@/lib/checkout-credentials";
import { INDIAN_STATES } from "@/lib/indian-states";
import { getDatabase } from "@/lib/mongodb";
import { getStorefrontOffer } from "@/lib/storefront";
import type { OrderRecord } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown, limit: number) => typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit) : "";

export async function POST(request: Request) {
  try {
    const { keyId, keySecret } = checkoutCredentials();
    const offer = await getStorefrontOffer();
    if (!offer.razorpayEnabled) return NextResponse.json({ error: "Checkout is not available yet." }, { status: 503 });
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Please check your details." }, { status: 400 });

    const customer = {
      name: clean(body.name, 100), email: clean(body.email, 254).toLowerCase(), phone: clean(body.phone, 20),
    };
    const address = {
      line1: clean(body.line1, 180), line2: clean(body.line2, 180), city: clean(body.city, 100),
      state: clean(body.state, 100), postalCode: clean(body.postalCode, 6), country: "India", note: "",
    };
    const quantity = body.quantity;
    const valid = customer.name.length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) &&
      /^[6-9]\d{9}$/.test(customer.phone) && address.line1.length >= 5 && address.city.length >= 2 &&
      /^[1-9]\d{5}$/.test(address.postalCode) && INDIAN_STATES.some(state => state === address.state) &&
      Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY && body.consent === true;
    if (!valid) return NextResponse.json({ error: "Please correct the highlighted delivery details." }, { status: 400 });

    const unitPricePaise = offer.unitPricePaise;
    const shippingPaise = offer.shippingPaise;
    if (unitPricePaise === null || shippingPaise === null) return NextResponse.json({ error: "Set a valid selling price and shipping fee in admin first." }, { status: 503 });
    const amount = unitPricePaise * quantity + shippingPaise;
    const now = new Date();
    const orderNumber = `DA345-${now.toISOString().slice(2, 10).replaceAll("-", "")}-${(randomBytes(4).readUInt32BE(0) % 100000).toString().padStart(5, "0")}`;
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const gatewayOrder = await razorpay.orders.create({
      amount, currency: "INR", receipt: orderNumber,
      notes: {
        orderNumber, name: customer.name, email: customer.email, phone: customer.phone,
        address: address.line1, landmark: address.line2, city: address.city, state: address.state,
        pin: address.postalCode, quantity: String(quantity),
      },
    });
    if (!gatewayOrder.id || Number(gatewayOrder.amount) !== amount) throw new Error("Invalid Razorpay order response.");

    const order: OrderRecord = {
      orderNumber, customer, address, quantity, unitPricePaise,
      compareAtPaise: offer.compareAtPaise ?? unitPricePaise, discountPaise: offer.compareAtPaise ? (offer.compareAtPaise - unitPricePaise) * quantity : 0, shippingPaise,
      totalPaise: amount, currency: "INR", paymentMethod: "razorpay", paymentStatus: "pending",
      razorpayOrderId: gatewayOrder.id, status: "received", createdAt: now, updatedAt: now,
    };
    await (await getDatabase()).collection<OrderRecord>("orders").insertOne(order);
    return NextResponse.json({ orderId: gatewayOrder.id, orderNumber, amount, keyId }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("test keys") || message.includes("keys are missing")) return NextResponse.json({ error: message }, { status: 503 });
    if (/401|authentication/i.test(message)) return NextResponse.json({ error: "Razorpay keys were rejected. Check the test key pair." }, { status: 502 });
    console.error("Checkout order creation failed:", error);
    return NextResponse.json({ error: "Could not open payment. Please try again." }, { status: 503 });
  }
}
