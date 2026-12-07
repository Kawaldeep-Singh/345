import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/store";

export default function ProductPrice({ price, compareAt, discountEndsAt, preview }: {
  price: number | null;
  compareAt: number | null;
  discountEndsAt?: string | null;
  preview: boolean;
}) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const endMs = discountEndsAt ? Date.parse(discountEndsAt) : Number.NaN;

  useEffect(() => {
    if (!Number.isFinite(endMs) || compareAt === null || price === null || compareAt <= price) {
      setRemainingMs(null);
      return;
    }
    const update = () => setRemainingMs(Math.max(0, endMs - Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [compareAt, endMs, price]);

  if (price === null) return null;
  const hasDiscount = compareAt !== null && compareAt > price && Number.isFinite(endMs);
  const showDiscount = hasDiscount && remainingMs !== 0;
  const displayPrice = hasDiscount && remainingMs === 0 ? compareAt : price;
  const secondsLeft = remainingMs === null ? null : Math.floor(remainingMs / 1000);
  const countdown = secondsLeft === null ? "" : [
    Math.floor(secondsLeft / 86400),
    Math.floor((secondsLeft % 86400) / 3600),
    Math.floor((secondsLeft % 3600) / 60),
    secondsLeft % 60,
  ].map((part, index) => index === 0 ? String(part) : String(part).padStart(2, "0")).join(":");

  return (
    <div className="hero-price">
      <span className="hero-price-caption">{preview ? "Preview price" : "Price per 50 ml tube"}</span>
      <div className="hero-price-line">
        <strong>{formatMoney(displayPrice)}</strong>
        {showDiscount && <>
          <del aria-label={`Printed MRP ${formatMoney(compareAt)}`}>{formatMoney(compareAt)}</del>
          <span className="hero-price-discount">{Math.round((1 - price / compareAt) * 100)}% off</span>
        </>}
      </div>
      {showDiscount && remainingMs !== null && <p className="hero-price-countdown" role="timer" aria-live="off">Offer ends in <strong>{countdown}</strong></p>}
    </div>
  );
}
