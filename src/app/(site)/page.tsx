import Image from "next/image";
import Link from "next/link";
import { getCategories, getGallery, getMenu, getSettings } from "@/lib/data";
import { formatHours, telHref, TIME_ZONE } from "@/lib/format";
import { STOCK } from "@/lib/stock-photos";
import { StockImage } from "@/components/photo";
import { ProductCard } from "@/components/product-card";
import { OpenNow } from "@/components/hours";
import { OrderSteps } from "@/components/order-steps";
import { GlazeEdge } from "@/components/glaze-edge";
import { PhoneIcon } from "@/components/icons";
import { OrderNowButton } from "@/components/order-choice";

/**
 * Landing page, in the order a first-time customer needs it:
 * hero → signature items → why order here → about → how to order → call to action.
 * Location and full hours live on /visit-us and in the footer, so they are not repeated here.
 */
export default async function HomePage() {
  const [settings, categories, menu, gallery] = await Promise.all([getSettings(), getCategories(), getMenu(), getGallery(1)]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const orderable = menu.filter((p) => !p.price_pending);
  const hasBestSellers = orderable.some((p) => p.is_featured);
  // Best sellers first; otherwise orderable items; otherwise listed items awaiting a price.
  const signature = (hasBestSellers ? orderable.filter((p) => p.is_featured) : orderable.length ? orderable : menu).slice(0, 4);

  const hours = settings?.opening_hours ?? [];
  const todayName = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "long" }).format(new Date());
  const today = hours.find((h) => h.day === todayName);
  const orderTypes = (settings?.enabled_order_types ?? ["pickup"]).filter((t) => t !== "delivery" || settings?.delivery_confirmed);
  const methodWords = [
    orderTypes.includes("pickup") && "pickup at the counter",
    orderTypes.includes("delivery") && "delivery",
    orderTypes.includes("dine_in") && "dine-in",
  ].filter(Boolean) as string[];
  const joined = methodWords.length > 1 ? `${methodWords.slice(0, -1).join(", ")} or ${methodWords.at(-1)}` : (methodWords[0] ?? "pickup");
  const orderTypeText = joined.charAt(0).toUpperCase() + joined.slice(1);

  const intro = settings?.intro_text ?? "Coffee, pastries, cakes and desserts made to enjoy slowly.";
  const ownPhoto = gallery[0];

  return (
    <>
      {/* 1. Hero: one composition of words, photograph and today's hours */}
      <section className="container-cafe grid items-center gap-14 pt-10 pb-24 md:pt-16 lg:grid-cols-[1fr_1.05fr] lg:gap-20 lg:pb-32">
        <div className="hero-in max-w-xl">
          <p className="text-[0.9375rem] text-warmgray">Stickybuns Cafe, Guindulman, Bohol</p>
          <h1 className="mt-5 text-[clamp(3.25rem,7.4vw,6rem)] leading-[0.98]">Freshly baked. Always delightful.</h1>
          <p className="mt-7 max-w-[44ch] text-lg leading-relaxed text-warmgray">{intro}</p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <OrderNowButton className="btn btn-primary btn-lg" />
            <Link href="/menu" className="btn btn-secondary btn-lg">
              Explore the menu
            </Link>
          </div>
          <p className="mt-6 text-[0.9375rem] text-warmgray">{orderTypeText}. No account needed.</p>
        </div>

        <div className="hero-in hero-in-late relative pb-8 sm:pr-6 lg:pr-0">
          {/* Offset cream block anchors the photo to the page instead of floating on it */}
          <div aria-hidden="true" className="absolute top-8 right-0 bottom-0 left-10 rounded-sm bg-[#ecd9bd] lg:-right-8" />
          <div className="zoom-host relative mr-6 lg:mr-0">
            {settings?.hero_image_url ? (
              <div className="zoom-frame relative aspect-[4/3] w-full sm:aspect-[5/4] lg:aspect-[4/5]">
                <Image
                  src={settings.hero_image_url}
                  alt="Coffee and pastries at Stickybuns Cafe"
                  fill
                  priority
                  sizes="(min-width: 1024px) 46vw, 92vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <StockImage
                photo={STOCK.latte}
                creditAtTop
                priority
                sizes="(min-width: 1024px) 46vw, 92vw"
                className="aspect-[4/3] w-full sm:aspect-[5/4] lg:aspect-[4/5]"
              />
            )}
          </div>
          {hours.length > 0 && (
            <div className="panel absolute bottom-0 left-0 px-5 py-4 shadow-[var(--shadow-lift)]">
              <OpenNow hours={hours} />
              <p className="tabular mt-2 text-[0.9375rem]">
                <span className="text-warmgray">Today </span>
                {today ? formatHours(today) : "See hours"}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 2. Signature products */}
      <section id="signature" className="relative bg-[#f6eee1]" aria-labelledby="signature-heading">
        <GlazeEdge />
        <div className="container-cafe section pt-24 lg:pt-32">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 id="signature-heading" className="text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]">
                {hasBestSellers ? "Our best sellers" : "From the counter"}
              </h2>
              <p className="mt-3 max-w-md text-warmgray">Espresso drinks, barista specials, frappes, pastries and cakes.</p>
            </div>
            {signature.length > 0 && (
              <Link href="/menu" className="btn btn-secondary">
                See the full menu
              </Link>
            )}
          </div>

          {signature.length > 0 ? (
            <div className="-mx-6 mt-10 grid auto-cols-[78%] grid-flow-col gap-4 overflow-x-auto px-6 pb-2 [scroll-padding-inline:24px] [scroll-snap-type:x_mandatory] sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&>*]:[scroll-snap-align:start]">
              {signature.map((p) => (
                <ProductCard key={p.id} product={p} categoryName={p.category_id ? catName.get(p.category_id) : undefined} />
              ))}
            </div>
          ) : (
            <div className="mt-10 grid gap-8 border-t border-beige pt-8 md:grid-cols-[1.4fr_1fr] md:items-center">
              <p className="max-w-xl text-lg leading-relaxed">
                Prices go online once the café adds them. Until then, call to order or ask what is fresh today.
              </p>
              <div className="flex flex-wrap gap-3 md:justify-end">
                {settings?.phone && (
                  <a href={telHref(settings.phone)} className="btn btn-primary tabular">
                    <PhoneIcon size={16} /> Call {settings.phone}
                  </a>
                )}
                <Link href="/menu" className="btn btn-secondary">
                  Open the menu
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. Why order here: four facts about the café, no claims it has not made */}
      <section className="container-cafe section" aria-labelledby="why-heading">
        <h2 id="why-heading" className="max-w-[18ch] text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]">
          Why people stop by Stickybuns
        </h2>
        <dl className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { t: "Baked fresh", d: "Pastries, cakes and desserts from the café's own counter." },
            { t: "Coffee your way", d: "Espresso drinks, barista specials and frappes." },
            { t: "Order ahead", d: `${orderTypeText}. Skip the wait at the counter.` },
            { t: "In Guindulman", d: settings?.address ?? "Guindulman, Bohol." },
          ].map((f) => (
            <div key={f.t} className="border-t-2 border-espresso pt-5">
              <dt className="display text-[1.6rem] leading-tight">{f.t}</dt>
              <dd className="mt-2 text-[0.9375rem] leading-relaxed text-warmgray">{f.d}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 4. About: photograph and story side by side */}
      <section className="border-t hairline" aria-labelledby="about-heading">
        <div className="container-cafe section grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div className="zoom-host order-last lg:order-first">
            {ownPhoto ? (
              <div className="zoom-frame relative aspect-[4/3] w-full lg:aspect-[5/6]">
                <Image
                  src={ownPhoto.image_url}
                  alt={ownPhoto.caption ?? "Inside Stickybuns Cafe"}
                  fill
                  sizes="(min-width: 1024px) 42vw, 92vw"
                  className="object-cover"
                />
              </div>
            ) : (
              <StockImage photo={STOCK.croissants} sizes="(min-width: 1024px) 42vw, 92vw" className="aspect-[4/3] w-full lg:aspect-[5/6]" />
            )}
          </div>
          <div className="max-w-xl">
            <h2 id="about-heading" className="text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]">
              About Stickybuns
            </h2>
            {settings?.background_text && (
              <p className="display mt-7 text-[clamp(1.5rem,2.4vw,1.9rem)] leading-[1.3]">{settings.background_text}</p>
            )}
            {settings?.about_text && <p className="mt-6 text-lg leading-relaxed text-warmgray">{settings.about_text}</p>}
            <div className="mt-9 flex flex-wrap gap-x-8 gap-y-3">
              <Link href="/about" className="btn btn-quiet">
                Read our story
              </Link>
              <Link href="/visit-us" className="btn btn-quiet">
                Map and directions
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How to order */}
      <div id="how-to-order" className="border-t hairline">
        <div className="container-cafe section">
          <OrderSteps heading="How to order" id="how-heading" />
        </div>
      </div>

      {/* 6. Call to action */}
      <section className="bg-espresso text-ivory" aria-labelledby="cta-heading">
        <div className="container-cafe section grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <h2 id="cta-heading" className="text-[clamp(2.25rem,4.4vw,3.5rem)] leading-[1.08] text-ivory">
              {settings?.philosophy_text ?? "Good coffee, freshly baked treats, and a calm place to stay a while."}
            </h2>
          </div>
          <div className="lg:justify-self-end">
            <p className="max-w-sm leading-relaxed text-cream/85">
              Order ahead for pickup, or come in and stay a while.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <OrderNowButton className="btn btn-light btn-lg" />
              <Link href="/visit-us" className="btn btn-outline-light btn-lg">
                Visit us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
