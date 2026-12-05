import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { directionsUrl, instagramHandle, telHref } from "@/lib/format";
import { PageIntro } from "@/components/page-intro";
import { InfoCard } from "@/components/info-card";
import { STOCK } from "@/lib/stock-photos";
import { ContactForm } from "@/components/contact-form";
import { InstagramIcon, PhoneIcon, PinIcon } from "@/components/icons";

// Public and the same for everyone: served from the cache, refreshed when the owner saves changes.
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Contact",
  description: "Call, message or visit Stickybuns Cafe in Guindulman, Bohol.",
};

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <>
      <PageIntro title="Contact" photo={STOCK.coffeeAndCake}>
        <p>
          Ordering a cake, or asking about the menu? Call us, message us on
          Instagram, or write to us here.
        </p>
      </PageIntro>
      <div className="container-cafe grid gap-10 pb-24 lg:grid-cols-[1fr_1.3fr] lg:gap-14">
        <div className="space-y-3 lg:self-start">
          {s?.phone && (
            <InfoCard icon={<PhoneIcon size={20} />} label="Call us">
              <a href={telHref(s.phone)} className="link tabular text-lg">
                {s.phone}
              </a>
            </InfoCard>
          )}
          {s?.instagram_url && (
            <InfoCard icon={<InstagramIcon size={20} />} label="Instagram">
              <a
                href={s.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="link text-lg"
              >
                {instagramHandle(s.instagram_url)}
              </a>
            </InfoCard>
          )}
          {s?.address && (
            <InfoCard icon={<PinIcon size={20} />} label="Find us">
              <a
                href={directionsUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="link leading-relaxed"
              >
                {s.address}
              </a>
              <Link
                href="/visit-us"
                className="mt-2 block text-[0.9375rem] font-medium text-caramel hover:underline"
              >
                Map and opening hours
              </Link>
            </InfoCard>
          )}
        </div>
        <div className="panel p-6 sm:p-8">
          <h2 className="text-[1.75rem] leading-tight">Send a message</h2>
          <div className="mt-6">
            <ContactForm />
          </div>
        </div>
      </div>
    </>
  );
}
