import { NextResponse } from "next/server";
import { getStoreSettings } from "@/lib/store-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getStoreSettings(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Store setup is not complete. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
