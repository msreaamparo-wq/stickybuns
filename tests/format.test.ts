import { describe, expect, it } from "vitest";
import { formatClock, formatHours, formatPeso, friendlyError, instagramHandle, isOpenAt, NEXT_STATUS, telHref } from "@/lib/format";
import type { OpeningHour } from "@/lib/types";

const hours: OpeningHour[] = [
  { day: "Monday", closed: true },
  ...["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({ day, open: "08:00", close: "18:00" })),
];

describe("format", () => {
  it("formats pesos", () => {
    expect(formatPeso(1460)).toBe("₱1,460.00");
    expect(formatPeso("95.5")).toBe("₱95.50");
    expect(formatPeso(null)).toBe("—");
  });

  it("formats opening hours", () => {
    expect(formatClock("08:00")).toBe("8:00 AM");
    expect(formatClock("18:30")).toBe("6:30 PM");
    expect(formatClock("00:15")).toBe("12:15 AM");
    expect(formatHours({ day: "Monday", closed: true })).toBe("Closed");
    expect(formatHours({ day: "Tuesday", open: "08:00", close: "18:00" })).toBe("8:00 AM – 6:00 PM");
  });

  it("knows when the café is open, in Manila time", () => {
    // Tuesday 2026-12-01 10:00 Manila = 02:00 UTC
    expect(isOpenAt(hours, new Date("2026-12-01T02:00:00Z"))).toBe(true);
    // Tuesday 18:00 Manila is closing time
    expect(isOpenAt(hours, new Date("2026-12-01T10:00:00Z"))).toBe(false);
    // Monday is closed all day
    expect(isOpenAt(hours, new Date("2026-11-30T03:00:00Z"))).toBe(false);
  });

  it("mirrors the database's allowed status transitions", () => {
    expect(NEXT_STATUS.pending).toEqual(["confirmed", "cancelled"]);
    expect(NEXT_STATUS.ready).toContain("completed");
    expect(NEXT_STATUS.completed).toEqual([]);
    expect(NEXT_STATUS.cancelled).toEqual([]);
  });

  it("builds phone and Instagram links", () => {
    expect(telHref("+63 920 487 1079")).toBe("tel:+639204871079");
    expect(instagramHandle("https://www.instagram.com/stickybuns_cafe/")).toBe("@stickybuns_cafe");
  });

  it("turns database errors into readable messages", () => {
    expect(friendlyError('new row violates row-level security policy for table "sb_products"')).toBe("You don't have access to do that.");
    expect(friendlyError("Please enter your table number")).toBe("Please enter your table number");
    expect(friendlyError(undefined)).toMatch(/Try again/);
  });
});

describe("hours summary", () => {
  it("groups consecutive days with the same hours", async () => {
    const { summarizeHours } = await import("@/lib/format");
    expect(summarizeHours(hours)).toEqual([
      { days: "Mon", hours: "Closed" },
      { days: "Tue–Sun", hours: "8:00 AM – 6:00 PM" },
    ]);
  });
});

import { formatElapsed } from "../src/lib/format";
describe("formatElapsed", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  const ago = (min: number) => new Date(now - min * 60000).toISOString();
  it("reads at a glance", () => {
    expect(formatElapsed(ago(0), now)).toBe("just now");
    expect(formatElapsed(ago(21), now)).toBe("21 min");
    expect(formatElapsed(ago(60), now)).toBe("1 h");
    expect(formatElapsed(ago(112), now)).toBe("1 h 52 min");
    expect(formatElapsed(ago(349), now)).toBe("5 h 49 min");
  });
});
