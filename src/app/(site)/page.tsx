import Image from "next/image";
import Link from "next/link";
import { getCategories, getGallery, getMenu, getSettings } from "@/lib/data";
import { formatPeso, instagramHandle, telHref } from "@/lib/format";
import { lowestPrice } from "@/lib/menu";
import { STOCK } from "@/lib/stock-photos";
import { StockImage } from "@/components/photo";
import { ProductCard } from "@/components/product-card";
import { DirectionButtons, LocationMap } from "@/components/location-map";
import { HoursList, OpenNow } from "@/components/hours";
import { InstagramIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { GlazeEdge } from "@/components/glaze-edge";

export default async function HomePage() {
  const [settings, categories, menu, gallery] = await Promise.all([getSettings(), getCategories(), getMenu(), getGallery(6)]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const featured = (menu.some((p) => p.is_featured) ? menu.filter((p) => p.is_featured) : menu).slice(0, 4);
  const signature = menu.slice(0, 8);
  const countByCategory = new Map<string, number>();
  menu.forEach((p) => p.category_id && countByCategory.set(p.category_id, (countByCategory.get(p.category_id) ?? 0) + 1));
  const hours = settings?.opening_hours ?? [];

  return (
    <>
      {/* Hero: name, line, one sentence, two actions, one photograph. Nothing else. */}
      <section className="container-cafe grid items-center gap-8 pt-8 pb-20 md:pt-14 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-28">
        <div className="max-w-xl">
          <p className="text-[0.9375rem] text-warmgray">Café and bakery in Guindulman, Bohol</p>
          <h1 className="mt-5 text-[clamp(3.5rem,9vw,7rem)] leading-[0.95]">Stickybuns Cafe</h1>
          <p className="display mt-6 text-[clamp(1.5rem,2.6vw,2rem)] leading-tight text-caramel">Freshly baked. Always delightful.</p>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-warmgray">
            {settings?.intro_text ?? "Coffee, pastries, cakes and desserts made to enjoy slowly."}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/menu" className="btn btn-primary">
              See the menu
            </Link>
            <Link href="/visit-us" className="btn btn-secondary">
              Visit us
            </Link>
          </div>
        </div>
        <div className="relative">
          {settings?.hero_image_url ? (
            <div className="zoom-frame relative aspect-[4/3] w-full lg:aspect-[4/5]">
              <Image
                src={settings.hero_image_url}
                alt="Coffee and pastries at Stickybuns Cafe"
                fill
                priority
                sizes="(min-width: 1024px) 45vw, 92vw"
                className="object-cover"
              />
            </div>
          ) : (
            <StockImage photo={STOCK.latte} priority sizes="(min-width: 1024px) 45vw, 92vw" className="aspect-[4/3] w-full lg:aspect-[4/5]" />
          )}
        </div>
      </section>

      {/* Featured menu: a short, readable list */}
      <section className="relative bg-[#f6eee1]">
        <GlazeEdge />
        <div className="container-cafe section grid gap-12 pt-24 lg:grid-cols-[1fr_1.4fr] lg:pt-32">
          <div>
            <h2 className="text-[2.5rem] leading-[1.1]">From the menu</h2>
            <p className="mt-4 max-w-sm text-warmgray">
              Espresso drinks, barista specials, frappes, and baked goods from the counter.
            </p>
            <Link href="/menu" className="btn btn-quiet mt-6">
              See the full menu
            </Link>
          </div>
          {signature.length > 0 ? (
            <ul className="grid gap-x-12 sm:grid-cols-2">
              {signature.map((p) => (
                <li key={p.id} className="flex items-baseline gap-3 border-b hairline py-3.5">
                  <span className="font-medium">{p.name}</span>
                  <span className="flex-1 border-b border-dotted border-beige" aria-hidden="true" />
                  <span className="tabular text-[0.9375rem] text-warmgray">{formatPeso(lowestPrice(p))}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="self-center border-l-2 border-caramel-soft pl-6">
              <p className="display text-2xl">The online menu is being finalised.</p>
              <p className="mt-3 max-w-md text-warmgray">
                Prices are confirmed by the café before anything is listed here.
                {settings?.phone && (
                  <>
                    {" "}
                    For today&apos;s menu, call{" "}
                    <a className="link tabular" href={telHref(settings.phone)}>
                      {settings.phone}
                    </a>
                    .
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Coffee and pastry categories */}
      {menu.length > 0 && (
        <section className="container-cafe section">
          <h2 className="text-[2.5rem] leading-[1.1]">Coffee and pastries</h2>
          <ul className="mt-10 grid gap-x-10 border-t hairline sm:grid-cols-2 lg:grid-cols-3">
            {categories.filter((c) => (countByCategory.get(c.id) ?? 0) > 0).map((c) => {
              const n = countByCategory.get(c.id) ?? 0;
              return (
                <li key={c.id} className="border-b hairline">
                  <Link
                    href={`/menu?category=${c.id}`}
                    className="group flex items-baseline justify-between gap-4 py-6"
                  >
                    <span className="display text-[1.45rem] transition-colors duration-200 group-hover:text-caramel">{c.name}</span>
                    <span className="tabular text-[0.8125rem] text-warmgray">{`${n} item${n === 1 ? "" : "s"}`}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* About: words only, until the café has its own photos */}
      <section className="border-t hairline">
        <div className="container-cafe section grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
          <div>
            <h2 className="text-[2.5rem] leading-[1.1]">About Stickybuns</h2>
            {settings?.background_text && (
              <p className="display mt-8 max-w-[22ch] text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.18]">{settings.background_text}</p>
            )}
          </div>
          <div className="max-w-md self-end">
            {settings?.about_text && <p className="text-lg leading-relaxed text-warmgray">{settings.about_text}</p>}
            <Link href="/about" className="btn btn-quiet mt-7">
              Read our story
            </Link>
          </div>
        </div>
      </section>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="border-t hairline bg-cream/60">
          <div className="container-cafe section">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-[2.5rem] leading-[1.1]">{menu.some((p) => p.is_featured) ? "Best sellers" : "Order from the menu"}</h2>
              <Link href="/menu" className="btn btn-quiet">
                Browse everything
              </Link>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} categoryName={p.category_id ? catName.get(p.category_id) : undefined} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Gallery */}
      <section className="container-cafe section">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[2.5rem] leading-[1.1]">From the counter</h2>
          <Link href="/gallery" className="btn btn-quiet">
            View the gallery
          </Link>
        </div>
        {gallery.length > 0 ? (
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {gallery.slice(0, 6).map((g, i) => (
              <figure key={g.id} className={`gallery-tile ${i === 0 ? "col-span-2 row-span-2 aspect-square lg:col-span-1" : "aspect-square"}`} tabIndex={0}>
                <Image src={g.image_url} alt={g.caption ?? "Photo from Stickybuns Cafe"} fill sizes="(min-width: 1024px) 30vw, 45vw" className="object-cover" />
                {g.caption && <figcaption>{g.caption}</figcaption>}
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-5 border-y hairline py-10 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-lg leading-relaxed text-warmgray">
              Photos from the café are on the way. For now, the latest coffee and pastries are on Instagram.
            </p>
            {settings?.instagram_url && (
              <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary shrink-0">
                <InstagramIcon size={18} /> See photos on Instagram
              </a>
            )}
          </div>
        )}
      </section>

      {/* Café atmosphere */}
      <section className="bg-espresso text-ivory">
        <div className="container-cafe section grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <blockquote>
            <p className="display text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.15] text-ivory">
              {settings?.philosophy_text ?? "Good coffee, freshly baked treats, and a calm place to stay a while."}
            </p>
          </blockquote>
          <div className="text-cream/85">
            <p className="leading-relaxed">Come in for a slow morning cup, a slice of cake in the afternoon, or a box of pastries to take home.</p>
            {settings?.instagram_url && gallery.length > 0 && (
              <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="footer-link mt-5 inline-flex items-center gap-2">
                <InstagramIcon size={18} /> See photos on Instagram
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Location, hours and contact */}
      <section className="container-cafe section" aria-labelledby="visit-heading">
        <div className="flex flex-wrap items-center gap-4">
          <h2 id="visit-heading" className="text-[2.5rem] leading-[1.1]">
            Visit us
          </h2>
          {hours.length > 0 && <OpenNow hours={hours} />}
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
          <LocationMap className="aspect-[4/3] w-full lg:aspect-auto lg:min-h-[440px]" />
          <div className="flex flex-col gap-10">
            <div>
              <h3 className="flex items-center gap-2 font-semibold">
                <PinIcon size={18} className="text-caramel" /> Address
              </h3>
              <p className="mt-2 leading-relaxed">{settings?.address}</p>
              <div className="mt-5">
                <DirectionButtons />
              </div>
            </div>
            <div>
              <h3 className="font-semibold">Opening hours</h3>
              <div className="mt-3">
                <HoursList hours={hours} />
              </div>
            </div>
            <div>
              <h3 className="font-semibold">Contact</h3>
              <ul className="mt-3 space-y-2">
                {settings?.phone && (
                  <li>
                    <a href={telHref(settings.phone)} className="link inline-flex items-center gap-2 tabular">
                      <PhoneIcon size={16} /> {settings.phone}
                    </a>
                  </li>
                )}
                {settings?.instagram_url && (
                  <li>
                    <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-2">
                      <InstagramIcon size={16} /> {instagramHandle(settings.instagram_url)}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
