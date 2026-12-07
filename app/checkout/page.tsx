import Link from "next/link";
import { policyLinks, previewPricePaise, seller } from "@/content/seller";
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
        <div className="checkout-title-row"><p className="eyebrow">{seller.name}</p><span aria-hidden="true">·</span><h1>{storefrontLive ? "Complete your order" : "Checkout preview"}</h1></div>
        <p className="checkout-intro">Sold and fulfilled by {seller.legalName || seller.name}.</p>
        {!storefrontLive ? <CheckoutPreview key={initialQuantity} initialQuantity={initialQuantity} unitPricePaise={offer?.unitPricePaise ?? previewPricePaise} /> : offer?.razorpayEnabled
          ? <CheckoutForm key={initialQuantity} offer={offer} initialQuantity={initialQuantity} />
          : <p className="setup-note">Razorpay checkout is being configured. <Link className="text-link" href="/policies/contact">Contact the store</Link></p>}
        <nav aria-label="Checkout policies" className="v2-order-policies">
          {policyLinks.map(({ slug, label }) => <Link key={slug} className="text-link" href={`/policies/${slug}`}>{label}</Link>)}
        </nav>
      </section>
    </div>
    <StoreFooter />
  </main>;
}
