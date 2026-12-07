"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/store";

type StoredOrder = { orderNumber: string; name: string; email: string; phone: string; address: string; quantity: number; amount: number; paymentId: string };

export default function ThankYouDetails({ orderNumber, supportEmail, supportPhone }: { orderNumber: string; supportEmail: string; supportPhone: string }) {
  const [order, setOrder] = useState<StoredOrder | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!orderNumber) return;
    try {
      const data = sessionStorage.getItem(`soothe-studio-order:${orderNumber}`);
      if (data) {
        const parsed = JSON.parse(data) as StoredOrder;
        if (parsed.orderNumber === orderNumber) setOrder(parsed);
      }
    } catch { /* The order number in the URL remains available. */ }
  }, [orderNumber]);

  async function copy() {
    if (!orderNumber) return;
    try { await navigator.clipboard.writeText(orderNumber); setCopied(true); }
    catch { setCopied(false); }
  }

  return <div className="thank-you-wrap"><article className="thank-you-card">
    {order && <div className="thank-you-tick" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M18 33l10 10 19-22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></div>}
    <p className="thank-you-eyebrow">SOOTHE STUDIO · BEAUTY • CARE • YOU</p>
    <h1>{order ? "Payment successful" : "Order reference"}</h1>
    {order ? <p className="thank-you-subtitle">Thank you, {order.name.trim().split(/\s+/)[0]}.</p> : <p className="thank-you-subtitle">Your saved order details are unavailable in this browser. Keep this reference and contact us if you need help.</p>}
    <div className="thank-you-reference"><span>ORDER NUMBER</span><strong>{orderNumber || "Not available"}</strong>{orderNumber && <button type="button" onClick={copy} aria-label="Copy order number">{copied ? "Copied" : "Copy"}</button>}</div>
    {order && <div className="thank-you-facts"><div><span>Product</span><strong>Dr. Althea 345 Relief Cream, 50 ml × {order.quantity}</strong></div><div><span>Amount paid</span><strong>{formatMoney(order.amount)}</strong></div><div><span>Payment ID</span><strong>{order.paymentId}</strong></div><div><span>Delivery address</span><strong>{order.address}</strong></div><div><span>Email</span><strong>{order.email}</strong></div></div>}
    {order && <section className="thank-you-next"><h2>What happens next</h2><ol><li><span>01</span><div><strong>Confirmation email</strong><p>Keep this order number while email confirmation is being set up.</p></div></li><li><span>02</span><div><strong>Packing and dispatch</strong><p>Your order will be prepared for delivery.</p></div></li><li><span>03</span><div><strong>Tracking details</strong><p>We’ll share tracking when the courier provides it.</p></div></li></ol></section>}
    <Link className="thank-you-continue" href="/">Continue shopping</Link>
    <p className="thank-you-support">Need help? <a href={`mailto:${supportEmail}`}>{supportEmail}</a> · <a href={`tel:${supportPhone.replace(/\s/g, "")}`}>{supportPhone}</a></p>
  </article></div>;
}
