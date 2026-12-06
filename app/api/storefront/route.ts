import { NextResponse } from "next/server";
import { DEFAULT_STORE_CONFIG } from "@/lib/store";
import { getStorefrontOffer, storefrontLive, toStorefrontOffer } from "@/lib/storefront";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const offer = await getStorefrontOffer();
    return NextResponse.json(offer, { headers });
  } catch {
    if (!storefrontLive) return NextResponse.json(toStorefrontOffer(DEFAULT_STORE_CONFIG), { headers });
    return NextResponse.json({ error: "Store setup is not complete. Please try again later." }, { status: 503, headers });
  }
}
