import type { Metadata } from "next";
import AdminDashboard from "./dashboard";

export const metadata: Metadata = { title: "Store admin | Dr. Althea", robots: { index: false, follow: false } };

export default function AdminPage() { return <AdminDashboard />; }
