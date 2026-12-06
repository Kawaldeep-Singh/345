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

const localRazorpayTest = process.env.NODE_ENV !== "production" &&
  process.env.RAZORPAY_LOCAL_TEST === "true" &&
  Boolean(process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_"));

// Profile completeness is shown in admin; the explicit deployment flag controls checkout.
export const storefrontLive = localRazorpayTest || (process.env.STOREFRONT_LIVE?.trim() === "true" &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production"));

export function toStorefrontOffer(settings: StoreConfig): StorefrontOffer {
  const price = localRazorpayTest ? 100 : settings.unitPricePaise;
  const mrp = stock.mrpPaise;
  const unitPricePaise = price !== null && Number.isSafeInteger(price) && price > 0 && (localRazorpayTest || mrp === null || price <= mrp)
    ? price
    : null;
  const shippingPaise = localRazorpayTest ? 0 : Number.isSafeInteger(settings.shippingPaise) && settings.shippingPaise >= 0
    ? settings.shippingPaise
    : null;
  const compareAtPaise = !localRazorpayTest && unitPricePaise !== null && mrp !== null && settings.compareAtPaise === mrp && mrp > unitPricePaise ? mrp : null;

  return {
    unitPricePaise,
    compareAtPaise,
    shippingPaise,
    razorpayEnabled: storefrontLive && (localRazorpayTest || settings.razorpayEnabled) && Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET) && unitPricePaise !== null && shippingPaise !== null,
    currency: settings.currency,
  };
}

export async function getStorefrontOffer() {
  return toStorefrontOffer(await getStoreSettings());
}
