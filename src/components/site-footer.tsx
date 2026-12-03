import Link from "next/link";
import type { BusinessSettings } from "@/lib/types";
import { directionsUrl, summarizeHours, telHref } from "@/lib/format";
import { LogoMark } from "./logo-mark";

export function SiteFooter({ settings }: { settings: BusinessSettings | null }) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-chocolate text-cream">
      <div className="container-cafe grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-3">
            <LogoMark size={34} />
            <span className="display text-3xl text-ivory">Stickybuns Cafe</span>
          </p>
          <p className="mt-3 max-w-sm text-[0.9375rem] leading-relaxed text-cream/80">
            {settings?.tagline ?? "Coffee, pastries and cakes in Guindulman, Bohol."}
          </p>
          {settings?.address && (
            <a href={directionsUrl()} target="_blank" rel="noopener noreferrer" className="footer-link mt-6 block max-w-xs text-[0.9375rem]">
              {settings.address}
            </a>
          )}
        </div>

        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold text-ivory" style={{ fontFamily: "var(--font-sans)" }}>
            Explore
          </h2>
          <ul className="mt-4 space-y-2 text-[0.9375rem]">
            {[
              ["/menu", "Menu"],
              ["/about", "About"],
              ["/gallery", "Gallery"],
              ["/visit-us", "Visit us"],
              ["/contact", "Contact"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="footer-link">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold text-ivory" style={{ fontFamily: "var(--font-sans)" }}>
            Opening hours
          </h2>
          <dl className="mt-4 space-y-1.5 text-[0.9375rem]">
            {summarizeHours(settings?.opening_hours ?? []).map((g) => (
              <div key={g.days} className="flex justify-between gap-6">
                <dt className="text-cream/80">{g.days}</dt>
                <dd className="tabular">{g.hours}</dd>
              </div>
            ))}
          </dl>
          <Link href="/visit-us" className="footer-link mt-4 inline-block text-[0.9375rem]">
            Map and directions
          </Link>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-ivory" style={{ fontFamily: "var(--font-sans)" }}>
            Get in touch
          </h2>
          <ul className="mt-4 space-y-2 text-[0.9375rem]">
            {settings?.phone && (
              <li>
                <a href={telHref(settings.phone)} className="footer-link tabular">
                  {settings.phone}
                </a>
              </li>
            )}
            {settings?.instagram_url && (
              <li>
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="footer-link">
                  Instagram
                </a>
              </li>
            )}
            <li>
              <Link href="/order-tracking" className="footer-link">
                Track an order
              </Link>
            </li>
            <li>
              <Link href="/customer/dashboard" className="footer-link">
                Your account
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/15">
        <div className="container-cafe flex flex-col gap-3 py-6 text-[0.8125rem] text-cream/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Stickybuns Cafe Guindulman</p>
          <p className="flex gap-5">
            <Link href="/staff/login" className="footer-link text-cream/70">
              Staff sign in
            </Link>
            <Link href="/owner/login" className="footer-link text-cream/70">
              Owner sign in
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
