import type { Metadata } from "next";
import { indexStorefront, siteUrl } from "@/lib/site-url";
import { PRODUCT_NAME } from "@/lib/store";
import { getStoreSettings } from "@/lib/store-settings";
import SiteExperience from "./site-experience";

export const dynamic = "force-dynamic";

const productTitle = `${PRODUCT_NAME} 50 ml`;
const description = "Shop Dr. Althea 345 Relief Cream 50 ml, a lightweight Korean gel-cream moisturiser with niacinamide, panthenol and ceramide NP for daily hydration.";
const shareImage = {
  url: "/images/og-345-relief-cream.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "Dr. Althea 345 Relief Cream 50 ml tube on a warm stone tray",
};

export const metadata: Metadata = {
  title: productTitle,
  description,
  alternates: { canonical: "/" },
  robots: indexStorefront ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Dr. Althea 345 Relief Cream",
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
  const settings = await getStoreSettings().catch(() => null);
  const unitPricePaise = settings?.unitPricePaise;
  const hasPrice = typeof unitPricePaise === "number" && Number.isSafeInteger(unitPricePaise) && unitPricePaise > 0;
  const storePrice = hasPrice ? { unitPricePaise, compareAtPaise: settings?.compareAtPaise ?? null } : null;
  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": new URL("/#product", siteUrl).href,
    url: siteUrl.href,
    name: productTitle,
    brand: { "@type": "Brand", name: "Dr. Althea" },
    image: ["/images/pack.png", "/images/intro-cream-still-life.webp"].map(path => new URL(path, siteUrl).href),
    description,
    ...(hasPrice && settings?.codEnabled && {
      offers: {
        "@type": "Offer",
        url: siteUrl.href,
        price: (unitPricePaise / 100).toFixed(2),
        priceCurrency: settings.currency,
      },
    }),
  };

  return (
    <div className="storefront-page min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(product).replace(/</g, "\\u003c") }} />
      <SiteExperience storePrice={storePrice} />
    </div>
  );
}
