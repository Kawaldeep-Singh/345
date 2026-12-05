import SiteExperience from "./site-experience";
import { faqs } from "@/content/brand-data";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://dr-althea-345-relief-cream.speckledcardinal256.chatgpt.site";
const productJsonLd = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Dr. Althea 345 Relief Cream",
  brand: { "@type": "Brand", name: "Dr. Althea" },
  image: `${siteUrl}/images/pack.png`,
  description: "A lightweight gel-cream moisturizer for calm, comfortable, balanced-looking skin.",
  sku: "TODO: confirm official SKU",
  // TODO: Add an Offer after an authorised store URL and price have been supplied.
};
const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };

export default function Home() {
  return <div className="min-h-screen">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
    <SiteExperience />
  </div>;
}
