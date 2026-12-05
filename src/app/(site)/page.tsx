import Image from "next/image";
import Link from "next/link";
import { getCategories, getGallery, getMenu, getSettings } from "@/lib/data";
import { isOrderable } from "@/lib/menu";
import { looksLikeGroupRecord } from "@/lib/menu-review";
import { telHref } from "@/lib/format";
import { STOCK, type StockPhoto } from "@/lib/stock-photos";
import { StockImage } from "@/components/photo";
import { ProductCard } from "@/components/product-card";
import { OrderSteps } from "@/components/order-steps";
import { GlazeEdge } from "@/components/glaze-edge";
import { PhoneIcon } from "@/components/icons";
import { OrderNowButton } from "@/components/order-choice";
import { OpenStatus } from "@/components/open-status";

// Served from the cache; owner changes to the menu, settings or gallery refresh it at once.
export const revalidate = 600;

const COFFEE = /coffee|espresso|frappe|barista|latte|matcha|drink|tea/i;
const BAKERY = /pastr|cake|bread|bake|dessert|sandwich|food/i;

/**
 * Landing page, in the order a first-time visitor needs it:
 * hero → coffee and bakery → what can be ordered now → about → how to order (only when
 * ordering is possible) → visit. Every block says something different; nothing is repeated.
 */
