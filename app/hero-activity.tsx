"use client";

import { useEffect, useState } from "react";

type Counts = { activeVisitors: number; deliveredOrders: number };

export default function HeroActivity({ preview }: { preview: boolean }) {
  const [counts, setCounts] = useState<Counts | null>(preview ? { activeVisitors: 55, deliveredOrders: 25 } : null);

  useEffect(() => {
    if (preview) {
      const timer = window.setInterval(() => {
        setCounts((current) => {
          const active = current?.activeVisitors ?? 55;
          const change = Math.floor(Math.random() * 5) - 2;
          return { activeVisitors: Math.min(59, Math.max(51, active + change)), deliveredOrders: 25 };
        });
      }, 12_000);
      return () => window.clearInterval(timer);
    }

    let stopped = false;
    const readCounts = async () => {
      try {
        let visitorId = window.sessionStorage.getItem("hero-activity-id");
        if (!visitorId) {
          visitorId = window.crypto.randomUUID();
          window.sessionStorage.setItem("hero-activity-id", visitorId);
        }
        const response = await fetch("/api/activity", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitorId }),
          cache: "no-store",
        });
        if (!response.ok) return;
        const result = await response.json() as Counts;
        if (!stopped) setCounts(result);
      } catch {
        // Keep the counters neutral if the browser or activity service is unavailable.
      }
    };

    void readCounts();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void readCounts();
    }, 60_000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [preview]);

  const active = counts?.activeVisitors.toLocaleString("en-IN") ?? "—";
  const delivered = counts?.deliveredOrders.toLocaleString("en-IN") ?? "—";

  return (
    <div className="v2-hero-activity" aria-label="Store activity">
      <div className="v2-activity-stat">
        <span className="v2-activity-indicator" aria-hidden="true" />
        <div><strong aria-live="polite">{active}</strong><span>shoppers viewing now</span>{preview && <small className="v2-activity-demo">Demo</small>}</div>
      </div>
      <div className="v2-activity-stat">
        <span className="v2-delivered-mark" aria-hidden="true">✓</span>
        <div><strong aria-live="polite">{delivered}</strong><span>orders delivered in the last 24 hours</span>{preview && <small className="v2-activity-demo">Demo</small>}</div>
      </div>
    </div>
  );
}
