import Link from "next/link";
import { policyLinks, seller } from "@/content/seller";

export default function StoreFooter() {
  return (
    <footer className="site-footer v2-footer">
      <div>
        <Link className="wordmark" href="/">{seller.name}</Link>
        <p>Independent skincare retailer</p>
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
      <small>© {new Date().getFullYear()} {seller.legalName || seller.name}.</small>
    </footer>
  );
}
