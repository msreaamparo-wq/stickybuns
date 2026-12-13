"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createElement, useEffect, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { BrandLogo } from "./brand-logo";
import { CloseIcon, MenuIcon } from "./icons";
import { iconForHref, PersonIcon, SignOutIcon } from "./nav-icons";

function NavIcon({ href }: { href: string }) {
  return createElement(iconForHref(href), { size: 18, className: "shrink-0" });
}

export type NavItem = { href: string; label: string };
export type NavGroup = { label: string; items: NavItem[] };

export function DashboardShell({
  area,
  nav,
  userName,
  roleLabel,
  children,
}: {
  area: "staff" | "owner";
  /** A flat list, or labelled groups (TODAY, MENU…). */
  nav: NavItem[] | NavGroup[];
  userName: string;
  roleLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const groups: NavGroup[] =
    nav.length && "items" in nav[0] ? (nav as NavGroup[]) : [{ label: "", items: nav as NavItem[] }];
  const all = groups.flatMap((g) => g.items);
  // The longest matching link wins, so /owner/orders/new marks Orders and /owner/menu/review marks Menu.
  const activeHref = all
    .filter((n) => pathname === n.href || pathname.startsWith(`${n.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const current = all.find((n) => n.href === activeHref);

  // Mobile menu: Escape closes it and the page behind does not scroll.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  const links = (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.label || "all"}>
          {g.label && (
            <p className="mb-1 px-3.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] dash-group-label">{g.label}</p>
          )}
          <ul className="space-y-0.5">
            {g.items.map((n) => {
              const active = n.href === activeHref;
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className="dash-link flex min-h-11 items-center gap-3 rounded-full px-3.5 py-2 text-[0.9375rem] transition-colors duration-200"
                  >
                    <NavIcon href={n.href} />
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  const initials =
    userName
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?";
  const footer = (
    <div className="dash-user rounded-[var(--radius-sm)] p-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#c9a063] font-semibold text-espresso"
        >
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[0.9375rem] font-semibold text-ivory">{userName}</p>
          <p className="flex items-center gap-1.5 text-[0.8125rem] text-[#c7b49c]">
            <PersonIcon size={13} /> {roleLabel}
          </p>
        </div>
      </div>
      <div className="mt-3">
        <form action={signOut}>
          <input type="hidden" name="to" value={`/${area}/login`} />
          <button
            type="submit"
            className="dash-signout inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-[0.8125rem] font-medium transition-colors duration-200"
          >
            <SignOutIcon size={15} /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="dash-page min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="dash-sidebar hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-6 lg:p-5">
        <Link
          href={`/${area}/dashboard`}
          aria-label="Dashboard home"
          className="px-3 pt-2"
        >
          <BrandLogo tone="dark" height={38} className="block" priority />
        </Link>
        <nav
          aria-label={`${roleLabel} navigation`}
          className="-mx-1 flex-1 overflow-y-auto px-1"
        >
          {links}
        </nav>
        {footer}
      </aside>

      <div className="dash-sidebar sticky top-0 z-30 flex h-16 items-center justify-between px-4 lg:hidden">
        <Link href={`/${area}/dashboard`} aria-label="Dashboard home">
          <BrandLogo tone="dark" height={38} className="block" priority />
        </Link>
        {current && !open && <span className="ml-auto mr-2 truncate text-[0.875rem] text-[#c7b49c]">{current.label}</span>}
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xs text-ivory hover:bg-white/10"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
        </button>
      </div>
      {open && (
        <div id="mobile-nav" className="fixed inset-x-0 top-16 bottom-0 z-30 flex flex-col gap-6 overflow-y-auto overscroll-contain dash-sidebar p-5 lg:hidden">
          <nav aria-label={`${roleLabel} navigation`}>{links}</nav>
          {footer}
        </div>
      )}

      <main id="main" className="min-w-0 px-4 py-8 sm:px-8 lg:px-10">
        {children}
      </main>
    </div>
  );
}

export function PanelHeader({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="text-[2.25rem] leading-tight">{title}</h1>
      {children && (
        <div className="flex flex-wrap items-center gap-3">{children}</div>
      )}
    </div>
  );
}
