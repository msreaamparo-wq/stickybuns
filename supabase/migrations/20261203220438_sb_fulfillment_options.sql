-- Pickup times and delivery details for the existing ordering flow.
-- Additive only: existing orders keep working (new columns are nullable or default to 0).

alter table public.sb_orders
  add column if not exists pickup_at timestamptz,
  add column if not exists delivery_address text,
  add column if not exists delivery_fee numeric(10,2) not null default 0;

alter table public.sb_orders drop constraint if exists sb_orders_delivery_address_len;
alter table public.sb_orders add constraint sb_orders_delivery_address_len
  check (delivery_address is null or char_length(delivery_address) between 10 and 300);
alter table public.sb_orders drop constraint if exists sb_orders_delivery_fee_check;
alter table public.sb_orders add constraint sb_orders_delivery_fee_check check (delivery_fee >= 0);
alter table public.sb_orders drop constraint if exists sb_orders_fulfillment_fields;
alter table public.sb_orders add constraint sb_orders_fulfillment_fields check (
  (order_type = 'delivery' and delivery_address is not null and pickup_at is null)
  or (order_type = 'pickup' and delivery_address is null)
  or (order_type = 'dine_in' and delivery_address is null and pickup_at is null)
);

comment on column public.sb_orders.pickup_at is 'Requested pickup time. Null means as soon as possible.';
comment on column public.sb_orders.delivery_address is 'Customer delivery address and landmark (delivery orders only).';
comment on column public.sb_orders.delivery_fee is 'Delivery fee charged on this order, already included in fees and total.';

alter table public.sb_business_settings
  add column if not exists delivery_fee numeric(10,2) not null default 0,
  add column if not exists delivery_area text,
  add column if not exists scheduled_pickup boolean not null default true;
alter table public.sb_business_settings drop constraint if exists sb_settings_delivery_fee_check;
alter table public.sb_business_settings add constraint sb_settings_delivery_fee_check check (delivery_fee >= 0 and delivery_fee <= 1000);
alter table public.sb_business_settings drop constraint if exists sb_settings_delivery_area_len;
alter table public.sb_business_settings add constraint sb_settings_delivery_area_len
  check (delivery_area is null or char_length(delivery_area) <= 200);

comment on column public.sb_business_settings.delivery_fee is 'Flat delivery fee set by the owner.';
comment on column public.sb_business_settings.delivery_area is 'Where the cafe delivers, in the owner''s words. Required before delivery can be enabled.';
comment on column public.sb_business_settings.scheduled_pickup is 'Let customers choose a later pickup time within opening hours.';

-- Delivery also needs a delivery area before it can be switched on.
create or replace function public.sb_settings_guard()
returns trigger language plpgsql set search_path = public as $$
begin
  if 'delivery' = any(new.enabled_order_types) and not new.delivery_confirmed then
    raise exception 'Confirm that the cafe offers delivery before enabling it'; end if;
  if 'delivery' = any(new.enabled_order_types) and coalesce(trim(new.delivery_area),'') = '' then
    raise exception 'Describe where the cafe delivers before enabling delivery'; end if;
  if 'gcash' = any(new.enabled_payment_methods) and (coalesce(trim(new.gcash_number),'') = '' or coalesce(trim(new.gcash_account_name),'') = '') then
    raise exception 'Add the verified GCash account name and number before enabling GCash'; end if;
  if cardinality(new.enabled_order_types) = 0 then raise exception 'Keep at least one order type enabled'; end if;
  if cardinality(new.enabled_payment_methods) = 0 then raise exception 'Keep at least one payment method enabled'; end if;
  return new;
end $$;

-- Is a pickup time inside the cafe's opening hours for that day (Asia/Manila)?
create or replace function public.sb_pickup_time_ok(p_at timestamptz, p_hours jsonb)
returns boolean language plpgsql stable set search_path = public as $$
declare local_ts timestamp := p_at at time zone 'Asia/Manila'; d jsonb; t time;
begin
  select h into d from jsonb_array_elements(p_hours) h where h->>'day' = trim(to_char(local_ts, 'FMDay'));
  if d is null or coalesce((d->>'closed')::boolean, false) or d->>'open' is null or d->>'close' is null then return false; end if;
  t := local_ts::time;
  return t >= (d->>'open')::time and t <= (d->>'close')::time - interval '15 minutes';
end $$;
revoke all on function public.sb_pickup_time_ok(timestamptz, jsonb) from public;

