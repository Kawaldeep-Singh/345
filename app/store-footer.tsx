import Link from "next/link";
import Image from "next/image";
import { policyLinks, seller } from "@/content/seller";

export default function StoreFooter() {
  return (
    <footer className="site-footer v2-footer">
      <div className="v2-footer-promises" aria-label="Store information">
        <Link href="/policies/shipping"><strong>Delivery</strong><span>Current estimate and shipping terms</span></Link>
        <Link href="/policies/returns"><strong>Returns</strong><span>Read the return and refund policy</span></Link>
        <Link href="/policies/contact"><strong>Support</strong><span>Get help with your order</span></Link>
      </div>
      <div>
        <Link className="soothe-footer-logo" href="/" aria-label={`${seller.name} home`}><Image src="/brand/soothe-studio-logo.png" alt="Soothe Studio · Beauty, Care, You" width={150} height={100} /></Link>
        <p>Soothe Studio is an independent retailer of Dr. Althea products.</p>
      </div>
      <address>
        {seller.legalName && <strong>{seller.legalName}</strong>}
        {seller.businessAddress && <span>{seller.businessAddress}</span>}
        {seller.supportEmail && <a href={`mailto:${seller.supportEmail}`}>{seller.supportEmail}</a>}
        {seller.supportPhone && <a href={`tel:${seller.supportPhone.replace(/[^+\d]/g, "")}`}>{seller.supportPhone}</a>}
      </address>
      <nav aria-label="Store policies" className="v2-policy-links">
        {policyLinks.map(({ slug, label }) => <Link key={slug} href={`/policies/${slug}`}>{label}</Link>)}
      </nav>
      <small>© {new Date().getFullYear()} {seller.name}.</small>
    </footer>
  );
}
