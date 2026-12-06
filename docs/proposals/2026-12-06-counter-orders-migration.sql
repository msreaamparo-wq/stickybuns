-- PROPOSAL ONLY. NOT APPLIED. Needs the owner's approval before it is moved to supabase/migrations.
--
-- Why: counter (walk-in / phone) orders already work with no database change, through sb_place_order.
-- That function was written for website customers, so it has three limits at the counter:
--   1. a contact number is always required (some walk-ins don't give one);
--   2. it refuses every order while "Accept online orders" is off (the counter may still be open);
--   3. where the order came from is only written in the note ("Walk-in order").
--
-- What this would change:
--   * adds sb_orders.source ('online' | 'walk_in' | 'phone'), default 'online' (existing rows stay 'online');
--   * adds sb_place_counter_order(...), callable only by the owner (sb_is_owner()), which
--     - prices every line from approved menu prices exactly like sb_place_order (same checks),
--     - allows an empty phone for walk-ins, ignores accepting_orders, skips the per-phone rate limit,
--     - writes source, the status history row and an audit entry.
-- What it does NOT change: RLS policies, grants on existing tables, sb_place_order, payments, refunds.

alter table public.sb_orders
  add column if not exists source text not null default 'online'
  check (source in ('online', 'walk_in', 'phone'));

-- The function body would copy sb_place_order's item loop (product, option and price checks)
-- unchanged, with these differences only:
--   if not public.sb_is_owner() then raise exception 'Only the owner can take counter orders'; end if;
--   phone: optional when p_source = 'walk_in', otherwise validated as in sb_place_order;
--   no accepting_orders check, no 15-minute rate limit;
--   insert ... source = p_source;
-- revoke all on function public.sb_place_counter_order(...) from public, anon;
-- grant execute on function public.sb_place_counter_order(...) to authenticated;
