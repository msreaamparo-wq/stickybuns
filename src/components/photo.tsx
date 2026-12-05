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

/** A representative photo (see IMAGE_ATTRIBUTIONS.md for sources; no caption on the page). */
export function StockImage({
  photo,
  sizes,
  className = "",
  priority = false,
}: {
  photo: StockPhoto;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={`zoom-frame relative ${className}`}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" priority={priority} />
    </div>
  );
}
