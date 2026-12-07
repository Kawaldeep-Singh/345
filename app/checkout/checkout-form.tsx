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
      if (!Razorpay) throw new Error("Secure checkout is still loading. Please wait a moment and try again.");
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
          setComplete({ orderNumber: data.orderNumber, totalPaise, discountPaise: savingsPaise, currency: "INR", paid });
          setBusy(false);
        },
      });
      razorpay.on("payment.failed", (result) => {
        setError(result.error?.description || "Payment was not completed. Please try again.");
        setBusy(false);
      });
      razorpay.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start payment. Please try again.");
      setBusy(false);
    }
  }

  if (complete) return <div className="checkout-success" role="status"><span className="success-mark">{complete.paid ? "✓" : "…"}</span><p className="eyebrow">{complete.paid ? "PAYMENT CONFIRMED" : "PAYMENT CHECKING"}</p><h2>{complete.paid ? <>Thank you,<br /><em>{fields.name.split(" ")[0]}.</em></> : "We’re confirming your payment."}</h2><p>{complete.paid ? "Your order has been received and paid." : "Your order reference is saved. Razorpay is sending payment confirmation; we’ll update your order once it arrives."}</p><div className="success-order"><span>Order reference</span><strong>{complete.orderNumber}</strong></div><div className="success-order"><span>Total paid</span><strong>{formatMoney(complete.totalPaise, complete.currency)}</strong></div>{complete.discountPaise > 0 && <div className="success-order"><span>You saved</span><strong>{formatMoney(complete.discountPaise, complete.currency)}</strong></div>}<p className="checkout-fineprint">Need help? <Link className="text-link" href="/policies/contact">Contact the store</Link> with your order reference.</p><Link className="button button-dark" href="/">Back to home</Link></div>;

  return <>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onLoad={() => setRazorpayReady(true)} onReady={() => setRazorpayReady(true)} onError={() => setError("Secure checkout could not load. Check your connection and refresh the page.")} />
    <form className="checkout-form" onSubmit={submit}>
      <section className="checkout-order-card" aria-label="Order summary">
        <div className="checkout-order-product">
          <span className="checkout-order-label">Your order</span>
          <strong>Dr. Althea 345 Relief Cream</strong>
          <span>50 ml tube · {formatMoney(unitPricePaise)} each</span>
        </div>
        <label className="checkout-quantity">Quantity
          <select value={fields.quantity} onChange={(e) => set("quantity", Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? "tube" : "tubes"}</option>)}
          </select>
        </label>
        <div className="checkout-total-preview" aria-live="polite">
          {compareAtPaise !== null && <div><span>Printed MRP</span><del>{formatMoney(compareAtPaise * fields.quantity)}</del></div>}
          <div><span>Items · {fields.quantity} × {formatMoney(unitPricePaise)}</span><strong>{formatMoney(subtotalPaise)}</strong></div>
          {savingsPaise > 0 && <div className="checkout-savings"><span>Discount{discountPercent > 0 ? ` · ${discountPercent}%` : ""}</span><strong>−{formatMoney(savingsPaise)}</strong></div>}
          <div><span>Shipping</span><strong>{shippingPaise ? formatMoney(shippingPaise) : "Free"}</strong></div>
          <div className="checkout-total-line"><strong>Total to pay</strong><strong>{formatMoney(totalPaise)}</strong></div>
        </div>
      </section>

      <section className="checkout-form-section checkout-contact-section" aria-labelledby="checkout-contact-heading">
        <div className="checkout-form-heading"><span>1</span><div><h2 id="checkout-contact-heading">Contact details</h2></div></div>
        <div className="form-grid">
          <label className="full">Full name<input required maxLength={100} autoComplete="name" value={fields.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Amandeep Kaur" /></label>
          <label>Email address<input required type="email" maxLength={254} autoComplete="email" value={fields.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" /></label>
          <label>Mobile number<input required type="tel" maxLength={24} autoComplete="tel" value={fields.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" /></label>
        </div>
      </section>

      <section className="checkout-form-section checkout-address-section" aria-labelledby="checkout-address-heading">
        <div className="checkout-form-heading"><span>2</span><div><h2 id="checkout-address-heading">Delivery address <small className="checkout-country-badge">India</small></h2></div></div>
        <div className="form-grid">
          <label className="full">House / flat and street<input required maxLength={180} autoComplete="address-line1" value={fields.line1} onChange={(e) => set("line1", e.target.value)} placeholder="House number, street, area" /></label>
          <div className="checkout-address-row">
            <label>City<input required maxLength={100} autoComplete="address-level2" value={fields.city} onChange={(e) => set("city", e.target.value)} /></label>
            <label>State<input required maxLength={100} autoComplete="address-level1" value={fields.state} onChange={(e) => set("state", e.target.value)} /></label>
            <label>PIN code<input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={fields.postalCode} onChange={(e) => set("postalCode", e.target.value)} placeholder="6 digits" /></label>
          </div>
          <label className="full checkout-apartment-field"><span>Apartment, floor or landmark <small>(Optional)</small></span><input maxLength={180} autoComplete="address-line2" value={fields.line2} onChange={(e) => set("line2", e.target.value)} placeholder="Flat, floor or landmark" /></label>
        </div>
      </section>

      <div className="payment-choice checkout-payment-choice"><span className="payment-radio" /><div><strong>Pay online with Razorpay</strong><p>UPI, cards and other available methods.</p></div><span className="payment-badge">SECURE</span></div>
      <label className="consent-check checkout-consent"><input type="checkbox" required checked={fields.consent} onChange={(e) => set("consent", e.target.checked)} /><span>I agree to use of my details to process and deliver this order. <Link className="text-link" href="/policies/privacy">Privacy policy</Link></span></label>
      <input className="checkout-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" value={fields.website} onChange={(e) => set("website", e.target.value)} />
      {error && <p className="form-alert checkout-error" role="alert">{error}</p>}
      <div className="checkout-submit-row">
        <div className="checkout-submit-total"><span>Total to pay</span><strong>{formatMoney(totalPaise)}</strong></div>
        <button type="submit" className="button button-dark place-order" disabled={busy || !razorpayReady}>
          {busy ? "Opening Razorpay…" : razorpayReady ? <>Pay securely <span aria-hidden="true">→</span></> : "Loading payment…"}
        </button>
      </div>
      <p className="checkout-fineprint checkout-security-note">You’ll review and complete payment securely on Razorpay.</p>
    </form>
  </>;
}
