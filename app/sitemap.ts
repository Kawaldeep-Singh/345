import type { MetadataRoute } from "next";
import { policyLinks } from "@/content/seller";
import { indexStorefront, siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!indexStorefront) return [];
  return [
    { url: siteUrl.href },
    { url: new URL("/product/dr-althea-345-relief-cream", siteUrl).href },
    ...policyLinks.map(({ slug }) => ({ url: new URL(`/policies/${slug}`, siteUrl).href })),
  ];
}
