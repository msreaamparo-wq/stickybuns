"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { friendlyError } from "@/lib/format";
import { refreshPublic } from "@/lib/revalidate";
import type { ActionResult } from "@/lib/types";

/*
 * Bulk actions for the owner's menu review. Every call is one atomic database save
 * (sb_save_menu_items): all rows succeed or none do. The role is checked here, again in the
 * function, and by RLS and the menu guard trigger.
 */

const id = z.string().uuid();
const price = z.number().gt(0, "Prices must be more than ₱0").max(100000, "That price looks too high");

const editSchema = z.object({
  id,
  name: z.string().trim().min(1, "Every item needs a name").max(120).optional(),
  description: z.string().trim().max(1000, "Keep descriptions under 1,000 characters").optional(),
  base_price: price.nullable().optional(),
  menu_group: z.string().trim().max(40).optional(),
  category_id: id.nullable().optional(),
  variants: z
    .array(
      z.object({
        id,
        variant_name: z.string().trim().min(1, "Name every option").max(60),
        price,
        is_active: z.boolean(),
      }),
    )
    .max(12)
    .optional(),
});

export type MenuEdit = z.input<typeof editSchema>;

async function save(items: Record<string, unknown>[]): Promise<ActionResult<{ saved: number }>> {
  await requireRole(["owner"]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sb_save_menu_items", { p_items: items });
  if (error) {
    const m = error.message.match(/SB_MENU_ERRORS ([\s\S]*)$/);
    if (!m) return { ok: false, error: friendlyError(error.message) };
    const details = m[1].split(" | ").map((d) => d.trim()).filter(Boolean);
    return {
      ok: false,
      error: details.length === 1 ? `Nothing was saved. ${details[0]}.` : `Nothing was saved. ${details.length} problems need fixing first.`,
      details,
    };
  }
  refreshPublic("menu");
  revalidatePath("/owner/menu/review");
  return { ok: true, data: { saved: (data as { saved: number }).saved } };
}

/** Saves the owner's edits to names, descriptions, groups, options and prices. Approval is unchanged. */
export async function saveMenuEdits(edits: MenuEdit[]): Promise<ActionResult<{ saved: number }>> {
  const parsed = z.array(editSchema).min(1, "Nothing to save").max(200).safeParse(edits);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  return save(parsed.data.map((e) => ({ ...e })));
}

/** Approves (or withdraws approval for) the selected items' prices. Approved items can be ordered. */
export async function setMenuApproval(ids: string[], approved: boolean): Promise<ActionResult<{ saved: number }>> {
  const parsed = z.array(id).min(1, "Select at least one item").max(200).safeParse(ids);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  return save(parsed.data.map((x) => ({ id: x, price_approved: approved })));
}

/** Shows or hides the selected items on the public menu. Hidden items keep all their details. */
export async function setMenuVisibility(ids: string[], published: boolean): Promise<ActionResult<{ saved: number }>> {
  const parsed = z.array(id).min(1, "Select at least one item").max(200).safeParse(ids);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  return save(parsed.data.map((x) => ({ id: x, is_published: published })));
}