export default async function HomePage() {
  const [settings, categories, menu, gallery] = await Promise.all([
    getSettings(),
    getCategories(),
    getMenu(),
    getGallery(1),
  ]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));

  // "From the counter" shows only what a visitor can actually order right now.
  const orderable = menu.filter(isOrderable);
  const featured = orderable.filter((p) => p.is_featured);
  const counter = (featured.length ? featured : orderable).slice(0, 4);
  const canOrder = Boolean(settings?.accepting_orders) && orderable.length > 0;

  const hours = settings?.opening_hours ?? [];
  const orderTypes = (settings?.enabled_order_types ?? ["pickup"]).filter(
    (t) => t !== "delivery" || settings?.delivery_confirmed,
  );
  const methodWords = [
    orderTypes.includes("pickup") && "pickup",
    orderTypes.includes("delivery") && "delivery",
    orderTypes.includes("dine_in") && "dine-in",
  ].filter(Boolean) as string[];
  const methods =
    methodWords.length > 1
      ? `${methodWords.slice(0, -1).join(", ")} or ${methodWords.at(-1)}`
      : (methodWords[0] ?? "pickup");

  // The two sides of the café, built from the real menu categories and item names.
  const side = (re: RegExp) => {
    const cats = categories.filter(
      (c) => re.test(c.name) && menu.some((p) => p.category_id === c.id),
    );
    const items = menu.filter((p) => cats.some((c) => c.id === p.category_id));
    return {
      cats,
      items,
      count: (id: string) => menu.filter((p) => p.category_id === id).length,
    };
  };
  const sides: {
    key: string;
    title: string;
    photo: StockPhoto;
    data: ReturnType<typeof side>;
  }[] = [
    {
      key: "coffee",
      title: "Coffee",
      photo: STOCK.latteTop,
      data: side(COFFEE),
    },
    {
      key: "bakery",
      title: "Bakery",
      photo: STOCK.croissants,
      data: side(BAKERY),
    },
  ].filter((s) => s.data.cats.length > 0);

  const ownPhoto = gallery[0];

  return (
    <>
      {/* 1. Hero */}
      <section className="hero-photo relative -mt-[73px] flex h-[100svh] min-h-[560px] items-end overflow-hidden bg-espresso text-ivory md:items-center">
        <Image
          src={settings?.hero_image_url ?? STOCK.coffeeAndBreads.src}
          alt={
            settings?.hero_image_url
              ? "Coffee and pastries at Stickybuns Cafe"
              : STOCK.coffeeAndBreads.alt
          }
          fill
          priority
          sizes="100vw"
          className="hero-photo-img object-cover object-[65%_50%]"
        />
        <div aria-hidden="true" className="hero-photo-shade absolute inset-0" />
        <div className="container-cafe relative w-full pt-[140px] pb-16 md:pb-20">
          <div className="hero-in max-w-[40rem]">
            <p className="text-[0.9375rem] tracking-[0.02em] text-[#ecd9bd]">
              Stickybuns Cafe, Guindulman, Bohol
            </p>
            <h1 className="mt-5 text-[clamp(3.25rem,7.4vw,6.25rem)] leading-[0.98] text-ivory">
              Freshly baked. Always delightful.
            </h1>
            {settings?.tagline && (
              <p className="mt-7 max-w-[40ch] text-lg leading-relaxed text-cream/90">
                {settings.tagline}
              </p>
            )}
            <div className="mt-10 flex flex-wrap items-center gap-3">
              {canOrder ? (
                <>
                  <OrderNowButton className="btn btn-light btn-lg" />
                  <Link href="/menu" className="btn btn-outline-light btn-lg">
                    See the menu
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/menu" className="btn btn-light btn-lg">
                    See the menu
                  </Link>
                </>
              )}
            </div>
            <p className="mt-7 flex min-h-[1.5em] flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem] text-cream/85">
              <OpenStatus hours={hours} />
              {canOrder && (
                <span>Order online for {methods}. No account needed.</span>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Coffee | Bakery */}
      {sides.length > 0 && (
        <section
          className="container-cafe section"
          aria-label="What the café serves"
        >
          <div
            className={`grid gap-12 ${sides.length > 1 ? "lg:grid-cols-2 lg:gap-16" : ""}`}
          >
            {sides.map(({ key, title, photo, data }) => {
              // Real item names, orderable ones first; records that read like a whole category are left out.
              const names = categories.map((c) => c.name);
              const examples = [...data.items]
                .filter((p) => !looksLikeGroupRecord(p.name, names))
                .sort((a, b) => Number(isOrderable(b)) - Number(isOrderable(a)))
                .slice(0, 5)
                .map((p) => p.name);
              return (
                <article
                  key={key}
                  aria-labelledby={`${key}-heading`}
                  className="grid gap-6 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:items-center"
                >
                  <StockImage
                    photo={photo}
                    sizes="(min-width: 1024px) 22vw, (min-width: 640px) 40vw, 92vw"
                    className="aspect-[4/5] w-full"
                  />
                  <div>
                    <h2
                      id={`${key}-heading`}
                      className="text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]"
                    >
                      {title}
                    </h2>
                    <ul className="mt-5 divide-y divide-beige border-y hairline">
                      {data.cats.map((c) => (
                        <li key={c.id}>
                          <Link
                            href={`/menu#cat-${c.id}`}
                            className="flex items-baseline justify-between gap-4 py-3 transition-colors duration-200 hover:text-caramel"
                          >
                            <span className="text-[1.0625rem] font-medium">
                              {c.name}
                            </span>
                            <span className="tabular text-[0.875rem] text-warmgray">
                              {data.count(c.id)} item
                              {data.count(c.id) === 1 ? "" : "s"}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {examples.length > 0 && (
                      <p className="mt-4 text-[0.9375rem] leading-relaxed text-warmgray">
                        Including {examples.join(", ")}.
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-8 text-[0.875rem] text-warmgray">
            Photos show similar drinks and bakes, not the café&apos;s own.
          </p>
        </section>
      )}

      {/* 3. From the counter: only items that can be ordered online right now */}
      {canOrder && counter.length > 0 && (
        <section
          id="signature"
          className="relative bg-[#f6eee1]"
          aria-labelledby="signature-heading"
        >
          <GlazeEdge />
          <div className="container-cafe section pt-24 lg:pt-32">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2
                id="signature-heading"
                className="text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]"
              >
                {featured.length ? "Best sellers" : "From the counter"}
              </h2>
              <Link href="/menu" className="btn btn-secondary">
                See the full menu
              </Link>
            </div>
            <div className="-mx-6 mt-10 grid auto-cols-[78%] grid-flow-col gap-4 overflow-x-auto px-6 pb-2 [scroll-padding-inline:24px] [scroll-snap-type:x_mandatory] sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&>*]:[scroll-snap-align:start]">
              {counter.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  phone={settings?.phone}
                  categoryName={
                    p.category_id ? catName.get(p.category_id) : undefined
                  }
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. About: a photo beside the story, so the section never reads as a lone column of text */}
      {(settings?.background_text || settings?.about_text) && (
        <section aria-labelledby="about-heading">
          <div className="container-cafe section grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
            <div className="zoom-host">
              <div className="zoom-frame relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-lg)] lg:aspect-[5/6]">
                <Image
                  src={ownPhoto?.image_url ?? STOCK.coffeeAndCake.src}
                  alt={
                    ownPhoto
                      ? (ownPhoto.caption ?? "At Stickybuns Cafe")
                      : STOCK.coffeeAndCake.alt
                  }
                  fill
                  sizes="(min-width: 1024px) 42vw, 92vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="max-w-xl">
              <h2
                id="about-heading"
                className="text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]"
              >
                About Stickybuns
              </h2>
              {settings?.background_text && (
                <p className="display mt-6 border-l-2 border-caramel-soft pl-5 text-[clamp(1.4rem,2.2vw,1.75rem)] leading-[1.35]">
                  {settings.background_text}
                </p>
              )}
              {settings?.about_text && (
                <p className="mt-6 text-lg leading-relaxed text-warmgray">
                  {settings.about_text}
                </p>
              )}
              <Link href="/about" className="btn btn-secondary mt-8">
                More about the café
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 5. How to order: a dark band, only when something can be ordered online */}
      {canOrder && (
        <div id="how-to-order" className="bg-chocolate">
          <div className="container-cafe section">
            <OrderSteps heading="How to order" id="how-heading" dark />
          </div>
        </div>
      )}

      {/* 6. Visit: a light band, so it reads apart from the dark footer below */}
      <section className="bg-[#f6eee1]" aria-labelledby="visit-heading">
        <div className="container-cafe section grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <h2
              id="visit-heading"
              className="text-[clamp(2.25rem,4.4vw,3.5rem)] leading-[1.08]"
            >
              {settings?.philosophy_text ?? "Come by the café"}
            </h2>
            {settings?.address && (
              <p className="mt-5 max-w-md text-lg leading-relaxed text-warmgray">
                {settings.address}
              </p>
            )}
            <p className="mt-3 text-[0.9375rem] text-warmgray">
              <OpenStatus hours={hours} dotClass="bg-warmgray/50" />
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-self-end">
            <Link href="/visit-us" className="btn btn-primary btn-lg">
              Map and directions
            </Link>
            {canOrder ? (
              <OrderNowButton className="btn btn-secondary btn-lg" />
            ) : (
              settings?.phone && (
                <a
                  href={telHref(settings.phone)}
                  className="btn btn-secondary btn-lg tabular"
                >
                  <PhoneIcon size={18} /> {settings.phone}
                </a>
              )
            )}
          </div>
        </div>
      </section>
    </>
  );
}
