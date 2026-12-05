import { NextResponse } from "next/server";
import { isSameOrigin, setAdminSession, verifyAdminCredentials } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    const { email, password } = await request.json();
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
