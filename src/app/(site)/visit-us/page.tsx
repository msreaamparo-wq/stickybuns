import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { directionsUrl, telHref } from "@/lib/format";
import { PageIntro } from "@/components/page-intro";
import { DirectionButtons, LocationMap } from "@/components/location-map";
import { HoursList, OpenNow } from "@/components/hours";
import { PhoneIcon, PinIcon } from "@/components/icons";

// Public and the same for everyone: served from the cache, refreshed when the owner saves changes.
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Visit us",
  description: "Find Stickybuns Cafe at 84 San Antonio, Canhaway, Guindulman, Bohol. Map, directions and opening hours.",
};

export default async function VisitUsPage() {
  const s = await getSettings();
  const hours = s?.opening_hours ?? [];
  return (
    <>
      <PageIntro title="Visit us">
        <p>We&apos;re in Canhaway, Guindulman, on the island of Bohol.</p>
      </PageIntro>
      <div className="container-cafe grid gap-12 pb-24 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <LocationMap className="aspect-[4/3] w-full lg:aspect-[16/11]" />
          <p className="mt-3 text-[0.8125rem] text-warmgray">
            The pin shows Stickybuns Cafe as listed on Google Maps. Directions open in Google Maps from wherever you are.
          </p>
        </div>
        <div className="space-y-10">
          <div>
            <h2 className="flex items-center gap-2 font-sans text-base font-semibold" style={{ fontFamily: "var(--font-sans)" }}>
              <PinIcon size={18} className="text-caramel" /> Address
            </h2>
            <address className="mt-2 not-italic">
              <a href={directionsUrl()} target="_blank" rel="noopener noreferrer" className="link text-lg leading-relaxed">
                {s?.address}
              </a>
            </address>
            <div className="mt-5">
              <DirectionButtons stacked />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold" style={{ fontFamily: "var(--font-sans)" }}>
                Opening hours
              </h2>
              {hours.length > 0 && <OpenNow hours={hours} />}
            </div>
            <div className="mt-3">
              <HoursList hours={hours} />
            </div>
          </div>
          {s?.phone && (
            <div>
              <h2 className="text-base font-semibold" style={{ fontFamily: "var(--font-sans)" }}>
                Call the café
              </h2>
              <a href={telHref(s.phone)} className="link tabular mt-2 inline-flex items-center gap-2 text-lg">
                <PhoneIcon size={18} /> {s.phone}
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
