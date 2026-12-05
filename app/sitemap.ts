import type { MetadataRoute } from "next";
import { indexStorefront, siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  return indexStorefront ? [{ url: siteUrl.href }] : [];
}
