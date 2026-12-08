import type { ObjectId } from "mongodb";

export const STORE_CONFIG_ID = "primary";
export const PRODUCT_NAME = "Dr. Althea 345 Relief Cream";
export const ORDER_STATUSES = ["received", "packed", "dispatched", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type StoreConfig = {
  _id?: string;
  productName: string;
  unitPricePaise: number | null;
  compareAtPaise: number | null;
  discountEndsAt?: string | null;
  shippingPaise: number;
  stockQuantity?: number;
  currency: "INR";
  razorpayEnabled: boolean;
  updatedAt?: Date | string;
};

export type StorefrontOffer = {
  unitPricePaise: number | null;
  compareAtPaise: number | null;
  discountEndsAt: string | null;
  quantityPrices: { quantity: number; totalPricePaise: number }[];
  quantityOfferEndsAt: string | null;
  shippingPaise: number | null;
  razorpayEnabled: boolean;
  currency: "INR";
};

export type OrderRecord = {
  _id?: ObjectId;
  orderNumber: string;
  orderNumberVersion?: 2;
  customer: { name: string; email: string; phone: string };
  address: { line1: string; line2: string; city: string; state: string; postalCode: string; country: string; note: string };
  quantity: number;
  unitPricePaise: number;
  compareAtPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  currency: "INR";
  paymentMethod: "cod" | "razorpay";
  paymentStatus?: "pending" | "paid" | "failed";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  metaAttribution?: {
    clientIpAddress?: string;
    clientUserAgent?: string;
    fbp?: string;
    fbc?: string;
  };
  metaPurchaseEventSentAt?: Date;
  metaPurchaseEventLeaseId?: string;
  metaPurchaseEventLeaseUntil?: Date;
  metaPurchaseEventAttempts?: number;
  status: OrderStatus;
  deletedAt?: Date | string | null;
  createdAt: Date;
  updatedAt: Date;
};

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  _id: STORE_CONFIG_ID,
  productName: PRODUCT_NAME,
  unitPricePaise: null,
  compareAtPaise: null,
  discountEndsAt: null,
  shippingPaise: 0,
  currency: "INR",
  razorpayEnabled: false,
};

export function formatMoney(paise: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(paise / 100);
}

export function getQuantityTotalPrice(
  unitPricePaise: number | null,
  quantity: number,
  quantityPrices: StorefrontOffer["quantityPrices"] = [],
) {
  const tierPrice = quantityPrices.find(option => option.quantity === quantity)?.totalPricePaise;
  if (Number.isSafeInteger(tierPrice) && tierPrice! > 0) return tierPrice!;
  return unitPricePaise === null ? null : unitPricePaise * quantity;
}

