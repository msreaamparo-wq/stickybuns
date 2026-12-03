import Link from "next/link";
import { Wordmark } from "./site-header";

/** Centered sign-in card used by staff, owner and password pages (outside the public site chrome). */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-cream/50">
      <header className="container-cafe flex h-[72px] items-center">
        <Link href="/" aria-label="Stickybuns Cafe, home">
          <Wordmark />
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-6 pt-8 pb-20 sm:pt-16">
        <div className="w-full max-w-md">
          <h1 className="text-[2.5rem] leading-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-warmgray">{subtitle}</p>}
          <div className="panel mt-8 p-6 sm:p-8">{children}</div>
          {footer && <div className="mt-6 text-[0.9375rem] text-warmgray">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

/** Same card, but inside the public site layout (for customers). */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="container-cafe flex justify-center pt-12 pb-24 sm:pt-16">
      <div className="w-full max-w-md">
        <h1 className="text-[2.5rem] leading-tight">{title}</h1>
        {subtitle && <p className="mt-2 text-warmgray">{subtitle}</p>}
        <div className="panel mt-8 p-6 sm:p-8">{children}</div>
        {footer && <div className="mt-6 text-[0.9375rem] text-warmgray">{footer}</div>}
      </div>
    </div>
  );
}

export function DeniedNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p role="alert" className="mb-5 rounded-xs border border-warning/30 bg-[#f8efdc] px-3 py-2 text-[0.9375rem] text-warning">
      That page needs a different account. Sign in with an account that has access.
    </p>
  );
}
