"use client";

type MetaPixelParams = {
  content_ids?: string[];
  content_type?: "product";
  value?: number;
  currency?: "INR";
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

export function trackMetaPixel(event: string, params?: MetaPixelParams) {
  window.fbq?.("track", event, params);
}

export const PRODUCT_CONTENT_ID = "345-relief-cream";
