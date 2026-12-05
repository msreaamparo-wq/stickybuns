import "server-only";
import { createClient } from "./supabase/server";
import { manilaDayEnd, manilaDayStart, PAGE_SIZE, safeSearch, type OrderFilters } from "./order-filters";
import type { Order, OrderStatus } from "./types";

/** Orders visible to the signed-in staff member or owner (RLS), filtered and paginated. */
export async function queryOrders(f: OrderFilters, opts: { onlyStatuses?: OrderStatus[]; pageSize?: number } = {}) {
  const supabase = await createClient();
  const size = opts.pageSize ?? PAGE_SIZE;
  const page = f.page ?? 1;
  let q = supabase.from("sb_orders").select("*, items:sb_order_items(*)", { count: "exact" });
  if (f.status) q = q.eq("status", f.status);
  else if (opts.onlyStatuses) q = q.in("status", opts.onlyStatuses);
  if (f.payment) q = q.eq("payment_status", f.payment);
  if (f.type) q = q.eq("order_type", f.type);
  if (f.from) q = q.gte("created_at", manilaDayStart(f.from));
  if (f.to) q = q.lt("created_at", manilaDayEnd(f.to));
  if (f.q) {
    const s = safeSearch(f.q);
    if (s) q = q.or(`order_number.ilike.%${s}%,customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%`);
  }
  const { data, error, count } = await q.order("created_at", { ascending: false }).range((page - 1) * size, page * size - 1);
  return { orders: (data ?? []) as Order[], total: count ?? 0, error: error?.message ?? null };
}
