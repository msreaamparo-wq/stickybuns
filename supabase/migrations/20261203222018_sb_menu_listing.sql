-- Public menu: list the cafe's items even before their prices are confirmed.
--
-- Meaning of the flags after this migration:
--   is_published   = shown on the public menu
--   price_approved = the owner confirmed the price, so the item can be ordered
-- Published items without an approved price appear as "Price to be confirmed".
-- Their unverified prices are never sent to visitors: RLS on sb_products and
-- sb_product_variants still only exposes approved rows, and the function below
-- returns pending items without any price columns.

create or replace function public.sb_menu_pending()
returns table (
  id uuid, category_id uuid, name text, description text, image_url text,
  is_available boolean, is_featured boolean, display_order int
)
language sql stable security definer set search_path = public as $$
  select p.id, p.category_id, p.name, p.description, p.image_url, p.is_available, p.is_featured, p.display_order
  from public.sb_products p
  left join public.sb_categories c on c.id = p.category_id
  where p.is_published and not p.price_approved and p.archived_at is null
    and (c.id is null or c.is_active)
  order by p.display_order, p.name
$$;
revoke all on function public.sb_menu_pending() from public;
grant execute on function public.sb_menu_pending() to anon, authenticated;

-- Five menu categories, as requested. Products from merged categories move with
-- their order kept; the merged categories are deactivated, not deleted.
do $$
declare
  black uuid; white uuid; special uuid; frappe uuid; barista uuid; pastry uuid; cake uuid;
begin
  select id into black   from public.sb_categories where name = 'Espresso – Black Coffee';
  select id into white   from public.sb_categories where name = 'Espresso – White Coffee';
  select id into special from public.sb_categories where name = 'Something Special';
  select id into frappe  from public.sb_categories where name = 'Coffee Frappe';
  select id into barista from public.sb_categories where name = 'Barista Drinks';
  select id into pastry  from public.sb_categories where name = 'Pastries and Food';
  select id into cake    from public.sb_categories where name = 'Cakes and Desserts';

  if black is not null then
    update public.sb_categories set name = 'Coffee', display_order = 1,
      description = 'Espresso drinks, black or with milk.' where id = black;
    if white is not null then
      update public.sb_products set category_id = black, display_order = display_order + 100 where category_id = white;
      update public.sb_categories set is_active = false, display_order = 90 where id = white;
    end if;
  end if;
  if frappe is not null then
    update public.sb_categories set name = 'Frappes', display_order = 2, description = 'Blended iced coffee drinks.' where id = frappe;
  end if;
  if barista is not null then
    update public.sb_categories set name = 'Barista Specials', display_order = 3,
      description = 'House recipes from the bar.' where id = barista;
    if special is not null then
      update public.sb_products set category_id = barista, display_order = display_order + 100 where category_id = special;
      update public.sb_categories set is_active = false, display_order = 91 where id = special;
    end if;
  end if;
  if pastry is not null then
    update public.sb_categories set name = 'Pastries', display_order = 4, description = 'Baked goods and light bites.' where id = pastry;
  end if;
  if cake is not null then
    update public.sb_categories set name = 'Cakes', display_order = 5, description = 'Whole cakes, slices and desserts.' where id = cake;
  end if;

  -- Show the draft items on the menu as "Price to be confirmed". Prices stay unapproved,
  -- so nothing can be ordered until the owner confirms each price in the dashboard.
  update public.sb_products set is_published = true
  where archived_at is null and not price_approved and not is_published;
end $$;
