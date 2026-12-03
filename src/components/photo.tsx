import Image from "next/image";
import type { StockPhoto } from "@/lib/stock-photos";
import { MenuArt, type ArtKind } from "./menu-art";

/** A product or gallery image. Without a URL it shows a labelled cream placeholder, never a fake photo. */
export function ProductImage({
  src,
  alt,
  sizes,
  className = "",
  priority = false,
  art = "coffee",
}: {
  src: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Category drawing shown until the café uploads a photo of this item. */
  art?: ArtKind;
}) {
  return (
    <div className={`zoom-frame relative ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
      ) : (
        <div className="menu-art absolute inset-0 flex items-center justify-center text-caramel-soft">
          <MenuArt kind={art} className="h-[46%] w-[46%]" />
        </div>
      )}
    </div>
  );
}

/** A licensed stock photo, always shown with a visible "Stock photo" credit. */
export function StockImage({
  photo,
  sizes,
  className = "",
  priority = false,
  creditAtTop = false,
}: {
  photo: StockPhoto;
  sizes: string;
  className?: string;
  priority?: boolean;
  creditAtTop?: boolean;
}) {
  return (
    <figure className={`relative ${className}`}>
      <div className="zoom-frame relative h-full w-full">
        <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" priority={priority} />
      </div>
      <figcaption className={`absolute right-2 ${creditAtTop ? "top-2" : "bottom-2"} rounded-xs bg-ivory/90 px-2 py-0.5 text-[0.75rem] text-warmgray`}>
        Stock photo ·{" "}
        <a href={photo.page} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
          {photo.credit}
        </a>
      </figcaption>
    </figure>
  );
}
