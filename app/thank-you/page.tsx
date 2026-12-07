import Link from "next/link";
import { seller } from "@/content/seller";
import StoreFooter from "../store-footer";
import ThankYouDetails from "./thank-you-details";
import "./thank-you.css";

export const metadata = { title: `Thank you | ${seller.name}`, robots: { index: false, follow: false } };

export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ order?: string | string[] }> }) {
  const raw = (await searchParams).order;
  const orderNumber = typeof raw === "string" && /^DA345-\d{6}-\d{5}$/.test(raw) ? raw : "";
  return <main className="thank-you-page"><header><Link href="/" className="wordmark">{seller.name}</Link></header><ThankYouDetails orderNumber={orderNumber} supportEmail={seller.supportEmail} supportPhone={seller.supportPhone} /><StoreFooter /></main>;
}
