import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import type { Collection } from "mongodb";
import { META_GRAPH_API_VERSION, META_PIXEL_ID, PRODUCT_CONTENT_ID } from "@/lib/meta-config";
import type { OrderRecord } from "@/lib/store";
import { siteUrl } from "@/lib/site-url";

const GRAPH_API_TIMEOUT_MS = 8_000;
const DELIVERY_LEASE_MS = 30_000;

function cleanEnv(value: string | undefined) {
  return value?.trim().replace(/^['"]|['"]$/g, "") || "";
}

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function normalizePhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function makeMetaPurchaseEventId(orderNumber: string) {
  return `purchase_${orderNumber}`;
}

function cleanCookieValue(raw: string | undefined) {
  if (!raw) return undefined;
  const value = raw.trim();
  if (value.length > 512 || !/^fb\.\d\./.test(value)) return undefined;
  return value;
}

function parseCookieHeader(cookieHeader: string | undefined) {
  const cookies = new Map<string, string>();
  for (const part of (cookieHeader || "").split(";")) {
    const separator = part.indexOf("=");
    if (separator < 1) continue;
    const key = part.slice(0, separator).trim();
    if (key === "_fbp" || key === "_fbc") cookies.set(key, part.slice(separator + 1).trim());
  }
  return { fbp: cleanCookieValue(cookies.get("_fbp")), fbc: cleanCookieValue(cookies.get("_fbc")) };
}

function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-vercel-forwarded-for") || request.headers.get("x-forwarded-for");
  const candidate = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim();
  if (!candidate || candidate.length > 64 || /[\s,]/.test(candidate)) return undefined;
  // Avoid persisting malformed values from untrusted forwarding headers.
  return isIP(candidate) ? candidate : undefined;
}

export function getMetaAttributionFromRequest(request: Request) {
  const clientUserAgent = request.headers.get("user-agent")?.trim().slice(0, 500);
  return {
    clientIpAddress: getClientIp(request),
    clientUserAgent: clientUserAgent || undefined,
    ...parseCookieHeader(request.headers.get("cookie") || undefined),
  };
}

async function postPurchaseEvent(order: OrderRecord) {
  const accessToken = cleanEnv(process.env.META_CAPI_ACCESS_TOKEN);
  if (!accessToken) return false;

  const email = order.customer.email.trim().toLowerCase();
  const phone = normalizePhone(order.customer.phone);
  const attribution = order.metaAttribution;
  if (!email || !phone || !attribution?.clientUserAgent) {
    console.error("Meta CAPI Purchase skipped: required customer or browser match data is missing.");
    return false;
  }

  const eventId = makeMetaPurchaseEventId(order.orderNumber);
  const body = {
    data: [{
      event_name: "Purchase",
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId,
      action_source: "website",
      event_source_url: new URL("/thank-you", siteUrl).toString(),
      user_data: {
        em: [sha256(email)],
        ph: [sha256(phone)],
        client_ip_address: attribution.clientIpAddress,
        client_user_agent: attribution.clientUserAgent,
        fbp: attribution.fbp,
        fbc: attribution.fbc,
      },
      custom_data: {
        currency: order.currency,
        value: order.totalPaise / 100,
        content_ids: [PRODUCT_CONTENT_ID],
        content_type: "product",
        num_items: order.quantity,
        contents: [{ id: PRODUCT_CONTENT_ID, quantity: order.quantity }],
        order_id: order.orderNumber,
      },
    }],
    ...(cleanEnv(process.env.META_CAPI_TEST_EVENT_CODE)
      ? { test_event_code: cleanEnv(process.env.META_CAPI_TEST_EVENT_CODE) }
      : {}),
  };

  const url = new URL(`https://graph.facebook.com/${META_GRAPH_API_VERSION}/${META_PIXEL_ID}/events`);
  url.searchParams.set("access_token", accessToken);
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(GRAPH_API_TIMEOUT_MS),
  });
  const result = await response.json().catch(() => null) as { events_received?: number } | null;
  if (!response.ok) {
    console.error(`Meta CAPI Purchase request failed with HTTP ${response.status}.`);
    return false;
  }
  if (result?.events_received !== 1) {
    console.error("Meta CAPI Purchase response did not confirm one accepted event.");
    return false;
  }
  return true;
}

export async function sendMetaPurchaseOnce(orders: Collection<OrderRecord>, order: OrderRecord) {
  let leaseId: string | undefined;
  try {
    const accessToken = cleanEnv(process.env.META_CAPI_ACCESS_TOKEN);
    if (!accessToken || order.paymentStatus !== "paid" || order.paymentMethod !== "razorpay") return;

    leaseId = randomUUID();
    const now = new Date();
    const leaseUntil = new Date(now.getTime() + DELIVERY_LEASE_MS);
    const claimed = await orders.updateOne(
      {
        orderNumber: order.orderNumber,
        paymentStatus: "paid",
        metaPurchaseEventSentAt: { $exists: false },
        $or: [
          { metaPurchaseEventLeaseUntil: { $exists: false } },
          { metaPurchaseEventLeaseUntil: { $lte: now } },
        ],
      },
      {
        $set: { metaPurchaseEventLeaseId: leaseId, metaPurchaseEventLeaseUntil: leaseUntil },
        $inc: { metaPurchaseEventAttempts: 1 },
      },
    );
    if (!claimed.modifiedCount) return;

    const sent = await postPurchaseEvent(order);
    if (sent) {
      await orders.updateOne(
        { orderNumber: order.orderNumber, metaPurchaseEventLeaseId: leaseId },
        {
          $set: { metaPurchaseEventSentAt: new Date() },
          $unset: { metaPurchaseEventLeaseId: "", metaPurchaseEventLeaseUntil: "", metaAttribution: "" },
        },
      );
      return;
    }
  } catch (error) {
    console.error("Meta CAPI Purchase processing failed:", error instanceof Error ? error.name : "Unknown error");
  }

  if (leaseId) {
    try {
      // Let another verification or webhook delivery retry after a failed request.
      await orders.updateOne(
        { orderNumber: order.orderNumber, metaPurchaseEventLeaseId: leaseId },
        { $unset: { metaPurchaseEventLeaseId: "", metaPurchaseEventLeaseUntil: "" } },
      );
    } catch (error) {
      console.error("Meta CAPI retry lease cleanup failed:", error instanceof Error ? error.name : "Unknown error");
    }
  }
}
