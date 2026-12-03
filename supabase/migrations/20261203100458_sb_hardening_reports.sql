-- Stickybuns: hardening, storage buckets, realtime, reports, missing draft items

-- 1. Table privileges: RLS does not cover TRUNCATE, so remove it (and other unused grants) from API roles.
do $$ declare t text; begin
  foreach t in array array['sb_profiles','sb_categories','sb_products','sb_product_variants','sb_orders','sb_order_items',
    'sb_order_status_history','sb_payments','sb_business_settings','sb_gallery_images','sb_customer_inquiries','sb_audit_logs'] loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
    execute format('revoke insert, update, delete on public.%I from anon', t);
  end loop;
end $$;
revoke insert, delete on public.sb_business_settings from authenticated;
revoke execute on function public.sb_touch_updated_at() from public, anon, authenticated;

-- 2. Menu guard: staff with menu access may only toggle availability. Prices, approval,
--    publishing and archiving stay with the owner.
create or replace function public.sb_menu_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  if current_user not in ('anon','authenticated') or public.sb_is_owner() then return coalesce(new, old); end if;
  if tg_table_name = 'sb_products' then
    if tg_op <> 'UPDATE' or (to_jsonb(new) - 'is_available' - 'updated_at') is distinct from (to_jsonb(old) - 'is_available' - 'updated_at') then
      raise exception 'Only the owner can change menu details. Staff can change availability only.';
    end if;
  else
    if tg_op <> 'UPDATE' or (to_jsonb(new) - 'is_active' - 'updated_at') is distinct from (to_jsonb(old) - 'is_active' - 'updated_at') then
      raise exception 'Only the owner can change menu options. Staff can change availability only.';
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists sb_products_menu_guard on public.sb_products;
create trigger sb_products_menu_guard before insert or update or delete on public.sb_products
  for each row execute function public.sb_menu_guard();
drop trigger if exists sb_variants_menu_guard on public.sb_product_variants;
create trigger sb_variants_menu_guard before insert or update or delete on public.sb_product_variants
  for each row execute function public.sb_menu_guard();
revoke execute on function public.sb_menu_guard() from public, anon, authenticated;

-- Keep price_status in step with approval.
create or replace function public.sb_price_status_sync() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.price_approved and (tg_op = 'INSERT' or not old.price_approved) then new.price_status := 'approved'; end if;
  if not new.price_approved and new.price_status = 'approved' then new.price_status := 'needs_review'; end if;
  return new;
end $$;
drop trigger if exists sb_products_price_status on public.sb_products;
create trigger sb_products_price_status before insert or update on public.sb_products
  for each row execute function public.sb_price_status_sync();
revoke execute on function public.sb_price_status_sync() from public, anon, authenticated;

-- 3. Storage: separate buckets for product photos and gallery photos (public read, owner write).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('sb-product-photos','sb-product-photos', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
  ('sb-gallery-photos','sb-gallery-photos', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;

drop policy if exists sb_photos_owner_insert on storage.objects;
drop policy if exists sb_photos_owner_update on storage.objects;
drop policy if exists sb_photos_owner_delete on storage.objects;
create policy sb_photos_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('sb-product-photos','sb-gallery-photos') and public.sb_is_owner());
create policy sb_photos_owner_update on storage.objects for update to authenticated
  using (bucket_id in ('sb-product-photos','sb-gallery-photos') and public.sb_is_owner())
  with check (bucket_id in ('sb-product-photos','sb-gallery-photos') and public.sb_is_owner());
create policy sb_photos_owner_delete on storage.objects for delete to authenticated
  using (bucket_id in ('sb-product-photos','sb-gallery-photos') and public.sb_is_owner());

-- 4. Realtime for products (availability) and payments (dashboard counters).
do $$ begin
  begin alter publication supabase_realtime add table public.sb_products; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.sb_payments; exception when duplicate_object then null; end;
end $$;

-- 5. Owner sales report computed in the database from real records.
create or replace function public.sb_sales_report(p_from timestamptz, p_to timestamptz, p_bucket text default 'day')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_bucket text; r jsonb;
begin
  if not public.sb_is_owner() then raise exception 'Owner access required'; end if;
  if p_from is null or p_to is null or p_to <= p_from then raise exception 'Choose a valid date range'; end if;
  if p_to - p_from > interval '5 years' then raise exception 'Date range is too long'; end if;
  v_bucket := case when p_bucket in ('day','week','month','year') then p_bucket else 'day' end;

  with o as (
    select * from public.sb_orders where created_at >= p_from and created_at < p_to
  ), paid as (
    select * from o where payment_status = 'paid'
  )
  select jsonb_build_object(
    'paid_revenue', coalesce((select sum(total) from paid), 0),
    'paid_orders', (select count(*) from paid),
    'unpaid_total', coalesce((select sum(total) from o where payment_status = 'unpaid' and status <> 'cancelled'), 0),
    'unpaid_orders', (select count(*) from o where payment_status = 'unpaid' and status <> 'cancelled'),
    'refunded_total', coalesce((select sum(total) from o where payment_status = 'refunded'), 0),
    'refunded_orders', (select count(*) from o where payment_status = 'refunded'),
    'cancelled_orders', (select count(*) from o where status = 'cancelled'),
    'total_orders', (select count(*) from o),
    'by_status', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from o group by status) s),
    'series', (select coalesce(jsonb_agg(jsonb_build_object('bucket', b, 'revenue', rev, 'orders', n) order by b), '[]') from (
        select date_trunc(v_bucket, created_at at time zone 'Asia/Manila') b, sum(total) rev, count(*) n
        from paid group by 1) x),
    'best_sellers', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'quantity', q, 'revenue', rev) order by q desc), '[]') from (
        select i.product_name_snapshot name, sum(i.quantity) q, sum(i.subtotal) rev
        from public.sb_order_items i join paid on paid.id = i.order_id
        group by 1 order by 2 desc limit 10) x),
    'by_category', (select coalesce(jsonb_agg(jsonb_build_object('category', cat, 'quantity', q, 'revenue', rev) order by rev desc), '[]') from (
        select coalesce(c.name, 'Uncategorised') cat, sum(i.quantity) q, sum(i.subtotal) rev
        from public.sb_order_items i join paid on paid.id = i.order_id
        left join public.sb_products p on p.id = i.product_id
        left join public.sb_categories c on c.id = p.category_id
        group by 1) x)
  ) into r;
  return r;
end $$;
revoke all on function public.sb_sales_report(timestamptz, timestamptz, text) from public, anon;
grant execute on function public.sb_sales_report(timestamptz, timestamptz, text) to authenticated;

-- 6. Starter items named in the brief that were not in the first draft seed (no prices, unpublished).
insert into public.sb_categories(name, display_order) values ('Cakes and Desserts', 7) on conflict (name) do nothing;
insert into public.sb_products(category_id, name, base_price, display_order, is_published, price_approved, price_status, verification_note)
select c.id, s.name, null, s.ord, false, false, 'unverified', 'Starter item from public listings. Confirm the name, set a price and publish.'
from (values
  ('Espresso – White Coffee','Matcha Latte',10),
  ('Coffee Frappe','Coffee Frappe',5),
  ('Pastries and Food','Almond Croissants',6),
  ('Cakes and Desserts','Cakes',1),
  ('Cakes and Desserts','Cake Slices',2),
  ('Cakes and Desserts','Cakesicles',3)
) s(cat, name, ord)
join public.sb_categories c on c.name = s.cat
on conflict (category_id, name) do nothing;
