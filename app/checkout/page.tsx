import Link from "next/link";
import Image from "next/image";
import { policyLinks, previewPhoto, previewPricePaise, seller, stock } from "@/content/seller";
import { PRODUCT_NAME } from "@/lib/store";
import { parseQuantity } from "@/lib/quantity";
import { getStorefrontOffer, storefrontLive } from "@/lib/storefront";
import StoreFooter from "../store-footer";
import CheckoutForm from "./checkout-form";
import CheckoutPreview from "./checkout-preview";

export const dynamic = "force-dynamic";
export const metadata = { title: `Checkout | ${seller.name}`, robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: {
  searchParams: Promise<{ quantity?: string | string[] }>;
}) {
  const initialQuantity = parseQuantity((await searchParams).quantity);
  const offer = await getStorefrontOffer().catch(() => null);

  return <main className="checkout-page">
    <header className="checkout-top"><Link href="/" className="wordmark">{seller.name}</Link><span>{storefrontLive ? "Checkout" : "Store preview"}</span><Link href="/" className="checkout-back">Back to store</Link></header>
    <div className="checkout-layout">
      <section className="checkout-main">
        <p className="eyebrow">{seller.name}</p><h1>{storefrontLive ? "Checkout" : "Checkout preview"}</h1>
        <p className="checkout-intro">Sold and fulfilled by {seller.legalName || seller.name}, an independent retailer.</p>
        {!storefrontLive ? <CheckoutPreview key={initialQuantity} initialQuantity={initialQuantity} unitPricePaise={offer?.unitPricePaise ?? previewPricePaise} /> : offer?.razorpayEnabled
          ? <CheckoutForm key={initialQuantity} offer={offer} initialQuantity={initialQuantity} />
          : <p className="setup-note">Razorpay checkout is being configured. <Link className="text-link" href="/policies/contact">Contact the store</Link></p>}
        <nav aria-label="Checkout policies" className="v2-order-policies">
          {policyLinks.map(({ slug, label }) => <Link key={slug} className="text-link" href={`/policies/${slug}`}>{label}</Link>)}
        </nav>
      </section>
      <aside className="checkout-summary">
        <div className="summary-photo"><Image src={stock.frontPhoto || previewPhoto} alt={`${PRODUCT_NAME} 50 ml`} fill sizes="(max-width: 850px) 100vw, 34vw" /></div>
        <p className="summary-kicker">Dr. Althea</p><h2>345 Relief Cream</h2><p className="summary-size">50 ml · Lightweight gel cream</p>
        <div className="summary-note">{stock.frontPhoto ? "Product pack" : "Reference image · Stock photos pending"}</div>
        <Link href="/#product-details" className="text-link">Product details</Link>
      </aside>
    </div>
    <StoreFooter />
  </main>;
}
