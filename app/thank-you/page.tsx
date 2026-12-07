import Link from "next/link";
import Image from "next/image";
import { seller } from "@/content/seller";
import StoreFooter from "../store-footer";
import ThankYouDetails from "./thank-you-details";
import "./thank-you.css";

export const metadata = { title: `Thank you | ${seller.name}`, robots: { index: false, follow: false } };

export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ order?: string | string[] }> }) {
  const raw = (await searchParams).order;
  const orderNumber = typeof raw === "string" && /^(?:\d{10}|DA345-\d{6}-\d{5})$/.test(raw) ? raw : "";
  return <main className="thank-you-page"><header><Link href="/" className="soothe-checkout-logo" aria-label="Soothe Studio home"><Image src="/brand/soothe-studio-logo.png" alt="Soothe Studio · Beauty, Care, You" width={112} height={75}/></Link></header><ThankYouDetails orderNumber={orderNumber} supportEmail={seller.supportEmail} supportPhone={seller.supportPhone} /><StoreFooter /></main>;
}
