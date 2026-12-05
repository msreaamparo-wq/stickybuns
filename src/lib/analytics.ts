/** Pure helpers for the owner analytics. No server imports, so they can be unit-tested. */

export type PeriodFigures = {
  paid_revenue: number;
  paid_orders: number;
  total_orders: number;
  cancelled_orders: number;
};

export type SalesAnalytics = {
  current: PeriodFigures;
  previous: PeriodFigures;
  previous_series: { bucket: string; revenue: number }[];
  by_hour: Record<string, number>;
  by_weekday: Record<string, number>;
  by_type: Record<string, { orders: number; revenue: number }>;
  by_payment: Record<string, { orders: number; revenue: number }>;
  customers: number;
  returning_customers: number;
};

const n = (x: unknown) => Number(x ?? 0) || 0;

/** Turns the database JSON (numbers may arrive as strings) into plain numbers. */
export function normaliseAnalytics(raw: unknown): SalesAnalytics {
  const r = (raw ?? {}) as Record<string, unknown>;
  const fig = (f: unknown): PeriodFigures => {
    const o = (f ?? {}) as Record<string, unknown>;
    return { paid_revenue: n(o.paid_revenue), paid_orders: n(o.paid_orders), total_orders: n(o.total_orders), cancelled_orders: n(o.cancelled_orders) };
  };
  const counts = (x: unknown) => Object.fromEntries(Object.entries((x ?? {}) as Record<string, unknown>).map(([k, v]) => [k, n(v)]));
  const split = (x: unknown) =>
    Object.fromEntries(
      Object.entries((x ?? {}) as Record<string, { orders?: unknown; revenue?: unknown }>).map(([k, v]) => [k, { orders: n(v?.orders), revenue: n(v?.revenue) }]),
    );
  return {
    current: fig(r.current),
    previous: fig(r.previous),
    previous_series: ((r.previous_series ?? []) as { bucket: string; revenue: unknown }[]).map((s) => ({ bucket: String(s.bucket), revenue: n(s.revenue) })),
    by_hour: counts(r.by_hour),
    by_weekday: counts(r.by_weekday),
    by_type: split(r.by_type),
    by_payment: split(r.by_payment),
    customers: n(r.customers),
    returning_customers: n(r.returning_customers),
  };
}

export type Delta = { text: string; direction: "up" | "down" | "flat"; good: boolean } | null;

/** Percentage change against an earlier figure. Null when there is nothing to compare with. */
export function percentDelta(current: number, previous: number, higherIsGood = true): Delta {
  if (!previous) return current > 0 ? { text: "New", direction: "up", good: higherIsGood } : null;
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { text: "0%", direction: "flat", good: true };
  const up = pct > 0;
  return { text: `${Math.abs(pct)}%`, direction: up ? "up" : "down", good: up === higherIsGood };
}

/** Average order value, or null when nothing was paid. */
export function averageOrder(f: PeriodFigures) {
  return f.paid_orders ? f.paid_revenue / f.paid_orders : null;
}

/** Share of orders cancelled or rejected, as a percentage with one decimal. */
export function cancelRate(f: PeriodFigures) {
  return f.total_orders ? Math.round((f.cancelled_orders / f.total_orders) * 1000) / 10 : 0;
}

export function hourLabel(h: number) {
  const s = h % 12 === 0 ? 12 : h % 12;
  return `${s}${h < 12 ? "a" : "p"}`;
}

/** Orders per hour, covering at least 8 AM–5 PM and widening to any hour that had orders. */
export function hourSeries(byHour: Record<string, number>) {
  const hours = Object.keys(byHour).map(Number).filter((h) => byHour[h] > 0);
  const from = Math.min(8, ...hours);
  const to = Math.max(17, ...hours);
  const out: { hour: number; label: string; value: number }[] = [];
  for (let h = from; h <= to; h++) out.push({ hour: h, label: hourLabel(h), value: byHour[h] ?? 0 });
  return out;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Orders per weekday, Monday first (ISO day numbers 1–7). */
export function weekdaySeries(byWeekday: Record<string, number>) {
  return DAYS.map((label, i) => ({ label, value: byWeekday[i + 1] ?? 0 }));
}

/** The label of the biggest value, or null when everything is zero. */
export function busiest<T extends { label: string; value: number }>(rows: T[]) {
  const top = rows.reduce<T | null>((a, b) => (b.value > (a?.value ?? 0) ? b : a), null);
  return top;
}

/** Shares that add up to 100, in a fixed order, skipping zeroes. */
export function shares(parts: { key: string; value: number }[]) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) return [];
  return parts.filter((p) => p.value > 0).map((p) => ({ ...p, pct: Math.round((p.value / total) * 100) }));
}

/** Groups open unpaid orders by how long they have waited, so old ones stand out. */
export function unpaidAgeBuckets(createdAt: string[], now = Date.now()) {
  const hours = createdAt.map((c) => (now - new Date(c).getTime()) / 3600_000);
  return [
    { key: "Under 1 hour", value: hours.filter((h) => h < 1).length },
    { key: "1 to 24 hours", value: hours.filter((h) => h >= 1 && h < 24).length },
    { key: "Over a day", value: hours.filter((h) => h >= 24).length },
  ];
}
