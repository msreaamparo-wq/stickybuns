import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { displayImage, productPhoto } from "@/lib/stock-photos";

// Every item the café's draft menu was seeded with (names from the seed migration).
const seed = readFileSync(join(process.cwd(), "supabase/migrations/20261203081017_sb_seed_draft_menu.sql"), "utf8");
const names = [...seed.matchAll(/^\s*\('[^']+','([^']+)','\{/gm)].map((m) => m[1]);
const extra = [...seed.matchAll(/^\s*\('[^']+','([^']+)',null/gm)].map((m) => m[1]);
const all = [...new Set([...names, ...extra])];

describe("menu photos", () => {
  it("found the seeded menu", () => {
    expect(all.length).toBeGreaterThan(30);
  });

  // No close stock match exists for these, so they show the drawn category art instead of a
  // photo of something else (cake pops for cakesicles, a bread shelf for "Pastries").
  const drawn = ["Cakesicles", "Pastries"];

  it("gives every other seeded item its own matched photo", () => {
    const missing = all.filter((n) => !productPhoto(n));
    expect(missing.filter((n) => !drawn.includes(n))).toEqual([]);
  });

  it("does not reuse one photo across items", () => {
    const srcs = all.filter((n) => !drawn.includes(n)).map((n) => productPhoto(n)!.src);
    expect(new Set(srcs).size).toBe(srcs.length);
  });

  it("never falls back to a photo of a different item", () => {
    expect(productPhoto("Ensaymada", "Pastries")).toBeNull();
    expect(productPhoto("Cakesicles", "Cakes")).toBeNull();
  });

  it("prefers the owner's uploaded photo", () => {
    expect(displayImage({ name: "Espresso", image_url: "https://x.test/own.jpg" }, "Coffee")).toEqual({
      src: "https://x.test/own.jpg",
      alt: "Espresso",
      representative: false,
    });
    expect(displayImage({ name: "Something new", image_url: null }, "Cakes")).toBeNull();
    expect(displayImage({ name: "Spanish Latte", image_url: null }, "Coffee")?.representative).toBe(true);
  });
});