-- Same order flow, now with a pickup time or a delivery address. The old signature is replaced.
drop function if exists public.sb_place_order(jsonb,text,text,text,text,text,text);
create function public.sb_place_order(
  p_items jsonb, p_customer_name text, p_customer_phone text, p_order_type text,
  p_table_number text default null, p_payment_method text default 'cash', p_instructions text default null,
  p_delivery_address text default null, p_pickup_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  s public.sb_business_settings; it jsonb; p public.sb_products; v public.sb_product_variants;
  v_qty int; v_price numeric; v_sub numeric := 0; v_fee numeric; v_delivery_fee numeric := 0; v_order_id uuid; v_num text;
  v_token text; v_customer uuid; v_name text; v_phone text; v_lines jsonb := '[]'::jsonb; v_recent int;
  v_address text; v_pickup timestamptz;
begin
  select * into s from public.sb_business_settings where id = 1;
  if not found or not s.accepting_orders then raise exception 'The cafe is not accepting online orders right now'; end if;
  v_name := trim(coalesce(p_customer_name,''));
  v_phone := regexp_replace(coalesce(p_customer_phone,''), '[^0-9+]', '', 'g');
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'Please enter your name'; end if;
  if v_phone !~ '^\+?[0-9]{7,15}$' then raise exception 'Please enter a valid contact number'; end if;
  if p_order_type is null or not (p_order_type = any(s.enabled_order_types)) then raise exception 'That order type is not available'; end if;
  if p_order_type = 'delivery' and not s.delivery_confirmed then raise exception 'That order type is not available'; end if;
  if p_order_type = 'dine_in' and coalesce(trim(p_table_number),'') = '' then raise exception 'Please enter your table number'; end if;

  if p_order_type = 'delivery' then
    v_address := trim(coalesce(p_delivery_address,''));
    if char_length(v_address) < 10 then raise exception 'Please enter your full delivery address'; end if;
    if char_length(v_address) > 300 then raise exception 'Delivery address is too long'; end if;
    v_delivery_fee := coalesce(s.delivery_fee, 0);
  end if;

  if p_order_type = 'pickup' and p_pickup_at is not null then
    if not s.scheduled_pickup then raise exception 'Choosing a pickup time is not available'; end if;
    if p_pickup_at < now() + interval '15 minutes' then raise exception 'Choose a pickup time at least 15 minutes from now'; end if;
    if p_pickup_at > now() + interval '7 days' then raise exception 'Choose a pickup time within the next 7 days'; end if;
    if not public.sb_pickup_time_ok(p_pickup_at, s.opening_hours) then raise exception 'Choose a pickup time when the cafe is open'; end if;
    v_pickup := p_pickup_at;
  end if;

  if p_payment_method is null or not (p_payment_method = any(s.enabled_payment_methods)) then raise exception 'That payment method is not available'; end if;
  if p_instructions is not null and char_length(p_instructions) > 500 then raise exception 'Instructions are too long'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your cart is empty'; end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'Too many different items in one order'; end if;

  select count(*) into v_recent from public.sb_orders where customer_phone = v_phone and created_at > now() - interval '15 minutes';
  if v_recent >= 5 then raise exception 'Too many orders from this number. Please wait a few minutes or call the cafe.'; end if;

  for it in select * from jsonb_array_elements(p_items) loop
    begin v_qty := (it->>'quantity')::int; exception when others then raise exception 'Invalid quantity'; end;
    if v_qty is null or v_qty < 1 or v_qty > 50 then raise exception 'Quantity must be between 1 and 50'; end if;
    select * into p from public.sb_products where id = (it->>'product_id')::uuid;
    if not found or not p.is_published or not p.price_approved or p.archived_at is not null then
      raise exception 'An item in your cart is no longer on the menu'; end if;
    if not p.is_available then raise exception '% is currently unavailable', p.name; end if;
    v := null;
    if nullif(it->>'variant_id','') is not null then
      select * into v from public.sb_product_variants where id = (it->>'variant_id')::uuid and product_id = p.id and is_active;
      if not found then raise exception 'Selected option for % is not available', p.name; end if;
      v_price := v.price;
    else
      if exists(select 1 from public.sb_product_variants where product_id = p.id and is_active) then
        raise exception 'Please choose an option for %', p.name; end if;
      if p.base_price is null then raise exception '% has no price yet', p.name; end if;
      v_price := p.base_price;
    end if;
    if it->>'instructions' is not null and char_length(it->>'instructions') > 200 then raise exception 'Item note is too long'; end if;
    v_sub := v_sub + v_price * v_qty;
    v_lines := v_lines || jsonb_build_object('product_id', p.id, 'variant_id', v.id, 'name', p.name,
      'variant', v.variant_name, 'price', v_price, 'qty', v_qty, 'note', nullif(trim(it->>'instructions'),''));
  end loop;

  v_fee := coalesce(s.service_fee, 0) + v_delivery_fee;
  if exists(select 1 from public.sb_profiles where id = auth.uid() and role = 'customer' and is_active) then
    v_customer := auth.uid();
  end if;
  v_token := encode(gen_random_bytes(18), 'hex');
  loop
    v_num := 'SB-' || to_char(now() at time zone 'Asia/Manila', 'YYMMDD') || '-' ||
             upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 5));
    exit when not exists(select 1 from public.sb_orders where order_number = v_num);
  end loop;

  insert into public.sb_orders(order_number, customer_id, customer_name, customer_phone, guest_tracking_token_hash,
    order_type, table_number, payment_method, subtotal, fees, total, special_instructions,
    pickup_at, delivery_address, delivery_fee)
  values (v_num, v_customer, v_name, v_phone, encode(digest(v_token, 'sha256'), 'hex'),
    p_order_type, case when p_order_type = 'dine_in' then left(trim(p_table_number),10) end,
    p_payment_method, v_sub, v_fee, v_sub + v_fee, nullif(trim(p_instructions),''),
    v_pickup, v_address, v_delivery_fee)
  returning id into v_order_id;

  insert into public.sb_order_items(order_id, product_id, variant_id, product_name_snapshot, variant_name_snapshot,
    unit_price_snapshot, quantity, subtotal, instructions)
  select v_order_id, (l->>'product_id')::uuid, nullif(l->>'variant_id','')::uuid, l->>'name', l->>'variant',
    (l->>'price')::numeric, (l->>'qty')::int, (l->>'price')::numeric * (l->>'qty')::int, l->>'note'
  from jsonb_array_elements(v_lines) l;

  insert into public.sb_order_status_history(order_id, previous_status, new_status, changed_by, reason)
  values (v_order_id, null, 'pending', auth.uid(), 'Order placed');

  return jsonb_build_object('order_id', v_order_id, 'order_number', v_num, 'tracking_token', v_token,
    'subtotal', v_sub, 'fees', v_fee, 'delivery_fee', v_delivery_fee, 'total', v_sub + v_fee);
