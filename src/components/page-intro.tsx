import Image from "next/image";
import type { StockPhoto } from "@/lib/stock-photos";

/**
 * Page title. With a photo it becomes a full-width band: the photo fills the width, a warm shade
 * keeps the white title readable. `compact` makes the band shorter (the menu, where food should
 * show up quickly).
 */
export function PageIntro({
  title,
  children,
  photo,
  compact = false,
}: {
  title: string;
  children?: React.ReactNode;
  photo?: StockPhoto;
  compact?: boolean;
}) {
  if (!photo) {
    return (
      <div className="container-cafe pt-14 pb-10 md:pt-20 md:pb-12">
        <h1 className="text-[clamp(2.75rem,6vw,4.5rem)] leading-[1.02]">
          {title}
        </h1>
        {children && (
          <div className="mt-5 max-w-2xl text-lg leading-relaxed text-warmgray">
            {children}
          </div>
        )}
      </div>
    );
  }
  return (
    <section
      className={`relative mb-12 flex items-end overflow-hidden bg-espresso text-ivory md:mb-16 ${
        compact
          ? "min-h-[240px] md:min-h-[340px]"
          : "min-h-[300px] md:min-h-[440px]"
      }`}
    >
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div aria-hidden="true" className="page-photo-shade absolute inset-0" />
      <div className="container-cafe relative w-full pt-16 pb-10 md:pb-14">
        <h1 className="text-[clamp(2.75rem,6vw,4.75rem)] leading-[1.02] text-ivory">
          {title}
        </h1>
        {children && (
          <div className="mt-4 max-w-xl text-lg leading-relaxed text-cream/90">
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
