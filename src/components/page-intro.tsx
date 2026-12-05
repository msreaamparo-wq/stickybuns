import Image from "next/image";
import type { StockPhoto } from "@/lib/stock-photos";

/**
 * Page title band. With a photo it becomes two columns on wider screens: words on the left,
 * a rounded photo on the right. `hidePhotoOnPhones` keeps long pages (the menu) quick to reach.
 */
export function PageIntro({
  title,
  children,
  photo,
  hidePhotoOnPhones = false,
  compact = false,
}: {
  title: string;
  children?: React.ReactNode;
  photo?: StockPhoto;
  hidePhotoOnPhones?: boolean;
  /** A shorter band for pages where the content should start soon (the menu). */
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
    <div className="page-band mb-12 md:mb-16">
      <div
        className={`container-cafe grid items-center gap-8 py-10 md:grid-cols-[1.1fr_1fr] md:gap-12 ${compact ? "md:py-10" : "md:py-14"} lg:gap-20`}
      >
        <div>
          <h1 className="text-[clamp(2.75rem,6vw,4.75rem)] leading-[1.02]">
            {title}
          </h1>
          {children && (
            <div className="mt-5 max-w-xl text-lg leading-relaxed text-warmgray">
              {children}
            </div>
          )}
        </div>
        <div
          className={`relative aspect-[16/9] overflow-hidden rounded-[var(--radius-lg)] shadow-[0_18px_40px_-24px_rgba(34,20,13,0.55)] ${compact ? "md:aspect-[16/9]" : "md:aspect-[5/4]"} ${hidePhotoOnPhones ? "hidden md:block" : ""}`}
        >
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            priority
            sizes="(min-width: 768px) 45vw, 92vw"
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
}
