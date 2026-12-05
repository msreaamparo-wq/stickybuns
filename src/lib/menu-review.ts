/**
 * Rules for the owner's menu review, shared by the editor (instant feedback) and the server
 * action. The database applies the same approval rule (sb_menu_item_problem), so these checks
 * are a convenience, never the only guard.
 */

/** Draft options imported from the old menu photo are named "Option 1", "Option 2"… */
export const PLACEHOLDER_OPTION = /^\s*option\s*\d+\s*$/i;

/** A price as typed: up to 6 digits and 2 decimals, no currency sign. */
const MONEY = /^\d{1,6}(\.\d{1,2})?$/;

export type PriceCheck = { ok: true; value: number | null } | { ok: false; error: string };

/** Reads a typed price. Empty means "no price yet", which is fine for a draft. */
export function readPrice(text: string): PriceCheck {
  const t = text.trim().replace(/^₱\s*/, "").replace(/,/g, "");
  if (t === "") return { ok: true, value: null };
  if (!MONEY.test(t)) return { ok: false, error: "Use numbers only, like 120 or 120.50" };
  const value = Number(t);
  if (value <= 0) return { ok: false, error: "Must be more than ₱0" };
  return { ok: true, value };
}

export type ReviewVariant = { id?: string; variant_name: string; price: number | null; is_active: boolean };
export type ReviewItem = {
  id: string;
  name: string;
  description: string | null;
  category_id: string | null;
  base_price: number | null;
  image_url: string | null;
  is_published: boolean;
  price_approved: boolean;
  menu_group: string | null;
  variants: ReviewVariant[];
};

/** What still stops the item from being approved, or null when it is ready (same rule as the database). */
export function approvalProblem(item: Pick<ReviewItem, "name" | "base_price" | "variants">): string | null {
  if (!item.name.trim()) return "Needs a name";
  const active = item.variants.filter((v) => v.is_active);
  if (active.length === 0) {
    if (item.base_price === null) return "Needs a price";
    if (item.base_price <= 0) return "Price must be more than ₱0";
    return null;
  }
  if (active.some((v) => PLACEHOLDER_OPTION.test(v.variant_name))) return "Rename the placeholder options";
  if (active.some((v) => v.price === null || v.price <= 0)) return "Every option needs a price above ₱0";
  return null;
}

/** Names from the draft import that read like a whole category rather than one item. */
const GENERIC_NAMES = new Set(["cakes", "pastries", "sandwiches", "cake slices", "breads", "cookies", "desserts", "drinks"]);

/**
 * True when an unapproved record may be a group (like "Cakes") rather than something a
 * customer can order. The owner decides: rename it, hide it, or approve it as one item.
 */
export function looksLikeGroupRecord(name: string, categoryNames: string[]) {
  const n = name.trim().toLowerCase();
  return GENERIC_NAMES.has(n) || categoryNames.some((c) => c.trim().toLowerCase() === n);
}

export type ReviewFlag = "needs_price" | "placeholder_options" | "possible_group" | "no_description" | "no_photo";

export const FLAG_LABEL: Record<ReviewFlag, string> = {
  needs_price: "Price needed",
  placeholder_options: "Options need names",
  possible_group: "May be a group, not one item",
  no_description: "Description: owner input needed",
  no_photo: "No photo yet",
};

/** Everything the owner still needs to look at for one item. */
export function reviewFlags(item: ReviewItem, categoryNames: string[]): ReviewFlag[] {
  const flags: ReviewFlag[] = [];
  const active = item.variants.filter((v) => v.is_active);
  if (!item.price_approved) {
    if (active.length === 0 ? item.base_price === null : active.some((v) => v.price === null)) flags.push("needs_price");
    if (active.some((v) => PLACEHOLDER_OPTION.test(v.variant_name))) flags.push("placeholder_options");
    if (looksLikeGroupRecord(item.name, categoryNames)) flags.push("possible_group");
  }
  if (!item.description?.trim()) flags.push("no_description");
  if (!item.image_url) flags.push("no_photo");
  return flags;
}
