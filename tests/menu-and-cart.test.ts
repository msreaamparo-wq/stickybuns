import { describe, expect, it } from "vitest";
import { lowestPrice, matchesSearch } from "@/lib/menu";
import { cartCount, cartSubtotal, lineKey, type CartLine } from "@/lib/cart";
import type { Product } from "@/lib/types";

const product = (over: Partial<Product> = {}): Product => ({
  id: "p", category_id: null, name: "Spanish Latte", description: "Espresso with sweetened milk", image_url: null,
  base_price: null, is_available: true, is_published: true, is_featured: false, price_approved: true, price_status: "approved",
  verification_note: null, display_order: 0, archived_at: null, created_at: "", updated_at: "",
  variants: [
    { id: "v1", product_id: "p", variant_name: "Hot", price: 130, display_order: 0, is_active: true },
    { id: "v2", product_id: "p", variant_name: "Iced", price: 150, display_order: 1, is_active: true },
  ],
  ...over,
});

describe("menu helpers", () => {
  it("uses the cheapest option, or the base price", () => {
    expect(lowestPrice(product())).toBe(130);
    expect(lowestPrice(product({ variants: [], base_price: 95 }))).toBe(95);
    expect(lowestPrice(product({ variants: [], base_price: null }))).toBeNull();
  });

  it("searches name, description and category, ignoring case and accents", () => {
    expect(matchesSearch(product(), "LATTE")).toBe(true);
    expect(matchesSearch(product(), "sweetened")).toBe(true);
    expect(matchesSearch(product(), "white coffee", "Espresso – White Coffee")).toBe(true);
    expect(matchesSearch(product({ name: "Café Crème" }), "cafe creme")).toBe(true);
    expect(matchesSearch(product(), "croissant")).toBe(false);
    expect(matchesSearch(product(), "   ")).toBe(true);
  });
});

describe("cart maths (display only; the database prices the real order)", () => {
  const lines: CartLine[] = [
    { key: lineKey("a", "v2"), productId: "a", variantId: "v2", name: "Spanish Latte", variantName: "Iced", unitPrice: 150, quantity: 2, instructions: "", imageUrl: null },
    { key: lineKey("b", null), productId: "b", variantId: null, name: "Croissant", variantName: null, unitPrice: 95, quantity: 1, instructions: "", imageUrl: null },
  ];
  it("counts items and adds up the subtotal", () => {
    expect(cartCount(lines)).toBe(3);
    expect(cartSubtotal(lines)).toBe(395);
  });
  it("keeps one line per product option", () => {
    expect(lineKey("a", "v2")).not.toBe(lineKey("a", "v1"));
    expect(lineKey("b", null)).toBe("b:base");
  });
});
