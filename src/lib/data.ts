import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { BusinessSettings, Category, GalleryImage, Product } from "./types";

export const getSettings = cache(async (): Promise<BusinessSettings | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("sb_business_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(`Could not load business details: ${error.message}`);
  if (!data) return null;
  return { ...data, service_fee: Number(data.service_fee) } as BusinessSettings;
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sb_categories")
    .select("id,name,description,display_order,is_active")
    .eq("is_active", true)
    .order("display_order");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data ?? [];
});

/**
 * The public menu: owner-approved products (orderable, with prices) plus items the owner has
 * listed before confirming their price. Those come from sb_menu_pending without any price,
 * so unverified prices never reach visitors. RLS hides everything else.
 */
export const getMenu = cache(async (): Promise<Product[]> => {
  const supabase = await createClient();
  const [approved, pending] = await Promise.all([
    supabase
      .from("sb_products")
      .select("*, variants:sb_product_variants(id,product_id,variant_name,price,display_order,is_active)")
      .eq("is_published", true)
      .eq("price_approved", true)
      .is("archived_at", null)
      .order("display_order"),
    supabase.rpc("sb_menu_pending"),
  ]);
  if (approved.error) throw new Error(`Could not load the menu: ${approved.error.message}`);
  const ready = (approved.data ?? []).map((p) => ({
    ...p,
    base_price: p.base_price === null ? null : Number(p.base_price),
    variants: (p.variants ?? [])
      .filter((v: { is_active: boolean }) => v.is_active)
      .map((v: { price: number | string }) => ({ ...v, price: Number(v.price) }))
      .sort((a: { display_order: number }, b: { display_order: number }) => a.display_order - b.display_order),
  })) as Product[];
  // A failure here only hides the not-yet-priced items; the orderable menu still shows.
  const listed = ((pending.error ? [] : pending.data) ?? []).map(
    (p: Pick<Product, "id" | "category_id" | "name" | "description" | "image_url" | "is_available" | "is_featured" | "display_order">) =>
      ({
        ...p,
        base_price: null,
        is_published: true,
        price_approved: false,
        price_status: "unverified",
        verification_note: null,
        archived_at: null,
        created_at: "",
        updated_at: "",
        variants: [],
        price_pending: true,
      }) as Product,
  );
  return [...ready, ...listed].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name));
});

export const getGallery = cache(async (limit?: number): Promise<GalleryImage[]> => {
  const supabase = await createClient();
  let q = supabase.from("sb_gallery_images").select("*").eq("is_published", true).order("display_order");
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  if (error) throw new Error(`Could not load the gallery: ${error.message}`);
  return data ?? [];
});
