create or replace function public.sb_profiles_guard() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  -- Only API roles are restricted; trusted server-side code (SQL editor, service role, definer functions) passes.
  if current_user not in ('anon','authenticated') then return new; end if;
  if tg_op = 'INSERT' then
    raise exception 'Profiles are created by the system';
  end if;
  if (new.role, new.is_active, new.can_record_payments, new.can_edit_menu, new.id, new.email)
     is distinct from (old.role, old.is_active, old.can_record_payments, old.can_edit_menu, old.id, old.email) then
    if not public.sb_is_owner() then raise exception 'Only the owner can change roles or permissions'; end if;
    if old.id = auth.uid() then raise exception 'You cannot change your own role or access'; end if;
    if new.role = 'owner' and old.role <> 'owner' then raise exception 'Owner accounts can only be created by the setup procedure'; end if;
    if old.role = 'owner' then raise exception 'Owner accounts cannot be modified here'; end if;
  end if;
  return new;
end $$;
