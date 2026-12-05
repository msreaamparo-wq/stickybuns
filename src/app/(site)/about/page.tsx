import type { Metadata } from "next";
import Link from "next/link";
import { getGallery, getSettings } from "@/lib/data";
import { PageIntro } from "@/components/page-intro";
import { InfoCard } from "@/components/info-card";
import { ClockIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { STOCK } from "@/lib/stock-photos";
import { summarizeHours, telHref } from "@/lib/format";

export const metadata: Metadata = {
  title: "About",
  description:
    "Stickybuns Cafe in Guindulman, Bohol: coffee, pastries and cakes.",
};

export const revalidate = 600;

/** Only what the café has told us. Representative food photos only, never stock interiors; no invented history. */
export default async function AboutPage() {
  const [s, photos] = await Promise.all([getSettings(), getGallery()]);
  // A photo of the place itself, if the owner has added one.
  const place = photos.find(
    (p) => p.category === "interior" || p.category === "exterior",
  );
  const hours = s?.opening_hours ?? [];
  return (
    <>
      <PageIntro
        title="About Stickybuns"
        photo={
          place
            ? { src: place.image_url, alt: place.caption ?? "Stickybuns Cafe" }
            : STOCK.coffeeAndBreads
        }
      >
        {s?.tagline && <p>{s.tagline}</p>}
      </PageIntro>
      <section className="container-cafe grid gap-12 pb-24 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <div className="max-w-2xl space-y-10">
          {s?.background_text && (
            <div>
              <h2 className="text-[2rem] leading-tight">Where we started</h2>
              <p className="mt-4 text-lg leading-relaxed">
                {s.background_text}
              </p>
            </div>
          )}
          {s?.about_text && (
            <div>
              <h2 className="text-[2rem] leading-tight">The café today</h2>
              <p className="mt-4 text-lg leading-relaxed">{s.about_text}</p>
            </div>
          )}
          {s?.philosophy_text && (
            <blockquote className="border-l-2 border-caramel-soft pl-6">
              <p className="display text-[1.75rem] leading-snug">
                {s.philosophy_text}
              </p>
            </blockquote>
          )}
          <div className="flex flex-wrap gap-3">
            <Link href="/menu" className="btn btn-primary">
              See the menu
            </Link>
            <Link href="/visit-us" className="btn btn-secondary">
              Plan a visit
            </Link>
          </div>
        </div>
        <aside
          aria-labelledby="glance-heading"
          className="space-y-3 lg:sticky lg:top-28 lg:self-start"
        >
          <h2 id="glance-heading" className="text-[1.5rem] leading-tight">
            At a glance
          </h2>
          {hours.length > 0 && (
            <InfoCard icon={<ClockIcon size={20} />} label="Opening hours">
              <dl className="space-y-0.5">
                {summarizeHours(hours).map((h) => (
                  <div key={h.days} className="flex justify-between gap-6">
                    <dt>{h.days}</dt>
                    <dd className="tabular text-warmgray">{h.hours}</dd>
                  </div>
                ))}
              </dl>
            </InfoCard>
          )}
          {s?.address && (
            <InfoCard icon={<PinIcon size={20} />} label="Where">
              <Link href="/visit-us" className="link leading-relaxed">
                {s.address}
              </Link>
            </InfoCard>
          )}
          {s?.phone && (
            <InfoCard icon={<PhoneIcon size={20} />} label="Call">
              <a href={telHref(s.phone)} className="link tabular">
                {s.phone}
              </a>
            </InfoCard>
          )}
        </aside>
      </section>
    </>
  );
}
