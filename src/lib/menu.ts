import type { MenuProduct } from "./types";

type Priced = { base_price: number | null; variants?: { price: number }[] };

/** The lowest price a customer can pay for a product (its cheapest option, or its base price). */
export function lowestPrice(p: Priced) {
  const prices = (p.variants ?? []).map((v) => v.price);
  if (prices.length) return Math.min(...prices);
  return p.base_price;
}

/**
 * True when a visitor can order the item online: the owner approved its price, every price is
 * above zero and it isn't sold out. The database applies the same rule when an order is placed.
 */
export function isOrderable(p: Pick<MenuProduct, "price_pending" | "is_available" | "base_price"> & { variants?: { price: number }[] }) {
  if (p.price_pending || !p.is_available) return false;
  const variants = p.variants ?? [];
  if (variants.length > 0) return variants.every((v) => Number(v.price) > 0);
  return p.base_price !== null && Number(p.base_price) > 0;
}

/** Case- and accent-insensitive match on name, description and category. */
export function matchesSearch(p: Pick<MenuProduct, "name" | "description">, query: string, categoryName = "") {
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return true;
  return norm(`${p.name} ${p.description ?? ""} ${categoryName}`).includes(q);
}

/**
 * Splits a category's items into the owner's groups (for example inside Barista Specials).
 * Returns a single unnamed group unless the owner has set at least two different groups,
 * so a category never shows a lone heading.
 */
export function groupItems<T extends Pick<MenuProduct, "menu_group">>(items: T[]): { name: string | null; items: T[] }[] {
  const names = [...new Set(items.map((i) => i.menu_group?.trim()).filter((g): g is string => Boolean(g)))];
  if (names.length < 2) return [{ name: null, items }];
  const groups = names.map((name) => ({ name, items: items.filter((i) => i.menu_group?.trim() === name) }));
  const rest = items.filter((i) => !i.menu_group?.trim());
  return rest.length ? [...groups, { name: "More", items: rest }] : groups;
}
