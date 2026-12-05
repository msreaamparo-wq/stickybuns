import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { directionsUrl, instagramHandle, telHref } from "@/lib/format";
import { PageIntro } from "@/components/page-intro";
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
      <PageIntro title="Contact">
        <p>Questions about the menu, a cake order, or your visit? Call us or send a message.</p>
      </PageIntro>
      <div className="container-cafe grid gap-14 pb-24 lg:grid-cols-[1fr_1.3fr]">
        <ul className="space-y-8">
          {s?.phone && (
            <li>
              <p className="flex items-center gap-2 font-semibold">
                <PhoneIcon size={18} className="text-caramel" /> Phone
              </p>
              <a href={telHref(s.phone)} className="link tabular mt-1 inline-block text-lg">
                {s.phone}
              </a>
            </li>
          )}
          {s?.instagram_url && (
            <li>
              <p className="flex items-center gap-2 font-semibold">
                <InstagramIcon size={18} className="text-caramel" /> Instagram
              </p>
              <a href={s.instagram_url} target="_blank" rel="noopener noreferrer" className="link mt-1 inline-block text-lg">
                {instagramHandle(s.instagram_url)}
              </a>
            </li>
          )}
          {s?.address && (
            <li>
              <p className="flex items-center gap-2 font-semibold">
                <PinIcon size={18} className="text-caramel" /> Address
              </p>
              <a href={directionsUrl()} target="_blank" rel="noopener noreferrer" className="link mt-1 inline-block text-lg leading-relaxed">
                {s.address}
              </a>
              <p className="mt-2 text-[0.9375rem]">
                <Link href="/visit-us" className="btn-quiet btn">
                  Map and opening hours
                </Link>
              </p>
            </li>
          )}
        </ul>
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
