"use client";

/**
 * Guests keep their own tracking links in this browser. The token is shown once at checkout
 * and is only ever stored here and in the URL fragment (#t=…), which is never sent to servers.
 */
export type RecentOrder = {
  orderNumber: string;
  token: string;
  placedAt: string;
  total: number;
};
const KEY = "sb-recent-orders-v1";

export function saveRecentOrder(o: RecentOrder) {
  try {
    const list = getRecentOrders().filter(
      (x) => x.orderNumber !== o.orderNumber,
    );
    localStorage.setItem(KEY, JSON.stringify([o, ...list].slice(0, 10)));
  } catch {
    // Storage unavailable: the confirmation page still shows the link.
  }
}

export function getRecentOrders(): RecentOrder[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function trackingPath(orderNumber: string, token?: string) {
  return `/order-tracking?order=${encodeURIComponent(orderNumber)}${token ? `#t=${token}` : ""}`;
}

/** The newest order placed from this browser within `hours`, used to bring customers back to it. */
export function getLatestRecentOrder(hours = 12): RecentOrder | null {
  const latest = getRecentOrders()[0];
  if (!latest) return null;
  const age = Date.now() - new Date(latest.placedAt).getTime();
  return Number.isFinite(age) && age >= 0 && age < hours * 3600_000
    ? latest
    : null;
}
