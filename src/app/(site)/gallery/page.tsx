import type { Metadata } from "next";
import Image from "next/image";
import { getGallery, getSettings } from "@/lib/data";
import { STOCK } from "@/lib/stock-photos";
import { StockImage } from "@/components/photo";
import { PageIntro } from "@/components/page-intro";
import { InstagramIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Coffee, croissants, pastries and cakes at Stickybuns Cafe, Guindulman.",
};

const CATEGORY_ORDER = ["coffee", "croissants", "pastries", "cakes", "food", "interior", "exterior"];
const CATEGORY_LABEL: Record<string, string> = {
  coffee: "Coffee",
  croissants: "Croissants",
  pastries: "Pastries",
  cakes: "Cakes",
  food: "Food presentation",
  interior: "Inside the café",
  exterior: "Outside the café",
};

export default async function GalleryPage() {
  const [images, settings] = await Promise.all([getGallery(), getSettings()]);
  const groups = [...new Set([...CATEGORY_ORDER, ...images.map((i) => i.category ?? "other")])]
    .map((cat) => ({ cat, items: images.filter((i) => (i.category ?? "other") === cat) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <PageIntro title="Gallery">
        <p>Coffee, croissants, pastries and cakes from the counter.</p>
      </PageIntro>
      <div className="container-cafe pb-24">
        {images.length === 0 ? (
          <>
            <p className="max-w-2xl border-l-2 border-caramel-soft pl-5 text-warmgray">
              Photos of the café are on their way. Until then, these stock photos give a feel for what we serve. They are not
              pictures of Stickybuns Cafe.
              {settings?.instagram_url && (
                <>
                  {" "}
                  <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-1">
                    <InstagramIcon size={16} /> See real photos on Instagram
                  </a>
                  .
                </>
              )}
            </p>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Object.values(STOCK).map((p) => (
                <StockImage key={p.src} photo={p} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw" className="aspect-square" />
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-16">
            {groups.map((g) => (
              <section key={g.cat} aria-labelledby={`g-${g.cat}`}>
                <h2 id={`g-${g.cat}`} className="text-[2rem] leading-tight">
                  {CATEGORY_LABEL[g.cat] ?? "More photos"}
                </h2>
                <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
                  {g.items.map((img) => (
                    <figure key={img.id} className="gallery-tile aspect-square" tabIndex={0}>
                      <Image
                        src={img.image_url}
                        alt={img.caption ?? CATEGORY_LABEL[g.cat] ?? "Stickybuns Cafe"}
                        fill
                        sizes="(min-width: 1024px) 30vw, 45vw"
                        className="object-cover"
                      />
                      <figcaption>
                        {img.caption ?? CATEGORY_LABEL[g.cat]}
                        {!img.is_actual_photo && <span className="block text-[0.75rem] text-cream/80">Stock photo</span>}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
