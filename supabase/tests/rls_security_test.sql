-- Stickybuns security test.
-- Runs entirely inside one DO block and ends by raising an exception that carries the results,
-- so every change it makes (test users, orders, payments) is rolled back. Nothing is left behind.
-- Run it in the Supabase SQL editor (or via the MCP execute_sql tool). Read the result line:
-- "SB_TEST_RESULTS passed=N failed=M | ..." lists any failures.
do $test$
declare
  v_owner uuid := gen_random_uuid();
  v_staff uuid := gen_random_uuid();
  v_cust_a uuid := gen_random_uuid();
  v_cust_b uuid := gen_random_uuid();
  v_prod uuid; v_var uuid; v_prod_plain uuid;
  r jsonb; v_order uuid; v_order_num text; v_token text; v_order_b uuid;
  n int; ok boolean; msg text;
  passed int := 0; failed int := 0; failures text := '';
begin
  -- ---------- setup as the database owner ----------
  insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', e, '{}', '{}', now(), now()
  from (values (v_owner, 'sbtest-owner@example.test'), (v_staff, 'sbtest-staff@example.test'),
               (v_cust_a, 'sbtest-a@example.test'), (v_cust_b, 'sbtest-b@example.test')) x(u, e);
  insert into public.sb_profiles (id, full_name, role, is_active, can_record_payments, can_edit_menu) values
    (v_owner, 'Test Owner', 'owner', true, true, true),
    (v_staff, 'Test Staff', 'staff', true, true, true),
    (v_cust_a, 'Customer A', 'customer', true, false, false),
    (v_cust_b, 'Customer B', 'customer', true, false, false);
  update public.sb_business_settings set accepting_orders = true where id = 1;

  select id into v_prod from public.sb_products where name = 'Spanish Latte' limit 1;
  update public.sb_products set is_published = true, price_approved = true, is_available = true where id = v_prod;
  select id into v_var from public.sb_product_variants where product_id = v_prod order by display_order limit 1;
  select id into v_prod_plain from public.sb_products where name = 'Honey Americano' limit 1;
  update public.sb_products set is_published = true, price_approved = true, is_available = true where id = v_prod_plain;

  -- ---------- anonymous visitor ----------
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';

  begin select count(*) into n from public.sb_orders; ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_can_read_orders;'; end if;

  -- Tampered price in the request is ignored: the database uses its own prices.
  r := public.sb_place_order(
    jsonb_build_array(jsonb_build_object('product_id', v_prod, 'variant_id', v_var, 'quantity', 2, 'price', 1),
                      jsonb_build_object('product_id', v_prod_plain, 'quantity', 1, 'total', 0)),
    'Guest Tester', '09171234567', 'pickup', null, 'cash', 'No sugar');
  v_order := (r->>'order_id')::uuid; v_order_num := r->>'order_number'; v_token := r->>'tracking_token';
  if (r->>'total')::numeric = 2 * (select price from public.sb_product_variants where id = v_var) + (select base_price from public.sb_products where id = v_prod_plain)
  then passed := passed + 1; else failed := failed + 1; failures := failures || ' server_total_wrong;'; end if;

  r := public.sb_track_order(v_order_num, v_token);
  if r->>'status' = 'pending' then passed := passed + 1; else failed := failed + 1; failures := failures || ' track_with_token;'; end if;

  begin r := public.sb_track_order(v_order_num, repeat('0', 36)); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' track_wrong_token_allowed;'; end if;

  begin perform public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod, 'variant_id', v_var, 'quantity', 1)),
    'Guest', '09171234567', 'delivery', null, 'cash', null); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' delivery_allowed_without_confirmation;'; end if;

  begin perform public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod, 'variant_id', v_var, 'quantity', 1)),
    'Guest', '09171234567', 'pickup', null, 'gcash', null); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' gcash_allowed_without_setup;'; end if;

  begin insert into public.sb_products(name) values ('hack'); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_insert_product;'; end if;

  begin execute 'truncate public.sb_products cascade'; ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_truncate;'; end if;

  select count(*) into n from public.sb_products where not is_published;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_sees_drafts;'; end if;

  begin perform public.sb_update_order_status(v_order, 'confirmed', null); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_update_status;'; end if;

  -- ---------- customer A ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_cust_a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  r := public.sb_place_order(jsonb_build_array(jsonb_build_object('product_id', v_prod_plain, 'quantity', 1)),
    'Customer A', '09170000001', 'dine_in', '4', 'cash', null);
  v_order_b := (r->>'order_id')::uuid;
  select count(*) into n from public.sb_orders where id = v_order_b;
  if n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_cannot_see_own_order;'; end if;
  select count(*) into n from public.sb_orders where id = v_order;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_sees_guest_order;'; end if;

  begin update public.sb_profiles set role = 'owner' where id = v_cust_a; ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_role_escalation;'; end if;

  begin perform public.sb_update_order_status(v_order_b, 'confirmed', null); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_update_status;'; end if;

  begin perform public.sb_record_payment(v_order_b, 'cash', 1000, null); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_record_payment;'; end if;

  update public.sb_products set base_price = 1 where id = v_prod_plain; get diagnostics n = row_count;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_changed_price;'; end if;

  -- ---------- customer B ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_cust_b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.sb_orders;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_b_sees_others;'; end if;
  begin r := public.sb_track_order(r->>'order_number', null); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_b_tracks_a;'; end if;
  select count(*) into n from public.sb_profiles where id <> v_cust_b;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_reads_profiles;'; end if;

  -- ---------- staff ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_staff, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.sb_orders where id in (v_order, v_order_b);
  if n = 2 then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_cannot_see_orders;'; end if;

  perform public.sb_update_order_status(v_order, 'confirmed', null);
  perform public.sb_update_order_status(v_order, 'preparing', null);
  perform public.sb_update_order_status(v_order, 'ready', null);
  begin perform public.sb_update_order_status(v_order, 'completed', null); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' complete_without_payment;'; end if;
  perform public.sb_record_payment(v_order, 'cash', 1000, null);
  perform public.sb_update_order_status(v_order, 'completed', null);
  select count(*) into n from public.sb_order_status_history where order_id = v_order;
  if n = 5 then passed := passed + 1; else failed := failed + 1; failures := failures || ' history_count_' || n || ';'; end if;

  begin perform public.sb_update_order_status(v_order_b, 'cancelled', ''); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' cancel_without_reason;'; end if;

  begin update public.sb_products set base_price = 1 where id = v_prod_plain; ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_changed_price;'; end if;

  update public.sb_products set is_available = false where id = v_prod_plain; get diagnostics n = row_count;
  if n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_cannot_toggle_availability;'; end if;

  update public.sb_business_settings set business_name = 'hacked' where id = 1; get diagnostics n = row_count;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_changed_settings;'; end if;

  select count(*) into n from public.sb_audit_logs;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_reads_audit;'; end if;

  begin r := public.sb_sales_report(now() - interval '1 day', now() + interval '1 day', 'day'); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_reads_reports;'; end if;

  begin update public.sb_profiles set can_edit_menu = true, role = 'owner' where id = v_staff; ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_self_escalation;'; end if;

  begin delete from public.sb_payments; get diagnostics n = row_count; ok := (n = 0); exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_deleted_payments;'; end if;

  begin perform public.sb_refund_order(v_order, 'test'); ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_refund;'; end if;

  -- ---------- owner ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  r := public.sb_sales_report(now() - interval '1 day', now() + interval '1 day', 'day');
  if (r->>'paid_orders')::int >= 1 and (r->>'paid_revenue')::numeric > 0 then passed := passed + 1;
  else failed := failed + 1; failures := failures || ' owner_report;'; end if;

  update public.sb_products set base_price = 175 where id = v_prod_plain; get diagnostics n = row_count;
  if n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' owner_cannot_change_price;'; end if;

  -- Old orders keep their price snapshot after a price change.
  select unit_price_snapshot into msg from public.sb_order_items where order_id = v_order_b;
  if msg::numeric <> 175 then passed := passed + 1; else failed := failed + 1; failures := failures || ' snapshot_changed;'; end if;

  perform public.sb_refund_order(v_order, 'Customer changed their mind');
  select count(*) into n from public.sb_orders where id = v_order and payment_status = 'refunded';
  if n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' owner_refund;'; end if;

  begin update public.sb_profiles set role = 'owner' where id = v_staff; ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' owner_promotes_to_owner;'; end if;

  begin update public.sb_business_settings set enabled_payment_methods = array['cash','gcash'] where id = 1; ok := false; exception when others then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' gcash_enabled_without_details;'; end if;

  select count(*) into n from public.sb_audit_logs where action like 'status:%' and entity_id = v_order::text;
  if n >= 4 then passed := passed + 1; else failed := failed + 1; failures := failures || ' audit_missing;'; end if;

  execute 'reset role';
  raise exception 'SB_TEST_RESULTS passed=% failed=% |%', passed, failed, coalesce(nullif(failures, ''), ' none');
end
$test$;
