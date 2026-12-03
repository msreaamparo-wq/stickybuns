import { z } from "zod";

export const PAGE_SIZE = 25;

const filters = z.object({
  q: z.string().trim().max(60).optional().catch(undefined),
  status: z.enum(["pending", "confirmed", "preparing", "ready", "completed", "cancelled"]).optional().catch(undefined),
  payment: z.enum(["unpaid", "paid", "refunded"]).optional().catch(undefined),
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
