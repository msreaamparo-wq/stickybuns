-- Owner menu review.
--
-- 1. An item can only be approved for ordering when its prices are real: a base price above
--    zero, or active options that all have a price above zero and a real name (not the
--    "Option 1" placeholders from the draft import). Enforced at commit, whichever way the
--    change arrives, so a half-finished edit can never become orderable.
-- 2. sb_save_menu_items: one atomic save for the owner's menu editor and item form. Either
--    every row in the request is saved or none is, and the errors list every problem.
-- 3. menu_group: an optional group inside a category (for example within Barista Specials),
--    set only by the owner. Null means the item is not grouped.
--
-- Nothing here changes existing rows: no prices are set, approved or removed.

-- 1. Optional group within a category ------------------------------------------------------
alter table public.sb_products add column if not exists menu_group text;
alter table public.sb_products drop constraint if exists sb_products_menu_group_len;
alter table public.sb_products add constraint sb_products_menu_group_len
  check (menu_group is null or char_length(menu_group) between 1 and 40);

-- 2. Approval rule -----------------------------------------------------------------------------
-- Returns what still stops the item from being approved, or null when it is ready.
create or replace function public.sb_menu_item_problem(p_id uuid)
returns text language plpgsql stable set search_path = public as $$
declare
  v_name text; v_base numeric; n_active int; n_bad_price int; n_placeholder int;
begin
  select name, base_price into v_name, v_base from public.sb_products where id = p_id;
  if not found then return 'it could not be found'; end if;
  if btrim(coalesce(v_name, '')) = '' then return 'it needs a name'; end if;
  select count(*) filter (where is_active),
         count(*) filter (where is_active and price <= 0),
         count(*) filter (where is_active and variant_name ~* '^\s*option\s*[0-9]+\s*$')
    into n_active, n_bad_price, n_placeholder
    from public.sb_product_variants where product_id = p_id;
  if n_active = 0 then
    if v_base is null then return 'it needs a price'; end if;
    if v_base <= 0 then return 'its price must be more than ₱0'; end if;
  else
    if n_placeholder > 0 then return 'its options still have placeholder names (Option 1, Option 2…)'; end if;
    if n_bad_price > 0 then return 'every option needs a price above ₱0'; end if;
  end if;
  return null;
end $$;
revoke all on function public.sb_menu_item_problem(uuid) from public, anon;
grant execute on function public.sb_menu_item_problem(uuid) to authenticated;

-- Checked at commit (deferred), so an atomic save can rename options and approve in one go.
create or replace function public.sb_menu_approval_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_name text; v_problem text;
begin
  if tg_table_name = 'sb_products' then
    v_id := new.id;
  elsif tg_op = 'DELETE' then
    v_id := old.product_id;
  else
    v_id := new.product_id;
  end if;
  select name into v_name from public.sb_products
   where id = v_id and price_approved and archived_at is null;
  if not found then return null; end if;
  v_problem := public.sb_menu_item_problem(v_id);
  if v_problem is not null then
    raise exception '"%" can''t be approved for ordering yet: %.', v_name, v_problem
      using errcode = 'check_violation';
  end if;
  return null;
end $$;
revoke all on function public.sb_menu_approval_guard() from public, anon, authenticated;

drop trigger if exists sb_products_approval_guard on public.sb_products;
create constraint trigger sb_products_approval_guard
  after insert or update on public.sb_products
  deferrable initially deferred
  for each row when (new.price_approved and new.archived_at is null)
  execute function public.sb_menu_approval_guard();

drop trigger if exists sb_variants_approval_guard on public.sb_product_variants;
create constraint trigger sb_variants_approval_guard
  after insert or update or delete on public.sb_product_variants
  deferrable initially deferred
  for each row execute function public.sb_menu_approval_guard();

-- 3. Atomic save for the owner ----------------------------------------------------------------
-- p_items: [{ id?, name?, category_id?, description?, base_price?, image_url?, is_available?,
--             is_featured?, is_published?, price_approved?, display_order?, menu_group?,
--             variants?: [{ id?, variant_name, price, is_active?, display_order? }],
--             remove_missing_variants?: bool }]
-- Only the keys present are changed. Runs with the caller's rights, so RLS and the menu
-- guard still apply; it also refuses anyone who is not the owner.
create or replace function public.sb_save_menu_items(p_items jsonb)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  it jsonb; v jsonb; v_id uuid; v_vid uuid; v_label text; v_problem text; v_text text;
  v_errors text[] := '{}'; v_ids uuid[] := '{}'; v_keep uuid[]; v_order int; v_bad boolean;
  money_re constant text := '^[0-9]{1,6}(\.[0-9]{1,2})?$';
