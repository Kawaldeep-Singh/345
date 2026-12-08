"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { INDIAN_STATES } from "@/lib/indian-states";
import { MAX_QUANTITY } from "@/lib/config";
import { formatMoney, getQuantityTotalPrice } from "@/lib/store";
import { PRODUCT_CONTENT_ID, trackMetaPixel, trackMetaPurchase } from "../meta-pixel";

type Fields = { name: string; phone: string; email: string; line1: string; line2: string; city: string; pin: string; state: string; consent: boolean };
type FieldKey = keyof Fields;
type PaymentReply = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (name: "payment.failed", cb: () => void) => void };
type RazorpayOptions = { key: string; amount: number; currency: string; order_id: string; name: string; description: string; prefill: { name: string; email: string; contact: string }; theme: { color: string }; handler: (reply: PaymentReply) => void; modal: { ondismiss: () => void } };
declare global { interface Window { Razorpay?: new (options: RazorpayOptions) => RazorpayInstance } }

const empty: Fields = { name: "", phone: "", email: "", line1: "", line2: "", city: "", pin: "", state: "", consent: false };
const fieldOrder: FieldKey[] = ["name", "phone", "email", "line1", "city", "pin", "state", "consent"];

function fieldError(key: FieldKey, fields: Fields): string {
  switch (key) {
    case "name": return fields.name.trim().length >= 2 ? "" : "Enter your full name.";
    case "phone": return /^[6-9]\d{9}$/.test(fields.phone.trim()) ? "" : "Enter a 10-digit mobile number starting with 6–9.";
    case "email": return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()) ? "" : "Enter a valid email address.";
    case "line1": return fields.line1.trim().length >= 5 ? "" : "Enter your house number and street.";
    case "city": return fields.city.trim().length >= 2 ? "" : "Enter your city.";
    case "pin": return /^[1-9]\d{5}$/.test(fields.pin.trim()) ? "" : "Enter a valid 6-digit PIN code.";
    case "state": return INDIAN_STATES.some(state => state === fields.state) ? "" : "Select your state or union territory.";
    case "consent": return fields.consent ? "" : "Please accept the privacy notice.";
    default: return "";
  }
}

