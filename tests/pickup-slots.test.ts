import { describe, expect, it } from "vitest";
import { formatPickupTime, pickupSlots } from "@/lib/pickup-slots";
import type { OpeningHour } from "@/lib/types";

const HOURS: OpeningHour[] = [
  { day: "Monday", closed: true },
  ...["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({ day, open: "08:00", close: "18:00" })),
];

describe("pickupSlots", () => {
  it("starts 30 minutes from now and stops 15 minutes before closing", () => {
    // Tuesday 2026-12-08 09:10 Manila = 01:10 UTC
    const days = pickupSlots(HOURS, new Date("2026-12-08T01:10:00Z"));
    expect(days[0].label).toBe("Today");
    expect(days[0].slots[0].time).toBe("10:00 AM");
    expect(days[0].slots.at(-1)!.time).toBe("5:30 PM");
    expect(days[0].slots[0].iso).toBe("2026-12-08T02:00:00.000Z");
  });

  it("skips closed days and days with no slots left", () => {
    // Sunday 2026-12-06 17:50 Manila: nothing left today, Monday closed, so Tuesday is next
    const days = pickupSlots(HOURS, new Date("2026-12-06T09:50:00Z"));
    expect(days[0].label).not.toBe("Today");
    expect(days[0].label).not.toBe("Tomorrow");
    expect(days[0].slots[0].time).toBe("8:00 AM");
    expect(days).toHaveLength(3);
  });

  it("returns nothing when the café has no opening hours", () => {
    expect(pickupSlots([], new Date())).toEqual([]);
  });
});

describe("formatPickupTime", () => {
  it("labels today and tomorrow", () => {
    const now = new Date("2026-12-08T01:10:00Z");
    expect(formatPickupTime("2026-12-08T06:30:00Z", now)).toBe("Today, 2:30 PM");
    expect(formatPickupTime("2026-12-09T00:00:00Z", now)).toBe("Tomorrow, 8:00 AM");
  });
});
