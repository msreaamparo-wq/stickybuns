import Link from "next/link";
import type { BusinessSettings } from "@/lib/types";
import { directionsUrl, telHref } from "@/lib/format";
import { BrandLogo } from "./brand-logo";

/**
 * A slim footer: only what is not already on the page. Opening hours and the map live in the
 * home page's Visit section and on Visit us; the main pages are in the header.
 */
export function SiteFooter({
  settings,
  showGallery = true,
}: {
  settings: BusinessSettings | null;
  showGallery?: boolean;
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-chocolate text-cream">
      <div className="container-cafe py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <BrandLogo tone="dark" height={40} />
            <p className="mt-3 max-w-sm text-[0.9375rem] leading-relaxed text-cream/75">
              {settings?.tagline ??
                "Coffee, pastries and cakes in Guindulman, Bohol."}
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]">
              <li>
                <Link href="/order-tracking" className="footer-link">
                  Track an order
                </Link>
              </li>
              {showGallery && (
                <li>
                  <Link href="/gallery" className="footer-link">
                    Gallery
                  </Link>
                </li>
              )}
              <li>
                <Link href="/customer/login" className="footer-link">
                  Sign in
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <ul className="mt-8 flex flex-col gap-2 text-[0.9375rem] text-cream/85 md:flex-row md:flex-wrap md:gap-x-8">
          {settings?.address && (
            <li>
              <a
                href={directionsUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                {settings.address}
              </a>
            </li>
          )}
          {settings?.phone && (
            <li>
              <a href={telHref(settings.phone)} className="footer-link tabular">
                {settings.phone}
              </a>
            </li>
          )}
          {settings?.instagram_url && (
            <li>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                Instagram
              </a>
            </li>
          )}
        </ul>
      </div>
      <div className="border-t border-cream/15">
        <div className="container-cafe flex flex-col gap-3 py-5 text-[0.8125rem] text-cream/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Stickybuns Cafe Guindulman</p>
          <p className="flex gap-5">
            <Link href="/staff/login" className="footer-link text-cream/65">
              Staff sign in
            </Link>
            <Link href="/owner/login" className="footer-link text-cream/65">
              Owner sign in
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
