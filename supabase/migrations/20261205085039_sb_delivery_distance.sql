-- Delivery fee by distance.
--
-- The cafe's own location and a simple rule: the base delivery fee (delivery_fee) covers up to
-- delivery_base_km; each started kilometre after that adds delivery_per_km; nothing is
-- delivered past delivery_max_km. Distance is a straight line from the cafe to the customer's
-- map pin. Until the cafe's location is set, delivery keeps the flat fee as before.

alter table public.sb_business_settings
  add column if not exists cafe_lat double precision,
  add column if not exists cafe_lng double precision,
  add column if not exists delivery_base_km numeric(5,2) not null default 4,
  add column if not exists delivery_per_km numeric(10,2) not null default 0,
  add column if not exists delivery_max_km numeric(5,2) not null default 15;
alter table public.sb_business_settings drop constraint if exists sb_settings_cafe_location;
alter table public.sb_business_settings add constraint sb_settings_cafe_location check (
  (cafe_lat is null and cafe_lng is null)
  or (cafe_lat between -90 and 90 and cafe_lng between -180 and 180));
alter table public.sb_business_settings drop constraint if exists sb_settings_delivery_distance;
alter table public.sb_business_settings add constraint sb_settings_delivery_distance check (
  delivery_base_km >= 0 and delivery_per_km >= 0 and delivery_per_km <= 1000
  and delivery_max_km > 0 and delivery_max_km <= 100 and delivery_base_km <= delivery_max_km);

-- Straight-line distance in kilometres (haversine).
create or replace function public.sb_distance_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable set search_path = public as $$
  select 2 * 6371.0088 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))
$$;

-- What delivery to a pin would cost. Public: it only uses the cafe's published settings.
create or replace function public.sb_delivery_quote(p_lat double precision, p_lng double precision)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.sb_business_settings; d double precision; v_fee numeric;
begin
  select * into s from public.sb_business_settings where id = 1;
  if not found or not s.delivery_confirmed or not ('delivery' = any(s.enabled_order_types)) then
    return jsonb_build_object('available', false, 'reason', 'Delivery is not available right now'); end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    return jsonb_build_object('available', false, 'reason', 'Please pin your delivery location on the map'); end if;
  if s.cafe_lat is null or s.cafe_lng is null then
    return jsonb_build_object('available', true, 'distance_km', null, 'fee', coalesce(s.delivery_fee, 0)); end if;
  d := public.sb_distance_km(s.cafe_lat, s.cafe_lng, p_lat, p_lng);
  if d > s.delivery_max_km then
    return jsonb_build_object('available', false, 'distance_km', round(d::numeric, 1),
      'reason', format('Sorry, we deliver up to %s km from the cafe', trim(to_char(s.delivery_max_km, 'FM990.##')))); end if;
  v_fee := coalesce(s.delivery_fee, 0) + s.delivery_per_km * ceil(greatest(0, d - s.delivery_base_km));
  return jsonb_build_object('available', true, 'distance_km', round(d::numeric, 1), 'fee', v_fee);
end $$;
revoke all on function public.sb_delivery_quote(double precision, double precision) from public;
grant execute on function public.sb_delivery_quote(double precision, double precision) to anon, authenticated;

-- Same order flow, plus the customer's map pin for delivery. The old signature is replaced;
-- the new arguments have defaults, so calls that leave them out still match.
drop function if exists public.sb_place_order(jsonb,text,text,text,text,text,text,text,timestamptz);
create function public.sb_place_order(
  p_items jsonb, p_customer_name text, p_customer_phone text, p_order_type text,
  p_table_number text default null, p_payment_method text default 'cash', p_instructions text default null,
  p_delivery_address text default null, p_pickup_at timestamptz default null,
  p_delivery_lat double precision default null, p_delivery_lng double precision default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  s public.sb_business_settings; it jsonb; p public.sb_products; v public.sb_product_variants;
  v_qty int; v_price numeric; v_sub numeric := 0; v_fee numeric; v_delivery_fee numeric := 0; v_order_id uuid; v_num text;
  v_token text; v_customer uuid; v_name text; v_phone text; v_lines jsonb := '[]'::jsonb; v_recent int;
  v_address text; v_pickup timestamptz; q jsonb;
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
    if s.cafe_lat is null or s.cafe_lng is null then
      v_delivery_fee := coalesce(s.delivery_fee, 0);
    else
      -- The fee comes from the distance to the pin, worked out here, never from the browser.
      if p_delivery_lat is null or p_delivery_lng is null then
        raise exception 'Please pin your delivery location on the map'; end if;
      q := public.sb_delivery_quote(p_delivery_lat, p_delivery_lng);
      if not (q->>'available')::boolean then raise exception '%', q->>'reason'; end if;
      v_delivery_fee := (q->>'fee')::numeric;
    end if;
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
grant execute on function public.sb_place_order(jsonb,text,text,text,text,text,text,text,timestamptz,double precision,double precision) to anon, authenticated;

