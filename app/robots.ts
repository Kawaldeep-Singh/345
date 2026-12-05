import type { MetadataRoute } from "next";
import { indexStorefront, siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    ...(indexStorefront && { sitemap: new URL("/sitemap.xml", siteUrl).href }),
  };
}
