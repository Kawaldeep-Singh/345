"use client";

import Link from "next/link";
import Script from "next/script";
import { type FormEvent, useState } from "react";
import { seller } from "@/content/seller";
import { formatMoney, type StorefrontOffer } from "@/lib/store";

type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayOptions = {
  key: string; amount: number; currency: string; name: string; description: string; order_id: string;
  prefill: { name: string; email: string; contact: string };
  handler: (response: RazorpaySuccess) => void | Promise<void>;
  modal: { ondismiss: () => void };
  theme: { color: string };
};
type RazorpayInstance = { open: () => void; on: (event: "payment.failed", handler: (response: { error?: { description?: string } }) => void) => void };
declare global { interface Window { Razorpay?: new (options: RazorpayOptions) => RazorpayInstance } }

type FormFields = { name: string; email: string; phone: string; line1: string; line2: string; city: string; state: string; postalCode: string; country: string; note: string; quantity: number; consent: boolean; website: string };
const initial: FormFields = { name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "India", note: "", quantity: 1, consent: false, website: "" };

export default function CheckoutForm({ offer, initialQuantity }: { offer: StorefrontOffer; initialQuantity: number }) {
  const [fields, setFields] = useState({ ...initial, quantity: initialQuantity });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState<{ orderNumber: string; totalPaise: number; discountPaise: number; currency: string; paid: boolean } | null>(null);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const { unitPricePaise, compareAtPaise, shippingPaise } = offer;
  if (!offer.razorpayEnabled || unitPricePaise === null || shippingPaise === null) return null;

  const set = (key: keyof FormFields, value: string | number | boolean) => setFields((prev) => ({ ...prev, [key]: value }));
  const subtotalPaise = unitPricePaise * fields.quantity;
  const totalPaise = subtotalPaise + shippingPaise;
  const savingsPaise = compareAtPaise === null ? 0 : (compareAtPaise - unitPricePaise) * fields.quantity;
  const discountPercent = compareAtPaise === null ? 0 : Math.round((1 - unitPricePaise / compareAtPaise) * 100);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const Razorpay = window.Razorpay;
      if (!Razorpay) throw new Error("Razorpay checkout is still loading. Please try again.");
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, expectedTotalPaise: totalPaise }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to start payment.");
      const razorpay = new Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: seller.name,
        description: `${fields.quantity} × Dr. Althea 345 Relief Cream 50 ml`,
        order_id: data.razorpayOrderId,
        prefill: { name: data.name, email: data.email, contact: data.phone },
        theme: { color: "#1f3a2a" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (payment) => {
          let paid = false;
          try {
            const verification = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderNumber: data.orderNumber, ...payment }),
            });
            const result = await verification.json();
            paid = verification.ok && result.ok === true;
          } catch { /* The signed webhook can still confirm payment if this request is interrupted. */ }
          setComplete({
            orderNumber: data.orderNumber,
            totalPaise,
            discountPaise: savingsPaise,
            currency: "INR",
            paid,
          });
          setBusy(false);
        },
      });
      razorpay.on("payment.failed", (result) => {
        setError(result.error?.description || "Payment was not completed. Please try again.");
        setBusy(false);
      });
      razorpay.open();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to start payment. Please try again."); setBusy(false); }
  }

  if (complete) return <div className="checkout-success" role="status"><span className="success-mark">{complete.paid ? "✓" : "…"}</span><p className="eyebrow">{complete.paid ? "PAYMENT CONFIRMED" : "PAYMENT CHECKING"}</p><h2>{complete.paid ? <>Thank you,<br /><em>{fields.name.split(" ")[0]}.</em></> : "We’re confirming your payment."}</h2><p>{complete.paid ? "Your order has been received and paid." : "Your order reference is saved. Razorpay is sending payment confirmation; we’ll update your order once it arrives."}</p><div className="success-order"><span>Order reference</span><strong>{complete.orderNumber}</strong></div><div className="success-order"><span>Total paid</span><strong>{formatMoney(complete.totalPaise, complete.currency)}</strong></div>{complete.discountPaise > 0 && <div className="success-order"><span>You saved</span><strong>{formatMoney(complete.discountPaise, complete.currency)}</strong></div>}<p className="checkout-fineprint">Need help? <Link className="text-link" href="/policies/contact">Contact the store</Link> with your order reference.</p><Link className="button button-dark" href="/">Back to home</Link></div>;

  return <><Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onLoad={() => setRazorpayReady(true)} onError={() => setError("Razorpay checkout could not load. Please refresh and try again.")} /><form className="checkout-form" onSubmit={submit}>
    <div className="checkout-offer">
      {compareAtPaise !== null && <div><span>Printed MRP</span><del>{formatMoney(compareAtPaise)}</del></div>}
      <div><span className="offer-current-price">{formatMoney(unitPricePaise)}</span><span className="offer-per-jar">per 50 ml tube</span>{discountPercent > 0 && <span className="offer-discount">{discountPercent}% off</span>}</div>
    </div>
    <div className="checkout-step"><span>01</span><div><h2>Contact details</h2><p>We’ll use these details if we need to reach you about delivery.</p></div></div>
    <div className="form-grid">
      <label className="full">Full name<input required maxLength={100} autoComplete="name" value={fields.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" /></label>
      <label>Email address<input required type="email" maxLength={254} autoComplete="email" value={fields.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" /></label>
      <label>Phone number<input required type="tel" maxLength={24} autoComplete="tel" value={fields.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91" /></label>
    </div>
    <div className="checkout-step checkout-step-address"><span>02</span><div><h2>Delivery address</h2><p>Where should we send your ritual?</p></div></div>
    <div className="form-grid">
      <label className="full">Address<input required maxLength={180} autoComplete="address-line1" value={fields.line1} onChange={(e) => set("line1", e.target.value)} placeholder="House number and street" /></label>
      <label className="full">Apartment, suite, etc. <span className="optional">Optional</span><input maxLength={180} autoComplete="address-line2" value={fields.line2} onChange={(e) => set("line2", e.target.value)} placeholder="Floor, apartment, landmark" /></label>
      <label>City<input required maxLength={100} autoComplete="address-level2" value={fields.city} onChange={(e) => set("city", e.target.value)} /></label>
      <label>State<input required maxLength={100} autoComplete="address-level1" value={fields.state} onChange={(e) => set("state", e.target.value)} /></label>
      <label>PIN code<input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={fields.postalCode} onChange={(e) => set("postalCode", e.target.value)} /></label>
      <label>Country<input readOnly autoComplete="country-name" value="India" /></label>
      <label className="full">Delivery note <span className="optional">Optional</span><textarea rows={3} maxLength={500} value={fields.note} onChange={(e) => set("note", e.target.value)} placeholder="Anything we should know?" /></label>
      <label className="full quantity-label">Quantity<select value={fields.quantity} onChange={(e) => set("quantity", Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? "tube" : "tubes"}</option>)}</select></label>
    </div>
    <div className="payment-choice"><span className="payment-radio" /><div><strong>Pay securely with Razorpay</strong><p>UPI, cards and other methods enabled for your Razorpay account.</p></div><span className="payment-badge">ONLINE</span></div>
    <label className="consent-check"><input type="checkbox" required checked={fields.consent} onChange={(e) => set("consent", e.target.checked)} /><span>I agree that my details may be used to process and deliver this order.</span></label>
    <p className="checkout-fineprint"><Link className="text-link" href="/policies/privacy">Read the privacy policy</Link></p>
    <input className="checkout-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" value={fields.website} onChange={(e) => set("website", e.target.value)} />
    {error && <p className="form-alert" role="alert">{error}</p>}
    <div className="place-order-row"><div className="price-breakdown">
      {compareAtPaise !== null && <div><span>MRP · {fields.quantity} × {formatMoney(compareAtPaise)}</span><del>{formatMoney(compareAtPaise * fields.quantity)}</del></div>}
      <div><span>Subtotal · {fields.quantity} × {formatMoney(unitPricePaise)}</span><strong>{formatMoney(subtotalPaise)}</strong></div>
      {savingsPaise > 0 && <div className="saving-row"><span>Discount{discountPercent > 0 ? ` · ${discountPercent}% off` : ""}</span><strong>−{formatMoney(savingsPaise)}</strong></div>}
      <div><span>Shipping</span><strong>{shippingPaise ? formatMoney(shippingPaise) : "Free"}</strong></div>
      <div className="price-grand-total"><span>Total to pay</span><strong>{formatMoney(totalPaise)}</strong></div>
    </div><button type="submit" className="button button-dark place-order" disabled={busy || !razorpayReady}>{busy ? "Opening secure checkout…" : razorpayReady ? "Pay securely" : "Loading secure checkout…"}</button></div>
    <p className="checkout-fineprint">Payment is confirmed only after Razorpay verifies the transaction.</p>
  </form></>;
}
