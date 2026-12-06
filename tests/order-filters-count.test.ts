import { describe, expect, it } from "vitest";
import { activeFilterCount, hasFilters, parseOrderFilters } from "@/lib/order-filters";

describe("active filters", () => {
  it("counts set filters but not search or page", () => {
    const f = parseOrderFilters({ q: "maria", status: "pending", payment: "paid", page: "3" });
    expect(activeFilterCount(f)).toBe(2);
    expect(hasFilters(f)).toBe(true);
  });
  it("ignores invalid values", () => {
    const f = parseOrderFilters({ status: "bogus", from: "yesterday" });
    expect(activeFilterCount(f)).toBe(0);
    expect(hasFilters(f)).toBe(false);
  });
  it("treats a search alone as filtering", () => {
    expect(hasFilters(parseOrderFilters({ q: "SB-26" }))).toBe(true);
  });
});
