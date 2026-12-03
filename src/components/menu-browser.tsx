"use client";
import { useMemo, useState } from "react";
import type { Category, Product } from "@/lib/types";
import { matchesSearch } from "@/lib/menu";
import { ProductCard } from "./product-card";
import { SearchIcon } from "./icons";

export function MenuBrowser({
  products,
  categories,
  initialCategory,
}: {
  products: Product[];
  categories: Category[];
  initialCategory?: string;
}) {
  const [category, setCategory] = useState<string>(
    initialCategory && categories.some((c) => c.id === initialCategory) ? initialCategory : "all",
  );
  const [query, setQuery] = useState("");
  const catName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const visible = products.filter(
    (p) =>
      (category === "all" || p.category_id === category) &&
      matchesSearch(p, query, p.category_id ? catName.get(p.category_id) : ""),
  );

  // Group by category, in category order, so the menu reads like a printed menu.
  const groups = categories
    .map((c) => ({ category: c, items: visible.filter((p) => p.category_id === c.id) }))
    .filter((g) => g.items.length > 0);
  const uncategorised = visible.filter((p) => !p.category_id || !catName.has(p.category_id));
  const bestSellers = products.filter((p) => p.is_featured && p.is_available).slice(0, 4);
  const showBest = category === "all" && query.trim() === "" && bestSellers.length > 0;
  const usedCategories = categories.filter((c) => products.some((p) => p.category_id === c.id));

  function choose(id: string) {
    setCategory(id);
    const url = new URL(window.location.href);
    if (id === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", id);
    window.history.replaceState(null, "", url);
  }

  return (
    <div>
      <div className="flex flex-col gap-5 border-b hairline pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by category" className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:flex-wrap">
          {[{ id: "all", name: "All" }, ...usedCategories].map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => choose(c.id)}
                aria-pressed={active}
                className={`shrink-0 rounded-xs px-3.5 py-2 text-[0.9375rem] transition-colors duration-200 ${
                  active ? "bg-espresso text-ivory" : "text-espresso hover:bg-cream"
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:w-72">
          <label htmlFor="menu-search" className="sr-only">
            Search the menu
          </label>
          <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-warmgray" />
          <input
            id="menu-search"
            type="search"
            className="input pl-10"
            placeholder="Latte, croissant, matcha"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {visible.length} item{visible.length === 1 ? "" : "s"} shown
      </p>

      {visible.length === 0 ? (
        <div className="py-20 text-center">
          <p className="display text-2xl">Nothing matches “{query}”.</p>
          <p className="mt-2 text-warmgray">Try another word, or browse all items.</p>
          <button type="button" className="btn btn-secondary mt-6" onClick={() => { setQuery(""); choose("all"); }}>
            Show all items
          </button>
        </div>
      ) : (
        <div className="space-y-16 pt-10">
          {showBest && (
            <section aria-labelledby="best-sellers" className="rounded-sm bg-cream/60 p-5 sm:p-8">
              <h2 id="best-sellers" className="text-[2rem] leading-tight">
                Best sellers
              </h2>
              <p className="mt-2 text-warmgray">Not sure what to get? Start with what customers order most.</p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {bestSellers.map((p) => (
                  <ProductCard key={p.id} product={p} categoryName={p.category_id ? catName.get(p.category_id) : undefined} />
                ))}
              </div>
            </section>
          )}
          {groups.map((g) => (
            <section key={g.category.id} aria-labelledby={`cat-${g.category.id}`}>
              <h2 id={`cat-${g.category.id}`} className="text-[2rem] leading-tight">
                {g.category.name}
              </h2>
              {g.category.description && <p className="mt-2 max-w-2xl text-warmgray">{g.category.description}</p>}
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {g.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          ))}
          {uncategorised.length > 0 && (
            <section>
              <h2 className="text-[2rem] leading-tight">More</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {uncategorised.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
