import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth";
import { manilaDayEnd, manilaDayStart, parseOrderFilters, safeSearch } from "@/lib/order-filters";

describe("redirect safety", () => {
  it("only allows same-site paths after sign-in", () => {
    expect(safeNext("/owner/menu", "/")).toBe("/owner/menu");
    expect(safeNext("https://evil.example", "/")).toBe("/");
    expect(safeNext("//evil.example", "/")).toBe("/");
    expect(safeNext("/\\evil.example", "/")).toBe("/");
    expect(safeNext(null, "/staff/dashboard")).toBe("/staff/dashboard");
  });
});

describe("order filters", () => {
  it("drops invalid filter values instead of passing them to the database", () => {
    const f = parseOrderFilters({ status: "hacked", payment: "paid", from: "2026-13-99x", page: "-4", q: "Maria" });
    expect(f.status).toBeUndefined();
    expect(f.payment).toBe("paid");
    expect(f.from).toBeUndefined();
    expect(f.page).toBe(1);
    expect(f.q).toBe("Maria");
  });

  it("strips characters that could change a PostgREST filter", () => {
    expect(safeSearch("SB-261203,status.eq.paid)")).toBe("SB-261203statuseqpaid");
    expect(safeSearch("Ñiño 0917")).toBe("Ñiño 0917");
  });

  it("uses Manila calendar days", () => {
    expect(manilaDayStart("2026-12-03")).toBe("2026-12-02T16:00:00.000Z");
    expect(manilaDayEnd("2026-12-03")).toBe("2026-12-03T16:00:00.000Z");
  });
});
