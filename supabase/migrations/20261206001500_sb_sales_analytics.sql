-- Owner analytics: busy hours and days, order types, payment methods, repeat customers and
-- cancel rate, with the same headline figures for a comparison period. Read-only and owner-only.
-- Additive: sb_sales_report is unchanged.
create or replace function public.sb_sales_analytics(
  p_from timestamptz, p_to timestamptz,
  p_prev_from timestamptz default null, p_prev_to timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_pf timestamptz; v_pt timestamptz; r jsonb;
begin
  if not public.sb_is_owner() then raise exception 'Owner access required'; end if;
  if p_from is null or p_to is null or p_to <= p_from then raise exception 'Choose a valid date range'; end if;
  if p_to - p_from > interval '5 years' then raise exception 'Date range is too long'; end if;
  v_pt := coalesce(p_prev_to, p_from);
  v_pf := coalesce(p_prev_from, p_from - (p_to - p_from));

  with o as (
    select * from public.sb_orders where created_at >= p_from and created_at < p_to
  ), live as (
    select * from o where status <> 'cancelled'
  ), paid as (
    select * from o where payment_status = 'paid'
  ), po as (
    select * from public.sb_orders where created_at >= v_pf and created_at < v_pt
  ), phones as (
    select distinct regexp_replace(customer_phone, '\D', '', 'g') ph from live
    where coalesce(customer_phone, '') <> ''
  )
  select jsonb_build_object(
    'current', jsonb_build_object(
      'paid_revenue', coalesce((select sum(total) from paid), 0),
      'paid_orders', (select count(*) from paid),
      'total_orders', (select count(*) from o),
      'cancelled_orders', (select count(*) from o where status = 'cancelled')),
    'previous', jsonb_build_object(
      'paid_revenue', coalesce((select sum(total) from po where payment_status = 'paid'), 0),
      'paid_orders', (select count(*) from po where payment_status = 'paid'),
      'total_orders', (select count(*) from po),
      'cancelled_orders', (select count(*) from po where status = 'cancelled')),
    'previous_series', (select coalesce(jsonb_agg(jsonb_build_object('bucket', b, 'revenue', rev) order by b), '[]') from (
        select date_trunc('day', created_at at time zone 'Asia/Manila') b, sum(total) rev
        from po where payment_status = 'paid' group by 1) x),
    'by_hour', (select coalesce(jsonb_object_agg(h, n), '{}') from (
        select extract(hour from created_at at time zone 'Asia/Manila')::int h, count(*) n from live group by 1) x),
    'by_weekday', (select coalesce(jsonb_object_agg(d, n), '{}') from (
        select extract(isodow from created_at at time zone 'Asia/Manila')::int d, count(*) n from live group by 1) x),
    'by_type', (select coalesce(jsonb_object_agg(t, jsonb_build_object('orders', n, 'revenue', rev)), '{}') from (
        select order_type t, count(*) n, coalesce(sum(total) filter (where payment_status = 'paid'), 0) rev from live group by 1) x),
    'by_payment', (select coalesce(jsonb_object_agg(m, jsonb_build_object('orders', n, 'revenue', rev)), '{}') from (
        select coalesce(payment_method, 'cash') m, count(*) n, coalesce(sum(total) filter (where payment_status = 'paid'), 0) rev from live group by 1) x),
    'customers', (select count(*) from phones),
    'returning_customers', (select count(*) from phones p where (
        select count(*) from public.sb_orders x
        where x.status <> 'cancelled' and x.created_at < p_to
          and regexp_replace(x.customer_phone, '\D', '', 'g') = p.ph) > 1)
  ) into r;
  return r;
end $$;
revoke all on function public.sb_sales_analytics(timestamptz, timestamptz, timestamptz, timestamptz) from public, anon;
grant execute on function public.sb_sales_analytics(timestamptz, timestamptz, timestamptz, timestamptz) to authenticated;
