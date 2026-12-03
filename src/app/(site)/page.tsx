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

export default async function HomePage() {
  const [settings, categories, menu, gallery] = await Promise.all([
    getSettings(),
    getCategories(),
    getMenu(),
    getGallery(6),
  ]);
  const catName = new Map(categories.map((category) => [category.id, category.name]));
  const featured = (menu.some((product) => product.is_featured)
    ? menu.filter((product) => product.is_featured)
    : menu).slice(0, 4);
  const countByCategory = new Map<string, number>();
  menu.forEach((product) => {
    if (product.category_id) {
      countByCategory.set(product.category_id, (countByCategory.get(product.category_id) ?? 0) + 1);
    }
  });
  const activeCategories = categories.filter((category) => (countByCategory.get(category.id) ?? 0) > 0);
  const hours = settings?.opening_hours ?? [];

  return (
    <>
      <section className="home-hero container-cafe">
        <div className="home-hero-copy">
          <p className="home-eyebrow"><span /> Café and bakery · Guindulman, Bohol</p>
          <h1 className="home-title">A little sweetness<br /><em.>in every moment.</em></h1>
          <p className="home-lead">
            {settings?.intro_text ?? "Coffee, freshly baked treats, and comforting favourites made to enjoy slowly."}
          </p>
          <div className="home-actions">
            <Link href="/menu" className="btn btn-primary home-main-cta">Explore the menu <span aria-hidden="true">↗</span></Link>
            <Link href="/visit-us" className="home-text-link">Find your way here <span aria-hidden="true">→</span></Link>
          </div>
          <div className="home-hero-note">
            <span className="home-note-rule" />
            <p>Good things are worth slowing down for.</p>
          </div>
        </div>
        <div className="home-hero-visual">
          <div className="home-image-frame">
            {settings?.hero_image_url ? (
              <Image
                src={settings.hero_image_url}
                alt="Coffee and pastries at Stickybuns Cafe"
                fill
                priority
                sizes="(min-width: 1024px) 48vw, 92vw"
                className="home-hero-image"
              />
            ) : (
              <StockImage photo={STOCK.latte} priority sizes="(min-width: 1024px) 48vw, 92vw" className="home-hero-image" />
            )}
            <div className="home-image-caption">
              <span>Freshly made</span>
              <span>Made to be enjoyed</span>
            </div>
          </div>
          <div className="home-image-index" aria-hidden="true">01 <span /> STICKYBUNS CAFE</div>
        </div>
      </section>

      <section className="home-featured-section">
        <div className="container-cafe section">
          <div className="home-section-heading">
            <div>
              <p className="home-eyebrow">A good place to start</p>
              <h2>{menu.some((product) => product.is_featured) ? "A few favourites" : "From our menu"}</h2>
              <p className="home-section-intro">Find something to make your day a little better.</p>
            </div>
            <Link href="/menu" className="home-outline-link">View the full menu <span aria-hidden="true">↗</span></Link>
          </div>
          {featured.length > 0 ? (
            <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  categoryName={product.category_id ? catName.get(product.category_id) : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="home-empty-menu">
              <div>
                <p className="display text-2xl">Something good is waiting.</p>
                <p className="mt-2 max-w-lg text-warmgray">Our team is preparing the online menu. Call the café for today&apos;s available drinks and treats.</p>
              </div>
              {settings?.phone && <a className="btn btn-primary shrink-0" href={telHref(settings.phone)}>Call the café</a>}
            </div>
          )}
        </div>
      </section>

      {activeCategories.length > 0 && (
        <section className="container-cafe section home-category-section">
          <div className="home-section-heading">
            <div>
              <p className="home-eyebrow">Take your pick</p>
              <h2>Something for every craving.</h2>
              <p className="home-section-intro">Browse by what you feel like having today.</p>
            </div>
          </div>
          <div className="home-category-list">
            {activeCategories.map((category, index) => {
              const count = countByCategory.get(category.id) ?? 0;
              return (
                <Link key={category.id} href={`/menu?category=${category.id}`} className="home-category-link">
                  <span className="home-category-number">0{index + 1}</span>
                  <span className="home-category-name">{category.name}</span>
                  <span className="home-category-count">{count} {count === 1 ? "item" : "items"}</span>
                  <span className="home-category-arrow" aria-hidden="true">↗</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="home-story-section">
        <div className="container-cafe section home-story-grid">
          <div className="home-story-heading">
            <p className="home-eyebrow">The Stickybuns feeling</p>
            <h2>A pause in your day, made a little sweeter.</h2>
          </div>
          <div className="home-story-copy">
            <p>{settings?.background_text ?? "A welcoming café for good coffee, baked treats, and moments worth sharing."}</p>
            {settings?.about_text && <p className="home-story-detail">{settings.about_text}</p>}
            <Link href="/about" className="home-text-link">Get to know us <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="container-cafe section home-gallery-section">
          <div className="home-section-heading">
            <div>
              <p className="home-eyebrow">A glimpse inside</p>
              <h2>Little moments at Stickybuns.</h2>
            </div>
            <Link href="/gallery" className="home-outline-link">See the gallery <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="home-gallery-grid">
            {gallery.slice(0, 4).map((photo, index) => (
              <Link href="/gallery" key={photo.id} className={`home-gallery-tile home-gallery-tile-${index + 1}`}>
                <Image
                  src={photo.image_url}
                  alt={photo.caption ?? "A moment at Stickybuns Cafe"}
                  fill
                  sizes="(min-width: 1024px) 30vw, 90vw"
                  className="home-gallery-image"
                />
                <span className="home-gallery-overlay">
                  <span>{photo.caption ?? "From Stickybuns Cafe"}</span>
                  <span aria-hidden="true">↗</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-visit-section">
        <div className="container-cafe section">
          <div className="home-visit-heading">
            <div>
              <p className="home-eyebrow">Come by for a while</p>
              <h2>Your table is waiting.</h2>
              <p>Drop in for your coffee break, a sweet treat, or something to take home.</p>
            </div>
            {hours.length > 0 && <OpenNow hours={hours} />}
          </div>
          <div className="home-visit-grid">
            <div className="home-map-wrap"><LocationMap className="h-full min-h-[320px] w-full" /></div>
            <div className="home-visit-details">
              <div className="home-visit-detail">
                <span className="home-detail-label"><PinIcon size={16} /> Find us</span>
                <p>{settings?.address}</p>
                <DirectionButtons />
              </div>
              <div className="home-visit-detail">
                <span className="home-detail-label">Opening hours</span>
                <HoursList hours={hours} />
              </div>
              <div className="home-visit-detail">
                <span className="home-detail-label">Say hello</span>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {settings?.phone && <a href={telHref(settings.phone)} className="home-contact-link"><PhoneIcon size={16} /> {settings.phone}</a>}
                  {settings?.instagram_url && <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="home-contact-link"><InstagramIcon size={16} /> {instagramHandle(settings.instagram_url)}</a>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
