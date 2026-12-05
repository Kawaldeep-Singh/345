import { formatMoney } from "@/lib/store";

export default function ProductPrice({ price, compareAt, preview }: {
  price: number | null;
  compareAt: number | null;
  preview: boolean;
}) {
  if (price === null) return null;
  const showDiscount = compareAt !== null && compareAt > price;

  return (
    <div className="hero-price">
      <span className="hero-price-caption">{preview ? "Preview price" : "Price per 50 ml tube"}</span>
      <div className="hero-price-line">
        <strong>{formatMoney(price)}</strong>
        {showDiscount && <>
          <del aria-label={`Printed MRP ${formatMoney(compareAt)}`}>{formatMoney(compareAt)}</del>
          <span className="hero-price-discount">{Math.round((1 - price / compareAt) * 100)}% off</span>
        </>}
      </div>
    </div>
  );
}
