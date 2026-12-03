import type { Product } from "./types";

/** The lowest price a customer can pay for a product (its cheapest option, or its base price). */
export function lowestPrice(p: Product) {
  const prices = (p.variants ?? []).map((v) => v.price);
  if (prices.length) return Math.min(...prices);
  return p.base_price;
}

/** Case- and accent-insensitive match on name, description and category. */
export function matchesSearch(p: Product, query: string, categoryName = "") {
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return true;
  return norm(`${p.name} ${p.description ?? ""} ${categoryName}`).includes(q);
}
