alter table public.sb_business_settings add column if not exists hero_image_url text;
alter table public.sb_business_settings add column if not exists delivery_confirmed boolean not null default false;
comment on column public.sb_business_settings.hero_image_url is 'Owner-uploaded photo for the homepage hero. When null the site shows a labelled stock photo.';
comment on column public.sb_business_settings.delivery_confirmed is 'Delivery can only be enabled after the owner confirms the cafe offers it.';

create or replace function public.sb_settings_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if 'delivery' = any(new.enabled_order_types) and not new.delivery_confirmed then
    raise exception 'Confirm that the cafe offers delivery before enabling it'; end if;
  if 'gcash' = any(new.enabled_payment_methods) and (coalesce(trim(new.gcash_number),'') = '' or coalesce(trim(new.gcash_account_name),'') = '') then
    raise exception 'Add the verified GCash account name and number before enabling GCash'; end if;
  if cardinality(new.enabled_order_types) = 0 then raise exception 'Keep at least one order type enabled'; end if;
  if cardinality(new.enabled_payment_methods) = 0 then raise exception 'Keep at least one payment method enabled'; end if;
  return new;
end $$;
drop trigger if exists sb_settings_guard on public.sb_business_settings;
create trigger sb_settings_guard before update on public.sb_business_settings for each row execute function public.sb_settings_guard();
revoke execute on function public.sb_settings_guard() from public, anon, authenticated;
