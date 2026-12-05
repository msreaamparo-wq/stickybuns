import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { directionsUrl, telHref } from "@/lib/format";
import { PageIntro } from "@/components/page-intro";
import { DirectionButtons, LocationMap } from "@/components/location-map";
import { HoursList, OpenNow } from "@/components/hours";
import { ClockIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { InfoCard } from "@/components/info-card";

// Public and the same for everyone: served from the cache, refreshed when the owner saves changes.
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Visit us",
  description:
    "Find Stickybuns Cafe at 84 San Antonio, Canhaway, Guindulman, Bohol. Map, directions and opening hours.",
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
          <LocationMap className="aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-lg)] lg:aspect-[16/11]" />
          <p className="mt-3 text-[0.8125rem] text-warmgray">
            The pin shows Stickybuns Cafe as listed on Google Maps. Directions
            open in Google Maps from wherever you are.
          </p>
        </div>
        <div className="space-y-3 lg:self-start">
          <InfoCard icon={<PinIcon size={20} />} label="Address">
            <address className="not-italic">
              <a
                href={directionsUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="link leading-relaxed"
              >
                {s?.address}
              </a>
            </address>
            <div className="mt-4">
              <DirectionButtons stacked />
            </div>
          </InfoCard>
          <InfoCard icon={<ClockIcon size={20} />} label="Opening hours">
            {hours.length > 0 && (
              <div className="mb-2">
                <OpenNow hours={hours} />
              </div>
            )}
            <HoursList hours={hours} />
          </InfoCard>
          {s?.phone && (
            <InfoCard icon={<PhoneIcon size={20} />} label="Call the café">
              <a href={telHref(s.phone)} className="link tabular text-lg">
                {s.phone}
              </a>
            </InfoCard>
          )}
        </div>
      </div>
    </>
  );
}
