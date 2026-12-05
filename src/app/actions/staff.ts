"use server";
import { z } from "zod";
import { refreshPublic } from "@/lib/revalidate";
import { notify } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { friendlyError } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

const statusSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["confirmed", "preparing", "ready", "completed", "cancelled"]),
  reason: z.string().trim().max(300).optional(),
});

/** Moves an order to its next status. The database checks the role and the allowed transition, and records history. */
export async function updateOrderStatus(input: z.input<typeof statusSchema>): Promise<ActionResult> {
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { orderId, status, reason } = parsed.data;
  if (status === "cancelled" && (!reason || reason.length < 3)) return { ok: false, error: "Give a reason so the customer knows why." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("sb_update_order_status", { p_order_id: orderId, p_new_status: status, p_reason: reason ?? null });
  if (error) return { ok: false, error: friendlyError(error.message) };
  void notify({ type: "order_status", orderId, status });
  return { ok: true };
}

const paymentSchema = z.object({
  orderId: z.string().uuid(),
  method: z.enum(["cash", "gcash"]),
  amountReceived: z.number().nonnegative().max(1_000_000).optional(),
  reference: z.string().trim().max(100).optional(),
});

/** Records a cash payment (or a GCash payment staff have checked). Only staff allowed to take payments can do this. */
export async function recordPayment(input: z.input<typeof paymentSchema>): Promise<ActionResult<{ change: number | null }>> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sb_record_payment", {
    p_order_id: v.orderId,
    p_method: v.method,
    p_amount_received: v.method === "cash" ? v.amountReceived ?? null : null,
    p_reference: v.method === "gcash" ? v.reference ?? null : null,
  });
  if (error) return { ok: false, error: friendlyError(error.message) };
  return { ok: true, data: { change: data?.change_given === null || data?.change_given === undefined ? null : Number(data.change_given) } };
}

/** Staff with menu access can mark an item sold out or available again. Prices stay with the owner. */
export async function setProductAvailability(productId: string, available: boolean): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(productId).success) return { ok: false, error: "Unknown item" };
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("sb_products")
    .update({ is_available: available }, { count: "exact" })
    .eq("id", productId);
  if (error) return { ok: false, error: friendlyError(error.message) };
  if (!count) return { ok: false, error: "You don't have access to change the menu." };
  refreshPublic("menu");
  return { ok: true };
}
