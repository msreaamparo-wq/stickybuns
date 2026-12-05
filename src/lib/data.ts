import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "./supabase/server";
import { createPublicClient } from "./supabase/public";
import type { BusinessSettings, Category, GalleryImage, MenuProduct } from "./types";

/**
 * Public content is cached on the server and shared by every visitor. Owner and staff
 * actions expire these tags straight after a change, so updates show at once; the timer
 * below is only a safety net. Nothing private (orders, accounts, carts) is cached here.
 */
export const PUBLIC_TAGS = { settings: "sb:settings", menu: "sb:menu", gallery: "sb:gallery" } as const;
const SAFETY_REVALIDATE_SECONDS = 600;

function normaliseSettings(data: Record<string, unknown> | null): BusinessSettings | null {
  if (!data) return null;
  return { ...data, service_fee: Number(data.service_fee ?? 0) } as BusinessSettings;
}

const loadSettings = unstable_cache(
  async (): Promise<BusinessSettings | null> => {
    const { data, error } = await createPublicClient().from("sb_business_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw new Error(`Could not load business details: ${error.message}`);
    return normaliseSettings(data);
  },
  ["sb:settings:v1"],
  { tags: [PUBLIC_TAGS.settings], revalidate: SAFETY_REVALIDATE_SECONDS },
);

/** Business details for public pages (cached). */
export const getSettings = cache(() => loadSettings());

/** Business details read live, for the owner's settings form, so it never edits stale values. */
export async function getSettingsFresh(): Promise<BusinessSettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("sb_business_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(`Could not load business details: ${error.message}`);
  return normaliseSettings(data);
}

const loadCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const { data, error } = await createPublicClient()
      .from("sb_categories")
      .select("id,name,description,display_order,is_active")
      .eq("is_active", true)
      .order("display_order");
    if (error) throw new Error(`Could not load categories: ${error.message}`);
    return data ?? [];
  },
  ["sb:categories:v1"],
  { tags: [PUBLIC_TAGS.menu], revalidate: SAFETY_REVALIDATE_SECONDS },
);

export const getCategories = cache(() => loadCategories());

type Row = Record<string, unknown> & {
  id: string;
  name: string;
  variants?: { id: string; variant_name: string; price: number | string; display_order: number; is_active: boolean }[];
};

/** Only the fields a visitor's page needs; unapproved prices are never included. */
function toMenuProduct(p: Row, pending: boolean): MenuProduct {
  return {
    id: p.id,
    category_id: (p.category_id as string | null) ?? null,
    name: p.name,
    description: (p.description as string | null) || null,
    image_url: (p.image_url as string | null) || null,
    base_price: pending || p.base_price === null || p.base_price === undefined ? null : Number(p.base_price),
    is_available: Boolean(p.is_available),
    is_featured: Boolean(p.is_featured),
    display_order: Number(p.display_order ?? 0),
    menu_group: (p.menu_group as string | null | undefined) || null,
    price_pending: pending,
    variants: pending
      ? []
      : (p.variants ?? [])
          .filter((v) => v.is_active)
          .sort((a, b) => a.display_order - b.display_order)
          .map((v) => ({ id: v.id, variant_name: v.variant_name, price: Number(v.price) })),
  };
}

const loadMenu = unstable_cache(
  async (): Promise<MenuProduct[]> => {
    const supabase = createPublicClient();
    const [approved, pending] = await Promise.all([
      supabase
        .from("sb_products")
        .select("*, variants:sb_product_variants(id,variant_name,price,display_order,is_active)")
        .eq("is_published", true)
        .eq("price_approved", true)
        .is("archived_at", null)
        .order("display_order"),
      supabase.rpc("sb_menu_pending"),
    ]);
    if (approved.error) throw new Error(`Could not load the menu: ${approved.error.message}`);
    const ready = ((approved.data ?? []) as Row[]).map((p) => toMenuProduct(p, false));
    // A failure here only hides the not-yet-priced items; the orderable menu still shows.
    const listed = ((pending.error ? [] : pending.data) ?? []).map((p: Row) => toMenuProduct(p, true));
    return [...ready, ...listed].sort((a, b) => a.display_order - b.display_order || a.name.localeCompare(b.name));
  },
  ["sb:menu:v2"],
  { tags: [PUBLIC_TAGS.menu], revalidate: SAFETY_REVALIDATE_SECONDS },
);

/**
 * The public menu: owner-approved products (orderable, with prices) plus items the owner has
 * listed before confirming their price. Those come from sb_menu_pending without any price,
 * so unverified prices never reach visitors. RLS hides everything else.
 */
export const getMenu = cache(() => loadMenu());

const loadGallery = unstable_cache(
  async (limit?: number): Promise<GalleryImage[]> => {
    let q = createPublicClient().from("sb_gallery_images").select("*").eq("is_published", true).order("display_order");
    if (limit) q = q.limit(limit);
    const { data, error } = await q;
    if (error) throw new Error(`Could not load the gallery: ${error.message}`);
    return data ?? [];
  },
  ["sb:gallery:v1"],
  { tags: [PUBLIC_TAGS.gallery], revalidate: SAFETY_REVALIDATE_SECONDS },
);

export const getGallery = cache((limit?: number) => loadGallery(limit));