begin
  if not public.sb_is_owner() then
    raise exception 'Only the owner can change the menu.' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Nothing to save.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 200 then
    raise exception 'Save at most 200 items at a time.' using errcode = '22023';
  end if;

  for it in select value from jsonb_array_elements(p_items) loop
    v_bad := false;
    if jsonb_typeof(it) <> 'object' then
      v_errors := v_errors || 'An item in the request was not readable'::text; continue;
    end if;
    if nullif(it->>'id', '') is not null and (it->>'id') !~* '^[0-9a-f-]{36}$' then
      v_errors := v_errors || 'An item had an invalid id'::text; continue;
    end if;
    v_id := nullif(it->>'id', '')::uuid;
    if v_id is not null then
      select name into v_label from public.sb_products where id = v_id;
      if not found then v_errors := v_errors || 'An item no longer exists. Reload the page.'::text; continue; end if;
    end if;
    v_label := coalesce(nullif(btrim(it->>'name'), ''), v_label, 'New item');

    -- Field checks (all problems are reported together; nothing is saved if any fail).
    if it ? 'name' and (btrim(coalesce(it->>'name', '')) = '' or char_length(btrim(it->>'name')) > 120) then
      v_errors := v_errors || format('%s: enter a name of up to 120 characters', v_label); v_bad := true;
    end if;
    if v_id is null and not (it ? 'name') then
      v_errors := v_errors || 'A new item needs a name'::text; v_bad := true;
    end if;
    if it ? 'description' and char_length(coalesce(it->>'description', '')) > 1000 then
      v_errors := v_errors || format('%s: keep the description under 1,000 characters', v_label); v_bad := true;
    end if;
    if it ? 'menu_group' and char_length(btrim(coalesce(it->>'menu_group', ''))) > 40 then
      v_errors := v_errors || format('%s: keep the group name under 40 characters', v_label); v_bad := true;
    end if;
    if it ? 'base_price' and jsonb_typeof(it->'base_price') <> 'null' then
      v_text := it->>'base_price';
      if jsonb_typeof(it->'base_price') not in ('number', 'string') or v_text !~ money_re then
        v_errors := v_errors || format('%s: the price must be a number like 120 or 120.50', v_label); v_bad := true;
      elsif v_text::numeric <= 0 then
        v_errors := v_errors || format('%s: the price must be more than ₱0', v_label); v_bad := true;
      end if;
    end if;
    if it ? 'display_order' and coalesce(it->>'display_order', '') !~ '^[0-9]{1,4}$' then
      v_errors := v_errors || format('%s: the position must be a whole number', v_label); v_bad := true;
    end if;
    if it ? 'variants' then
      if jsonb_typeof(it->'variants') <> 'array' or jsonb_array_length(it->'variants') > 12 then
        v_errors := v_errors || format('%s: up to 12 options are allowed', v_label); v_bad := true;
      else
        for v in select value from jsonb_array_elements(it->'variants') loop
          if btrim(coalesce(v->>'variant_name', '')) = '' or char_length(btrim(v->>'variant_name')) > 60 then
            v_errors := v_errors || format('%s: name every option (up to 60 characters)', v_label); v_bad := true;
          end if;
          v_text := v->>'price';
          if v_text is null or jsonb_typeof(v->'price') not in ('number', 'string') or v_text !~ money_re then
            v_errors := v_errors || format('%s: option "%s" needs a price like 120 or 120.50', v_label, coalesce(v->>'variant_name', '')); v_bad := true;
          elsif v_text::numeric <= 0 then
            v_errors := v_errors || format('%s: option "%s" must cost more than ₱0', v_label, coalesce(v->>'variant_name', '')); v_bad := true;
          end if;
          if nullif(v->>'id', '') is not null and (v->>'id') !~* '^[0-9a-f-]{36}$' then
            v_errors := v_errors || format('%s: an option had an invalid id', v_label); v_bad := true;
          end if;
        end loop;
      end if;
    end if;
    if v_bad then continue; end if;

    if v_id is null then
      insert into public.sb_products (name, category_id, description, base_price, image_url, is_available,
        is_featured, is_published, price_approved, display_order, menu_group)
      values (
        btrim(it->>'name'),
        nullif(it->>'category_id', '')::uuid,
        nullif(btrim(coalesce(it->>'description', '')), ''),
        case when jsonb_typeof(it->'base_price') in ('number', 'string') then (it->>'base_price')::numeric end,
        nullif(it->>'image_url', ''),
        coalesce((it->>'is_available')::boolean, true),
        coalesce((it->>'is_featured')::boolean, false),
        coalesce((it->>'is_published')::boolean, false),
        coalesce((it->>'price_approved')::boolean, false),
        coalesce((it->>'display_order')::int, 0),
        nullif(btrim(coalesce(it->>'menu_group', '')), ''))
      returning id into v_id;
    else
      update public.sb_products set
        name = case when it ? 'name' then btrim(it->>'name') else name end,
        category_id = case when it ? 'category_id' then nullif(it->>'category_id', '')::uuid else category_id end,
        description = case when it ? 'description' then nullif(btrim(coalesce(it->>'description', '')), '') else description end,
        base_price = case when it ? 'base_price' then
            case when jsonb_typeof(it->'base_price') in ('number', 'string') then (it->>'base_price')::numeric end
          else base_price end,
        image_url = case when it ? 'image_url' then nullif(it->>'image_url', '') else image_url end,
        is_available = case when it ? 'is_available' then (it->>'is_available')::boolean else is_available end,
        is_featured = case when it ? 'is_featured' then (it->>'is_featured')::boolean else is_featured end,
        is_published = case when it ? 'is_published' then (it->>'is_published')::boolean else is_published end,
        price_approved = case when it ? 'price_approved' then (it->>'price_approved')::boolean else price_approved end,
        verification_note = case when coalesce((it->>'price_approved')::boolean, false) then null else verification_note end,
        display_order = case when it ? 'display_order' then (it->>'display_order')::int else display_order end,
        menu_group = case when it ? 'menu_group' then nullif(btrim(coalesce(it->>'menu_group', '')), '') else menu_group end
      where id = v_id;
    end if;

    if it ? 'variants' then
      v_keep := '{}'; v_order := 0;
      for v in select value from jsonb_array_elements(it->'variants') loop
        v_order := v_order + 1;
        v_vid := nullif(v->>'id', '')::uuid;
        if v_vid is null then
          insert into public.sb_product_variants (product_id, variant_name, price, is_active, display_order)
          values (v_id, btrim(v->>'variant_name'), (v->>'price')::numeric,
                  coalesce((v->>'is_active')::boolean, true), coalesce((v->>'display_order')::int, v_order))
          returning id into v_vid;
        else
          update public.sb_product_variants set
            variant_name = btrim(v->>'variant_name'),
            price = (v->>'price')::numeric,
            is_active = coalesce((v->>'is_active')::boolean, is_active),
            display_order = coalesce((v->>'display_order')::int, display_order)
          where id = v_vid and product_id = v_id;
          if not found then
            v_errors := v_errors || format('%s: an option no longer exists. Reload the page.', v_label);
          end if;
        end if;
        v_keep := v_keep || v_vid;
      end loop;
      if coalesce((it->>'remove_missing_variants')::boolean, false) then
        delete from public.sb_product_variants where product_id = v_id and not (id = any (v_keep));
      end if;
    end if;
    v_ids := v_ids || v_id;
  end loop;

  -- Approved items must pass the approval rule after all changes in this save.
  if cardinality(v_errors) = 0 then
    for v_id in select id from public.sb_products
                 where id = any (v_ids) and price_approved and archived_at is null loop
      v_problem := public.sb_menu_item_problem(v_id);
      if v_problem is not null then
        select name into v_label from public.sb_products where id = v_id;
        v_errors := v_errors || format('%s can''t be approved yet: %s', v_label, v_problem);
      end if;
    end loop;
  end if;

  if cardinality(v_errors) > 0 then
    raise exception 'SB_MENU_ERRORS %', array_to_string(v_errors, ' | ') using errcode = 'check_violation';
  end if;
  return jsonb_build_object('saved', cardinality(v_ids), 'ids', to_jsonb(v_ids));
end $$;
revoke all on function public.sb_save_menu_items(jsonb) from public, anon;
grant execute on function public.sb_save_menu_items(jsonb) to authenticated;

-- 4. Pending list also returns the owner's group, so pending items group the same way.
drop function if exists public.sb_menu_pending();
create function public.sb_menu_pending()
returns table (
  id uuid, category_id uuid, name text, description text, image_url text,
  is_available boolean, is_featured boolean, display_order int, menu_group text
)
language sql stable security definer set search_path = public as $$
  select p.id, p.category_id, p.name, p.description, p.image_url, p.is_available, p.is_featured,
         p.display_order, p.menu_group
  from public.sb_products p
  left join public.sb_categories c on c.id = p.category_id
  where p.is_published and not p.price_approved and p.archived_at is null
    and (c.id is null or c.is_active)
  order by p.display_order, p.name
$$;
revoke all on function public.sb_menu_pending() from public;
grant execute on function public.sb_menu_pending() to anon, authenticated;
