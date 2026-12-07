"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { seller, stock } from "@/content/seller";
import { formatMoney, ORDER_STATUSES, PRODUCT_NAME, type StoreConfig } from "@/lib/store";
import "./admin.css";

type AdminOrder = {
  _id: string;
  orderNumber: string;
  customer: { name: string; email: string; phone: string };
  address: { line1: string; line2: string; city: string; state: string; postalCode: string; country: string; note: string };
  quantity: number;
  unitPricePaise: number;
  compareAtPaise: number;
  discountPaise: number;
  totalPaise: number;
  currency: string;
  paymentMethod: string;
  paymentStatus?: string;
  razorpayPaymentId?: string;
  status: string;
  deletedAt?: string | null;
  createdAt: string;
};

const IST_TZ = "Asia/Kolkata";

function toDateTimeLocal(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function toIstDateKey(value: Date | string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(typeof value === "string" ? new Date(value) : value);
}

function getRelativeDayKeys() {
  const now = new Date();
  const todayKey = toIstDateKey(now);
  const yesterdayKey = toIstDateKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
  const sevenDaysKey = toIstDateKey(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000));
  const thirtyDaysKey = toIstDateKey(new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000));
  return { todayKey, yesterdayKey, sevenDaysKey, thirtyDaysKey };
}

function formatDayHeading(dateKey: string, todayKey: string, yesterdayKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
  if (dateKey === todayKey) return `Today · ${formatted}`;
  if (dateKey === yesterdayKey) return `Yesterday · ${formatted}`;
  return formatted;
}

function formatShortDay(dateKey: string, todayKey: string, yesterdayKey: string) {
  if (dateKey === todayKey) return "Today";
  if (dateKey === yesterdayKey) return "Yesterday";
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

function formatOrderTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}

function isPaymentPending(order: AdminOrder) {
  return order.paymentMethod === "razorpay" && order.paymentStatus !== "paid" && order.status !== "cancelled";
}

function getDisplayStatus(order: AdminOrder) {
  if (isPaymentPending(order)) return "pending";
  if (order.status === "confirmed") return "received";
  if (order.status === "shipped") return "dispatched";
  return order.status;
}

function isPaidOrder(order: AdminOrder) {
  return order.paymentMethod !== "razorpay" || order.paymentStatus === "paid";
}

const ADMIN_ORDER_FILTERS = ["all", "received", "pending", "packed", "dispatched", "delivered", "cancelled", "deleted"] as const;

type AdminTab = "orders" | "price" | "stock";

type AdminDashboardProps = {
  live: boolean;
  pendingDetails: string[];
  verifiedMrp: number | null;
  razorpayConfigured: boolean;
};