export default function CheckoutForm({ initialQuantity, enabled, offer }: { initialQuantity: number; enabled: boolean; offer: { unitPricePaise: number; quantityPrices: { quantity: number; totalPricePaise: number }[]; shippingPaise: number } }) {
  const [fields, setFields] = useState<Fields>(empty);
  const [quantity, setQuantity] = useState(Math.min(MAX_QUANTITY, Math.max(1, initialQuantity)));
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const paymentState = useRef<"idle" | "open" | "failed" | "verifying">("idle");
  const checkoutEventSent = useRef(false);
  const subtotal = getQuantityTotalPrice(offer.unitPricePaise, quantity, offer.quantityPrices) ?? 0;
  const total = subtotal + offer.shippingPaise;

  useEffect(() => {
    if (checkoutEventSent.current || total <= 0) return;
    checkoutEventSent.current = true;
    trackMetaPixel("InitiateCheckout", {
      content_ids: [PRODUCT_CONTENT_ID],
      content_type: "product",
      value: total / 100,
      currency: "INR",
    });
  }, [total]);

  function change(key: FieldKey, value: string | boolean) {
    const next = { ...fields, [key]: value } as Fields;
    setFields(next);
    if (touched[key]) setErrors(current => ({ ...current, [key]: fieldError(key, next) }));
  }
  function blur(key: FieldKey) {
    setTouched(current => ({ ...current, [key]: true }));
    setErrors(current => ({ ...current, [key]: fieldError(key, fields) }));
  }
  function errorFor(key: FieldKey) { return errors[key] ? <small className="checkout-field-error" id={`error-${key}`}>{errors[key]}</small> : null; }
  function fieldProps(key: FieldKey) { return { id: `checkout-${key}`, "aria-invalid": Boolean(errors[key]), "aria-describedby": errors[key] ? `error-${key}` : undefined, onBlur: () => blur(key) }; }

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const nextErrors = Object.fromEntries(fieldOrder.map(key => [key, fieldError(key, fields)])) as Partial<Record<FieldKey, string>>;
    setErrors(nextErrors);
    setTouched(Object.fromEntries(fieldOrder.map(key => [key, true])) as Partial<Record<FieldKey, boolean>>);
    const first = fieldOrder.find(key => nextErrors[key]);
    if (first) { document.getElementById(`checkout-${first}`)?.focus(); return; }
    setMessage("");
    if (!window.Razorpay) { setMessage("Secure payment is loading. Please wait a moment."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/razorpay/create-order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, postalCode: fields.pin, quantity }) });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || "Could not start payment.");
      paymentState.current = "open";
      const checkout = new window.Razorpay({
        key: order.keyId, amount: order.amount, currency: "INR", order_id: order.orderId,
        name: "Soothe Studio", description: `Dr. Althea 345 Relief Cream × ${quantity}`,
        prefill: { name: fields.name, email: fields.email, contact: fields.phone }, theme: { color: "#1F3A2A" },
        modal: { ondismiss: () => { if (paymentState.current !== "verifying") setBusy(false); if (paymentState.current === "open") setMessage("Payment window closed. You have not been charged for a completed order."); if (paymentState.current !== "verifying") paymentState.current = "idle"; } },
        handler: async reply => {
          paymentState.current = "verifying";
          try {
            const verified = await fetch("/api/razorpay/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderNumber: order.orderNumber, ...reply }) });
            const result = await verified.json();
            if (!verified.ok || result.ok !== true) throw new Error(result.error || "Payment confirmation is delayed.");
            trackMetaPurchase({
              content_ids: [PRODUCT_CONTENT_ID],
              content_type: "product",
              value: result.amount / 100,
              currency: "INR",
              num_items: quantity,
            }, result.eventId);
            sessionStorage.setItem(`soothe-studio-order:${order.orderNumber}`, JSON.stringify({
              orderNumber: order.orderNumber, name: fields.name, email: fields.email, phone: fields.phone,
              address: [fields.line1, fields.line2, fields.city, fields.state, fields.pin, "India"].filter(Boolean).join(", "),
              quantity, amount: result.amount, paymentId: result.paymentId,
            }));
            window.location.assign(`/thank-you?order=${encodeURIComponent(order.orderNumber)}`);
          } catch (error) {
            setMessage(`${error instanceof Error ? error.message : "Payment confirmation is delayed."} Keep order number ${order.orderNumber} and contact support before retrying.`);
            setBusy(false);
          }
        },
      });
      checkout.on("payment.failed", () => { paymentState.current = "failed"; setBusy(false); setMessage("Payment failed. You have not been charged for a completed order. If your bank shows a debit, check its reversal before retrying."); });
      checkout.open();
    } catch (error) { setBusy(false); setMessage(error instanceof Error ? error.message : "Could not open payment. Please try again."); }
  }

  return <>
    <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onReady={() => setReady(true)} onError={() => setMessage("Secure payment could not load. Refresh the page and try again.")} />
    <form className="checkout-rebuild-grid" onSubmit={pay} noValidate>
      <section className="checkout-delivery" aria-labelledby="delivery-heading">
        <div className="checkout-panel-head"><span>01</span><div><h2 id="delivery-heading">Delivery details</h2><p>Where should we send your order?</p></div></div>
        <div className="checkout-fields">
          <label>Full name<input {...fieldProps("name")} autoComplete="name" value={fields.name} onChange={event => change("name", event.target.value)} placeholder="Full name" />{errorFor("name")}</label>
          <label>Mobile number<input {...fieldProps("phone")} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={fields.phone} onChange={event => change("phone", event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit number" />{errorFor("phone")}</label>
          <label className="wide">Email address<input {...fieldProps("email")} type="email" autoComplete="email" value={fields.email} onChange={event => change("email", event.target.value)} placeholder="you@example.com" />{errorFor("email")}</label>
          <label className="wide">House / flat and street<input {...fieldProps("line1")} autoComplete="address-line1" value={fields.line1} onChange={event => change("line1", event.target.value)} placeholder="House number, street, area" />{errorFor("line1")}</label>
          <label className="wide">Landmark <span className="field-optional">(optional)</span><input autoComplete="address-line2" value={fields.line2} onChange={event => change("line2", event.target.value)} placeholder="Apartment, floor or landmark" /></label>
          <label>City<input {...fieldProps("city")} autoComplete="address-level2" value={fields.city} onChange={event => change("city", event.target.value)} placeholder="City" />{errorFor("city")}</label>
          <label>PIN code<input {...fieldProps("pin")} inputMode="numeric" autoComplete="postal-code" maxLength={6} value={fields.pin} onChange={event => change("pin", event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit PIN" />{errorFor("pin")}</label>
          <label className="wide">State / Union Territory<select {...fieldProps("state")} autoComplete="address-level1" value={fields.state} onChange={event => change("state", event.target.value)}><option value="">Select state or UT</option>{INDIAN_STATES.map(state => <option key={state} value={state}>{state}</option>)}</select>{errorFor("state")}</label>
        </div>
        <label className="checkout-privacy"><input id="checkout-consent" type="checkbox" checked={fields.consent} onChange={event => change("consent", event.target.checked)} onBlur={() => blur("consent")} aria-invalid={Boolean(errors.consent)} aria-describedby={errors.consent ? "error-consent" : undefined} /><span>I agree to use of my details as described in the <Link href="/policies/privacy">Privacy policy</Link>.{errorFor("consent")}</span></label>
      </section>

      <aside className="checkout-payment-column" aria-label="Order and payment">
        <section className="checkout-cart" aria-label="Order summary">
          <div className="checkout-product"><Image src="/images/pack.png" alt="Dr. Althea 345 Relief Cream 50 ml pack" width={72} height={86} /><div><strong>Dr. Althea 345 Relief Cream</strong><span>50 ml tube</span></div></div>
          <div className="checkout-quantity-line"><span>Quantity</span><div className="checkout-stepper"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(q => q - 1)}>−</button><output aria-live="polite">{quantity}</output><button type="button" aria-label="Increase quantity" disabled={quantity >= MAX_QUANTITY} onClick={() => setQuantity(q => q + 1)}>+</button></div></div>
          <div className="checkout-price-line"><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
          <div className="checkout-price-line"><span>Shipping</span><strong>Free</strong></div>
          <div className="checkout-price-line checkout-price-total"><span>Total</span><strong>{formatMoney(total)}</strong></div>
        </section>
        <section className="checkout-pay-box" aria-label="Payment">
          <div className="checkout-pay-heading"><h2>Payment</h2><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 8.5 8 11 4.6-2.5 8-6 8-11V5l-8-3Z" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="m8.7 11.8 2.2 2.2 4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg>Secured by Razorpay</span></div>
          <div className="checkout-methods" aria-label="Common payment methods; options depend on Razorpay and order value">{["UPI", "Cards", "Netbanking", "Wallets", "EMI"].map(method => <span key={method}>{method}</span>)}</div>
          {message && <p className="checkout-payment-message" role="alert">{message}</p>}
          {!enabled && <p className="checkout-payment-message" role="status">₹1 test price is available only with Razorpay test keys.</p>}
          <button className="checkout-pay-button" type="submit" disabled={busy || !ready || !enabled}>{busy ? "Opening payment…" : !ready ? "Loading payment…" : `Pay ${formatMoney(total)} securely`}</button>
          <ul className="checkout-trust"><li>100% secure encrypted payment</li><li>We never see or store your card or UPI details</li><li>Genuine product</li><li>Easy returns as per <Link href="/policies/returns">policy</Link></li></ul>
        </section>
        <p className="checkout-delivery-note"><strong>Fast delivery in up to 5 days</strong><span>Shipped with Blue Dart or Ekart, based on your location. We’ll share tracking details as soon as your order is dispatched.</span></p>
      </aside>
    </form>
  </>;
}
