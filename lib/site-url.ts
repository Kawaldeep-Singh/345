import { storefrontLive } from "@/lib/storefront";

const explicitUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
const productionUrl = explicitUrl || (vercelDomain ? `https://${vercelDomain}` : undefined);

export const siteUrl = new URL(productionUrl || "http://127.0.0.1:3001");

if (productionUrl && (
  siteUrl.protocol !== "https:" ||
  siteUrl.pathname !== "/" ||
  siteUrl.search ||
  siteUrl.hash ||
  siteUrl.username ||
  siteUrl.password
)) {
  throw new Error("NEXT_PUBLIC_SITE_URL must be the HTTPS origin of the storefront, such as https://shop.example.com");
}

export const indexStorefront = storefrontLive && Boolean(productionUrl) &&
  process.env.NODE_ENV === "production" &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");
