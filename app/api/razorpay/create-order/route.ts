import Razorpay from "razorpay";
import { NextResponse } from "next/server";
import { MAX_QUANTITY } from "@/lib/config";
import { checkoutCredentials } from "@/lib/checkout-credentials";
import { INDIAN_STATES } from "@/lib/indian-states";
import { getDatabase } from "@/lib/mongodb";
import { ensureOrderIndexes, generateOrderNumber } from "@/lib/order-security";
import { readJson } from "@/lib/request-json";
import { rateLimit } from "@/lib/rate-limit";
import { getStorefrontOffer } from "@/lib/storefront";
import { getQuantityTotalPrice, type OrderRecord } from "@/lib/store";
import { getMetaAttributionFromRequest } from "@/lib/meta-capi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clean = (value: unknown, limit: number) => typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit) : "";

export async function POST(request: Request) {
  try {
    if (await rateLimit(request, "checkout-order", 10, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many checkout attempts. Please wait and try again." }, { status: 429, headers: { "Cache-Control": "no-store" } });
    }
    const { keyId, keySecret } = checkoutCredentials();
    const offer = await getStorefrontOffer();
    if (!offer.razorpayEnabled) return NextResponse.json({ error: "Checkout is not available yet." }, { status: 503 });
    const parsedBody = await readJson(request, 8192);
    if (!parsedBody.ok) return NextResponse.json({ error: parsedBody.status === 413 ? "Checkout request is too large." : "Please check your details." }, { status: parsedBody.status });
    const body = parsedBody.value as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Please check your details." }, { status: 400 });

    const customer = {
      name: clean(body.name, 100), email: clean(body.email, 254).toLowerCase(), phone: clean(body.phone, 20),
    };
    const address = {
      line1: clean(body.line1, 180), line2: clean(body.line2, 180), city: clean(body.city, 100),
      state: clean(body.state, 100), postalCode: clean(body.postalCode, 6), country: "India", note: "",
    };
    const quantity = typeof body.quantity === "number" ? body.quantity : Number.NaN;
    const valid = typeof body.name === "string" && body.name.trim().length >= 2 && body.name.length <= 100 &&
      typeof body.email === "string" && body.email.length <= 254 && customer.name.length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) &&
      typeof body.phone === "string" && body.phone.length <= 20 &&
      typeof body.line1 === "string" && body.line1.trim().length >= 5 && body.line1.length <= 180 &&
      (body.line2 === undefined || (typeof body.line2 === "string" && body.line2.length <= 180)) &&
      typeof body.city === "string" && body.city.trim().length >= 2 && body.city.length <= 100 &&
      typeof body.state === "string" && body.state.length <= 100 &&
      typeof body.postalCode === "string" && body.postalCode.length === 6 &&
      /^[6-9]\d{9}$/.test(customer.phone) && address.line1.length >= 5 && address.city.length >= 2 &&
      /^[1-9]\d{5}$/.test(address.postalCode) && INDIAN_STATES.some(state => state === address.state) &&
      Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY && body.consent === true;
    if (!valid) return NextResponse.json({ error: "Please correct the highlighted delivery details." }, { status: 400 });

    const unitPricePaise = offer.unitPricePaise;
    const shippingPaise = offer.shippingPaise;
    if (unitPricePaise === null || shippingPaise === null) return NextResponse.json({ error: "Set a valid selling price and shipping fee in admin first." }, { status: 503 });
    const subtotal = getQuantityTotalPrice(unitPricePaise, quantity, offer.quantityPrices);
    if (subtotal === null) return NextResponse.json({ error: "Set a valid selling price and shipping fee in admin first." }, { status: 503 });
    const amount = subtotal + shippingPaise;
    if (!Number.isSafeInteger(amount) || amount < 100) {
      return NextResponse.json({ error: "The configured checkout total is below Razorpay's minimum." }, { status: 503 });
    }
    const now = new Date();
    const orders = (await getDatabase()).collection<OrderRecord>("orders");
    await ensureOrderIndexes(orders);
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const orderNumber = generateOrderNumber();
      const gatewayOrder = await razorpay.orders.create({
        amount, currency: "INR", receipt: orderNumber,
        notes: {
          orderNumber, name: customer.name, email: customer.email, phone: customer.phone,
          address: address.line1, landmark: address.line2, city: address.city, state: address.state,
          pin: address.postalCode, quantity: String(quantity),
        },
      });
      if (!/^order_[A-Za-z0-9]+$/.test(gatewayOrder.id) || Number(gatewayOrder.amount) !== amount || gatewayOrder.currency !== "INR") {
        throw new Error("Invalid Razorpay order response.");
      }
      const effectiveUnitPricePaise = subtotal / quantity;
      const order: OrderRecord = {
        orderNumber, orderNumberVersion: 2, customer, address, quantity, unitPricePaise: effectiveUnitPricePaise,
        compareAtPaise: offer.compareAtPaise ?? effectiveUnitPricePaise, discountPaise: offer.compareAtPaise ? Math.max(0, offer.compareAtPaise * quantity - subtotal) : 0, shippingPaise,
        totalPaise: amount, currency: "INR", paymentMethod: "razorpay", paymentStatus: "pending",
        razorpayOrderId: gatewayOrder.id,
        ...(process.env.META_CAPI_ACCESS_TOKEN?.trim() ? { metaAttribution: getMetaAttributionFromRequest(request) } : {}),
        status: "received", createdAt: now, updatedAt: now,
      };
      try {
        await orders.insertOne(order);
        return NextResponse.json({ orderId: gatewayOrder.id, orderNumber, amount, keyId }, { status: 201, headers: { "Cache-Control": "no-store" } });
      } catch (error) {
        if (!(error && typeof error === "object" && "code" in error && error.code === 11000) || attempt === 2) throw error;
      }
    }
    throw new Error("Could not allocate a unique order number.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("test keys") || message.includes("keys are missing")) return NextResponse.json({ error: message }, { status: 503 });
    if (/401|authentication/i.test(message)) return NextResponse.json({ error: "Razorpay keys were rejected. Check the test key pair." }, { status: 502 });
    console.error("Checkout order creation failed:", error);
    return NextResponse.json({ error: "Could not open payment. Please try again." }, { status: 503 });
  }
}
