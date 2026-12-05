import Link from "next/link";
import AdminLogin from "./form";

export const metadata = { title: "Admin sign in | Dr. Althea", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return <main className="admin-login-page"><Link href="/" className="wordmark">DR. ALTHEA</Link><div className="admin-login-card"><p className="eyebrow">STORE MANAGEMENT</p><h1>Welcome<br /><em>back.</em></h1><p>Sign in to manage orders and checkout settings.</p><AdminLogin /></div><Link href="/" className="admin-home-link">Return to storefront</Link></main>;
}
