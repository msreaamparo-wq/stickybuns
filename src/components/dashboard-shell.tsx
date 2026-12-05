"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createElement, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { Wordmark } from "./site-header";
import { CloseIcon, MenuIcon } from "./icons";
import { GlobeIcon, iconForHref, PersonIcon, SignOutIcon } from "./nav-icons";

function NavIcon({ href }: { href: string }) {
  return createElement(iconForHref(href), { size: 18, className: "shrink-0" });
}

export type NavItem = { href: string; label: string };

export function DashboardShell({
  area,
  nav,
  userName,
  roleLabel,
  children,
}: {
  area: "staff" | "owner";
  nav: NavItem[];
  userName: string;
  roleLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    pathname === href ||
    (href !== `/${area}/dashboard` && pathname.startsWith(href));

  const links = (
    <ul className="space-y-0.5">
      {nav.map((n) => (
        <li key={n.href}>
          <Link
            href={n.href}
            onClick={() => setOpen(false)}
            aria-current={isActive(n.href) ? "page" : undefined}
            className={`flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[0.9375rem] transition-colors duration-200 ${
              isActive(n.href)
                ? "bg-espresso text-ivory"
                : "text-espresso hover:bg-cream"
            }`}
          >
            <NavIcon href={n.href} />
            {n.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  const initials =
    userName
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?";
  const footer = (
    <div className="rounded-[var(--radius-sm)] border border-[#e6d6bd] bg-[#fffdf9] p-3">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream font-semibold text-caramel"
        >
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[0.9375rem] font-semibold">{userName}</p>
          <p className="flex items-center gap-1.5 text-[0.8125rem] text-warmgray">
            <PersonIcon size={13} /> {roleLabel}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-beige py-2 text-[0.8125rem] font-medium transition-colors duration-200 hover:bg-cream"
        >
          <GlobeIcon size={15} /> Website
        </Link>
        <form action={signOut}>
          <input type="hidden" name="to" value={`/${area}/login`} />
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-beige py-2 text-[0.8125rem] font-medium text-danger transition-colors duration-200 hover:bg-[#f8e8e5]"
          >
            <SignOutIcon size={15} /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-ivory lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden border-r hairline bg-[#f7f1e7] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:gap-8 lg:p-5">
        <Link
          href={`/${area}/dashboard`}
          aria-label="Dashboard home"
          className="px-3 pt-2"
        >
          <Wordmark />
        </Link>
        <nav
          aria-label={`${roleLabel} navigation`}
          className="flex-1 overflow-y-auto"
        >
          {links}
        </nav>
        {footer}
      </aside>

      <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b hairline bg-[#f7f1e7] px-4 lg:hidden">
        <Link href={`/${area}/dashboard`}>
          <Wordmark />
        </Link>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xs hover:bg-cream"
          aria-expanded={open}
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-30 flex flex-col gap-6 overflow-y-auto bg-[#f7f1e7] p-5 lg:hidden">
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
