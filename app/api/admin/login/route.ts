import { NextResponse } from "next/server";
import { isSameOrigin, setAdminSession, verifyAdminCredentials } from "@/lib/admin-auth";
import { readJson } from "@/lib/request-json";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    if (await rateLimit(request, "admin-login", 8, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, { status: 429, headers: { "Cache-Control": "no-store" } });
    }
    const parsedBody = await readJson(request, 2048);
    if (!parsedBody.ok) return NextResponse.json({ error: "Invalid sign-in request." }, { status: parsedBody.status });
    const body = parsedBody.value;
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    const { email, password } = body as Record<string, unknown>;
    if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 256 || !verifyAdminCredentials(email, password)) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    setAdminSession(response, email.trim().toLowerCase());
    return response;
  } catch (error) {
    const message = error instanceof Error && error.message.includes("not configured") ? "Admin login is not configured on the server." : "Unable to sign in.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
