import Link from "next/link";
import Image from "next/image";
import { BrandLogo } from "./brand-logo";
import { STOCK } from "@/lib/stock-photos";

/**
 * Sign-in for staff and owner (outside the public site chrome): a café photo on the left with the
 * wordmark, the form on the right. On phones the photo becomes a short strip above the form.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="relative h-44 overflow-hidden bg-espresso lg:h-auto">
        <Image
          src={STOCK.coffeeAndBreads.src}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 52vw, 100vw"
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(34_20_13/0.25),rgb(34_20_13/0.75))]"
        />
        <Link
          href="/"
          aria-label="Stickybuns Cafe, home"
          className="absolute top-5 left-6 lg:top-8 lg:left-10"
        >
          <BrandLogo tone="dark" height={36} />
        </Link>
        <div className="absolute right-10 bottom-10 left-10 hidden text-ivory lg:block">
          <p className="display text-[2.75rem] leading-[1.05] text-ivory">
            Today&apos;s orders, one place.
          </p>
          <p className="mt-3 text-cream/85">
            Accept, prepare and hand over orders for the café.
          </p>
        </div>
      </div>
      <main className="flex flex-1 items-start justify-center px-6 pt-10 pb-16 lg:items-center lg:py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-[2.5rem] leading-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-warmgray">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && (
            <div className="mt-6 text-[0.9375rem] text-warmgray">{footer}</div>
          )}
        </div>
      </main>
    </div>
  );
}

/** Same card, but inside the public site layout (for customers). */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="container-cafe flex justify-center pt-12 pb-24 sm:pt-16">
      <div className="w-full max-w-md">
        <h1 className="text-[2.5rem] leading-tight">{title}</h1>
        {subtitle && <p className="mt-2 text-warmgray">{subtitle}</p>}
        <div className="panel mt-8 p-6 sm:p-8">{children}</div>
        {footer && (
          <div className="mt-6 text-[0.9375rem] text-warmgray">{footer}</div>
        )}
      </div>
    </div>
  );
}

export function DeniedNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p
      role="alert"
      className="mb-5 rounded-xs border border-warning/30 bg-[#f8efdc] px-3 py-2 text-[0.9375rem] text-warning"
    >
      That page needs a different account. Sign in with an account that has
      access.
    </p>
  );
}
