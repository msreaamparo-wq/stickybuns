-- Stickybuns delivery-by-distance test. One DO block, rolled back by the final exception.
-- Result line: "SB_TEST_RESULTS passed=N failed=M | ...".
do $test$
declare
  v_prod uuid; q jsonb; r jsonb; ok boolean; n numeric;
  passed int := 0; failed int := 0; failures text := '';
  -- Test-only location: the numbers below are made up for this test and are rolled back.
  c_lat constant double precision := 10.0; c_lng constant double precision := 124.0;
begin
  update public.sb_business_settings set accepting_orders = true, delivery_confirmed = true,
    delivery_area = 'Test area', delivery_fee = 50, delivery_base_km = 4, delivery_per_km = 15, delivery_max_km = 15,
    enabled_order_types = array['pickup','dine_in','delivery'], cafe_lat = c_lat, cafe_lng = c_lng where id = 1;
  select id into v_prod from public.sb_products where name = 'Cappuccino' limit 1;
  update public.sb_products set is_published = true, price_approved = true, is_available = true where id = v_prod;

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';

  -- ~2.2 km away: base fee.
  q := public.sb_delivery_quote(c_lat + 0.02, c_lng);
  if (q->>'available')::boolean and (q->>'fee')::numeric = 50 then passed := passed + 1; else failed := failed + 1; failures := failures || ' near_fee ' || q::text || ';'; end if;
  -- ~5.6 km away: 50 + 2 started km past 4 km x 15 = 80.
  q := public.sb_delivery_quote(c_lat + 0.05, c_lng);
  if (q->>'fee')::numeric = 80 then passed := passed + 1; else failed := failed + 1; failures := failures || ' mid_fee ' || q::text || ';'; end if;
  -- ~22 km away: outside the area.
  q := public.sb_delivery_quote(c_lat + 0.2, c_lng);
  if not (q->>'available')::boolean then passed := passed + 1; else failed := failed + 1; failures := failures || ' far_allowed;'; end if;

  -- The order charges the database's fee, not anything the browser says.
  r := public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod, 'quantity', 1)),
        'Test Customer', '09171234567', 'delivery', null, 'cash', null, 'Test street, near the test chapel', null,
        c_lat + 0.05, c_lng);
  if (r->>'delivery_fee')::numeric = 80 then passed := passed + 1; else failed := failed + 1; failures := failures || ' order_fee ' || r::text || ';'; end if;

  begin
    perform public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod, 'quantity', 1)),
      'Test Customer', '09171234568', 'delivery', null, 'cash', null, 'Test street, near the test chapel', null, null, null);
    ok := false;
  exception when others then ok := sqlerrm like '%pin%'; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' no_pin_allowed;'; end if;

  begin
    perform public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod, 'quantity', 1)),
      'Test Customer', '09171234569', 'delivery', null, 'cash', null, 'Test street, near the test chapel', null, c_lat + 0.2, c_lng);
    ok := false;
  exception when others then ok := sqlerrm like '%up to 15 km%'; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' far_order_allowed;'; end if;

  -- Pickup is unaffected.
  r := public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod, 'quantity', 1)),
        'Test Customer', '09171234570', 'pickup');
  if (r->>'delivery_fee')::numeric = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' pickup_fee;'; end if;

  -- Dine-in needs no table number.
  begin
    r := public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod, 'quantity', 1)),
          'Test Customer', '09171234571', 'dine_in');
    ok := r ? 'order_number';
  exception when others then ok := false; failures := failures || ' dine_in_error ' || sqlerrm || ';'; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' dine_in_no_table;'; end if;

  execute 'reset role';
  raise exception 'SB_TEST_RESULTS passed=% failed=% |%', passed, failed, coalesce(nullif(failures, ''), ' none');
end
$test$;
