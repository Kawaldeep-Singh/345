import type { Metadata } from "next";
import { previewPhoto, stock } from "@/content/seller";
import { indexStorefront, siteUrl } from "@/lib/site-url";
import { PRODUCT_NAME } from "@/lib/store";
import { getStorefrontOffer, storefrontLive } from "@/lib/storefront";
import SiteExperience from "./site-experience";
import StoreFooter from "./store-footer";
import { faqs } from "@/content/brand-data";

export const dynamic = "force-dynamic";

const productTitle = "Dr. Althea 345 Relief Cream 50ml | Soothe Studio";
const description = "Shop Dr. Althea 345 Relief Cream 50 ml at Soothe Studio. A lightweight daily gel-cream for comfortable-feeling skin.";
const shareImage = {
  url: "/images/pack.png",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: "Dr. Althea 345 Relief Cream 50 ml packshot",
};

export const metadata: Metadata = {
  title: productTitle,
  description,
  alternates: { canonical: "/" },
  robots: indexStorefront ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Soothe Studio",
    locale: "en_IN",
    title: productTitle,
    description,
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: productTitle,
    description,
    images: [shareImage],
  },
};

export default async function Home() {
  const offer = await getStorefrontOffer().catch(() => null);
  const unitPricePaise = offer?.unitPricePaise ?? null;
  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": new URL("/#product", siteUrl).href,
    url: siteUrl.href,
    name: `${PRODUCT_NAME} 50 ml`,
    brand: { "@type": "Brand", name: "Dr. Althea" },
    image: [new URL("/images/pack.png", siteUrl).href],
    description,
    ...(unitPricePaise !== null && offer?.razorpayEnabled ? { offers: {
        "@type": "Offer",
        url: siteUrl.href,
        price: (unitPricePaise / 100).toFixed(2),
        priceCurrency: "INR",
        seller: { "@type": "Organization", name: "Soothe Studio", url: siteUrl.href },
    } } : {}),
  };
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Soothe Studio",
    url: siteUrl.href,
    description: "Independent retailer of Dr. Althea products.",
  };

  return (
    <div className="storefront-page min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": [organization, product, { "@type": "FAQPage", mainEntity: faqs.map(item => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) }] }).replace(/</g, "\\u003c") }} />
      <SiteExperience offer={offer} preview={!storefrontLive} />
      <StoreFooter />
    </div>
  );
}
