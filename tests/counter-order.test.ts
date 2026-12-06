import { describe, expect, it } from "vitest";
import { addLine, estimate, orderNote, setQuantity } from "@/lib/counter-order";

const latte = { productId: "p1", variantId: "v1", name: "Spanish Latte", variantName: "Iced", unitPrice: 150 };
const bun = { productId: "p2", variantId: null, name: "Sticky Bun", variantName: null, unitPrice: 85 };

describe("counter order lines", () => {
  it("adds new items and increases ones already in the order", () => {
    let l = addLine([], latte);
    l = addLine(l, bun);
    l = addLine(l, latte);
    expect(l.map((x) => [x.name, x.quantity])).toEqual([["Spanish Latte", 2], ["Sticky Bun", 1]]);
  });
  it("treats different options of one item as separate lines", () => {
    const l = addLine(addLine([], latte), { ...latte, variantId: "v2", variantName: "Hot", unitPrice: 130 });
    expect(l).toHaveLength(2);
  });
  it("caps at 50 and removes at zero", () => {
    let l = addLine([], bun);
    l = setQuantity(l, l[0].key, 80);
    expect(l[0].quantity).toBe(50);
    expect(addLine(l, bun)[0].quantity).toBe(50);
    expect(setQuantity(l, l[0].key, 0)).toEqual([]);
  });
});

describe("estimate", () => {
  it("adds the service fee only when there are items", () => {
    expect(estimate([], 10)).toEqual({ subtotal: 0, fees: 0, total: 0, items: 0 });
    const l = setQuantity(addLine(addLine([], latte), bun), "p1:v1", 2);
    expect(estimate(l, 10)).toEqual({ subtotal: 385, fees: 10, total: 395, items: 3 });
  });
  it("rounds to centavos", () => {
    expect(estimate(addLine([], { ...bun, unitPrice: 0.1 }), 0.2).total).toBe(0.3);
  });
});

describe("orderNote", () => {
  it("labels the source and keeps the owner's note", () => {
    expect(orderNote("walk_in", "")).toBe("Walk-in order");
    expect(orderNote("phone", "  less sugar ")).toBe("Phone order. less sugar");
  });
});
