"use client";

import { FormEvent, useEffect, useState } from "react";
import { formatMoney, type StoreConfig } from "@/lib/store";

type FormFields = { name: string; email: string; phone: string; line1: string; line2: string; city: string; state: string; postalCode: string; country: string; note: string; quantity: number; consent: boolean; website: string };
const initial: FormFields = { name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "", country: "India", note: "", quantity: 1, consent: false, website: "" };

export default function CheckoutForm() {
  const [fields, setFields] = useState(initial);
  const [store, setStore] = useState<StoreConfig | null>(null);
  const [storeError, setStoreError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState<{ orderNumber: string; totalPaise: number; discountPaise: number; currency: string } | null>(null);
  useEffect(() => { fetch("/api/storefront", { cache: "no-store" }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setStore(data); }).catch((err: Error) => setStoreError(err.message)); }, []);
  const set = (key: keyof FormFields, value: string | number | boolean) => setFields((prev) => ({ ...prev, [key]: value }));
  const priceConfigured = store?.unitPricePaise !== null && store?.unitPricePaise !== undefined;
  const subtotalPaise = priceConfigured ? store.unitPricePaise! * fields.quantity : null;
  const compareAtUnitPaise = priceConfigured ? Math.max(store.compareAtPaise ?? store.unitPricePaise!, store.unitPricePaise!) : null;
  const savingsPaise = priceConfigured ? (compareAtUnitPaise! - store.unitPricePaise!) * fields.quantity : 0;
  const discountPercent = priceConfigured && compareAtUnitPaise! > store.unitPricePaise! ? Math.round((compareAtUnitPaise! - store.unitPricePaise!) / compareAtUnitPaise! * 100) : 0;
  const money = priceConfigured ? formatMoney(subtotalPaise! + store.shippingPaise) : "Set by store";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, paymentMethod: "cod" }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to place your order.");
      setComplete(data);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to place your order. Please try again."); }
    finally { setBusy(false); }
  }

  if (complete) return <div className="checkout-success" role="status"><span className="success-mark">✓</span><p className="eyebrow">ORDER RECEIVED</p><h2>Thank you,<br /><em>{fields.name.split(" ")[0]}.</em></h2><p>Your order request is in. Keep this reference for your records.</p><div className="success-order"><span>Order reference</span><strong>{complete.orderNumber}</strong></div><div className="success-order"><span>Amount due on delivery</span><strong>{formatMoney(complete.totalPaise, complete.currency)}</strong></div>{complete.discountPaise > 0 && <div className="success-order"><span>You saved</span><strong>{formatMoney(complete.discountPaise, complete.currency)}</strong></div>}<p className="checkout-fineprint">The store will contact you to confirm delivery details.</p><a className="button button-dark" href="/">Back to home</a></div>;

  const configured = Boolean(store?.codEnabled && (store.unitPricePaise ?? 0) > 0);
  return <form className="checkout-form" onSubmit={submit}>
    {priceConfigured && <div className="checkout-offer"><div><span>MRP</span><del>{formatMoney(compareAtUnitPaise!)}</del></div><div><span className="offer-current-price">{formatMoney(store.unitPricePaise!)}</span><span className="offer-per-jar">per 50 ml jar</span>{discountPercent > 0 && <span className="offer-discount">{discountPercent}% OFF</span>}</div></div>}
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
      <label>PIN code<input required maxLength={20} autoComplete="postal-code" value={fields.postalCode} onChange={(e) => set("postalCode", e.target.value)} /></label>
      <label>Country<input required maxLength={80} autoComplete="country-name" value={fields.country} onChange={(e) => set("country", e.target.value)} /></label>
      <label className="full">Delivery note <span className="optional">Optional</span><textarea rows={3} maxLength={500} value={fields.note} onChange={(e) => set("note", e.target.value)} placeholder="Anything we should know?" /></label>
      <label className="full quantity-label">Quantity<select value={fields.quantity} onChange={(e) => set("quantity", Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? "jar" : "jars"}</option>)}</select></label>
    </div>
    <div className="payment-choice"><span className="payment-radio" /><div><strong>Cash on delivery</strong><p>Pay when your order arrives.</p></div><span className="payment-badge">COD</span></div>
    <label className="consent-check"><input type="checkbox" required checked={fields.consent} onChange={(e) => set("consent", e.target.checked)} /><span>I agree that my details may be used to process and deliver this order.</span></label>
    <input className="checkout-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" value={fields.website} onChange={(e) => set("website", e.target.value)} />
    {storeError && <p className="form-alert" role="alert">{storeError}</p>}
    {error && <p className="form-alert" role="alert">{error}</p>}
    {!configured && !storeError && <p className="setup-note">Checkout is being prepared by the store. Please check back soon.</p>}
    <div className="place-order-row"><div className="price-breakdown">
      <div><span>MRP · {fields.quantity} × {priceConfigured ? formatMoney(compareAtUnitPaise!) : "—"}</span><del>{priceConfigured ? formatMoney(compareAtUnitPaise! * fields.quantity) : "—"}</del></div>
      <div><span>Offer price · {fields.quantity} × {priceConfigured ? formatMoney(store.unitPricePaise!) : "—"}</span><strong>{priceConfigured ? formatMoney(subtotalPaise!) : "—"}</strong></div>
      {savingsPaise > 0 && <div className="saving-row"><span>Discount{discountPercent > 0 ? ` · ${discountPercent}% off` : ""}</span><strong>−{formatMoney(savingsPaise)}</strong></div>}
      <div><span>Shipping</span><strong>{priceConfigured ? (store.shippingPaise ? formatMoney(store.shippingPaise) : "Free") : "—"}</strong></div>
      <div className="price-grand-total"><span>Order total</span><strong>{money}</strong></div>
    </div><button type="submit" className="button button-dark place-order" disabled={!configured || busy || !store}>{busy ? "Placing order…" : "Place order"}</button></div>
    <p className="checkout-fineprint">Your order and delivery details are securely saved for fulfilment.</p>
  </form>;
}
