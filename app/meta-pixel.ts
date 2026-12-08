"use client";

import { PRODUCT_CONTENT_ID } from "@/lib/meta-config";

type MetaPixelParams = {
  content_ids?: string[];
  content_type?: "product";
  value?: number;
  currency?: "INR";
  num_items?: number;
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackMetaPixel(event: string, params?: MetaPixelParams) {
  window.fbq?.("track", event, params);
}

export function trackMetaPurchase(params: MetaPixelParams, eventId: string) {
  window.fbq?.("track", "Purchase", params, { eventID: eventId });
}

export { PRODUCT_CONTENT_ID };
