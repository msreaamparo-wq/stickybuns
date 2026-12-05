import { describe, expect, it } from "vitest";
import { approvalProblem, looksLikeGroupRecord, readPrice, reviewFlags, type ReviewItem } from "@/lib/menu-review";
import { groupItems, isOrderable } from "@/lib/menu";

const item = (over: Partial<ReviewItem> = {}): ReviewItem => ({
  id: "1", name: "Spanish Latte", description: null, category_id: "c", base_price: null, image_url: null,
  is_published: true, price_approved: false, menu_group: null, variants: [], ...over,
});

describe("price input", () => {
  it("accepts plain prices and empty drafts", () => {
    expect(readPrice("150")).toEqual({ ok: true, value: 150 });
    expect(readPrice("₱1,250.50")).toEqual({ ok: true, value: 1250.5 });
    expect(readPrice("")).toEqual({ ok: true, value: null });
  });
  it("blocks zero, negative and invalid prices", () => {
    expect(readPrice("0").ok).toBe(false);
    expect(readPrice("-5").ok).toBe(false);
    expect(readPrice("12abc").ok).toBe(false);
    expect(readPrice("1.234").ok).toBe(false);
  });
});

describe("approval rule (same as the database)", () => {
  it("needs a price above zero", () => {
    expect(approvalProblem(item())).toMatch(/price/i);
    expect(approvalProblem(item({ base_price: 0 }))).toMatch(/more than/);
    expect(approvalProblem(item({ base_price: 130 }))).toBeNull();
  });
  it("blocks placeholder option names and unpriced options", () => {
    const opts = (a: string, b: string, pb: number | null = 150) => [
      { id: "a", variant_name: a, price: 130, is_active: true },
      { id: "b", variant_name: b, price: pb, is_active: true },
    ];
    expect(approvalProblem(item({ variants: opts("Option 1", "Option 2") }))).toMatch(/placeholder/i);
    expect(approvalProblem(item({ variants: opts("Small", "Large", null) }))).toMatch(/option/i);
    expect(approvalProblem(item({ variants: opts("Small", "Large") }))).toBeNull();
  });
  it("ignores options that are switched off", () => {
    expect(
      approvalProblem(item({ variants: [{ id: "a", variant_name: "Option 1", price: 1, is_active: false }], base_price: 120 })),
    ).toBeNull();
  });
});

describe("review flags", () => {
  it("flags records that look like a whole category", () => {
    expect(looksLikeGroupRecord("Cakes", [])).toBe(true);
    expect(looksLikeGroupRecord("Cake Slices", [])).toBe(true);
    expect(looksLikeGroupRecord("Frappes", ["Coffee", "Frappes"])).toBe(true);
    expect(looksLikeGroupRecord("Banana Loaf", ["Pastries"])).toBe(false);
  });
  it("marks missing descriptions as owner input, without inventing one", () => {
    const flags = reviewFlags(item({ base_price: 120 }), []);
    expect(flags).toContain("no_description");
    expect(reviewFlags(item({ base_price: 120, description: "Our house latte" }), [])).not.toContain("no_description");
  });
  it("stops flagging a group record once the owner approves it as one item", () => {
    expect(reviewFlags(item({ name: "Cakes", base_price: 900 }), [])).toContain("possible_group");
    expect(reviewFlags(item({ name: "Cakes", base_price: 900, price_approved: true }), [])).not.toContain("possible_group");
  });
});

describe("public menu helpers", () => {
  const p = { price_pending: false, is_available: true, base_price: 120, variants: [] };
  it("only approved, priced, available items are orderable", () => {
    expect(isOrderable(p)).toBe(true);
    expect(isOrderable({ ...p, price_pending: true })).toBe(false);
    expect(isOrderable({ ...p, is_available: false })).toBe(false);
    expect(isOrderable({ ...p, base_price: null })).toBe(false);
    expect(isOrderable({ ...p, base_price: null, variants: [{ price: 130 }] })).toBe(true);
    expect(isOrderable({ ...p, base_price: null, variants: [{ price: 0 }] })).toBe(false);
  });
  it("shows group headings only when the owner set two or more groups", () => {
    expect(groupItems([{ menu_group: null }, { menu_group: "Iced" }])).toHaveLength(1);
    const g = groupItems([{ menu_group: "Hot" }, { menu_group: "Iced" }, { menu_group: null }]);
    expect(g.map((x) => x.name)).toEqual(["Hot", "Iced", "More"]);
  });
});

import { distanceKm, quoteDelivery } from "@/lib/delivery";

describe("delivery by distance (same rule as the database test)", () => {
  const rule = { cafe: { lat: 10, lng: 124 }, baseFee: 50, baseKm: 4, perKm: 15, maxKm: 15 };
  it("charges the base fee nearby and adds each started km after", () => {
    expect(quoteDelivery(rule, { lat: 10.02, lng: 124 })).toMatchObject({ ok: true, fee: 50 });
    expect(quoteDelivery(rule, { lat: 10.05, lng: 124 })).toMatchObject({ ok: true, fee: 80 });
  });
  it("refuses pins past the limit", () => {
    expect(quoteDelivery(rule, { lat: 10.2, lng: 124 }).ok).toBe(false);
  });
  it("keeps the flat fee until the café's location is set", () => {
    expect(quoteDelivery({ ...rule, cafe: null }, { lat: 11, lng: 125 })).toEqual({ ok: true, km: null, fee: 50 });
  });
  it("measures about 111 km per degree of latitude", () => {
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.2, 0);
  });
});
