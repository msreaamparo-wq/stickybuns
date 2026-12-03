import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { STOCK } from "@/lib/stock-photos";
import { StockImage } from "@/components/photo";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = {
  title: "About",
  description: "Stickybuns began as a cake shop in Guindulman, Bohol, and grew into Stickybuns Cafe.",
};

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <>
      <PageIntro title="About Stickybuns">
        <p>{s?.tagline}</p>
      </PageIntro>

      <section className="container-cafe grid gap-12 pb-20 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <StockImage photo={STOCK.breadShelf} sizes="(min-width: 1024px) 45vw, 92vw" className="aspect-[4/5] w-full lg:sticky lg:top-28 lg:self-start" />
        <div className="max-w-xl space-y-12">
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
          <div>
            <h2 className="text-[2rem] leading-tight">Business details</h2>
            <dl className="mt-5 divide-y divide-beige border-y hairline text-[0.9375rem]">
              <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                <dt className="text-warmgray">Name</dt>
                <dd>{s?.business_name}</dd>
              </div>
              <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                <dt className="text-warmgray">What we serve</dt>
                <dd>Coffee, pastries, baked goods, cakes, desserts and refreshments</dd>
              </div>
              {s?.address && (
                <div className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-warmgray">Address</dt>
                  <dd>{s.address}</dd>
                </div>
              )}
            </dl>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/menu" className="btn btn-primary">
              See the menu
            </Link>
            <Link href="/visit-us" className="btn btn-secondary">
              Plan a visit
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
