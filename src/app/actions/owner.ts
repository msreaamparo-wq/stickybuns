"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { refreshPublic } from "@/lib/revalidate";
import { PLACEHOLDER_OPTION } from "@/lib/menu-review";
import { friendlyError } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

/** Every owner action re-checks the role on the server; RLS and triggers check it again in the database. */
async function ownerClient() {
  await requireRole(["owner"]);
  return createClient();
}

const fail = (e: { message: string } | null | undefined): ActionResult<never> => ({ ok: false, error: friendlyError(e?.message) });

const money = z
  .union([z.literal(""), z.coerce.number().gt(0, "Prices must be more than ₱0").max(100000, "That price looks too high")])
  .transform((v) => (v === "" ? null : v));

const variantSchema = z.object({
  id: z.string().uuid().optional(),
  variant_name: z.string().trim().min(1, "Name each option").max(60),
  price: z.coerce.number().gt(0, "Every option needs a price above ₱0").max(100000, "That price looks too high"),
  is_active: z.boolean().default(true),
});

const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Enter a name").max(120),
  category_id: z.string().uuid().nullable(),
  description: z.string().trim().max(1000).optional().default(""),
  menu_group: z.string().trim().max(40, "Keep the group name under 40 characters").optional().default(""),
  base_price: money,
  image_url: z.string().url().nullable().optional(),
  is_available: z.boolean(),
  is_featured: z.boolean(),
  is_published: z.boolean(),
  price_approved: z.boolean(),
  display_order: z.coerce.number().int().min(0).max(9999).default(0),
  variants: z.array(variantSchema).max(12),
});

export type ProductInput = z.input<typeof productSchema>;

/** Turns the database's list of menu problems into a readable result. */
function menuFail(e: { message: string } | null | undefined): ActionResult<never> {
  const m = e?.message?.match(/SB_MENU_ERRORS ([\s\S]*)$/);
  if (!m) return fail(e);
  const details = m[1].split(" | ").map((d) => d.trim()).filter(Boolean);
  return { ok: false, error: details.length === 1 ? details[0] : `${details.length} problems need fixing. Nothing was saved.`, details };
}

export async function saveProduct(input: ProductInput): Promise<ActionResult<{ id: string }>> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const active = v.variants.filter((x) => x.is_active);
  if (v.price_approved && active.length === 0 && v.base_price === null) return { ok: false, error: "Set a price, or add options with prices, before approving." };
  if (v.price_approved && active.some((o) => PLACEHOLDER_OPTION.test(o.variant_name)))
    return { ok: false, error: "Rename the options (Option 1, Option 2…) before approving the price." };

  const supabase = await ownerClient();
  // One atomic save: the item, its options and approval succeed or fail together.
  const { data, error } = await supabase.rpc("sb_save_menu_items", {
    p_items: [
      {
        ...(v.id ? { id: v.id } : {}),
        name: v.name,
        category_id: v.category_id,
        description: v.description,
        menu_group: v.menu_group,
        base_price: active.length ? null : v.base_price,
        image_url: v.image_url ?? null,
        is_available: v.is_available,
        is_featured: v.is_featured,
        is_published: v.is_published,
        price_approved: v.price_approved,
        display_order: v.display_order,
        variants: v.variants.map((o, i) => ({
          ...(o.id ? { id: o.id } : {}),
          variant_name: o.variant_name,
          price: o.price,
          is_active: o.is_active,
          display_order: i,
        })),
        remove_missing_variants: true,
      },
    ],
  });
  if (error) return menuFail(error);
  refreshPublic("menu");
  return { ok: true, data: { id: (data as { ids: string[] }).ids[0] } };
}

export async function setProductFlags(
  id: string,
  flags: Partial<{ is_published: boolean; is_available: boolean; is_featured: boolean; price_approved: boolean }>,
): Promise<ActionResult> {
  const supabase = await ownerClient();
  // Publishing without an approved price lists the item as "Price to be confirmed": it shows on
  // the menu but cannot be ordered, and its unapproved price is never sent to visitors.
  if (flags.price_approved) {
    const { data: p } = await supabase.from("sb_products").select("base_price, variants:sb_product_variants(id)").eq("id", id).single();
    if (p && p.base_price === null && !(p.variants as unknown[])?.length) return { ok: false, error: "Set a price first." };
  }
  const { error } = await supabase.from("sb_products").update(flags).eq("id", id);
  if (error) return menuFail(error);
  refreshPublic("menu");
  return { ok: true };
}

export async function archiveProduct(id: string, archive: boolean): Promise<ActionResult> {
  const supabase = await ownerClient();
  const { error } = await supabase
    .from("sb_products")
    .update(archive ? { archived_at: new Date().toISOString(), is_published: false } : { archived_at: null })
    .eq("id", id);
  if (error) return fail(error);
  refreshPublic("menu");
  return { ok: true };
}

