import type { Metadata } from "next";
import Image from "next/image";
import { getGallery, getSettings } from "@/lib/data";
import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { InstagramIcon } from "@/components/icons";

export const revalidate = 600;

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
          <div className="max-w-2xl border-y hairline py-10">
            <h2 className="text-[1.75rem] leading-tight">Photos coming soon</h2>
            <p className="mt-3 text-warmgray">
              The café hasn&apos;t added its own photos here yet.
              {settings?.instagram_url ? " You can see what's on the counter on Instagram." : ""}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {settings?.instagram_url && (
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                  <InstagramIcon size={18} /> Open Instagram
                </a>
              )}
              <Link href="/menu" className="btn btn-secondary">See the menu</Link>
            </div>
          </div>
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
