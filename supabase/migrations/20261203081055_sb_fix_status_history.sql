create or replace function public.sb_update_order_status(p_order_id uuid, p_new_status text, p_reason text default null)
returns public.sb_orders language plpgsql security definer set search_path = public as $$
declare o public.sb_orders; v_prev text; ok boolean;
begin
  if not public.sb_is_staff_or_owner() then raise exception 'Not authorized'; end if;
  select * into o from public.sb_orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  v_prev := o.status;
  ok := (o.status, p_new_status) in (('pending','confirmed'),('pending','cancelled'),('confirmed','preparing'),
        ('confirmed','cancelled'),('preparing','ready'),('preparing','cancelled'),('ready','completed'),('ready','cancelled'));
  if not ok then raise exception 'Cannot change status from % to %', o.status, p_new_status; end if;
  if p_new_status = 'cancelled' and char_length(trim(coalesce(p_reason,''))) < 3 then
    raise exception 'Please give a reason for cancelling or rejecting'; end if;
  if p_new_status = 'cancelled' and o.payment_status = 'paid' and not public.sb_is_owner() then
    raise exception 'This order is already paid. Ask the owner to cancel and refund it.'; end if;
  if p_new_status = 'completed' and o.payment_status <> 'paid' then
    raise exception 'Record the payment before completing the order'; end if;
  update public.sb_orders set status = p_new_status,
    cancel_reason = case when p_new_status = 'cancelled' then trim(p_reason) else cancel_reason end
  where id = p_order_id returning * into o;
  insert into public.sb_order_status_history(order_id, previous_status, new_status, changed_by, reason)
  values (p_order_id, v_prev, p_new_status, auth.uid(), nullif(trim(coalesce(p_reason,'')),''));
  perform public.sb_audit('status:' || p_new_status, 'sb_orders', p_order_id::text, jsonb_build_object('order_number', o.order_number, 'reason', p_reason));
  return o;
end $$;
revoke all on function public.sb_update_order_status(uuid,text,text) from public, anon;
grant execute on function public.sb_update_order_status(uuid,text,text) to authenticated;