export default function AdminDashboard({ live, pendingDetails, verifiedMrp, razorpayConfigured }: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [price, setPrice] = useState("");
  const [compareAt, setCompareAt] = useState("");
  const [discountEndsAt, setDiscountEndsAt] = useState("");
  const [shipping, setShipping] = useState("0");
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [stockInput, setStockInput] = useState(String(stock.initialQuantity));

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingPrice, setSavingPrice] = useState(false);
  const [savingStock, setSavingStock] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ order: AdminOrder; step: 1 | 2; paid: boolean } | null>(null);
  const [orderActionId, setOrderActionId] = useState<string | null>(null);

  const checkoutActive = Boolean(live && razorpayConfigured && config?.razorpayEnabled && config.unitPricePaise);
  const mrpVerified = verifiedMrp !== null && Math.round(Number(compareAt) * 100) === verifiedMrp;
  const discountPreview = mrpVerified && Number.isFinite(Date.parse(discountEndsAt)) && Date.parse(discountEndsAt) > Date.now() && Number(price) > 0 && Number(compareAt) > Number(price)
    ? Math.round((1 - Number(price) / Number(compareAt)) * 100)
    : 0;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ordersRes, settingsRes] = await Promise.all([
        fetch("/api/admin/orders", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);
      if (ordersRes.status === 401 || settingsRes.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const ordersData = await ordersRes.json();
      const settingsData = await settingsRes.json();
      if (!ordersRes.ok) throw new Error(ordersData.error || "Unable to load orders.");
      if (!settingsRes.ok) throw new Error(settingsData.error || "Unable to load settings.");

      setOrders(ordersData);
      setConfig(settingsData);
      setPrice(settingsData.unitPricePaise ? (settingsData.unitPricePaise / 100).toFixed(2) : "");
      setCompareAt(verifiedMrp !== null && settingsData.compareAtPaise === verifiedMrp ? (verifiedMrp / 100).toFixed(2) : "");
      setDiscountEndsAt(toDateTimeLocal(settingsData.discountEndsAt));
      setShipping(((settingsData.shippingPaise ?? 0) / 100).toFixed(2));
      setRazorpayEnabled(Boolean(settingsData.razorpayEnabled));
      setStockInput(String(settingsData.stockQuantity ?? stock.initialQuantity));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load admin data.");
    } finally {
      setLoading(false);
    }
  }, [router, verifiedMrp]);

  useEffect(() => {
    void load();
  }, [load]);

  async function savePriceSettings(event: React.FormEvent) {
    event.preventDefault();
    setSavingPrice(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          priceRupees: price,
          compareAtRupees: compareAt,
          discountEndsAt: discountEndsAt ? new Date(discountEndsAt).toISOString() : null,
          shippingRupees: shipping,
          razorpayEnabled,
          stockQuantity: Number(stockInput),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save settings.");
      setConfig(data);
      setCompareAt(data.compareAtPaise === null ? "" : (data.compareAtPaise / 100).toFixed(2));
      setDiscountEndsAt(toDateTimeLocal(data.discountEndsAt));
      setNotice("Price and checkout settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save settings.");
    } finally {
      setSavingPrice(false);
    }
  }

  async function saveStockSettings(event: React.FormEvent) {
    event.preventDefault();
    setSavingStock(true);
    setError("");
    setNotice("");
    try {
      const qty = Math.max(0, Math.round(Number(stockInput)));
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockQuantity: qty }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save stock count.");
      setConfig(data);
      setStockInput(String(data.stockQuantity ?? qty));
      setNotice(`Stock updated to ${data.stockQuantity ?? qty} units.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save stock count.");
    } finally {
      setSavingStock(false);
    }
  }

  async function updateStatus(orderId: string, status: string) {
    setError("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update order.");
      setOrders((previous) => previous.map((order) => (order._id === orderId ? { ...order, status } : order)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update order.");
    }
  }

  function requestDelete(order: AdminOrder) {
    setDeleteTarget({ order, step: 1, paid: isPaidOrder(order) });
  }

  async function confirmDelete(orderId: string) {
    setOrderActionId(orderId);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete order.");
      setOrders((previous) =>
        previous.map((order) => (order._id === orderId ? { ...order, deletedAt: data.deletedAt || new Date().toISOString() } : order)),
      );
      setDeleteTarget(null);
      setNotice("Order moved to Deleted. You can restore it anytime from the Deleted tab.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete order.");
    } finally {
      setOrderActionId(null);
    }
  }

  async function restoreOrder(orderId: string) {
    setOrderActionId(orderId);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to restore order.");
      setOrders((previous) => previous.map((order) => (order._id === orderId ? { ...order, deletedAt: null } : order)));
      setNotice("Order restored back to active orders.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to restore order.");
    } finally {
      setOrderActionId(null);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  function printAddress(order: AdminOrder) {
    const rows = [
      order.address.line1,
      order.address.line2,
      `${order.address.city}, ${order.address.state} ${order.address.postalCode}`,
      order.address.country,
    ].filter(Boolean);
    const popup = window.open("", "_blank", "width=620,height=500");
    if (!popup) return;
    const safe = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));
    popup.document.write(
      `<html><head><title>Shipping label</title><style>body{font:16px Arial;padding:24px}.label{border:1px solid #888;padding:22px;max-width:500px}h2{font-size:14px}strong{font-size:21px}p{line-height:1.5}.meta{border-top:1px dashed #888;padding-top:10px}</style></head><body><div class="label"><h2>SHIP TO</h2><strong>${safe(order.customer.name)}</strong><p>${rows.map(safe).join("<br>")}<br>Phone: ${safe(order.customer.phone)}</p><div class="meta">${safe(order.orderNumber)} · ${order.quantity} × ${PRODUCT_NAME}</div></div><script>onload=()=>print()</script></body></html>`,
    );
    popup.document.close();
  }

  const { todayKey, yesterdayKey, sevenDaysKey, thirtyDaysKey } = getRelativeDayKeys();

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);
  const deletedOrders = useMemo(() => orders.filter((o) => Boolean(o.deletedAt)), [orders]);

  const metrics = useMemo(() => {
    const paidOrders = activeOrders.filter((o) => isPaidOrder(o) && o.status !== "cancelled");
    const paidRevenuePaise = paidOrders.reduce((sum, o) => sum + o.totalPaise, 0);
    const unitsSold = paidOrders.reduce((sum, o) => sum + o.quantity, 0);
    const pendingUnits = activeOrders
      .filter((o) => isPaymentPending(o))
      .reduce((sum, o) => sum + o.quantity, 0);
    const toFulfil = paidOrders.filter((o) => o.status === "received" || o.status === "confirmed" || o.status === "packed").length;
    const currentStockBase = config?.stockQuantity ?? stock.initialQuantity;
    const remainingStock = Math.max(0, currentStockBase - unitsSold);
    const todayOrders = activeOrders.filter((o) => toIstDateKey(o.createdAt) === todayKey);
    const todayPaidRevenuePaise = todayOrders
      .filter((o) => isPaidOrder(o) && o.status !== "cancelled")
      .reduce((sum, o) => sum + o.totalPaise, 0);
    return {
      paidOrdersCount: paidOrders.length,
      paidRevenuePaise,
      unitsSold,
      pendingUnits,
      toFulfil,
      currentStockBase,
      remainingStock,
      todayOrdersCount: todayOrders.length,
      todayPaidRevenuePaise,
    };
  }, [activeOrders, config, todayKey]);

  const daySummaries = useMemo(() => {
    const source = statusFilter === "deleted" ? deletedOrders : activeOrders;
    const map = new Map<string, { dateKey: string; count: number; paidCount: number; revenuePaise: number }>();
    for (const order of source) {
      const dateKey = toIstDateKey(order.createdAt);
      const entry = map.get(dateKey) ?? { dateKey, count: 0, paidCount: 0, revenuePaise: 0 };
      entry.count += 1;
      const isPaid = isPaidOrder(order) && order.status !== "cancelled";
      if (isPaid) {
        entry.paidCount += 1;
        entry.revenuePaise += order.totalPaise;
      }
      map.set(dateKey, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [activeOrders, deletedOrders, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: activeOrders.length,
      received: 0,
      pending: 0,
      packed: 0,
      dispatched: 0,
      delivered: 0,
      cancelled: 0,
      deleted: deletedOrders.length,
    };
    for (const order of activeOrders) {
      const display = getDisplayStatus(order);
      counts[display] = (counts[display] ?? 0) + 1;
    }
    return counts;
  }, [activeOrders, deletedOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseOrders = statusFilter === "deleted" ? deletedOrders : activeOrders;
    return baseOrders.filter((order) => {
      const orderDateKey = toIstDateKey(order.createdAt);
      const matchesDate =
        dateFilter === "all" ||
        (dateFilter === "today" && orderDateKey === todayKey) ||
        (dateFilter === "yesterday" && orderDateKey === yesterdayKey) ||
        (dateFilter === "7d" && orderDateKey >= sevenDaysKey) ||
        (dateFilter === "30d" && orderDateKey >= thirtyDaysKey) ||
        (/^\d{4}-\d{2}-\d{2}$/.test(dateFilter) && orderDateKey === dateFilter);
      const displayStatus = getDisplayStatus(order);
      const matchesStatus = statusFilter === "all" || statusFilter === "deleted" || displayStatus === statusFilter;
      const isPaid = !isPaymentPending(order) && order.status !== "cancelled";
      const matchesPayment =
        paymentFilter === "all" ||
        (paymentFilter === "paid" && isPaid) ||
        (paymentFilter === "pending" && isPaymentPending(order));
      const matchesSearch =
        !q ||
        order.orderNumber.toLowerCase().includes(q) ||
        order.customer.name.toLowerCase().includes(q) ||
        order.customer.phone.toLowerCase().includes(q) ||
        order.customer.email.toLowerCase().includes(q) ||
        order.address.city.toLowerCase().includes(q) ||
        order.address.postalCode.toLowerCase().includes(q);
      return matchesDate && matchesStatus && matchesPayment && matchesSearch;
    });
  }, [activeOrders, deletedOrders, dateFilter, statusFilter, paymentFilter, searchQuery, todayKey, yesterdayKey, sevenDaysKey, thirtyDaysKey]);

  const groupedByDay = useMemo(() => {
    const groups = new Map<string, { dateKey: string; orders: AdminOrder[]; paidCount: number; tubesCount: number; revenuePaise: number }>();
    for (const order of filteredOrders) {
      const dateKey = toIstDateKey(order.createdAt);
      const group = groups.get(dateKey) ?? { dateKey, orders: [], paidCount: 0, tubesCount: 0, revenuePaise: 0 };
      group.orders.push(order);
      const isPaid = (order.paymentMethod !== "razorpay" || order.paymentStatus === "paid") && order.status !== "cancelled";
      if (isPaid) {
        group.paidCount += 1;
        group.tubesCount += order.quantity;
        group.revenuePaise += order.totalPaise;
      }
      groups.set(dateKey, group);
    }
    return Array.from(groups.values()).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [filteredOrders]);

  function selectTab(tab: AdminTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setNotice("");
    setError("");
  }

  const tabHeading: Record<AdminTab, { title: string; subtitle: string }> = {
    orders: { title: "Orders", subtitle: "Track payments, update fulfilment status, and print shipping labels." },
    price: { title: "Price & Checkout", subtitle: "Configure selling price, shipping fee, and Razorpay checkout availability." },
    stock: { title: "Stock & Inventory", subtitle: "Monitor units ordered, remaining stock, and pack details." },
  };

  return (
    <div className="admin-shell">
      <div
        className={`admin-backdrop ${mobileMenuOpen ? "is-open" : ""}`}
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
      />

      <aside className={`admin-sidebar ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Admin navigation">
        <div>
          <div className="admin-brand">
            <span className="admin-brand-name">{seller.name}</span>
            <div className="admin-brand-sub">
              <span>Store Admin</span>
              <span className={`admin-live-dot ${checkoutActive ? "is-live" : ""}`}>
                {checkoutActive ? "Live" : live ? "Setup" : "Preview"}
              </span>
            </div>
          </div>

          <nav className="admin-nav">
            <button
              type="button"
              className={`admin-nav-btn ${activeTab === "orders" ? "is-active" : ""}`}
              onClick={() => selectTab("orders")}
            >
              <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                <rect x="9" y="3" width="6" height="4" rx="1" />
                <path d="M9 12h6M9 16h4" />
              </svg>
              <span>Orders</span>
              <span className="admin-nav-badge">{activeOrders.length}</span>
            </button>

            <button
              type="button"
              className={`admin-nav-btn ${activeTab === "price" ? "is-active" : ""}`}
              onClick={() => selectTab("price")}
            >
              <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M6 4h11M6 9h11M14.5 4a4.5 4.5 0 0 1 0 9H8l7 7" />
              </svg>
              <span>Price</span>
              <span className="admin-nav-badge">
                {config?.unitPricePaise ? formatMoney(config.unitPricePaise) : "Unset"}
              </span>
            </button>

            <button
              type="button"
              className={`admin-nav-btn ${activeTab === "stock" ? "is-active" : ""}`}
              onClick={() => selectTab("stock")}
            >
              <svg className="admin-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
                <path d="M3.3 8.2L12 13l8.7-4.8M12 13v8" />
              </svg>
              <span>Stock</span>
              <span className="admin-nav-badge">{metrics.remainingStock}</span>
            </button>
          </nav>
        </div>

        <div className="admin-sidebar-foot">
          <a href="/" className="admin-foot-link">
            <span>View storefront</span>
            <span aria-hidden="true">↗</span>
          </a>
          <button type="button" onClick={logout} className="admin-foot-btn">
            <span>Sign out</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-toggle"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              ☰
            </button>
            <div>
              <h1>{tabHeading[activeTab].title}</h1>
              <p className="admin-topbar-sub">{tabHeading[activeTab].subtitle}</p>
            </div>
          </div>

          <div className="admin-topbar-right">
            <span className={`setup-pill ${checkoutActive ? "is-ready" : ""}`}>
              {checkoutActive ? "Checkout active" : live ? "Setup required" : "Store preview"}
            </span>
            <button type="button" className="admin-refresh-btn" disabled={loading} onClick={() => void load()}>
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        </header>

        <main className="admin-content">
          {error && <p className="admin-banner-error" role="alert">{error}</p>}
          {notice && <p className="admin-banner-notice" role="status">{notice}</p>}

          {!live && (
            <p className="admin-banner-warn">
              Storefront is currently in preview. Set <code>STOREFRONT_LIVE=true</code> in Production and redeploy to accept live orders.
            </p>
          )}
          {live && !razorpayConfigured && (
            <p className="admin-banner-warn">
              Add <code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code>, and <code>RAZORPAY_WEBHOOK_SECRET</code> on the server before opening online checkout.
            </p>
          )}

          {activeTab === "orders" && (
            <>
              <section className="admin-kpi-grid" aria-label="Order metrics">
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Today&apos;s Orders</span>
                  <strong className="admin-kpi-value">{metrics.todayOrdersCount}</strong>
                  <span className="admin-kpi-note">{formatMoney(metrics.todayPaidRevenuePaise)} paid today · {activeOrders.length} active</span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Paid Revenue</span>
                  <strong className="admin-kpi-value">{formatMoney(metrics.paidRevenuePaise)}</strong>
                  <span className="admin-kpi-note">{metrics.paidOrdersCount} paid · {metrics.unitsSold} {metrics.unitsSold === 1 ? "tube" : "tubes"} sold</span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">To Fulfil</span>
                  <strong className="admin-kpi-value">{metrics.toFulfil}</strong>
                  <span className="admin-kpi-note">Paid orders in received or packed</span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Stock Remaining</span>
                  <strong className="admin-kpi-value">{metrics.remainingStock}</strong>
                  <span className="admin-kpi-note">From {metrics.currentStockBase} units allocated</span>
                </article>
              </section>

              <section className="admin-panel" aria-label="Orders list">
                <div className="admin-panel-head">
                  <div>
                    <p className="eyebrow">DAY-WISE FULFILMENT</p>
                    <h2>Customer orders ({filteredOrders.length})</h2>
                  </div>
                  <div className="admin-date-controls">
                    <div className="admin-status-pills" role="group" aria-label="Filter by date range">
                      {[
                        { id: "all", label: "All days" },
                        { id: "today", label: "Today" },
                        { id: "yesterday", label: "Yesterday" },
                        { id: "7d", label: "7 days" },
                        { id: "30d", label: "30 days" },
                      ].map((range) => (
                        <button
                          key={range.id}
                          type="button"
                          className={`admin-pill-tab ${dateFilter === range.id ? "is-active" : ""}`}
                          onClick={() => setDateFilter(range.id)}
                        >
                          {range.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="date"
                      className="admin-date-input"
                      aria-label="Pick a specific date"
                      value={/^\d{4}-\d{2}-\d{2}$/.test(dateFilter) ? dateFilter : ""}
                      onChange={(e) => setDateFilter(e.target.value || "all")}
                    />
                  </div>
                </div>

                {daySummaries.length > 0 && (
                  <div className="admin-days-strip" aria-label="Day-wise order summary">
                    {daySummaries.slice(0, 10).map((day) => {
                      const active = dateFilter === day.dateKey;
                      return (
                        <button
                          key={day.dateKey}
                          type="button"
                          className={`admin-day-chip ${active ? "is-active" : ""}`}
                          onClick={() => setDateFilter(active ? "all" : day.dateKey)}
                        >
                          <strong>{formatShortDay(day.dateKey, todayKey, yesterdayKey)}</strong>
                          <span>{day.count} {day.count === 1 ? "order" : "orders"} · {formatMoney(day.revenuePaise)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="admin-toolbar">
                  <div className="admin-status-pills" role="group" aria-label="Filter by order status">
                    {ADMIN_ORDER_FILTERS.map((status) => (
                      <button
                        key={status}
                        type="button"
                        className={`admin-pill-tab ${status === "deleted" ? "is-deleted-tab" : ""} ${statusFilter === status ? "is-active" : ""}`}
                        onClick={() => setStatusFilter(status)}
                      >
                        {status === "all" ? "All" : status[0].toUpperCase() + status.slice(1)} ({statusCounts[status] ?? 0})
                      </button>
                    ))}
                  </div>

                  <div className="admin-toolbar-inputs">
                    <select
                      aria-label="Filter by payment status"
                      className="admin-select"
                      value={paymentFilter}
                      onChange={(e) => setPaymentFilter(e.target.value)}
                    >
                      <option value="all">All payments</option>
                      <option value="paid">Paid only</option>
                      <option value="pending">Pending only</option>
                    </select>
                    <input
                      type="search"
                      className="admin-search-input"
                      placeholder="Search order #, name, phone, PIN…"
                      aria-label="Search orders"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                {loading ? (
                  <p className="admin-empty">Loading orders…</p>
                ) : groupedByDay.length === 0 ? (
                  <p className="admin-empty">No matching orders found for the selected day or filter.</p>
                ) : (
                  <div className="admin-day-groups">
                    {groupedByDay.map((group) => (
                      <section className="admin-day-group" key={group.dateKey} aria-label={formatDayHeading(group.dateKey, todayKey, yesterdayKey)}>
                        <header className="admin-day-header">
                          <div className="admin-day-title">
                            <h3>{formatDayHeading(group.dateKey, todayKey, yesterdayKey)}</h3>
                            <span>{group.orders.length} {group.orders.length === 1 ? "order" : "orders"}</span>
                          </div>
                          <div className="admin-day-stats">
                            <span>{group.paidCount} paid</span>
                            <span>{group.tubesCount} {group.tubesCount === 1 ? "tube" : "tubes"}</span>
                            <strong>{formatMoney(group.revenuePaise)}</strong>
                          </div>
                        </header>

                        <div className="admin-orders-stack">
                          {group.orders.map((order) => {
                            const paymentPending = isPaymentPending(order);
                            const isPaid = !paymentPending;
                            const displayStatus = getDisplayStatus(order);
                            const statusBadgeClass =
                              displayStatus === "pending"
                                ? "is-pending"
                                : displayStatus === "delivered"
                                  ? "is-status-delivered"
                                  : displayStatus === "cancelled"
                                    ? "is-status-cancelled"
                                    : "is-status-default";

                            return (
                              <article className="admin-order-row" key={order._id}>
                                <div className="admin-order-top">
                                  <div className="admin-order-id">
                                    <strong>{order.orderNumber}</strong>
                                    <span className={`admin-badge ${isPaid ? "is-paid" : "is-pending"}`}>
                                      {order.paymentMethod === "razorpay" ? `Razorpay · ${order.paymentStatus || "pending"}` : "COD"}
                                    </span>
                                    <span className={`admin-badge ${statusBadgeClass}`}>
                                      {displayStatus === "pending" ? "Pending payment" : displayStatus}
                                    </span>
                                  </div>
                                  <time className="admin-order-time-pill" dateTime={order.createdAt}>
                                    {formatOrderTime(order.createdAt)} IST
                                  </time>
                                </div>

                                <div className="admin-order-grid">
                                  <div className="admin-order-col">
                                    <h3>{order.customer.name}</h3>
                                    <a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a>
                                    <a href={`mailto:${order.customer.email}`}>{order.customer.email}</a>
                                  </div>

                                  <div className="admin-order-col">
                                    <span>
                                      {order.address.line1}
                                      {order.address.line2 ? `, ${order.address.line2}` : ""}
                                    </span>
                                    <span>
                                      {order.address.city}, {order.address.state} {order.address.postalCode}
                                    </span>
                                    <span>{order.address.country}</span>
                                    {order.address.note && <span className="order-note">Note: {order.address.note}</span>}
                                  </div>

                                  <div className="admin-order-col admin-order-amount">
                                    <span>{order.quantity} × 345 Relief Cream</span>
                                    <span>{formatMoney(order.unitPricePaise, order.currency)} each</span>
                                    {order.discountPaise > 0 && (
                                      <span className="admin-savings">Save {formatMoney(order.discountPaise, order.currency)}</span>
                                    )}
                                    <strong>{formatMoney(order.totalPaise, order.currency)}</strong>
                                    {order.razorpayPaymentId && <small>{order.razorpayPaymentId}</small>}
                                  </div>

                                  <div className="admin-order-actions">
                                    {order.deletedAt ? (
                                      <>
                                        <span className="admin-deleted-note">
                                          Deleted {new Date(order.deletedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                                        </span>
                                        <button
                                          type="button"
                                          className="admin-restore-btn"
                                          disabled={orderActionId === order._id}
                                          onClick={() => void restoreOrder(order._id)}
                                        >
                                          {orderActionId === order._id ? "Restoring…" : "Restore order"}
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <label>
                                          Order status
                                          <select
                                            className="admin-select"
                                            value={paymentPending ? "pending" : order.status}
                                            onChange={(e) => {
                                              if (e.target.value !== "pending") {
                                                void updateStatus(order._id, e.target.value);
                                              }
                                            }}
                                          >
                                            {paymentPending && (
                                              <option value="pending" disabled>
                                                Pending payment
                                              </option>
                                            )}
                                            {ORDER_STATUSES.map((status) => (
                                              <option
                                                key={status}
                                                value={status}
                                                disabled={paymentPending && status !== "cancelled"}
                                              >
                                                {status[0].toUpperCase() + status.slice(1)}
                                              </option>
                                            ))}
                                          </select>
                                        </label>
                                        <button type="button" className="admin-label-btn" onClick={() => printAddress(order)}>
                                          Print shipping label
                                        </button>
                                        <button
                                          type="button"
                                          className="admin-delete-btn"
                                          disabled={orderActionId === order._id}
                                          onClick={() => requestDelete(order)}
                                        >
                                          Delete order
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === "price" && (
            <section className="admin-two-col" aria-label="Pricing configuration">
              <div className="admin-panel">
                <div className="admin-panel-head">
                  <div>
                    <p className="eyebrow">PRICING &amp; CHECKOUT</p>
                    <h2>Offer settings</h2>
                  </div>
                </div>

                <form onSubmit={savePriceSettings} className="admin-form-grid">
                  <label className="admin-field">
                    <span>Selling price per tube (INR)</span>
                    <input
                      required
                      type="number"
                      min="0.01"
                      max={verifiedMrp === null ? "1000000" : verifiedMrp / 100}
                      step="0.01"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder="1699.00"
                    />
                    <span className="admin-field-hint">Final price charged per 50 ml tube at checkout.</span>
                  </label>

                  <label className="admin-field">
                    <span>Shipping fee (INR)</span>
                    <input
                      required
                      type="number"
                      min="0"
                      max="100000"
                      step="0.01"
                      value={shipping}
                      onChange={(event) => setShipping(event.target.value)}
                    />
                    <span className="admin-field-hint">Enter 0 for Free shipping across India.</span>
                  </label>

                  <label className="admin-field is-full">
                    <span>Printed MRP (INR)</span>
                    <input
                      type="number"
                      min={price || "0.01"}
                      max={verifiedMrp === null ? undefined : verifiedMrp / 100}
                      step="0.01"
                      value={compareAt}
                      disabled={verifiedMrp === null}
                      onChange={(event) => {
                        setCompareAt(event.target.value);
                        if (!event.target.value.trim()) setDiscountEndsAt("");
                      }}
                      placeholder={verifiedMrp === null ? "Verify stock.mrpPaise in content/seller.ts first" : ""}
                    />
                    <span className="admin-field-hint">
                      {verifiedMrp === null
                        ? "Set stock.mrpPaise in content/seller.ts to enable a compare-at discount badge."
                        : `Optional · verified pack MRP is ${formatMoney(verifiedMrp)}.`}
                    </span>
                  </label>

                  <label className="admin-field is-full">
                    <span>Discount ends (your local time)</span>
                    <input
                      type="datetime-local"
                      value={discountEndsAt}
                      required={Boolean(compareAt.trim())}
                      disabled={!compareAt.trim()}
                      onChange={(event) => setDiscountEndsAt(event.target.value)}
                    />
                    <span className="admin-field-hint">Set a future end time to show the live countdown. When it ends, checkout switches back to the verified MRP.</span>
                  </label>

                  <label className="admin-toggle-box">
                    <input
                      type="checkbox"
                      checked={razorpayEnabled}
                      onChange={(event) => setRazorpayEnabled(event.target.checked)}
                    />
                    <span>
                      <strong>Enable Razorpay checkout</strong>
                      <small>Accept UPI, cards, and netbanking via Razorpay when the storefront is live.</small>
                    </span>
                  </label>

                  <div className="admin-form-actions">
                    <button className="button button-dark" disabled={savingPrice || loading}>
                      {savingPrice ? "Saving…" : "Save price settings"}
                    </button>
                  </div>
                </form>
              </div>

              <aside className="admin-preview-card" aria-label="Live storefront offer preview">
                <div>
                  <p className="eyebrow">CUSTOMER PREVIEW</p>
                  <div className="admin-preview-price">
                    <strong>{price ? formatMoney(Math.round(Number(price) * 100)) : "Price pending"}</strong>
                    {verifiedMrp !== null && discountPreview > 0 && <del>{formatMoney(verifiedMrp)}</del>}
                    {discountPreview > 0 && <span className="offer-discount">{discountPreview}% off</span>}
                  </div>
                </div>

                <div className="admin-preview-rows">
                  <div>
                    <span>Product</span>
                    <strong>{PRODUCT_NAME} · 50 ml</strong>
                  </div>
                  <div>
                    <span>Shipping</span>
                    <strong>{Number(shipping) === 0 ? "Free" : formatMoney(Math.round(Number(shipping || 0) * 100))}</strong>
                  </div>
                  <div>
                    <span>Razorpay toggle</span>
                    <strong>{razorpayEnabled ? "Enabled" : "Disabled"}</strong>
                  </div>
                  <div>
                    <span>Server keys</span>
                    <strong>{razorpayConfigured ? "Configured" : "Missing"}</strong>
                  </div>
                  <div>
                    <span>Checkout status</span>
                    <strong>{checkoutActive ? "Active" : "Inactive"}</strong>
                  </div>
                </div>
              </aside>
            </section>
          )}

          {activeTab === "stock" && (
            <>
              <section className="admin-kpi-grid" aria-label="Stock summary">
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Allocated Stock</span>
                  <strong className="admin-kpi-value">{metrics.currentStockBase}</strong>
                  <span className="admin-kpi-note">Configurable below</span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Paid Units Sold</span>
                  <strong className="admin-kpi-value">{metrics.unitsSold}</strong>
                  <span className="admin-kpi-note">Across {metrics.paidOrdersCount} paid orders</span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Pending Payment</span>
                  <strong className="admin-kpi-value">{metrics.pendingUnits}</strong>
                  <span className="admin-kpi-note">Unpaid checkout attempts</span>
                </article>
                <article className="admin-kpi-card">
                  <span className="admin-kpi-label">Estimated Remaining</span>
                  <strong className="admin-kpi-value">{metrics.remainingStock}</strong>
                  <span className="admin-kpi-note">
                    {metrics.remainingStock === 0 ? "Out of stock" : metrics.remainingStock <= 25 ? "Low stock" : "In stock"}
                  </span>
                </article>
              </section>

              <section className="admin-two-col" aria-label="Stock management and product compliance">
                <div className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <p className="eyebrow">INVENTORY</p>
                      <h2>Update stock count</h2>
                    </div>
                  </div>

                  <form onSubmit={saveStockSettings} className="admin-form-grid">
                    <label className="admin-field is-full">
                      <span>Allocated stock units (50 ml tubes)</span>
                      <input
                        required
                        type="number"
                        min="0"
                        max="1000000"
                        step="1"
                        value={stockInput}
                        onChange={(event) => setStockInput(event.target.value)}
                      />
                      <span className="admin-field-hint">
                        Default initial stock in content/seller.ts is {stock.initialQuantity} units. Estimated remaining deducts {metrics.unitsSold} paid units automatically in this view.
                      </span>
                    </label>

                    <div className="admin-field is-full">
                      <span>Quick adjust</span>
                      <div className="admin-quick-btns">
                        {[10, 50, 100, 250].map((delta) => (
                          <button
                            key={delta}
                            type="button"
                            className="admin-quick-btn"
                            onClick={() => setStockInput(String((Number(stockInput) || 0) + delta))}
                          >
                            +{delta} units
                          </button>
                        ))}
                        <button
                          type="button"
                          className="admin-quick-btn"
                          onClick={() => setStockInput(String(stock.initialQuantity))}
                        >
                          Reset to {stock.initialQuantity}
                        </button>
                      </div>
                    </div>

                    <div className="admin-form-actions">
                      <button className="button button-dark" disabled={savingStock || loading}>
                        {savingStock ? "Saving…" : "Save stock"}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="admin-panel">
                  <div className="admin-panel-head">
                    <div>
                      <p className="eyebrow">PACK &amp; SELLER</p>
                      <h2>Stock declarations</h2>
                    </div>
                  </div>

                  <dl className="admin-facts-list">
                    <div><dt>Storefront</dt><dd>{seller.name}</dd></div>
                    <div><dt>Legal name</dt><dd>{seller.legalName || "Pending"}</dd></div>
                    <div><dt>Origin</dt><dd>{stock.countryOfOrigin || "Pending"}</dd></div>
                    <div><dt>Importer</dt><dd>{stock.importerName || "Pending"}</dd></div>
                    <div><dt>Batch</dt><dd>{stock.batch || "Pending"}</dd></div>
                    <div><dt>Use by</dt><dd>{stock.useBy || "Pending"}</dd></div>
                    <div><dt>Printed MRP</dt><dd>{verifiedMrp !== null ? formatMoney(verifiedMrp) : "Pending"}</dd></div>
                  </dl>

                  {pendingDetails.length > 0 && (
                    <details className="setup-note">
                      <summary>Seller &amp; stock fields to complete ({pendingDetails.length})</summary>
                      <p>{pendingDetails.join(", ")}</p>
                    </details>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {deleteTarget && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
          <div className="admin-modal">
            <p className="eyebrow">
              {deleteTarget.paid
                ? `PAID ORDER · CONFIRMATION ${deleteTarget.step} OF 2`
                : "MOVE TO DELETED"}
            </p>
            <h2 id="delete-modal-title">
              {deleteTarget.paid && deleteTarget.step === 2
                ? "Pakka delete karna hai?"
                : deleteTarget.paid
                  ? "This order has completed payment"
                  : "Move order to Deleted?"}
            </h2>
            <p className="admin-modal-copy">
              {deleteTarget.paid && deleteTarget.step === 2 ? (
                <>
                  Final confirmation: Order <strong>{deleteTarget.order.orderNumber}</strong> ({formatMoney(deleteTarget.order.totalPaise, deleteTarget.order.currency)} paid by {deleteTarget.order.customer.name}) will be removed from All orders and moved to <strong>Deleted</strong>.
                </>
              ) : deleteTarget.paid ? (
                <>
                  Customer <strong>{deleteTarget.order.customer.name}</strong> has already paid{" "}
                  <strong>{formatMoney(deleteTarget.order.totalPaise, deleteTarget.order.currency)}</strong> for{" "}
                  <strong>{deleteTarget.order.orderNumber}</strong>. Are you sure you want to delete this order?
                </>
              ) : (
                <>
                  Order <strong>{deleteTarget.order.orderNumber}</strong> ({deleteTarget.order.customer.name}) will be removed from All orders and moved to <strong>Deleted</strong>. You can restore it anytime.
                </>
              )}
            </p>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="admin-label-btn"
                disabled={orderActionId === deleteTarget.order._id}
                onClick={() => setDeleteTarget(null)}
              >
                {deleteTarget.paid && deleteTarget.step === 2 ? "Cancel" : "Keep order"}
              </button>
              {deleteTarget.paid && deleteTarget.step === 1 ? (
                <button
                  type="button"
                  className="admin-danger-btn"
                  onClick={() => setDeleteTarget((prev) => (prev ? { ...prev, step: 2 } : null))}
                >
                  Yes, continue (1/2)
                </button>
              ) : (
                <button
                  type="button"
                  className="admin-danger-btn"
                  disabled={orderActionId === deleteTarget.order._id}
                  onClick={() => void confirmDelete(deleteTarget.order._id)}
                >
                  {orderActionId === deleteTarget.order._id
                    ? "Deleting…"
                    : deleteTarget.paid
                      ? "Yes, delete paid order (2/2)"
                      : "Move to Deleted"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
