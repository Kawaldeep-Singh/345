import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { seller, stock } from "@/content/seller";
import { ADMIN_COOKIE, isAdminSession } from "@/lib/admin-auth";
import { missingLaunchDetails, storefrontLive } from "@/lib/storefront";
import AdminDashboard from "./dashboard";

export const metadata: Metadata = { title: `Store admin | ${seller.name}`, robots: { index: false, follow: false } };

export default async function AdminPage() {
  const cookieStore = await cookies();
  if (!isAdminSession(cookieStore.get(ADMIN_COOKIE)?.value)) redirect("/admin/login");
  const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET);
  return <AdminDashboard live={storefrontLive} pendingDetails={missingLaunchDetails} verifiedMrp={stock.mrpPaise} razorpayConfigured={razorpayConfigured} />;
}
