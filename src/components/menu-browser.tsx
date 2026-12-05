"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Category, MenuProduct } from "@/lib/types";
import { groupItems, matchesSearch } from "@/lib/menu";
import { ProductCard } from "./product-card";
import { ProductDialog } from "./product-dialog";
import { OrderPanel, type PanelCheckout } from "./order-panel";
import { SearchIcon } from "./icons";

export function MenuBrowser({
  products,
  categories,
  phone,
  checkout,
}: {
  products: MenuProduct[];
  categories: Category[];
  phone?: string | null;
  checkout: PanelCheckout;
}) {
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<MenuProduct | null>(null);
  const listTop = useRef<HTMLDivElement>(null);
  const catName = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );
  const closeDetails = useCallback(() => setOpen(null), []);

  const visible = products.filter(
    (p) =>
      (category === "all" || p.category_id === category) &&
      matchesSearch(p, query, p.category_id ? catName.get(p.category_id) : ""),
  );

  // Group by category, in category order, so the menu reads like a printed menu.
  const groups = categories
    .map((c) => ({
      category: c,
      items: visible.filter((p) => p.category_id === c.id),
    }))
    .filter((g) => g.items.length > 0);
  const uncategorised = visible.filter(
    (p) => !p.category_id || !catName.has(p.category_id),
  );
  const bestSellers = products
    .filter((p) => p.is_featured && p.is_available && !p.price_pending)
    .slice(0, 4);
  const showBest =
    category === "all" && query.trim() === "" && bestSellers.length > 0;
  const usedCategories = categories.filter((c) =>
    products.some((p) => p.category_id === c.id),
  );
  const countFor = (id: string) =>
    id === "all"
      ? products.length
      : products.filter((p) => p.category_id === id).length;
  const anyPending = products.some((p) => p.price_pending);

  // The page is cached and shared, so a ?category= link is applied in the browser.
  useEffect(() => {
    const wanted = new URL(window.location.href).searchParams.get("category");
    // Reading the address bar is an external system; this runs once after the page loads.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted && categories.some((c) => c.id === wanted)) setCategory(wanted);
  }, [categories]);

  function choose(id: string) {
    setCategory(id);
    const url = new URL(window.location.href);
    if (id === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", id);
    window.history.replaceState(null, "", url);
    // Bring the start of the list into view if the visitor had scrolled past it.
    const top = listTop.current;
    if (top && top.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      top.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  const card = (p: MenuProduct, showCategory = false) => (
    <ProductCard
      key={p.id}
      product={p}
      phone={phone}
      categoryName={p.category_id ? catName.get(p.category_id) : undefined}
      showCategory={showCategory}
      onOpen={setOpen}
    />
  );

  return (
    <div>
      <div ref={listTop} className="scroll-mt-[73px]" />
      {/* Category bar: stays under the header while scrolling, scrolls sideways on phones */}
      <div className="menu-toolbar sticky top-[73px] z-30 -mx-6 border-b hairline bg-ivory px-6 py-3 md:-mx-10 md:px-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav
            aria-label="Menu categories"
            className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]"
          >
            {[{ id: "all", name: "All" }, ...usedCategories].map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => choose(c.id)}
                  aria-pressed={active}
                  className={`menu-tab ${active ? "is-active" : ""}`}
                >
                  {c.name}
                  <span className="tabular ml-1.5 text-[0.8125rem] opacity-70">
                    {countFor(c.id)}
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="relative w-full lg:w-72">
            <label htmlFor="menu-search" className="sr-only">
              Search the menu
            </label>
            <SearchIcon
              size={18}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-warmgray"
            />
            <input
              id="menu-search"
              type="search"
              className="input min-h-10 py-2 pl-10"
              placeholder="Latte, croissant, matcha"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {(anyPending || products.some((p) => !p.image_url)) && (
        <p className="mt-6 flex flex-wrap items-center gap-x-2 text-[0.9375rem] text-warmgray">
          <span>
            Photos show similar drinks and bakes until the café adds its own.
          </span>
          {anyPending && (
            <span>
              Items marked &ldquo;Price to be confirmed&rdquo; can be ordered
              once their price is up.
            </span>
          )}
        </p>
      )}

      <p className="sr-only" aria-live="polite">
        {visible.length} item{visible.length === 1 ? "" : "s"} shown
      </p>

      <div className="grid gap-8 pb-20 lg:grid-cols-[minmax(0,1fr)_320px] lg:pb-0">
        <div className="min-w-0">
          {visible.length === 0 ? (
            <div className="py-20 text-center">
              <p className="display text-2xl">
                Nothing matches &ldquo;{query}&rdquo;.
              </p>
              <p className="mt-2 text-warmgray">
                Try another word, or browse all items.
              </p>
              <button
                type="button"
                className="btn btn-secondary mt-6"
                onClick={() => {
                  setQuery("");
                  choose("all");
                }}
              >
                Show all items
              </button>
            </div>
          ) : (
            <div key={category} className="menu-list space-y-16 pt-10">
              {showBest && (
                <section
                  aria-labelledby="best-sellers"
                  className="rounded-sm bg-cream/60 p-5 sm:p-8"
                >
                  <h2 id="best-sellers" className="text-[2rem] leading-tight">
                    Best sellers
                  </h2>
                  <p className="mt-2 text-warmgray">
                    Not sure what to get? Start with what customers order most.
                  </p>
                  <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                    {bestSellers.map((p) => card(p, true))}
                  </div>
                </section>
              )}
              {groups.map((g) => (
                <section
                  key={g.category.id}
                  aria-labelledby={`cat-${g.category.id}`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b hairline pb-4">
                    <h2
                      id={`cat-${g.category.id}`}
                      className="scroll-mt-[150px] text-[clamp(1.9rem,3.4vw,2.5rem)] leading-tight"
                    >
                      {g.category.name}
                    </h2>
                    {g.category.description && (
                      <p className="text-[0.9375rem] text-warmgray">
                        {g.category.description}
                      </p>
                    )}
                  </div>
                  {groupItems(g.items).map((sub) =>
                    sub.name ? (
                      <div key={sub.name} className="mt-8">
                        <h3 className="text-[1.25rem] leading-tight">
                          {sub.name}
                        </h3>
                        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                          {sub.items.map((p) => card(p))}
                        </div>
                      </div>
                    ) : (
                      <div
                        key="all"
                        className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3"
                      >
                        {sub.items.map((p) => card(p))}
                      </div>
                    ),
                  )}
                </section>
              ))}
              {uncategorised.length > 0 && (
                <section>
                  <h2 className="border-b hairline pb-4 text-[2rem] leading-tight">
                    More
                  </h2>
                  <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                    {uncategorised.map((p) => card(p))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
        <div className="lg:pt-10">
          <OrderPanel checkout={checkout} />
        </div>
      </div>

      <ProductDialog
        product={open}
        phone={phone}
        categoryName={
          open?.category_id ? catName.get(open.category_id) : undefined
        }
        onClose={closeDetails}
      />
    </div>
  );
}
