import { fulfilment, seller, stock } from "@/content/seller";
import { getStoreSettings } from "@/lib/store-settings";
import type { StoreConfig, StorefrontOffer } from "@/lib/store";

export const missingLaunchDetails = [
  ...Object.entries(seller).filter(([, value]) => !value.trim()).map(([key]) => `seller.${key}`),
  ...Object.entries(stock).filter(([key, value]) => key !== "mrpPaise" && !value).map(([key]) => `stock.${key}`),
  ...Object.entries(fulfilment).filter(([, value]) => !value.trim()).map(([key]) => `fulfilment.${key}`),
];

if (stock.mrpPaise === null || !Number.isSafeInteger(stock.mrpPaise) || stock.mrpPaise < 1) {
  missingLaunchDetails.push("stock.mrpPaise");
}

export const storefrontLive = process.env.STOREFRONT_LIVE === "true" &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production") &&
  missingLaunchDetails.length === 0;

export function toStorefrontOffer(settings: StoreConfig): StorefrontOffer {
  const price = settings.unitPricePaise;
  const mrp = stock.mrpPaise;
  const unitPricePaise = price !== null && Number.isSafeInteger(price) && price > 0 && (mrp === null || price <= mrp)
    ? price
    : null;
  const shippingPaise = Number.isSafeInteger(settings.shippingPaise) && settings.shippingPaise >= 0
    ? settings.shippingPaise
    : null;
  const compareAtPaise = unitPricePaise !== null && mrp !== null && settings.compareAtPaise === mrp && mrp > unitPricePaise ? mrp : null;

  return {
    unitPricePaise,
    compareAtPaise,
    shippingPaise,
    codEnabled: storefrontLive && settings.codEnabled && unitPricePaise !== null && shippingPaise !== null,
    currency: settings.currency,
  };
}

export async function getStorefrontOffer() {
  return toStorefrontOffer(await getStoreSettings());
}