end $$;
grant execute on function public.sb_place_order(jsonb,text,text,text,text,text,text,text,timestamptz) to anon, authenticated;

-- Tracking also returns the pickup time and delivery details (the customer's own).
create or replace function public.sb_track_order(p_order_number text, p_token text default null)
returns jsonb language plpgsql stable security definer set search_path = public, extensions as $$
declare o public.sb_orders;
begin
  select * into o from public.sb_orders where order_number = upper(trim(p_order_number));
  if not found then raise exception 'Order not found'; end if;
  if not ((p_token is not null and o.guest_tracking_token_hash = encode(digest(p_token, 'sha256'), 'hex'))
          or (auth.uid() is not null and o.customer_id = auth.uid())
          or public.sb_is_staff_or_owner()) then
    raise exception 'Order not found';
  end if;
  return jsonb_build_object(
    'order_number', o.order_number, 'customer_name', o.customer_name, 'order_type', o.order_type,
    'table_number', o.table_number, 'status', o.status, 'payment_status', o.payment_status,
    'payment_method', o.payment_method, 'subtotal', o.subtotal, 'fees', o.fees, 'total', o.total,
    'pickup_at', o.pickup_at, 'delivery_address', o.delivery_address, 'delivery_fee', o.delivery_fee,
    'special_instructions', o.special_instructions, 'cancel_reason', o.cancel_reason,
    'created_at', o.created_at, 'updated_at', o.updated_at,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', product_name_snapshot, 'variant', variant_name_snapshot,
       'price', unit_price_snapshot, 'quantity', quantity, 'subtotal', subtotal, 'instructions', instructions)), '[]')
       from public.sb_order_items where order_id = o.id),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('status', new_status, 'at', created_at, 'reason', reason) order by created_at), '[]')
       from public.sb_order_status_history where order_id = o.id));
end $$;
