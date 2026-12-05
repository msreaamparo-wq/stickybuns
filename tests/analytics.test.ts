import { describe, expect, it } from "vitest";
import { averageOrder, busiest, cancelRate, hourSeries, normaliseAnalytics, percentDelta, shares, weekdaySeries } from "@/lib/analytics";

describe("percentDelta", () => {
  it("rounds and gives direction", () => {
    expect(percentDelta(112, 100)).toEqual({ text: "12%", direction: "up", good: true });
    expect(percentDelta(90, 100)).toEqual({ text: "10%", direction: "down", good: false });
  });
  it("flips good for figures where lower is better", () => {
    expect(percentDelta(6, 4, false)?.good).toBe(false);
  });
  it("handles nothing to compare with", () => {
    expect(percentDelta(0, 0)).toBeNull();
    expect(percentDelta(50, 0)?.text).toBe("New");
  });
});

describe("figures", () => {
  const f = { paid_revenue: 600, paid_orders: 3, total_orders: 8, cancelled_orders: 1 };
  it("average order", () => {
    expect(averageOrder(f)).toBe(200);
    expect(averageOrder({ ...f, paid_orders: 0 })).toBeNull();
  });
  it("cancel rate", () => {
    expect(cancelRate(f)).toBe(12.5);
    expect(cancelRate({ ...f, total_orders: 0 })).toBe(0);
  });
});

describe("series", () => {
  it("hours cover 8a–5p and widen for late orders", () => {
    const s = hourSeries({ "22": 5, "9": 2 });
    expect(s[0].label).toBe("8a");
    expect(s.at(-1)?.label).toBe("10p");
    expect(s.find((h) => h.hour === 9)?.value).toBe(2);
  });
  it("weekdays start on Monday", () => {
    const w = weekdaySeries({ "6": 7 });
    expect(w[0]).toEqual({ label: "Mon", value: 0 });
    expect(w[5]).toEqual({ label: "Sat", value: 7 });
    expect(busiest(w)?.label).toBe("Sat");
    expect(busiest(weekdaySeries({}))).toBeNull();
  });
  it("shares skip zero and add to about 100", () => {
    const s = shares([{ key: "a", value: 3 }, { key: "b", value: 1 }, { key: "c", value: 0 }]);
    expect(s.map((p) => p.pct)).toEqual([75, 25]);
  });
});

describe("normaliseAnalytics", () => {
  it("turns string numbers into numbers and fills gaps", () => {
    const a = normaliseAnalytics({ current: { paid_revenue: "150.00" }, by_type: { pickup: { orders: "2" } } });
    expect(a.current.paid_revenue).toBe(150);
    expect(a.by_type.pickup).toEqual({ orders: 2, revenue: 0 });
    expect(a.previous_series).toEqual([]);
  });
});

describe("unpaidAgeBuckets", () => {
  it("sorts orders by how long they have waited", async () => {
    const { unpaidAgeBuckets } = await import("@/lib/analytics");
    const now = Date.parse("2026-12-06T12:00:00Z");
    const b = unpaidAgeBuckets(["2026-12-06T11:30:00Z", "2026-12-06T05:00:00Z", "2026-12-04T12:00:00Z"], now);
    expect(b.map((x) => x.value)).toEqual([1, 1, 1]);
  });
});
