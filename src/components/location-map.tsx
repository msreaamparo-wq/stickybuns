import { directionsUrl, mapsSearchUrl } from "@/lib/format";
import { DirectionsIcon, ExternalIcon } from "./icons";

/**
 * Embedded Google Map for Stickybuns Cafe Guindulman.
 * The pin comes from Google's own place search for the business name, so no coordinates
 * are invented here. No API key is needed for this embed.
 */
const EMBED_SRC =
  "https://www.google.com/maps?q=Stickybuns+Cafe+Guindulman,+Bohol&hl=en&z=16&output=embed";

export function LocationMap({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-sm border hairline bg-cream ${className}`}
    >
      <iframe
        title="Map showing Stickybuns Cafe in Canhaway, Guindulman, Bohol"
        src={EMBED_SRC}
        className="absolute inset-0 h-full w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    </div>
  );
}

export function DirectionButtons({ stacked = false }: { stacked?: boolean }) {
  return (
    <div className={`flex gap-3 ${stacked ? "flex-col" : "flex-wrap"}`}>
      <a
        href={directionsUrl()}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-primary"
      >
        <DirectionsIcon size={18} /> Get directions
      </a>
      <a
        href={mapsSearchUrl()}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-secondary"
      >
        <ExternalIcon size={18} /> Open in Google Maps
      </a>
    </div>
  );
}
