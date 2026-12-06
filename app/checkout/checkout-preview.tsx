"use client";

import { useState } from "react";
import { previewPricePaise } from "@/content/seller";
import { formatMoney } from "@/lib/store";

export default function CheckoutPreview({ initialQuantity }: { initialQuantity: number }) {
  const [quantity, setQuantity] = useState(initialQuantity);

  return (
    <div className="v2-preview-checkout">
      <p className="setup-note">This is a store preview. You can try the quantity selector. Orders will open once the seller and stock details are confirmed.</p>
      <div className="checkout-form">
        <div className="form-grid">
          <label className="quantity-label full">Quantity
            <select value={quantity} onChange={event => setQuantity(Number(event.target.value))}>
              {[1, 2, 3, 4, 5].map(count => <option key={count} value={count}>{count} {count === 1 ? "tube" : "tubes"}</option>)}
            </select>
          </label>
        </div>
        <div className="price-breakdown" aria-live="polite">
          <div><span>Preview price per tube</span><strong>{formatMoney(previewPricePaise)}</strong></div>
          <div><span>Shipping</span><span>Pending confirmation</span></div>
          <div className="price-grand-total"><span>Subtotal · {quantity} × {formatMoney(previewPricePaise)}</span><strong>{formatMoney(previewPricePaise * quantity)}</strong></div>
        </div>
        <div className="payment-choice"><div><strong>Razorpay online checkout</strong><p>UPI, cards and other enabled payment methods.</p></div><span className="payment-badge">ONLINE</span></div>
      </div>
    </div>
  );
}
