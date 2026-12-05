"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cartCount, useCart } from "@/lib/cart";
import { BagIcon, CloseIcon, MenuIcon } from "./icons";
import { BrandLogo } from "./brand-logo";
import { ORDER_HREF, handleOrderLink } from "@/lib/open-order";
import { getLatestRecentOrder, trackingPath } from "@/lib/recent-orders";
import { createClient } from "@/lib/supabase/client";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";

// The logo goes home, so the desktop bar leaves out a Home link; the phone menu keeps it.
const NAV = [
  { href: "/menu", label: "Menu" },
  { href: "/about", label: "About" },
  { href: "/visit-us", label: "Visit us" },
  { href: "/contact", label: "Contact" },
];

export function Wordmark({ className = "" }: { className?: string }) {
  return <BrandLogo height={38} className={`block ${className}`} priority />;
}

function CartLink({
  onNavigate,
  pill = false,
  overlay = false,
}: {
  onNavigate?: () => void;
  pill?: boolean;
  overlay?: boolean;
}) {
  const items = useCart();
  const count = cartCount(items);
  const pathname = usePathname();
  return (
    <Link
      href={ORDER_HREF}
      onClick={(e) => {
        onNavigate?.();
        handleOrderLink(e, pathname);
      }}
      className={
        pill
          ? `btn btn-sm ${overlay ? "btn-light" : "btn-primary"} gap-2`
          : "nav-link inline-flex items-center gap-2 py-1"
      }
      aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
    >
      <BagIcon />
      <span>Cart</span>
      {count > 0 && (
        <span
          className={`tabular min-w-5 rounded-full px-1.5 text-center text-xs leading-5 ${pill && !overlay ? "bg-ivory text-espresso" : "bg-espresso text-ivory"}`}
        >
          {count}
        </span>
      )}
    </Link>
  );
}

export function SiteHeader({ showGallery = true }: { showGallery?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // On the homepage the header floats over the hero photo until the visitor scrolls.
  const overlay = pathname === "/" && !scrolled && !open;
  // "Sign in" for visitors, "My orders" once signed in. Read from the local session (no network call).
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const supabase = createClient();
    void supabase.auth
      .getSession()
      .then(({ data }: { data: { session: Session | null } }) =>
        setSignedIn(Boolean(data.session)),
      );
    const { data } = supabase.auth.onAuthStateChange(
      (_e: AuthChangeEvent, session: Session | null) =>
        setSignedIn(Boolean(session)),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  // "Track order" opens this phone's latest order straight away when there is one.
  const [trackHref, setTrackHref] = useState("/order-tracking");
  useEffect(() => {
    const latest = getLatestRecentOrder(24);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser-only storage
    setTrackHref(
      latest
        ? trackingPath(latest.orderNumber, latest.token)
        : "/order-tracking",
    );
  }, [pathname]);
  const accountLabel = signedIn ? "My orders" : "Sign in";
  const accountHref = signedIn ? "/customer/dashboard" : "/customer/login";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className={`site-header sticky top-0 z-40 border-b ${overlay ? "is-overlay" : ""}`}
    >
      <div className="container-cafe flex h-[72px] items-center justify-between gap-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link
          href="/"
          className="shrink-0 justify-self-start"
          aria-label="Stickybuns Cafe, home"
        >
          {/* Over the homepage photo the logo is the reversed file; elsewhere only the regular one is loaded. */}
          {pathname === "/" && (
            <BrandLogo
              height={38}
              tone="dark"
              className="logo-on-photo"
              priority
            />
          )}
          <BrandLogo height={38} className="logo-regular" priority />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8 text-[0.9375rem]">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="nav-link py-1"
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center justify-end gap-6 text-[0.9375rem] lg:flex">
          <Link
            href={trackHref}
            className="nav-link py-1"
            aria-current={isActive("/order-tracking") ? "page" : undefined}
          >
            Track order
          </Link>
          <Link
            href={accountHref}
            className="nav-link py-1"
            aria-current={isActive("/customer") ? "page" : undefined}
          >
            {accountLabel}
          </Link>
          <CartLink pill overlay={overlay} />
        </div>

        <div className="flex items-center gap-4 lg:hidden">
          <CartLink />
          <button
            type="button"
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xs transition-colors duration-200 ${overlay ? "hover:bg-ivory/10" : "hover:bg-cream"}`}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-nav"
          className="fixed inset-x-0 top-[73px] bottom-0 z-40 overflow-y-auto bg-ivory lg:hidden"
        >
          <nav aria-label="Main" className="container-cafe py-8">
            <ul className="flex flex-col">
              {NAV.map((item) => (
                <li key={item.href} className="border-b hairline">
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className="display block py-4 text-2xl transition-colors duration-200 hover:text-caramel"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              {showGallery && (
                <li className="border-b hairline">
                  <Link
                    href="/gallery"
                    onClick={() => setOpen(false)}
                    className="display block py-4 text-2xl transition-colors duration-200 hover:text-caramel"
                  >
                    Gallery
                  </Link>
                </li>
              )}
              <li className="border-b hairline">
                <Link
                  href={trackHref}
                  onClick={() => setOpen(false)}
                  className="display block py-4 text-2xl transition-colors duration-200 hover:text-caramel"
                >
                  Track order
                </Link>
              </li>
              <li className="border-b hairline">
                <Link
                  href={accountHref}
                  onClick={() => setOpen(false)}
                  className="display block py-4 text-2xl transition-colors duration-200 hover:text-caramel"
                >
                  {accountLabel}
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </header>
  );
}
