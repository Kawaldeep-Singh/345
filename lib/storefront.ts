import { fulfilment, seller, stock } from "@/content/seller";
import { TEST_PRICE_ONLY } from "@/lib/config";
import { getStoreSettings } from "@/lib/store-settings";
import type { StoreConfig, StorefrontOffer } from "@/lib/store";

const QUANTITY_OFFER_ENDS_AT = "2026-12-14T18:41:21.000Z";
const QUANTITY_OFFER_PRICES = [
  { quantity: 1, totalPricePaise: 114900 },
  { quantity: 2, totalPricePaise: 199900 },
  { quantity: 3, totalPricePaise: 279900 },
];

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
  const keyId = process.env.RAZORPAY_KEY_ID?.trim().replace(/^["']|["']$/g, "") || "";
  const livePriceAllowed = !TEST_PRICE_ONLY || keyId.startsWith("rzp_test_");
  const validKeyMode = keyId.startsWith("rzp_test_") || keyId.startsWith("rzp_live_");
  const testKeyAllowed = livePriceAllowed && validKeyMode;
  const configuredPricePaise = Number.isSafeInteger(settings.unitPricePaise) && (settings.unitPricePaise ?? 0) > 0 && testKeyAllowed
    ? settings.unitPricePaise
    : null;
  const shippingPaise = Number.isSafeInteger(settings.shippingPaise) && settings.shippingPaise >= 0 ? settings.shippingPaise : null;
  const endMs = typeof settings.discountEndsAt === "string" ? Date.parse(settings.discountEndsAt) : Number.NaN;
  const configuredCompareAt = Number.isSafeInteger(settings.compareAtPaise) && (settings.compareAtPaise ?? 0) > 0
    ? settings.compareAtPaise
    : null;
  const hasConfiguredDiscount = configuredPricePaise !== null && configuredCompareAt !== null && configuredCompareAt > configuredPricePaise;
  const discountActive = hasConfiguredDiscount && Number.isFinite(endMs) && endMs > Date.now();
  const discountExpired = hasConfiguredDiscount && Number.isFinite(endMs) && endMs <= Date.now();
  const quantityOfferEndMs = Date.parse(QUANTITY_OFFER_ENDS_AT);
  const quantityOfferActive = Number.isFinite(quantityOfferEndMs) && quantityOfferEndMs > Date.now();
  const unitPricePaise = quantityOfferActive ? QUANTITY_OFFER_PRICES[0].totalPricePaise : discountExpired ? configuredCompareAt : configuredPricePaise;
  const compareAtPaise = quantityOfferActive ? null : discountActive ? configuredCompareAt : null;

  return {
    unitPricePaise,
    compareAtPaise,
    discountEndsAt: discountActive ? new Date(endMs).toISOString() : null,
    quantityPrices: quantityOfferActive ? QUANTITY_OFFER_PRICES : [],
    quantityOfferEndsAt: quantityOfferActive ? new Date(quantityOfferEndMs).toISOString() : null,
    shippingPaise,
    razorpayEnabled: storefrontLive && (localRazorpayTest || settings.razorpayEnabled) && testKeyAllowed && Boolean(keyId && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET),
    currency: settings.currency,
  };
}

export async function getStorefrontOffer() {
  return toStorefrontOffer(await getStoreSettings());
}
