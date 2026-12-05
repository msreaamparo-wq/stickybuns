import "server-only";
import { createClient } from "./supabase/server";
import { normaliseAnalytics } from "./analytics";

export type SalesReport = {
  paid_revenue: number;
  paid_orders: number;
  unpaid_total: number;
  unpaid_orders: number;
  refunded_total: number;
  refunded_orders: number;
  cancelled_orders: number;
  total_orders: number;
  by_status: Record<string, number>;
  series: { bucket: string; revenue: number; orders: number }[];
  best_sellers: { name: string; quantity: number; revenue: number }[];
  by_category: { category: string; quantity: number; revenue: number }[];
};

export type Bucket = "day" | "week" | "month" | "year";

/** Calls the owner-only sb_sales_report database function. Figures come from real order and payment records. */
export async function salesReport(from: Date, to: Date, bucket: Bucket = "day") {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sb_sales_report", { p_from: from.toISOString(), p_to: to.toISOString(), p_bucket: bucket });
  if (error) return { report: null, error: error.message };
  const r = data as SalesReport;
  const num = (x: unknown) => Number(x ?? 0);
  return {
    report: {
      ...r,
      paid_revenue: num(r.paid_revenue),
      unpaid_total: num(r.unpaid_total),
      refunded_total: num(r.refunded_total),
      series: (r.series ?? []).map((s) => ({ ...s, revenue: num(s.revenue), orders: num(s.orders) })),
      best_sellers: (r.best_sellers ?? []).map((s) => ({ ...s, quantity: num(s.quantity), revenue: num(s.revenue) })),
      by_category: (r.by_category ?? []).map((s) => ({ ...s, quantity: num(s.quantity), revenue: num(s.revenue) })),
    } as SalesReport,
    error: null,
  };
}

/** Start of "today" in Manila, as a Date. */
export function manilaStartOfDay(d = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(d);
  return new Date(`${day}T00:00:00+08:00`);
}

export type Preset = "today" | "week" | "month" | "year" | "custom";

export function presetRange(preset: Preset, from?: string, to?: string): { from: Date; to: Date; bucket: Bucket; label: string } {
  const start = manilaStartOfDay();
  const tomorrow = new Date(start.getTime() + 86400_000);
  if (preset === "custom" && from && to && /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    const f = new Date(`${from}T00:00:00+08:00`);
    const t = new Date(new Date(`${to}T00:00:00+08:00`).getTime() + 86400_000);
    const days = (t.getTime() - f.getTime()) / 86400_000;
    return { from: f, to: t, bucket: days > 400 ? "month" : days > 62 ? "week" : "day", label: `${from} to ${to}` };
  }
  switch (preset) {
    case "week":
      return { from: new Date(start.getTime() - 6 * 86400_000), to: tomorrow, bucket: "day", label: "Last 7 days" };
    case "month":
      return { from: new Date(start.getTime() - 29 * 86400_000), to: tomorrow, bucket: "day", label: "Last 30 days" };
    case "year":
      return { from: new Date(start.getTime() - 364 * 86400_000), to: tomorrow, bucket: "month", label: "Last 12 months" };
    default:
      return { from: start, to: tomorrow, bucket: "day", label: "Today" };
  }
}

/** Adds empty days or months so charts show quiet periods instead of skipping them. */
export function fillSeries(series: SalesReport["series"], from: Date, to: Date, bucket: Bucket) {
  if (bucket !== "day" && bucket !== "month") return series;
  const key = (iso: string) => iso.slice(0, bucket === "day" ? 10 : 7);
  const have = new Map(series.map((s) => [key(s.bucket), s]));
  const out: SalesReport["series"] = [];
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });
  for (let t = from.getTime(); t < to.getTime(); t += 86400_000) {
    const day = fmt.format(new Date(t));
    const k = bucket === "day" ? day : day.slice(0, 7);
    if (out.length && key(out[out.length - 1].bucket) === k) continue;
    out.push(have.get(k) ?? { bucket: bucket === "day" ? `${day}T00:00:00` : `${k}-01T00:00:00`, revenue: 0, orders: 0 });
  }
  return out.length > 400 ? series : out;
}

/** Calls the owner-only sb_sales_analytics database function (busy hours, splits, comparison period). */
export async function salesAnalytics(from: Date, to: Date, prevFrom?: Date, prevTo?: Date) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sb_sales_analytics", {
    p_from: from.toISOString(),
    p_to: to.toISOString(),
    ...(prevFrom && prevTo ? { p_prev_from: prevFrom.toISOString(), p_prev_to: prevTo.toISOString() } : {}),
  });
  if (error) return { analytics: null, error: error.message };
  return { analytics: normaliseAnalytics(data), error: null };
}
