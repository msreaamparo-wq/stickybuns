import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getGallery, getSettings } from "@/lib/data";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = {
  title: "About",
  description: "Stickybuns Cafe in Guindulman, Bohol: coffee, pastries and cakes.",
};

export const revalidate = 600;

/** Only what the café has told us. No stock interior photos, no invented history. */
export default async function AboutPage() {
  const [s, photos] = await Promise.all([getSettings(), getGallery()]);
  // A photo of the place itself, if the owner has added one.
  const place = photos.find((p) => p.category === "interior" || p.category === "exterior");
  return (
    <>
      <PageIntro title="About Stickybuns">{s?.tagline && <p>{s.tagline}</p>}</PageIntro>
      <section className={`container-cafe grid gap-12 pb-24 ${place ? "lg:grid-cols-[1fr_1.1fr] lg:gap-20" : ""}`}>
        {place && (
          <div className="zoom-frame relative aspect-[4/5] w-full lg:sticky lg:top-28 lg:self-start">
            <Image src={place.image_url} alt={place.caption ?? "Stickybuns Cafe"} fill sizes="(min-width: 1024px) 45vw, 92vw" className="object-cover" />
          </div>
        )}
        <div className="max-w-2xl space-y-10">
          {s?.background_text && (
            <div>
              <h2 className="text-[2rem] leading-tight">Where we started</h2>
              <p className="mt-4 text-lg leading-relaxed">{s.background_text}</p>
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
              <p className="display text-[1.75rem] leading-snug">{s.philosophy_text}</p>
            </blockquote>
          )}
          <div className="flex flex-wrap gap-3">
            <Link href="/menu" className="btn btn-primary">See the menu</Link>
            <Link href="/visit-us" className="btn btn-secondary">Plan a visit</Link>
          </div>
        </div>
      </section>
    </>
  );
}
