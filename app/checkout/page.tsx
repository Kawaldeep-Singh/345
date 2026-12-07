import Link from "next/link";
import Image from "next/image";
import { policyLinks, seller } from "@/content/seller";
import { parseQuantity } from "@/lib/quantity";
import { getStorefrontOffer } from "@/lib/storefront";
import CheckoutForm from "./checkout-form";
import "./checkout.css";

export const dynamic = "force-dynamic";
export const metadata = { title: `Checkout | ${seller.name}`, robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ quantity?: string | string[] }> }) {
  const quantity = parseQuantity((await searchParams).quantity);
  const keyId = process.env.RAZORPAY_KEY_ID?.trim().replace(/^['"]|['"]$/g, "") || "";
  const offer = await getStorefrontOffer().catch(() => ({ unitPricePaise: null, compareAtPaise: null, discountEndsAt: null, quantityPrices: [], quantityOfferEndsAt: null, shippingPaise: null, razorpayEnabled: false, currency: "INR" as const }));
  const enabled = Boolean(keyId && process.env.RAZORPAY_KEY_SECRET && offer?.razorpayEnabled);

  return <main className="checkout-rebuild">
    <header className="site-nav v2-nav soothe-header checkout-nav">
      <Link className="soothe-logo-link" href="/" aria-label="Soothe Studio home"><Image src="/brand/soothe-studio-logo.png" alt="Soothe Studio · Beauty, Care, You" width={132} height={88} priority /></Link>
      <nav className="desktop-nav" aria-label="Main navigation"><Link href="/#product-gallery-image">Product</Link><Link href="/#ingredients">Ingredients</Link><Link href="/#ritual">Routine</Link><Link href="/#faq">FAQ</Link><Link href={`mailto:${seller.supportEmail}`}>Contact</Link></nav>
      <span className="checkout-secure-label">Secure checkout</span><Link className="nav-buy" href="/">Back to store</Link>
    </header>
    <div className="checkout-rebuild-container">
      <div className="checkout-rebuild-title"><div><p>SOOTHE STUDIO · BEAUTY • CARE • YOU</p><h1>Complete your order</h1></div><span>Sold and fulfilled by {seller.name}, an independent retailer.</span></div>
      <CheckoutForm initialQuantity={quantity} enabled={enabled} offer={{ unitPricePaise: offer.unitPricePaise ?? 0, quantityPrices: offer.quantityPrices, shippingPaise: offer.shippingPaise ?? 0 }} />
      <footer className="checkout-rebuild-policies"><nav aria-label="Checkout policies">
        {policyLinks.map(({ slug, label }) => <Link key={slug} href={`/policies/${slug}`}>{label}</Link>)}
      </nav><small>© {new Date().getFullYear()} Soothe Studio</small></footer>
    </div>
  </main>;
}
