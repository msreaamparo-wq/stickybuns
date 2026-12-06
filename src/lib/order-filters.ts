import { z } from "zod";

export const PAGE_SIZE = 25;

const filters = z.object({
  q: z.string().trim().max(60).optional().catch(undefined),
  status: z.enum(["pending", "confirmed", "preparing", "ready", "completed", "cancelled"]).optional().catch(undefined),
  payment: z.enum(["unpaid", "paid", "refunded"]).optional().catch(undefined),
  type: z.enum(["pickup", "dine_in", "delivery"]).optional().catch(undefined),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10000).optional().catch(1),
});

export type OrderFilters = z.infer<typeof filters>;

export function parseOrderFilters(sp: Record<string, string | string[] | undefined>): OrderFilters {
  const flat = Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  return filters.parse(flat);
}

/** Manila calendar date (YYYY-MM-DD) to the UTC instant at its start. */
export function manilaDayStart(day: string) {
  return new Date(`${day}T00:00:00+08:00`).toISOString();
}

export function manilaDayEnd(day: string) {
  return new Date(new Date(`${day}T00:00:00+08:00`).getTime() + 86400_000).toISOString();
}

/** Remove characters that have meaning inside a PostgREST or() filter. */
export function safeSearch(q: string) {
  return q.replace(/[^\p{L}\p{N}\s+-]/gu, "").slice(0, 60);
}

/** Manila calendar day for a date, as YYYY-MM-DD. */
export function manilaDay(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(d);
}

/** The last `days` days up to today, in Manila time. */
export function lastDays(days: number) {
  const now = new Date();
  return { from: manilaDay(new Date(now.getTime() - (days - 1) * 86400_000)), to: manilaDay(now) };
}

/** How many filters are set, not counting the search box or the page number. */
export function activeFilterCount(f: OrderFilters) {
  return [f.status, f.payment, f.type, f.from, f.to].filter(Boolean).length;
}

/** True when anything narrows the list, including a search. */
export function hasFilters(f: OrderFilters) {
  return Boolean(f.q) || activeFilterCount(f) > 0;
}
