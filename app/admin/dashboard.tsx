"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { seller, stock } from "@/content/seller";
import { formatMoney, type StoreConfig } from "@/lib/store";

type AdminOrder = { _id: string; orderNumber: string; customer: { name: string; email: string; phone: string }; address: { line1: string; line2: string; city: string; state: string; postalCode: string; country: string; note: string }; quantity: number; unitPricePaise: number; compareAtPaise: number; discountPaise: number; totalPaise: number; currency: string; paymentMethod: string; paymentStatus?: string; razorpayPaymentId?: string; status: string; createdAt: string };
const statuses = ["received", "confirmed", "shipped", "delivered", "cancelled"];

export default function AdminDashboard({ live, pendingDetails, verifiedMrp, razorpayConfigured }: { live: boolean; pendingDetails: string[]; verifiedMrp: number | null; razorpayConfigured: boolean }) {
  const router = useRouter();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [price, setPrice] = useState("");
  const [compareAt, setCompareAt] = useState("");
  const [shipping, setShipping] = useState("0");
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");
  const checkoutActive = Boolean(live && razorpayConfigured && config?.razorpayEnabled && config.unitPricePaise);
  const mrpVerified = verifiedMrp !== null && Math.round(Number(compareAt) * 100) === verifiedMrp;
  const discountPreview = mrpVerified && Number(price) > 0 && Number(compareAt) > Number(price)
    ? Math.round((1 - Number(price) / Number(compareAt)) * 100)
    : 0;

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [ordersRes, settingsRes] = await Promise.all([fetch("/api/admin/orders", { cache: "no-store" }), fetch("/api/admin/settings", { cache: "no-store" })]);
      if (ordersRes.status === 401 || settingsRes.status === 401) { router.replace("/admin/login"); return; }
      const ordersData = await ordersRes.json(); const settingsData = await settingsRes.json();
      if (!ordersRes.ok) throw new Error(ordersData.error || "Unable to load orders.");
      if (!settingsRes.ok) throw new Error(settingsData.error || "Unable to load settings.");
      setOrders(ordersData); setConfig(settingsData);
      setPrice(settingsData.unitPricePaise ? (settingsData.unitPricePaise / 100).toFixed(2) : "");
      setCompareAt(verifiedMrp !== null && settingsData.compareAtPaise === verifiedMrp ? (verifiedMrp / 100).toFixed(2) : "");
      setShipping((settingsData.shippingPaise / 100).toFixed(2)); setRazorpayEnabled(Boolean(settingsData.razorpayEnabled));
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load admin data."); }
    finally { setLoading(false); }
  }, [router, verifiedMrp]);

  useEffect(() => { void load(); }, [load]);

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ priceRupees: price, compareAtRupees: compareAt, shippingRupees: shipping, razorpayEnabled }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to save settings.");
      setConfig(data);
      setCompareAt(data.compareAtPaise === null ? "" : (data.compareAtPaise / 100).toFixed(2));
      setNotice("Checkout settings saved.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save settings."); }
    finally { setSaving(false); }
  }

  async function updateStatus(orderId: string, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to update order.");
      setOrders((previous) => previous.map((order) => order._id === orderId ? { ...order, status } : order));
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update order."); }
  }

  async function logout() { await fetch("/api/admin/logout", { method: "POST" }); router.replace("/admin/login"); router.refresh(); }
  const shown = filter === "all" ? orders : orders.filter((order) => order.status === filter);
  return <main className="admin-page"><header className="admin-header"><a className="wordmark" href="/">{seller.name} <span>· STORE ADMIN</span></a><div><a href="/" className="admin-view-site">View storefront</a><button onClick={logout} className="admin-logout">Sign out</button></div></header>
    <section className="admin-welcome"><div><p className="eyebrow">STORE OVERVIEW</p><h1>Orders, with<br /><em>care.</em></h1></div><p>Manage delivery, order status and checkout availability from one place.</p></section>
    {error && <p className="form-alert admin-alert" role="alert">{error}</p>}{notice && <p className="admin-notice" role="status">{notice}</p>}
    <section className="admin-settings">
      <div className="admin-section-heading">
        <div><p className="eyebrow">CHECKOUT SETUP</p><h2>Store settings</h2></div>
        <span className={`setup-pill ${checkoutActive ? "is-ready" : ""}`}>{checkoutActive ? "Checkout active" : live ? "Setup required" : "Store preview"}</span>
      </div>
      {!live && <p className="setup-note">Orders are closed in preview. Set STOREFRONT_LIVE=true in the Production environment and redeploy to enable checkout.</p>}
      {pendingDetails.length > 0 && <details className="setup-note"><summary>Seller and stock information to complete ({pendingDetails.length})</summary><p>{pendingDetails.join(", ")}</p></details>}
      <p className="setup-note">Initial stock reported: {stock.initialQuantity} units. Stock is managed manually; paid orders do not automatically reduce this count.</p>
      {live && !razorpayConfigured && <p className="setup-note">Add the Razorpay key ID, key secret and webhook secret to the server environment before opening online checkout.</p>}
      <form onSubmit={saveSettings} className="settings-form">
        <label>Selling price per tube <span>INR</span><input required type="number" min="0.01" max={verifiedMrp === null ? "1000000" : verifiedMrp / 100} step="0.01" value={price} onChange={event => setPrice(event.target.value)} placeholder="1699" /></label>
        <label>Printed MRP <span>{verifiedMrp === null ? "Verify stock label first" : `Optional · verified at ${formatMoney(verifiedMrp)}`}</span><input type="number" min={price || "0.01"} max={verifiedMrp === null ? undefined : verifiedMrp / 100} step="0.01" value={compareAt} disabled={verifiedMrp === null} onChange={event => setCompareAt(event.target.value)} /></label>
        <label>Shipping fee <span>INR</span><input required type="number" min="0" max="100000" step="0.01" value={shipping} onChange={event => setShipping(event.target.value)} /></label>
        <label className="cod-toggle"><input type="checkbox" checked={razorpayEnabled} onChange={event => setRazorpayEnabled(event.target.checked)} /><span><strong>Enable Razorpay checkout</strong><small>Accept enabled online methods when the storefront is live.</small></span></label>
        <button className="button button-dark" disabled={saving || loading}>{saving ? "Saving…" : "Save settings"}</button>
      </form>
      <p className="discount-preview">Offer preview {verifiedMrp !== null && discountPreview > 0 && <del>{formatMoney(verifiedMrp)}</del>} <strong>{price ? formatMoney(Math.round(Number(price) * 100)) : "Selling price pending"}</strong>{discountPreview > 0 && <span>{discountPreview}% off</span>}</p>
    </section>
    <section className="admin-orders"><div className="admin-section-heading"><div><p className="eyebrow">FULFILMENT</p><h2>Recent orders <span>({orders.length})</span></h2></div><div className="orders-filter"><label htmlFor="order-filter">Show</label><select id="order-filter" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All orders</option>{statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></div></div>
      {loading ? <p className="admin-empty">Loading orders…</p> : shown.length === 0 ? <p className="admin-empty">No orders here yet. New checkout orders will appear on this page.</p> : <div className="orders-list">{shown.map((order) => <article className="order-card" key={order._id}><div className="order-topline"><strong>{order.orderNumber}</strong><time>{new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time></div><div className="order-card-body"><div><h3>{order.customer.name}</h3><a href={`mailto:${order.customer.email}`}>{order.customer.email}</a><a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a></div><div><p>{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}</p><p>{order.address.city}, {order.address.state} {order.address.postalCode}</p><p>{order.address.country}</p>{order.address.note && <p className="order-note">Note: {order.address.note}</p>}</div><div className="order-total"><span>{order.quantity} × 345 Relief Cream</span><span>{formatMoney(order.unitPricePaise, order.currency)} each</span>{order.discountPaise > 0 && <span className="admin-savings">Save {formatMoney(order.discountPaise, order.currency)}</span>}<strong>{formatMoney(order.totalPaise, order.currency)}</strong><span>{order.paymentMethod === "razorpay" ? `Razorpay · ${order.paymentStatus || "pending"}` : "Cash on delivery"}</span>{order.razorpayPaymentId && <small>{order.razorpayPaymentId}</small>}</div><label className="status-control">Order status<select value={order.status} onChange={(e) => void updateStatus(order._id, e.target.value)}>{statuses.map((status) => <option key={status} value={status} disabled={order.paymentMethod === "razorpay" && order.paymentStatus !== "paid" && !["received", "cancelled"].includes(status)}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label></div></article>)}</div>}
    </section>
    <footer className="admin-footer">{seller.name}</footer>
  </main>;
}
