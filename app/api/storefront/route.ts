import { NextResponse } from "next/server";
import { DEFAULT_STORE_CONFIG } from "@/lib/store";
import { getStorefrontOffer, storefrontLive, toStorefrontOffer } from "@/lib/storefront";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const offer = storefrontLive ? await getStorefrontOffer() : toStorefrontOffer(DEFAULT_STORE_CONFIG);
    return NextResponse.json(offer, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Store setup is not complete. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
