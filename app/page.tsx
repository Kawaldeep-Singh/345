import type { Metadata } from "next";
import { previewPhoto, seller, stock } from "@/content/seller";
import { indexStorefront, siteUrl } from "@/lib/site-url";
import { PRODUCT_NAME } from "@/lib/store";
import { getStorefrontOffer, storefrontLive } from "@/lib/storefront";
import SiteExperience from "./site-experience";
import StoreFooter from "./store-footer";

export const dynamic = "force-dynamic";

const productTitle = `${PRODUCT_NAME} 50 ml | ${seller.name}`;
const description = `Explore Dr. Althea 345 Relief Cream 50 ml at ${seller.name}, an independent skincare retailer. See product details and cash on delivery information.`;
const shareImage = {
  url: "/share-card",
  width: 1200,
  height: 630,
  type: "image/png",
  alt: `${seller.name} storefront for Dr. Althea 345 Relief Cream 50 ml`,
};

export const metadata: Metadata = {
  title: productTitle,
  description,
  alternates: { canonical: "/" },
  robots: indexStorefront ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: false },
  openGraph: {
    type: "website",
    url: "/",
    siteName: seller.name,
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
  const offer = storefrontLive ? await getStorefrontOffer().catch(() => null) : null;
  const unitPricePaise = offer?.unitPricePaise ?? null;
  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": new URL("/#product", siteUrl).href,
    url: siteUrl.href,
    name: `${PRODUCT_NAME} 50 ml`,
    brand: { "@type": "Brand", name: "Dr. Althea" },
    image: [stock.frontPhoto || previewPhoto, stock.backPhoto].filter(Boolean).map(path => new URL(path, siteUrl).href),
    description,
    ...(unitPricePaise !== null && offer?.codEnabled && {
      offers: {
        "@type": "Offer",
        url: siteUrl.href,
        price: (unitPricePaise / 100).toFixed(2),
        priceCurrency: offer.currency,
        seller: { "@type": "Organization", name: seller.legalName, url: siteUrl.href },
      },
    }),
  };

  return (
    <div className="storefront-page min-h-screen">
      {storefrontLive && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(product).replace(/</g, "\\u003c") }} />}
      <SiteExperience offer={offer} preview={!storefrontLive} />
      <StoreFooter />
    </div>
  );
}
