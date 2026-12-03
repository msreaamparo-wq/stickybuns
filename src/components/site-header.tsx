"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cartCount, useCart } from "@/lib/cart";
import { BagIcon, CloseIcon, MenuIcon } from "./icons";
import { LogoMark } from "./logo-mark";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/about", label: "About" },
  { href: "/visit-us", label: "Visit us" },
  { href: "/contact", label: "Contact" },
];

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={30} />
      <span className="inline-flex items-baseline gap-1.5">
        <span className="display text-[1.65rem] leading-none">Stickybuns</span>
        <span className="text-[0.8125rem] font-medium text-warmgray">Cafe</span>
      </span>
    </span>
  );
}

function CartLink({ onNavigate }: { onNavigate?: () => void }) {
  const items = useCart();
  const count = cartCount(items);
  return (
    <Link href="/cart" onClick={onNavigate} className="nav-link inline-flex items-center gap-2 py-1" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
      <BagIcon />
      <span>Cart</span>
      {count > 0 && (
        <span className="tabular min-w-5 rounded-full bg-espresso px-1.5 text-center text-xs leading-5 text-ivory">{count}</span>
      )}
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b hairline bg-ivory/95 backdrop-blur-[2px]">
      <div className="container-cafe flex h-[72px] items-center justify-between gap-6">
        <Link href="/" className="shrink-0" aria-label="Stickybuns Cafe, home">
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8 text-[0.9375rem]">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="nav-link py-1" aria-current={isActive(item.href) ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-6 text-[0.9375rem] lg:flex">
          <Link href="/customer/dashboard" className="nav-link py-1" aria-current={isActive("/customer") ? "page" : undefined}>
            Account
          </Link>
          <CartLink />
          <Link href="/menu" className="btn btn-primary btn-sm">
            Order now
          </Link>
        </div>

        <div className="flex items-center gap-4 lg:hidden">
          <CartLink />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xs text-espresso transition-colors duration-200 hover:bg-cream"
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
        <div id="mobile-nav" className="fixed inset-x-0 top-[73px] bottom-0 z-40 overflow-y-auto bg-ivory lg:hidden">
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
              <li className="border-b hairline">
                <Link href="/gallery" onClick={() => setOpen(false)} className="display block py-4 text-2xl transition-colors duration-200 hover:text-caramel">
                  Gallery
                </Link>
              </li>
              <li className="border-b hairline">
                <Link href="/customer/dashboard" onClick={() => setOpen(false)} className="display block py-4 text-2xl transition-colors duration-200 hover:text-caramel">
                  Account and orders
                </Link>
              </li>
            </ul>
            <Link href="/menu" onClick={() => setOpen(false)} className="btn btn-primary mt-8 w-full">
              Order now
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