/* --------------------------- Categories --------------------------- */

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Enter a name").max(80),
  description: z.string().trim().max(500).optional().default(""),
  display_order: z.coerce.number().int().min(0).max(999),
  is_active: z.boolean(),
});

export async function saveCategory(input: z.input<typeof categorySchema>): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, ...row } = parsed.data;
  const supabase = await ownerClient();
  const payload = { ...row, description: row.description || null };
  const { error } = id ? await supabase.from("sb_categories").update(payload).eq("id", id) : await supabase.from("sb_categories").insert(payload);
  if (error) return fail(error);
  refreshPublic("menu");
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const supabase = await ownerClient();
  const { count } = await supabase.from("sb_products").select("id", { count: "exact", head: true }).eq("category_id", id);
  if (count) return { ok: false, error: "Move or archive the items in this category first, or hide the category instead." };
  const { error } = await supabase.from("sb_categories").delete().eq("id", id);
  if (error) return fail(error);
  refreshPublic("menu");
  return { ok: true };
}

/* ---------------------------- Gallery ---------------------------- */

const gallerySchema = z.object({
  id: z.string().uuid().optional(),
  image_url: z.string().url(),
  storage_path: z.string().max(300).nullable().optional(),
  caption: z.string().trim().max(200).optional().default(""),
  category: z.enum(["coffee", "croissants", "pastries", "cakes", "food", "interior", "exterior"]),
  is_actual_photo: z.boolean(),
  is_published: z.boolean(),
  display_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export async function saveGalleryImage(input: z.input<typeof gallerySchema>): Promise<ActionResult> {
  const parsed = gallerySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { id, ...row } = parsed.data;
  if (!row.is_actual_photo && (row.category === "interior" || row.category === "exterior"))
    return { ok: false, error: "Only real photos of the café can be shown as its interior or exterior." };
  const supabase = await ownerClient();
  const payload = { ...row, caption: row.caption || null };
  const { error } = id ? await supabase.from("sb_gallery_images").update(payload).eq("id", id) : await supabase.from("sb_gallery_images").insert(payload);
  if (error) return fail(error);
  refreshPublic("gallery");
  return { ok: true };
}

export async function deleteGalleryImage(id: string): Promise<ActionResult> {
  const supabase = await ownerClient();
  const { data } = await supabase.from("sb_gallery_images").select("storage_path").eq("id", id).single();
  const { error } = await supabase.from("sb_gallery_images").delete().eq("id", id);
  if (error) return fail(error);
  if (data?.storage_path) await supabase.storage.from("sb-gallery-photos").remove([data.storage_path]);
  refreshPublic("gallery");
  return { ok: true };
}

/* ---------------------------- Settings ---------------------------- */

const hourSchema = z.object({
  day: z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]),
  closed: z.boolean(),
  open: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  close: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

const settingsSchema = z
  .object({
    business_name: z.string().trim().min(2).max(120),
    address: z.string().trim().max(300),
    phone: z.string().trim().max(40),
    instagram_url: z.union([z.literal(""), z.string().trim().url("Enter the full Instagram link").max(300)]),
    tagline: z.string().trim().max(200),
    intro_text: z.string().trim().max(600),
    about_text: z.string().trim().max(2000),
    background_text: z.string().trim().max(2000),
    philosophy_text: z.string().trim().max(400),
    hero_image_url: z.string().url().nullable(),
    opening_hours: z.array(hourSchema).length(7),
    accepting_orders: z.boolean(),
    enabled_order_types: z.array(z.enum(["pickup", "dine_in", "delivery"])).min(1, "Keep at least one order type"),
    delivery_confirmed: z.boolean(),
    enabled_payment_methods: z.array(z.enum(["cash", "gcash"])).min(1, "Keep at least one payment method"),
    gcash_account_name: z.string().trim().max(120),
    gcash_number: z.string().trim().max(20),
    service_fee: z.coerce.number().min(0).max(1000),
    delivery_fee: z.coerce.number().min(0, "Delivery fee can't be negative").max(1000),
    delivery_area: z.string().trim().max(200),
    cafe_location: z.string().trim().max(60).regex(/^$|^-?\d{1,2}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?$/, "Paste the café's location as latitude, longitude"),
    delivery_base_km: z.coerce.number().min(0).max(100),
    delivery_per_km: z.coerce.number().min(0, "The fee per km can't be negative").max(1000),
    delivery_max_km: z.coerce.number().gt(0, "Set how far the café delivers").max(100),
    scheduled_pickup: z.boolean(),
  })
  .superRefine((v, ctx) => {
    v.opening_hours.forEach((h, i) => {
      if (!h.closed && (!h.open || !h.close || h.open >= h.close))
        ctx.addIssue({ code: "custom", message: `Check the hours for ${h.day}`, path: ["opening_hours", i] });
    });
    if (v.enabled_order_types.includes("delivery") && !v.delivery_confirmed)
      ctx.addIssue({ code: "custom", message: "Confirm the café offers delivery before turning it on", path: ["delivery_confirmed"] });
    if (v.enabled_order_types.includes("delivery") && !v.delivery_area)
      ctx.addIssue({ code: "custom", message: "Describe where the café delivers before turning delivery on", path: ["delivery_area"] });
    if (v.enabled_payment_methods.includes("gcash") && (!v.gcash_account_name || !/^(09|\+639)\d{9}$/.test(v.gcash_number.replace(/\s/g, ""))))
      ctx.addIssue({ code: "custom", message: "Add the verified GCash account name and number before turning GCash on", path: ["gcash_number"] });
  });

export type SettingsInput = z.input<typeof settingsSchema>;

export async function saveSettings(input: SettingsInput): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await ownerClient();
  const { error } = await supabase
    .from("sb_business_settings")
    .update({
      ...v,
      opening_hours: v.opening_hours.map((h) => (h.closed ? { day: h.day, closed: true } : { day: h.day, open: h.open, close: h.close })),
      instagram_url: v.instagram_url || null,
      gcash_account_name: v.gcash_account_name || null,
      gcash_number: v.gcash_number.replace(/\s/g, "") || null,
      delivery_area: v.delivery_area || null,
      cafe_location: undefined,
      cafe_lat: v.cafe_location ? Number(v.cafe_location.split(",")[0]) : null,
      cafe_lng: v.cafe_location ? Number(v.cafe_location.split(",")[1]) : null,
    })
    .eq("id", 1);
  if (error) return fail(error);
  refreshPublic("settings");
  return { ok: true };
}

/* ----------------------------- Staff ----------------------------- */

const staffSchema = z.object({
  full_name: z.string().trim().min(2, "Enter the staff member's name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  mode: z.enum(["invite", "password"]),
  password: z.string().max(72).optional().default(""),
  can_record_payments: z.boolean(),
  can_edit_menu: z.boolean(),
});

/** Creates a staff account through the sb-staff-admin Edge Function, which holds the service-role key. */
export async function createStaff(input: z.input<typeof staffSchema>): Promise<ActionResult<{ invited: boolean }>> {
  const parsed = staffSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  if (v.mode === "password" && v.password.length < 10) return { ok: false, error: "Use a temporary password of at least 10 characters." };
  const supabase = await ownerClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { data, error } = await supabase.functions.invoke("sb-staff-admin", {
    body: {
      action: "create_staff",
      full_name: v.full_name,
      email: v.email,
      password: v.mode === "password" ? v.password : undefined,
      can_record_payments: v.can_record_payments,
      can_edit_menu: v.can_edit_menu,
      redirect_to: `${site}/auth/callback?next=/staff/dashboard`,
    },
  });
  if (error || data?.error) {
    let message = data?.error as string | undefined;
    if (!message && error && "context" in error) {
      try {
        message = (await (error.context as Response).json()).error;
      } catch {
        message = undefined;
      }
    }
    return { ok: false, error: message ?? "The account couldn't be created." };
  }
  revalidatePath("/owner/staff");
  return { ok: true, data: { invited: Boolean(data?.invited) } };
}

export async function staffAdmin(action: "set_active" | "revoke", userId: string, active?: boolean): Promise<ActionResult> {
  const supabase = await ownerClient();
  const { data, error } = await supabase.functions.invoke("sb-staff-admin", { body: { action, user_id: userId, active } });
  if (error || data?.error) return { ok: false, error: data?.error ?? "That change didn't go through. Try again." };
  revalidatePath("/owner/staff");
  return { ok: true };
}

export async function setStaffPermissions(userId: string, perms: { can_record_payments?: boolean; can_edit_menu?: boolean }): Promise<ActionResult> {
  const supabase = await ownerClient();
  const { error, count } = await supabase.from("sb_profiles").update(perms, { count: "exact" }).eq("id", userId).eq("role", "staff");
  if (error) return fail(error);
  if (!count) return { ok: false, error: "Staff member not found" };
  revalidatePath("/owner/staff");
  return { ok: true };
}

/* ---------------------------- Orders ---------------------------- */

export async function refundOrder(orderId: string, reason: string): Promise<ActionResult> {
  if (reason.trim().length < 3) return { ok: false, error: "Give a refund reason." };
  const supabase = await ownerClient();
  const { error } = await supabase.rpc("sb_refund_order", { p_order_id: orderId, p_reason: reason.trim() });
  if (error) return fail(error);
  revalidatePath(`/owner/orders/${orderId}`);
  return { ok: true };
}

export async function setInquiryStatus(id: string, status: "new" | "read" | "resolved"): Promise<ActionResult> {
  const supabase = await ownerClient();
  const { error } = await supabase.from("sb_customer_inquiries").update({ status }).eq("id", id);
  if (error) return fail(error);
  revalidatePath("/owner/customers");
  return { ok: true };
}
