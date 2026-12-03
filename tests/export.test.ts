import { describe, expect, it } from "vitest";
import { buildPdf, toCsv } from "@/lib/export";
import { fillSeries } from "@/lib/reports";

describe("CSV export", () => {
  it("quotes commas, quotes and new lines", () => {
    const csv = toCsv([["a,b", 'say "hi"', "line\nbreak", 12.5, null]]);
    expect(csv).toBe('﻿"a,b","say ""hi""","line\nbreak",12.5,');
  });
  it("neutralises spreadsheet formulas typed by customers", () => {
    expect(toCsv([["=HYPERLINK(\"x\")", "+1", "-2", "@cmd"]])).toBe("﻿\"'=HYPERLINK(\"\"x\"\")\",'+1,'-2,'@cmd");
  });
});

describe("PDF export", () => {
  it("writes a valid PDF with pages and the peso sign replaced", () => {
    const lines = Array.from({ length: 120 }, (_, i) => ({ text: `Line ${i} ₱${i}.00 (test)` }));
    const pdf = Buffer.from(buildPdf(lines)).toString("latin1");
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdf).toContain("PHP 0.00");
    expect(pdf).not.toContain("₱");
    expect(pdf).toMatch(/\/Count [2-9]/);
    expect(pdf).toContain("\\(test\\)");
  });
});

describe("report series", () => {
  it("fills days without sales with zero", () => {
    const from = new Date("2026-11-27T00:00:00+08:00");
    const to = new Date("2026-12-01T00:00:00+08:00");
    const out = fillSeries([{ bucket: "2026-11-29T00:00:00", revenue: 320, orders: 2 }], from, to, "day");
    expect(out.map((s) => s.bucket.slice(0, 10))).toEqual(["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"]);
    expect(out.map((s) => s.revenue)).toEqual([0, 0, 320, 0]);
  });
});
