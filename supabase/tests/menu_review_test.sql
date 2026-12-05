-- Stickybuns menu review test: the approval rule and the owner's atomic save.
-- Like rls_security_test.sql, it runs in one DO block and ends by raising an exception that
-- carries the results, so every change it makes is rolled back. Read the result line:
-- "SB_TEST_RESULTS passed=N failed=M | ..." lists any failures.
--
-- Approval is checked at commit (deferred). The test imitates a commit by switching the
-- constraints to IMMEDIATE, which runs every pending check at that moment.
do $test$
declare
  v_owner uuid := gen_random_uuid();
  v_staff uuid := gen_random_uuid();
  v_cust uuid := gen_random_uuid();
  v_latte uuid; v_v1 uuid; v_v2 uuid; v_capp uuid; v_flat uuid; v_new uuid;
  r jsonb; n int; ok boolean;
  passed int := 0; failed int := 0; failures text := '';
begin
  -- ---------- setup as the database owner ----------
  insert into auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', e, '{}', '{}', now(), now()
  from (values (v_owner, 'sbmenu-owner@example.test'), (v_staff, 'sbmenu-staff@example.test'),
               (v_cust, 'sbmenu-cust@example.test')) x(u, e);
  insert into public.sb_profiles (id, full_name, role, is_active, can_record_payments, can_edit_menu) values
    (v_owner, 'Test Owner', 'owner', true, true, true),
    (v_staff, 'Test Staff', 'staff', true, true, true),
    (v_cust, 'Test Customer', 'customer', true, false, false);

  -- Draft items from the seed: two with placeholder options, one with a single base price.
  select id into v_latte from public.sb_products where name = 'Spanish Latte' limit 1;
  select id into v_flat from public.sb_products where name = 'Flat White' limit 1;
  select id into v_capp from public.sb_products where name = 'Cappuccino' limit 1;
  select id into v_v1 from public.sb_product_variants where product_id = v_latte order by display_order limit 1;
  select id into v_v2 from public.sb_product_variants where product_id = v_latte order by display_order offset 1 limit 1;
  update public.sb_products set price_approved = false, is_published = true, archived_at = null, menu_group = null
   where id in (v_latte, v_flat, v_capp);
  if v_latte is null or v_v2 is null or v_capp is null or v_flat is null then
    raise exception 'SB_TEST_RESULTS passed=0 failed=1 | seed items missing';
  end if;
  execute 'set constraints all deferred';

  -- ---------- owner ----------
  perform set_config('request.jwt.claims', json_build_object('sub', v_owner, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- Approving an item whose options are still "Option 1/2" is refused at commit.
  begin
    update public.sb_products set price_approved = true where id = v_latte;
    execute 'set constraints all immediate';
    ok := false;
  exception when check_violation then ok := true; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' placeholder_direct_approve;'; end if;

  -- The owner save refuses it too, with a readable reason.
  begin
    perform public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_latte, 'price_approved', true)));
    ok := false;
  exception when check_violation then ok := sqlerrm like 'SB_MENU_ERRORS%placeholder%'; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' placeholder_rpc_approve;'; end if;

  -- A zero price is refused and the whole save rolls back (the other row keeps its name).
  begin
    perform public.sb_save_menu_items(jsonb_build_array(
      jsonb_build_object('id', v_capp, 'name', 'Cappuccino renamed in test'),
      jsonb_build_object('id', v_latte, 'variants', jsonb_build_array(
        jsonb_build_object('id', v_v1, 'variant_name', 'Test size A', 'price', 0)))));
    ok := false;
  exception when check_violation then ok := sqlerrm like '%more than%'; end;
  select count(*) into n from public.sb_products where id = v_capp and name = 'Cappuccino';
  if ok and n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' zero_price_or_not_atomic;'; end if;

  -- Negative and non-numeric prices are refused.
  begin
    perform public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_capp, 'base_price', -5)));
    ok := false;
  exception when check_violation then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' negative_price;'; end if;
  begin
    perform public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_capp, 'base_price', '12abc')));
    ok := false;
  exception when check_violation then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' invalid_price;'; end if;

  -- Renaming the options and approving in one save works, and passes the commit check.
  begin
    r := public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_latte, 'price_approved', true,
      'variants', jsonb_build_array(
        jsonb_build_object('id', v_v1, 'variant_name', 'Test size A', 'price', 130),
        jsonb_build_object('id', v_v2, 'variant_name', 'Test size B', 'price', 150)))));
    execute 'set constraints all immediate';
    select count(*) into n from public.sb_products where id = v_latte and price_approved and price_status = 'approved';
    ok := n = 1 and (r->>'saved')::int = 1;
  exception when others then ok := false; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' rename_and_approve;'; end if;

  -- Once approved, an option price can't drop to zero, and all options can't be switched off.
  begin
    update public.sb_product_variants set price = 0 where id = v_v1;
    execute 'set constraints all immediate';
    ok := false;
  exception when check_violation then ok := true; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' approved_option_zero;'; end if;
  begin
    update public.sb_product_variants set is_active = false where product_id = v_latte;
    execute 'set constraints all immediate';
    ok := false;
  exception when check_violation then ok := true; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' approved_all_options_off;'; end if;

  -- A single base price above zero can be approved; clearing it afterwards is refused.
  begin
    update public.sb_products set price_approved = true where id = v_capp;
    execute 'set constraints all immediate';
    ok := true;
  exception when others then ok := false; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' base_price_approve;'; end if;
  begin
    update public.sb_products set base_price = null where id = v_capp;
    execute 'set constraints all immediate';
    ok := false;
  exception when check_violation then ok := true; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' approved_price_cleared;'; end if;

  -- Groups: the owner can set one; the public pending list returns it.
  perform public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_flat, 'menu_group', 'Test group')));
  select count(*) into n from public.sb_products where id = v_flat and menu_group = 'Test group';
  if n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' menu_group_saved;'; end if;

  -- A new item starts hidden and unapproved.
  r := public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('name', 'Test draft item',
    'category_id', (select category_id from public.sb_products where id = v_capp))));
  v_new := (r->'ids'->>0)::uuid;
  select count(*) into n from public.sb_products where id = v_new and not is_published and not price_approved;
  if n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' new_item_hidden;'; end if;

  -- ---------- staff ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_staff, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  begin
    perform public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_flat, 'base_price', 99)));
    ok := false;
  exception when insufficient_privilege then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_uses_owner_save;'; end if;

  begin
    update public.sb_products set price_approved = true where id = v_flat;
    execute 'set constraints all immediate';
    ok := false;
  exception when others then ok := true; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_approves;'; end if;

  -- Staff can still mark an approved item sold out (availability is theirs to change).
  begin
    update public.sb_products set is_available = false where id = v_latte;
    get diagnostics n = row_count;
    execute 'set constraints all immediate';
    ok := n = 1;
  exception when others then ok := false; end;
  execute 'set constraints all deferred';
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' staff_sold_out;'; end if;

  -- ---------- customer ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', v_cust, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin
    perform public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_flat, 'price_approved', true)));
    ok := false;
  exception when insufficient_privilege then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' customer_uses_owner_save;'; end if;

  -- ---------- anonymous visitor ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  begin
    perform public.sb_save_menu_items(jsonb_build_array(jsonb_build_object('id', v_flat, 'price_approved', true)));
    ok := false;
  exception when insufficient_privilege then ok := true; end;
  if ok then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_uses_owner_save;'; end if;

  select count(*) into n from public.sb_menu_pending() where id = v_flat and menu_group = 'Test group';
  if n = 1 then passed := passed + 1; else failed := failed + 1; failures := failures || ' pending_group;'; end if;

  -- Visitors see the approved item with its renamed options, never the unapproved draft prices.
  select count(*) into n from public.sb_product_variants where product_id = v_latte and variant_name like 'Test size %';
  if n = 2 then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_sees_approved_options;'; end if;
  select count(*) into n from public.sb_product_variants where product_id = v_flat;
  if n = 0 then passed := passed + 1; else failed := failed + 1; failures := failures || ' anon_sees_draft_prices;'; end if;

  execute 'reset role';
  raise exception 'SB_TEST_RESULTS passed=% failed=% |%', passed, failed, coalesce(nullif(failures, ''), ' none');
end
$test$;
